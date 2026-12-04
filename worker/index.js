import { errorResponse } from '../functions/_lib/http.js';
import { onRequestGet as getMajors } from '../functions/api/majors.js';
import { onRequestGet as getListings } from '../functions/api/listings.js';
import { onRequestPost as postReports } from '../functions/api/reports.js';
import { onRequestGet as getImage } from '../functions/api/images/[key].js';
import { onRequestPost as postTelegramWebhook } from '../functions/api/telegram/webhook.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();
    const waitUntil =
      ctx && typeof ctx.waitUntil === 'function' ? ctx.waitUntil.bind(ctx) : undefined;

    if (pathname === '/api/majors') {
      if (method !== 'GET') {
        return errorResponse('متد درخواست مجاز نیست.', 405);
      }
      return getMajors({ request, env, waitUntil });
    }

    if (pathname === '/api/listings') {
      if (method !== 'GET') {
        return errorResponse('متد درخواست مجاز نیست.', 405);
      }
      return getListings({ request, env, waitUntil });
    }

    if (pathname === '/api/reports') {
      if (method !== 'POST') {
        return errorResponse('متد درخواست مجاز نیست.', 405);
      }
      return postReports({ request, env, waitUntil });
    }

    if (pathname === '/api/telegram/webhook') {
      if (method !== 'POST') {
        return errorResponse('متد درخواست مجاز نیست.', 405);
      }
      return postTelegramWebhook({ request, env, waitUntil });
    }

    if (pathname.startsWith('/api/images/')) {
      if (method !== 'GET') {
        return errorResponse('متد درخواست مجاز نیست.', 405);
      }
      const key = pathname.slice('/api/images/'.length);
      return getImage({ request, env, params: { key }, waitUntil });
    }

    if (pathname.startsWith('/api/')) {
      return errorResponse('مسیر مورد نظر در سرور پیدا نشد.', 404);
    }

    if (env?.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }

    return errorResponse('صفحه مورد نظر یافت نشد.', 404);
  },
};
