import { errorResponse, jsonResponse, timingSafeEqual, toPersianDigits } from '../../_lib/http.js';
import {
  answerCallbackQuery,
  downloadTelegramPhotoToR2,
  editMessageReplyMarkup,
  parseAdminChatIds,
  sendTelegramMessage,
} from '../../_lib/telegram.js';

const PERSIAN_TO_ASCII_DIGITS = {
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

const VALID_CONDITIONS = new Set(['نو', 'در حد نو', 'خط‌خورده']);

function parsePriceInput(rawText) {
  const ascii = String(rawText ?? '')
    .replace(/[۰-۹٠-٩]/g, (ch) => PERSIAN_TO_ASCII_DIGITS[ch] ?? ch)
    .replace(/[,٬\s_تومان]/g, '');

  if (!/^\d+$/.test(ascii)) return null;
  const amount = Number.parseInt(ascii, 10);
  if (!Number.isFinite(amount) || amount < 0 || amount > 50_000_000) {
    return null;
  }
  return amount;
}

function getMainMenuKeyboard() {
  return {
    inline_keyboard: [
      [{ text: '📘 ثبت کتاب برای فروش', callback_data: 'flow:sale' }],
      [{ text: '🔎 ثبت درخواست کتاب', callback_data: 'flow:request' }],
      [{ text: '📋 آگهی‌های فعال من', callback_data: 'my_listings' }],
    ],
  };
}

function formatContactInfo(username, displayName) {
  if (username) {
    return `@${String(username).replace(/^@/, '')}`;
  }
  return displayName ? `${displayName} (بدون نام کاربری عمومی تلگرام)` : 'دانشجوی دانشکده';
}

function buildMajorsKeyboard(majors, prefix) {
  const rows = [];
  for (let i = 0; i < majors.length; i += 2) {
    const pair = majors.slice(i, i + 2).map((major) => ({
      text: major.name,
      callback_data: `${prefix}:${major.id}`,
    }));
    rows.push(pair);
  }
  rows.push([{ text: '❌ انصراف', callback_data: 'cancel' }]);
  return { inline_keyboard: rows };
}

async function getSession(db, chatId) {
  const row = await db
    .prepare('SELECT step, draft_json FROM bot_sessions WHERE chat_id = ? LIMIT 1')
    .bind(String(chatId))
    .first();

  if (!row) return null;
  try {
    return {
      step: row.step,
      draft: JSON.parse(row.draft_json || '{}'),
    };
  } catch {
    return { step: row.step, draft: {} };
  }
}

async function saveSession(db, chatId, step, draft) {
  await db
    .prepare(
      `INSERT INTO bot_sessions (chat_id, step, draft_json, updated_at)
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(chat_id) DO UPDATE SET
         step = excluded.step,
         draft_json = excluded.draft_json,
         updated_at = datetime('now')`
    )
    .bind(String(chatId), step, JSON.stringify(draft))
    .run();
}

async function clearSession(db, chatId) {
  await db
    .prepare('DELETE FROM bot_sessions WHERE chat_id = ?')
    .bind(String(chatId))
    .run();
}

async function publishListing(env, chatId, fromUser, draft, coverImageKey = null) {
  const listingId = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const displayName = [fromUser?.first_name, fromUser?.last_name]
    .filter(Boolean)
    .join(' ')
    .trim();

  await env.DB.prepare(
    `INSERT INTO listings (
      id, type, title, author, course_name, major_id, condition,
      price, is_free_or_exchange, cover_image_key, description,
      telegram_user_id, telegram_username, telegram_display_name, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`
  )
    .bind(
      listingId,
      draft.type,
      draft.title,
      draft.author || '',
      draft.courseName || '',
      draft.majorId,
      draft.condition || 'در حد نو',
      draft.isFreeOrExchange ? null : draft.price,
      draft.isFreeOrExchange ? 1 : 0,
      coverImageKey,
      draft.description || '',
      String(fromUser?.id ?? chatId),
      fromUser?.username || null,
      displayName || null
    )
    .run();

  await clearSession(env.DB, chatId);

  const siteLine = env.SITE_URL ? `\n🌐 مشاهده در سایت: ${env.SITE_URL}` : '';
  const summary =
    draft.type === 'sale'
      ? `✅ آگهی کتاب «${draft.title}» با موفقیت در رامابوک منتشر شد.${siteLine}\n\nهر زمان کتاب فروخته شد، با دکمه زیر آن را از فهرست دانشکده بردارید:`
      : `✅ درخواست کتاب «${draft.title}» با موفقیت ثبت شد.${siteLine}\n\nهر زمان کتاب را تهیه کردید، با دکمه زیر درخواست را ببندید:`;

  await sendTelegramMessage(env, chatId, summary, {
    inline_keyboard: [
      [
        {
          text:
            draft.type === 'sale'
              ? '✅ فروخته شد (حذف از سایت)'
              : '✅ تهیه شد (بستن درخواست)',
          callback_data: `seller_close:${listingId}`,
        },
      ],
      [{ text: '🏠 منوی اصلی', callback_data: 'menu' }],
    ],
  });
}

async function handleStartDeepLink(env, chatId, fromUser, param) {
  await clearSession(env.DB, chatId);

  if (param.startsWith('book_')) {
    const listingId = param.slice(5).trim();
    const book = await env.DB.prepare(
      `SELECT l.*, m.name AS major_name
       FROM listings l
       LEFT JOIN majors m ON m.id = l.major_id
       WHERE l.id = ? AND l.type = 'sale' AND l.status = 'active'
       LIMIT 1`
    )
      .bind(listingId)
      .first();

    if (!book) {
      await sendTelegramMessage(
        env,
        chatId,
        'این آگهی دیگر فعال نیست یا کتاب آن قبلاً فروخته شده است.',
        getMainMenuKeyboard()
      );
      return;
    }

    const sellerContact = formatContactInfo(book.telegram_username, book.telegram_display_name);
    const priceLabel =
      book.is_free_or_exchange || !book.price
        ? 'رایگان / معاوضه'
        : `${toPersianDigits(Number(book.price).toLocaleString('en-US').replace(/,/g, '٬'))} تومان`;

    await sendTelegramMessage(
      env,
      chatId,
      [
        `📘 ${book.title}`,
        `✍️ نویسنده: ${book.author || 'نامشخص'}`,
        `🏷 گروه آموزشی: ${book.major_name || book.major_id}`,
        `📌 وضعیت: ${book.condition}`,
        `💰 قیمت: ${priceLabel}`,
        '',
        `👤 ارتباط مستقیم با فروشنده: ${sellerContact}`,
        'پیام اطلاع‌رسانی نیز برای فروشنده ارسال شد تا هماهنگی تحویل در دانشکده انجام شود.',
      ].join('\n'),
      getMainMenuKeyboard()
    );

    if (String(book.telegram_user_id) !== String(fromUser?.id ?? '')) {
      const buyerName = [fromUser?.first_name, fromUser?.last_name].filter(Boolean).join(' ').trim();
      const buyerContact = formatContactInfo(fromUser?.username, buyerName);
      await sendTelegramMessage(
        env,
        book.telegram_user_id,
        `📩 یک دانشجو برای خرید کتاب «${book.title}» از رامابوک پیام داد.\n👤 ارتباط با خریدار: ${buyerContact}`
      );
    }
    return;
  }

  if (param.startsWith('req_')) {
    const reqId = param.slice(4).trim();
    const reqItem = await env.DB.prepare(
      `SELECT l.*, m.name AS major_name
       FROM listings l
       LEFT JOIN majors m ON m.id = l.major_id
       WHERE l.id = ? AND l.type = 'request' AND l.status = 'active'
       LIMIT 1`
    )
      .bind(reqId)
      .first();

    if (!reqItem) {
      await sendTelegramMessage(
        env,
        chatId,
        'این درخواست کتاب دیگر فعال نیست یا قبلاً بسته شده است.',
        getMainMenuKeyboard()
      );
      return;
    }

    const requesterContact = formatContactInfo(
      reqItem.telegram_username,
      reqItem.telegram_display_name
    );

    await sendTelegramMessage(
      env,
      chatId,
      [
        `🔎 درخواست کتاب: ${reqItem.title}`,
        `🏷 گروه آموزشی: ${reqItem.major_name || reqItem.major_id}`,
        `📚 درس / استاد: ${reqItem.course_name || 'نامشخص'}`,
        '',
        `👤 ارتباط با دانشجوی متقاضی: ${requesterContact}`,
        'همچنین به متقاضی اطلاع داده شد که شما این کتاب را دارید.',
      ].join('\n'),
      getMainMenuKeyboard()
    );

    if (String(reqItem.telegram_user_id) !== String(fromUser?.id ?? '')) {
      const helperName = [fromUser?.first_name, fromUser?.last_name].filter(Boolean).join(' ').trim();
      const helperContact = formatContactInfo(fromUser?.username, helperName);
      await sendTelegramMessage(
        env,
        reqItem.telegram_user_id,
        `🎉 خبر خوب! یکی از دانشجویان اعلام کرده کتاب «${reqItem.title}» را دارد.\n👤 ارتباط مستقیم: ${helperContact}`
      );
    }
    return;
  }

  await sendTelegramMessage(
    env,
    chatId,
    [
      'به ربات رامابوک خوش آمدید 📚',
      'سامانه تبادل کتاب دانشکده علوم اجتماعی دانشگاه بین‌المللی امام خمینی (ره) — کاری از انجمن علمی مدیریت',
      '',
      'از منوی زیر گزینه مورد نظرتان را انتخاب کنید:',
    ].join('\n'),
    getMainMenuKeyboard()
  );
}

async function handleCallbackQuery(env, callbackQuery) {
  const data = String(callbackQuery?.data ?? '');
  const fromUser = callbackQuery?.from;
  const chatId = callbackQuery?.message?.chat?.id;
  const messageId = callbackQuery?.message?.message_id;

  if (!chatId || !fromUser?.id) {
    return;
  }

  if (data === 'menu') {
    await answerCallbackQuery(env, callbackQuery.id);
    await clearSession(env.DB, chatId);
    await sendTelegramMessage(
      env,
      chatId,
      'منوی اصلی رامابوک:',
      getMainMenuKeyboard()
    );
    return;
  }

  if (data === 'cancel') {
    await answerCallbackQuery(env, callbackQuery.id, 'عملیات لغو شد.');
    await clearSession(env.DB, chatId);
    await sendTelegramMessage(
      env,
      chatId,
      'فرآیند ثبت لغو شد. هر زمان خواستید از منوی زیر دوباره شروع کنید:',
      getMainMenuKeyboard()
    );
    return;
  }

  if (data === 'flow:sale' || data === 'flow:request') {
    await answerCallbackQuery(env, callbackQuery.id);
    const { results: majors } = await env.DB.prepare(
      'SELECT id, name FROM majors ORDER BY sort_order ASC, name ASC'
    ).all();

    const isSale = data === 'flow:sale';
    const nextStep = isSale ? 'sale_major' : 'req_major';
    await saveSession(env.DB, chatId, nextStep, {
      type: isSale ? 'sale' : 'request',
    });

    await sendTelegramMessage(
      env,
      chatId,
      isSale
        ? '📘 ثبت کتاب برای فروش\nگام ۱: گروه آموزشی مرتبط با کتاب را انتخاب کنید:'
        : '🔎 ثبت درخواست کتاب\nگام ۱: گروه آموزشی مرتبط را انتخاب کنید:',
      buildMajorsKeyboard(majors ?? [], isSale ? 'sale_major' : 'req_major')
    );
    return;
  }

  if (data.startsWith('sale_major:') || data.startsWith('req_major:')) {
    const isSale = data.startsWith('sale_major:');
    const majorId = data.split(':')[1] || '';
    const major = await env.DB.prepare('SELECT id, name FROM majors WHERE id = ? LIMIT 1')
      .bind(majorId)
      .first();

    if (!major) {
      await answerCallbackQuery(env, callbackQuery.id, 'رشته انتخابی معتبر نیست.');
      return;
    }

    await answerCallbackQuery(env, callbackQuery.id, major.name);
    await saveSession(env.DB, chatId, isSale ? 'sale_title' : 'req_title', {
      type: isSale ? 'sale' : 'request',
      majorId: major.id,
      majorName: major.name,
    });

    await sendTelegramMessage(
      env,
      chatId,
      `گروه انتخاب‌شده: ${major.name}\n\nلطفاً عنوان کامل کتاب را تایپ و ارسال کنید:`
    );
    return;
  }

  if (data.startsWith('sale_cond:')) {
    const condition = data.slice('sale_cond:'.length);
    if (!VALID_CONDITIONS.has(condition)) {
      await answerCallbackQuery(env, callbackQuery.id, 'وضعیت نامعتبر است.');
      return;
    }

    const session = await getSession(env.DB, chatId);
    if (!session || session.step !== 'sale_condition') {
      await answerCallbackQuery(env, callbackQuery.id, 'لطفاً دوباره از منوی اصلی شروع کنید.');
      return;
    }

    await answerCallbackQuery(env, callbackQuery.id, condition);
    await saveSession(env.DB, chatId, 'sale_price', {
      ...session.draft,
      condition,
    });

    await sendTelegramMessage(
      env,
      chatId,
      'قیمت پیشنهادی را به تومان وارد کنید (مثلاً 185000) یا اگر کتاب رایگان/معاوضه است دکمه زیر را بزنید:',
      {
        inline_keyboard: [
          [{ text: '🎁 رایگان / معاوضه', callback_data: 'price:free' }],
          [{ text: '❌ انصراف', callback_data: 'cancel' }],
        ],
      }
    );
    return;
  }

  if (data === 'price:free') {
    const session = await getSession(env.DB, chatId);
    if (!session || session.step !== 'sale_price') {
      await answerCallbackQuery(env, callbackQuery.id);
      return;
    }
    await answerCallbackQuery(env, callbackQuery.id, 'رایگان / معاوضه');
    await saveSession(env.DB, chatId, 'sale_description', {
      ...session.draft,
      price: null,
      isFreeOrExchange: true,
    });
    await sendTelegramMessage(
      env,
      chatId,
      'توضیحات کوتاهی درباره کتاب (چاپ، ناشر، میزان خط‌خوردگی یا شرایط معاوضه) بنویسید یا دکمه رد شدن را بزنید:',
      {
        inline_keyboard: [
          [{ text: 'رد شدن از توضیحات', callback_data: 'desc:skip' }],
          [{ text: '❌ انصراف', callback_data: 'cancel' }],
        ],
      }
    );
    return;
  }

  if (data === 'desc:skip') {
    const session = await getSession(env.DB, chatId);
    if (!session || session.step !== 'sale_description') {
      await answerCallbackQuery(env, callbackQuery.id);
      return;
    }
    await answerCallbackQuery(env, callbackQuery.id);
    await saveSession(env.DB, chatId, 'sale_photo', {
      ...session.draft,
      description: 'تحویل حضوری در دانشکده علوم اجتماعی.',
    });
    await sendTelegramMessage(
      env,
      chatId,
      'گام آخر: عکس واضحی از جلد کتاب ارسال کنید (حداکثر ۵ مگابایت) یا گزینه بدون عکس را بزنید:',
      {
        inline_keyboard: [
          [{ text: '📄 انتشار بدون عکس (جلد ساده)', callback_data: 'photo:skip' }],
          [{ text: '❌ انصراف', callback_data: 'cancel' }],
        ],
      }
    );
    return;
  }

  if (data === 'photo:skip') {
    const session = await getSession(env.DB, chatId);
    if (!session || session.step !== 'sale_photo') {
      await answerCallbackQuery(env, callbackQuery.id);
      return;
    }
    await answerCallbackQuery(env, callbackQuery.id, 'در حال انتشار...');
    await publishListing(env, chatId, fromUser, session.draft, null);
    return;
  }

  if (data === 'my_listings') {
    await answerCallbackQuery(env, callbackQuery.id);
    const { results } = await env.DB.prepare(
      `SELECT id, type, title
       FROM listings
       WHERE telegram_user_id = ? AND status = 'active'
       ORDER BY created_at DESC
       LIMIT 10`
    )
      .bind(String(fromUser.id))
      .all();

    const items = results ?? [];
    if (items.length === 0) {
      await sendTelegramMessage(
        env,
        chatId,
        'شما در حال حاضر آگهی یا درخواست فعالی ندارید.',
        getMainMenuKeyboard()
      );
      return;
    }

    const keyboard = items.map((item) => [
      {
        text: `✅ بستن: ${item.title.slice(0, 32)}`,
        callback_data: `seller_close:${item.id}`,
      },
    ]);
    keyboard.push([{ text: '🏠 منوی اصلی', callback_data: 'menu' }]);

    await sendTelegramMessage(
      env,
      chatId,
      'آگهی‌ها و درخواست‌های فعال شما (برای حذف پس از فروش یا تهیه روی عنوان بزنید):',
      { inline_keyboard: keyboard }
    );
    return;
  }

  if (data.startsWith('seller_close:')) {
    const listingId = data.slice('seller_close:'.length).trim();
    const result = await env.DB.prepare(
      "UPDATE listings SET status = 'sold' WHERE id = ? AND telegram_user_id = ? AND status = 'active'"
    )
      .bind(listingId, String(fromUser.id))
      .run();

    const changed = Number(result?.meta?.changes ?? 0);
    if (changed === 0) {
      await answerCallbackQuery(env, callbackQuery.id, 'این آگهی یافت نشد یا متعلق به شما نیست.');
      return;
    }

    await answerCallbackQuery(env, callbackQuery.id, 'آگهی از سایت حذف شد.');
    if (messageId) {
      await editMessageReplyMarkup(env, chatId, messageId, { inline_keyboard: [] });
    }
    await sendTelegramMessage(
      env,
      chatId,
      '✅ آگهی شما با موفقیت بسته و از فهرست وب‌سایت حذف شد.',
      getMainMenuKeyboard()
    );
    return;
  }

  if (data.startsWith('admin_remove:') || data.startsWith('admin_dismiss:')) {
    const adminIds = parseAdminChatIds(env);
    if (!adminIds.has(String(fromUser.id))) {
      await answerCallbackQuery(env, callbackQuery.id, 'شما مجوز مدیریت آگهی‌ها را ندارید.');
      return;
    }

    if (data.startsWith('admin_remove:')) {
      const [, listingId, reportId] = data.split(':');
      if (listingId) {
        await env.DB.prepare("UPDATE listings SET status = 'removed' WHERE id = ?")
          .bind(listingId)
          .run();
        await env.DB.prepare(
          "UPDATE reports SET status = 'resolved' WHERE listing_id = ? OR id = ?"
        )
          .bind(listingId, reportId || '')
          .run();
      }

      await answerCallbackQuery(env, callbackQuery.id, 'آگهی با موفقیت حذف شد.');
      if (messageId) {
        await editMessageReplyMarkup(env, chatId, messageId, { inline_keyboard: [] });
      }
      await sendTelegramMessage(
        env,
        chatId,
        `🗑 آگهی با شناسه ${listingId} توسط ادمین انجمن علمی مدیریت از سایت حذف شد.`
      );
      return;
    }

    const reportId = data.slice('admin_dismiss:'.length).trim();
    if (reportId) {
      await env.DB.prepare("UPDATE reports SET status = 'dismissed' WHERE id = ?")
        .bind(reportId)
        .run();
    }
    await answerCallbackQuery(env, callbackQuery.id, 'گزارش نادیده گرفته شد.');
    if (messageId) {
      await editMessageReplyMarkup(env, chatId, messageId, { inline_keyboard: [] });
    }
    await sendTelegramMessage(env, chatId, '✅ گزارش بررسی و بسته شد (آگهی همچنان فعال است).');
  }
}

async function handleMessage(env, message) {
  const chatId = message?.chat?.id;
  const fromUser = message?.from;
  if (!chatId || !fromUser?.id) return;

  const text = typeof message.text === 'string' ? message.text.trim() : '';

  if (text.startsWith('/start')) {
    const param = text.split(/\s+/)[1] || '';
    await handleStartDeepLink(env, chatId, fromUser, param);
    return;
  }

  if (text === '/cancel') {
    await clearSession(env.DB, chatId);
    await sendTelegramMessage(env, chatId, 'عملیات فعلی لغو شد.', getMainMenuKeyboard());
    return;
  }

  const session = await getSession(env.DB, chatId);
  if (!session) {
    await sendTelegramMessage(
      env,
      chatId,
      'برای ثبت کتاب یا درخواست، یکی از گزینه‌های زیر را انتخاب کنید:',
      getMainMenuKeyboard()
    );
    return;
  }

  const { step, draft } = session;

  if (step === 'sale_title') {
    if (text.length < 2 || text.length > 120) {
      await sendTelegramMessage(env, chatId, 'لطفاً عنوان معتبر کتاب را بین ۲ تا ۱۲۰ کاراکتر ارسال کنید.');
      return;
    }
    await saveSession(env.DB, chatId, 'sale_author', { ...draft, title: text });
    await sendTelegramMessage(env, chatId, 'نام نویسنده یا مترجم کتاب را وارد کنید:');
    return;
  }

  if (step === 'sale_author') {
    if (text.length < 2 || text.length > 120) {
      await sendTelegramMessage(env, chatId, 'لطفاً نام نویسنده را بین ۲ تا ۱۲۰ کاراکتر وارد کنید.');
      return;
    }
    await saveSession(env.DB, chatId, 'sale_course', { ...draft, author: text });
    await sendTelegramMessage(env, chatId, 'نام درس مرتبط با این کتاب در دانشکده را وارد کنید:');
    return;
  }

  if (step === 'sale_course') {
    if (text.length < 2 || text.length > 120) {
      await sendTelegramMessage(env, chatId, 'لطفاً نام درس را بین ۲ تا ۱۲۰ کاراکتر وارد کنید.');
      return;
    }
    await saveSession(env.DB, chatId, 'sale_condition', { ...draft, courseName: text });
    await sendTelegramMessage(env, chatId, 'وضعیت فیزیکی کتاب را انتخاب کنید:', {
      inline_keyboard: [
        [
          { text: 'نو', callback_data: 'sale_cond:نو' },
          { text: 'در حد نو', callback_data: 'sale_cond:در حد نو' },
          { text: 'خط‌خورده', callback_data: 'sale_cond:خط‌خورده' },
        ],
        [{ text: '❌ انصراف', callback_data: 'cancel' }],
      ],
    });
    return;
  }

  if (step === 'sale_price') {
    const parsedPrice = parsePriceInput(text);
    if (parsedPrice === null) {
      await sendTelegramMessage(
        env,
        chatId,
        'لطفاً عدد معتبر به تومان ارسال کنید (مثلاً 150000) یا دکمه «رایگان / معاوضه» را بزنید.'
      );
      return;
    }
    await saveSession(env.DB, chatId, 'sale_description', {
      ...draft,
      price: parsedPrice === 0 ? null : parsedPrice,
      isFreeOrExchange: parsedPrice === 0,
    });
    await sendTelegramMessage(
      env,
      chatId,
      'توضیحات کوتاهی درباره کتاب (چاپ، ناشر، میزان خط‌خوردگی) بنویسید یا دکمه رد شدن را بزنید:',
      {
        inline_keyboard: [
          [{ text: 'رد شدن از توضیحات', callback_data: 'desc:skip' }],
          [{ text: '❌ انصراف', callback_data: 'cancel' }],
        ],
      }
    );
    return;
  }

  if (step === 'sale_description') {
    if (text.length > 500) {
      await sendTelegramMessage(env, chatId, 'توضیحات نباید بیشتر از ۵۰۰ کاراکتر باشد.');
      return;
    }
    await saveSession(env.DB, chatId, 'sale_photo', {
      ...draft,
      description: text || 'تحویل حضوری در دانشکده علوم اجتماعی.',
    });
    await sendTelegramMessage(
      env,
      chatId,
      'گام آخر: عکس واضحی از جلد کتاب ارسال کنید (حداکثر ۵ مگابایت) یا دکمه انتشار بدون عکس را بزنید:',
      {
        inline_keyboard: [
          [{ text: '📄 انتشار بدون عکس (جلد ساده)', callback_data: 'photo:skip' }],
          [{ text: '❌ انصراف', callback_data: 'cancel' }],
        ],
      }
    );
    return;
  }

  if (step === 'sale_photo') {
    const photos = Array.isArray(message.photo) ? message.photo : [];
    if (photos.length === 0) {
      await sendTelegramMessage(
        env,
        chatId,
        'لطفاً یک تصویر (Photo) ارسال کنید یا روی دکمه «انتشار بدون عکس» بزنید.',
        {
          inline_keyboard: [
            [{ text: '📄 انتشار بدون عکس (جلد ساده)', callback_data: 'photo:skip' }],
            [{ text: '❌ انصراف', callback_data: 'cancel' }],
          ],
        }
      );
      return;
    }

    const largestPhoto = photos[photos.length - 1];
    const imageKey = await downloadTelegramPhotoToR2(env, largestPhoto?.file_id);
    if (!imageKey) {
      await sendTelegramMessage(
        env,
        chatId,
        'ذخیره تصویر انجام نشد (حداکثر حجم مجاز ۵ مگابایت است). لطفاً عکس دیگری بفرستید یا بدون عکس منتشر کنید.',
        {
          inline_keyboard: [
            [{ text: '📄 انتشار بدون عکس (جلد ساده)', callback_data: 'photo:skip' }],
            [{ text: '❌ انصراف', callback_data: 'cancel' }],
          ],
        }
      );
      return;
    }

    await publishListing(env, chatId, fromUser, draft, imageKey);
    return;
  }

  if (step === 'req_title') {
    if (text.length < 2 || text.length > 120) {
      await sendTelegramMessage(env, chatId, 'لطفاً عنوان کتاب درخواستی را بین ۲ تا ۱۲۰ کاراکتر بنویسید.');
      return;
    }
    await saveSession(env.DB, chatId, 'req_course', { ...draft, title: text });
    await sendTelegramMessage(
      env,
      chatId,
      'نام درس و استاد مرتبط را بنویسید (مثلاً: درس اصول حسابداری ۱ — دکتر حسینی):'
    );
    return;
  }

  if (step === 'req_course') {
    if (text.length < 2 || text.length > 140) {
      await sendTelegramMessage(env, chatId, 'لطفاً نام درس و استاد را بین ۲ تا ۱۴۰ کاراکتر وارد کنید.');
      return;
    }
    await publishListing(
      env,
      chatId,
      fromUser,
      {
        ...draft,
        courseName: text,
        isFreeOrExchange: true,
        price: null,
      },
      null
    );
  }
}

export async function onRequestPost({ request, env }) {
  const expectedSecret = String(env?.TELEGRAM_WEBHOOK_SECRET ?? '').trim();
  const providedSecret = request.headers.get('x-telegram-bot-api-secret-token') || '';

  if (!expectedSecret || !timingSafeEqual(providedSecret, expectedSecret)) {
    return errorResponse('درخواست وب‌هوک نامعتبر است.', 401);
  }

  if (!env?.DB) {
    return errorResponse('پیکربندی پایگاه داده D1 در سرور کامل نیست.', 500);
  }

  let update;
  try {
    update = await request.json();
  } catch {
    return errorResponse('بدنه درخواست تلگرام معتبر نیست.', 400);
  }

  try {
    if (update?.callback_query) {
      await handleCallbackQuery(env, update.callback_query);
    } else if (update?.message) {
      await handleMessage(env, update.message);
    }
  } catch {
    return jsonResponse({ ok: false }, 200);
  }

  return jsonResponse({ ok: true }, 200);
}
