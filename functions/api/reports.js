import { errorResponse, jsonResponse } from '../_lib/http.js';
import { notifyAdminsOfReport } from '../_lib/telegram.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!env?.DB) {
    return errorResponse('پیکربندی پایگاه داده D1 در سرور کامل نیست.', 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse('ساختار درخواست ارسالی معتبر نیست.', 400);
  }

  const listingId = String(body?.listingId ?? '').trim();
  const reason = String(body?.reason ?? '').trim();

  if (!listingId || listingId.length > 80) {
    return errorResponse('شناسه آگهی معتبر نیست.', 400);
  }
  if (!reason || reason.length > 300) {
    return errorResponse('لطفاً دلیل معتبر گزارش را وارد کنید.', 400);
  }

  try {
    const listing = await env.DB.prepare(
      `SELECT l.id, l.title, l.major_id, m.name AS major_name
       FROM listings l
       LEFT JOIN majors m ON m.id = l.major_id
       WHERE l.id = ? AND l.status = 'active'
       LIMIT 1`
    )
      .bind(listingId)
      .first();

    if (!listing) {
      return errorResponse('آگهی مورد نظر یافت نشد یا پیش‌تر حذف شده است.', 404);
    }

    const reportId = crypto.randomUUID();
    const reportedAt = new Date().toISOString();

    await env.DB.prepare(
      'INSERT INTO reports (id, listing_id, reason, status, created_at) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(reportId, listingId, reason, 'open', reportedAt)
      .run();

    const notifyPromise = notifyAdminsOfReport(env, {
      reportId,
      listing,
      reason,
    });

    if (typeof context.waitUntil === 'function') {
      context.waitUntil(notifyPromise);
    } else {
      await notifyPromise;
    }

    return jsonResponse(
      {
        ok: true,
        id: reportId,
        listingId,
        reason,
        reportedAt,
      },
      201
    );
  } catch {
    return errorResponse('ثبت گزارش با خطا مواجه شد. لطفاً دوباره تلاش کنید.', 500);
  }
}
