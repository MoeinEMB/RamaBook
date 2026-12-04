# راهنمای استقرار رامابوک روی Cloudflare Pages

این راهنما مراحل دقیق انتشار نسخه نهایی **رامابوک (دانشکده علوم اجتماعی دانشگاه بین‌المللی امام خمینی (ره) — انجمن علمی مدیریت)** را روی **Cloudflare Pages + D1 + R2 + ربات تلگرام** توضیح می‌دهد.

---

## پیش‌نیازها

1. حساب کاربری در [Cloudflare](https://dash.cloudflare.com) و [GitHub](https://github.com)
2. ربات تلگرام ساخته‌شده از طریق `@BotFather` (برای دریافت `TELEGRAM_BOT_TOKEN` و نام کاربری ربات)
3. شناسه عددی تلگرام ادمین‌های انجمن علمی مدیریت (قابل دریافت از ربات‌هایی مانند `@userinfobot`)

---

## گام ۱: ساخت دیتابیس Cloudflare D1 و اجرای اسکیما

در ترمینال پروژه دستورهای زیر را اجرا کنید:

```bash
# ورود به حساب کلودفلر
npx wrangler login

# ساخت دیتابیس D1
npx wrangler d1 create ramabook-db
```

در صورت تمایل می‌توانید مقدار `database_id` نمایش‌داده‌شده را در فایل `wrangler.toml` (بخش کامنت‌شده `[[d1_databases]]`) وارد کنید یا اتصال آن را مستقیماً در داشبورد کلودفلر (گام ۴) تنظیم نمایید. سپس جداول و ۸ گروه آموزشی دانشکده علوم اجتماعی را بسازید:

```bash
npx wrangler d1 execute ramabook-db --remote --file=./db/schema.sql
```

---

## گام ۲: ساخت فضای ذخیره‌سازی تصاویر Cloudflare R2

```bash
npx wrangler r2 bucket create ramabook-covers
```

---

## گام ۳: اتصال مخزن GitHub به Cloudflare Workers

1. پروژه را در مخزن GitHub خود Push کنید.
2. در داشبورد Cloudflare به مسیر **Workers & Pages → Create → Import a repository** بروید و مخزن را انتخاب کنید.
3. تنظیمات Build & Deploy را به شکل زیر نگه دارید:
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`

---

## گام ۴: اتصال Bindingها و متغیرهای محیطی در Cloudflare

در صفحه پروژه داخل داشبورد Cloudflare به مسیر **Settings → Bindings** بروید و این دو اتصال را اضافه کنید:

- **D1 database**: Variable name = `DB` → Database = `ramabook-db`
- **R2 bucket**: Variable name = `IMAGES` → Bucket = `ramabook-covers`

سپس در مسیر **Settings → Variables and Secrets** مقادیر زیر را تنظیم کنید:

| نام متغیر | نوع | توضیح |
| :--- | :--- | :--- |
| `VITE_TELEGRAM_BOT_USERNAME` | Plaintext | نام کاربری ربات تلگرام بدون `@` (مثلاً `RamaBookBot`) |
| `TELEGRAM_BOT_TOKEN` | Secret | توکن دریافتی از `@BotFather` |
| `TELEGRAM_WEBHOOK_SECRET` | Secret | یک رشته تصادفی و طولانی برای احراز اصالت درخواست‌های تلگرام |
| `TELEGRAM_ADMIN_CHAT_IDS` | Secret | شناسه‌های عددی چت ادمین‌های انجمن علمی (جداشده با کاما، مثلاً `12345678,98765432`) |
| `SITE_URL` | Plaintext | آدرس نهایی سایت روی کلودفلر (مثلاً `https://ramabook.pages.dev`) |

پس از ذخیره متغیرها، یک **Redeploy** انجام دهید تا متغیر `VITE_TELEGRAM_BOT_USERNAME` در بیلد جدید اعمال شود.

---

## گام ۵: ثبت وب‌هوک ربات تلگرام

پس از بالا آمدن سایت، دستور زیر را یک‌بار در ترمینال اجرا کنید (مقادیر `<BOT_TOKEN>`، `<YOUR_DOMAIN>` و `<WEBHOOK_SECRET>` را جایگزین کنید):

```bash
curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://<YOUR_DOMAIN>/api/telegram/webhook",
    "secret_token": "<WEBHOOK_SECRET>",
    "allowed_updates": ["message", "callback_query"]
  }'
```

در صورت موفقیت، تلگرام پیام `{"ok":true,"result":true,"description":"Webhook was set"}` برمی‌گرداند. اکنون می‌توانید با ارسال `/start` به ربات، اولین کتاب را ثبت کنید و بلافاصله روی وب‌سایت مشاهده نمایید.
