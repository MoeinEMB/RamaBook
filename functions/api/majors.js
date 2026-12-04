import { errorResponse, jsonResponse } from '../_lib/http.js';

export async function onRequestGet({ env }) {
  if (!env?.DB) {
    return errorResponse('پیکربندی پایگاه داده D1 در سرور کامل نیست.', 500);
  }

  try {
    const { results } = await env.DB.prepare(
      'SELECT id, name FROM majors ORDER BY sort_order ASC, name ASC'
    ).all();

    return jsonResponse(results ?? [], 200, {
      'cache-control': 'public, max-age=300',
    });
  } catch {
    return errorResponse('دریافت فهرست رشته‌ها از پایگاه داده با خطا مواجه شد.', 500);
  }
}
