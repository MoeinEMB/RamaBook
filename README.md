<div align="center">

# RamaBook · رامابوک

**Serverless peer-to-peer textbook exchange &amp; Telegram Mini App for the Faculty of Social Sciences at Imam Khomeini International University (IKIU).**

[![React](https://img.shields.io/badge/React-19-0f172a?style=flat-square&logo=react&logoColor=61dafb)](./package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](./tsconfig.json)
[![Vite](https://img.shields.io/badge/Vite-646cff?style=flat-square&logo=vite&logoColor=white)](./vite.config.ts)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-0f766e?style=flat-square&logo=tailwindcss&logoColor=white)](./package.json)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers_%2B_D1_%2B_R2-f38020?style=flat-square&logo=cloudflare&logoColor=white)](./wrangler.toml)

<br/>

**[Telegram Bot (@ramabookbot)](https://t.me/ramabookbot)** &nbsp;|&nbsp;
**[راهنمای استقرار روی Cloudflare (DEPLOY.md)](./DEPLOY.md)**

</div>

---

## Overview

At the start of each semester, university students often rely on scattered messaging groups to buy, sell, swap, or request course textbooks. **RamaBook** replaces unstructured chat threads with a fast, searchable, RTL Persian web app paired with a **Telegram bot (`@ramabookbot`)**, running entirely on Cloudflare's serverless edge stack.

Developed in collaboration with the **Management Scientific Association** at IKIU's Faculty of Social Sciences.

### فارسی (خلاصه)

**رامابوک** یک سامانه سبک و بدون سرور (Serverless) برای **خرید، فروش، معاوضه و درخواست کتاب‌های دست‌دوم دانشگاهی** میان دانشجویان دانشکده علوم اجتماعی دانشگاه بین‌المللی امام خمینی (ره) است. کاربران می‌توانند آگهی‌ها را بر اساس گروه آموزشی، نام درس یا وضعیت کتاب جستجو و فیلتر کنند و از طریق ربات تلگرام [`@ramabookbot`](https://t.me/ramabookbot) آگهی جدید ثبت نمایند.

برای مراحل دقیق راه‌اندازی دیتابیس D1، فضای ذخیره‌سازی R2 و وب‌هوک تلگرام، فایل [DEPLOY.md](./DEPLOY.md) را ببینید.

---

## Key Features

- **Structured department filtering:** Seeded with the 8 departments of IKIU's Faculty of Social Sciences (Futures Studies, Psychology, Sociology, Political Science, Accounting, Sport Sciences, Law, and Industrial Management).
- **Sales & textbook requests:** Separate browsing flows for active listings (`sale`) and student requests (`request`), including price, free/exchange flags, edition, publisher, and condition metadata.
- **Telegram Bot submission & sessions:** Guided multi-step posting flow powered by `/api/telegram/webhook` and persisted session state in D1 (`bot_sessions`).
- **Cover image storage:** Book cover uploads served through the edge via Cloudflare R2 (`/api/images/:key`).
- **Moderation & reporting:** Built-in listing report endpoint (`POST /api/reports`) and admin notification workflow via Telegram chat IDs.
- **Zero-server-maintenance edge stack:** Static SPA assets, REST APIs, SQL database, and object storage deployed as a single Cloudflare Worker.

---

## Architecture

| Layer | Technology | Repository Location |
| :--- | :--- | :--- |
| Frontend SPA | React 19, Vite, Tailwind CSS v4, Motion, Lucide Icons | `src/` |
| Edge Router & Assets | Cloudflare Workers (Static Assets binding + `/api/*` first routing) | `worker/index.js`, `wrangler.toml` |
| API Handlers | Modular JS handlers (`majors`, `listings`, `reports`, `images`, Telegram webhook) | `functions/api/` |
| Database | Cloudflare D1 (SQLite) — `majors`, `listings`, `reports`, `bot_sessions` | `db/schema.sql` |
| Object Storage | Cloudflare R2 (`IMAGES` bucket for book covers) | `functions/api/images/[key].js` |
| Unit Tests | Node.js built-in test runner (`node:test` + `node:assert/strict`) | `functions/_lib/backend.test.ts`, `src/**/*.test.ts` |

### API Endpoints

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/majors` | Retrieve the list of seeded academic departments |
| `GET` | `/api/listings` | Query active textbook sale and request listings |
| `POST` | `/api/reports` | Submit a moderation report for a listing |
| `GET` | `/api/images/:key` | Stream cover images stored in Cloudflare R2 |
| `POST` | `/api/telegram/webhook` | Handle Telegram bot updates and callback queries |

---

## Local Development

```bash
# Install dependencies
npm install

# Configure environment variables (see .env.example)
cp .env.example .env

# Start local dev server
npm run dev

# Type-check & build production bundle
npm run lint
npm run build
```

For full production deployment to **Cloudflare Workers + D1 + R2 + Telegram Bot**, follow [DEPLOY.md](./DEPLOY.md).

---

## Repository Structure

```text
RamaBook/
├── db/
│   └── schema.sql            # Cloudflare D1 schema + 8 IKIU departments seed
├── functions/
│   ├── _lib/                 # HTTP utilities, Telegram helpers & backend tests
│   └── api/                  # REST & webhook endpoint handlers
├── src/
│   ├── components/           # Cards, modals, filters & layout components (RTL)
│   ├── lib/                  # Frontend API client & types
│   ├── types/                # Domain TypeScript definitions
│   └── utils/                # Formatting & scroll helpers + unit tests
├── worker/
│   └── index.js              # Cloudflare Worker entry point
├── DEPLOY.md                 # Step-by-step Persian Cloudflare deployment guide
└── wrangler.toml             # Cloudflare Workers & D1 configuration
```

---

<div align="center">
<sub>Built by <a href="https://moeinmoradi.ir">Moein Moradi (MoeinEMB)</a> &nbsp;·&nbsp; <a href="https://t.me/ramabookbot">@ramabookbot</a></sub>
</div>
