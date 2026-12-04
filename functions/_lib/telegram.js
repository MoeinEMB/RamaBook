const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const EXTENSION_TO_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function getTelegramApiBase(env) {
  const token = String(env?.TELEGRAM_BOT_TOKEN ?? '').trim();
  if (!token) {
    return null;
  }
  return `https://api.telegram.org/bot${token}`;
}

export function parseAdminChatIds(env) {
  const raw = String(env?.TELEGRAM_ADMIN_CHAT_IDS ?? '').trim();
  if (!raw) return new Set();

  return new Set(
    raw
      .split(',')
      .map((item) => item.trim())
      .filter((item) => /^-?\d+$/.test(item))
  );
}

export async function callTelegramApi(env, method, body) {
  const apiBase = getTelegramApiBase(env);
  if (!apiBase) return null;

  const response = await fetch(`${apiBase}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function sendTelegramMessage(env, chatId, text, replyMarkup) {
  const payload = {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
  };
  if (replyMarkup) {
    payload.reply_markup = replyMarkup;
  }
  return callTelegramApi(env, 'sendMessage', payload);
}

export async function answerCallbackQuery(env, callbackQueryId, text) {
  const payload = { callback_query_id: callbackQueryId };
  if (text) {
    payload.text = text;
  }
  return callTelegramApi(env, 'answerCallbackQuery', payload);
}

export async function editMessageReplyMarkup(env, chatId, messageId, replyMarkup) {
  return callTelegramApi(env, 'editMessageReplyMarkup', {
    chat_id: chatId,
    message_id: messageId,
    reply_markup: replyMarkup || { inline_keyboard: [] },
  });
}

/**
 * Downloads a Telegram photo by file_id and persists it safely in Cloudflare R2.
 * Returns the flat R2 object key (`cover_<uuid>.<ext>`) or null on rejection.
 */
export async function downloadTelegramPhotoToR2(env, fileId) {
  const token = String(env?.TELEGRAM_BOT_TOKEN ?? '').trim();
  if (!token || !env?.IMAGES || !fileId) {
    return null;
  }

  const fileMeta = await callTelegramApi(env, 'getFile', { file_id: String(fileId) });
  const filePath = fileMeta?.result?.file_path;
  const fileSize = Number(fileMeta?.result?.file_size ?? 0);

  if (typeof filePath !== 'string' || filePath.includes('..') || filePath.startsWith('/')) {
    return null;
  }
  if (fileSize > MAX_IMAGE_BYTES) {
    return null;
  }

  const extMatch = filePath.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return null;
  }

  const encodedPath = filePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  const fileResponse = await fetch(`https://api.telegram.org/file/bot${token}/${encodedPath}`);
  if (!fileResponse.ok) {
    return null;
  }

  const bytes = await fileResponse.arrayBuffer();
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
    return null;
  }

  const contentType = EXTENSION_TO_MIME[ext] || 'image/jpeg';
  const objectKey = `cover_${crypto.randomUUID()}.${ext}`;

  await env.IMAGES.put(objectKey, bytes, {
    httpMetadata: {
      contentType,
      cacheControl: 'public, max-age=31536000, immutable',
    },
  });

  return objectKey;
}

/**
 * Notifies Management Scientific Association admins on Telegram when a listing is reported.
 */
export async function notifyAdminsOfReport(env, { reportId, listing, reason }) {
  const adminIds = parseAdminChatIds(env);
  if (adminIds.size === 0 || !env?.TELEGRAM_BOT_TOKEN) {
    return;
  }

  const lines = [
    '🚩 گزارش آگهی نامعتبر در رامابوک',
    '',
    `📘 عنوان: ${listing.title}`,
    `🏷 گروه آموزشی: ${listing.major_name || listing.major_id}`,
    `⚠️ دلیل گزارش: ${reason}`,
    `🆔 شناسه آگهی: ${listing.id}`,
  ];

  const replyMarkup = {
    inline_keyboard: [
      [
        {
          text: '🗑 حذف آگهی از سایت',
          callback_data: `admin_remove:${listing.id}:${reportId}`,
        },
        {
          text: '✅ نادیده‌گرفتن گزارش',
          callback_data: `admin_dismiss:${reportId}`,
        },
      ],
    ],
  };

  await Promise.allSettled(
    Array.from(adminIds).map((chatId) =>
      sendTelegramMessage(env, chatId, lines.join('\n'), replyMarkup)
    )
  );
}
