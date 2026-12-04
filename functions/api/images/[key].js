import { errorResponse, isSafeImageKey } from '../../_lib/http.js';

export async function onRequestGet({ params, env }) {
  if (!env?.IMAGES) {
    return errorResponse('سرویس ذخیره‌سازی تصاویر R2 پیکربندی نشده است.', 500);
  }

  let decodedKey = '';
  try {
    decodedKey = decodeURIComponent(String(params?.key ?? '')).trim();
  } catch {
    return errorResponse('شناسه تصویر معتبر نیست.', 400);
  }

  if (!isSafeImageKey(decodedKey)) {
    return errorResponse('شناسه تصویر معتبر نیست.', 400);
  }

  try {
    const object = await env.IMAGES.get(decodedKey);
    if (!object) {
      return errorResponse('تصویر مورد نظر یافت نشد.', 404);
    }

    const headers = new Headers();
    const contentType = object.httpMetadata?.contentType || 'image/jpeg';
    headers.set('content-type', contentType);
    headers.set('cache-control', 'public, max-age=31536000, immutable');
    headers.set('x-content-type-options', 'nosniff');

    if (object.httpEtag) {
      headers.set('etag', object.httpEtag);
    }

    return new Response(object.body, {
      status: 200,
      headers,
    });
  } catch {
    return errorResponse('بارگذاری تصویر با خطا مواجه شد.', 500);
  }
}
