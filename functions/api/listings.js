import { errorResponse, jsonResponse, mapListingRow } from '../_lib/http.js';

const VALID_TYPES = new Set(['sale', 'request']);

export async function onRequestGet({ request, env }) {
  if (!env?.DB) {
    return errorResponse('پیکربندی پایگاه داده D1 در سرور کامل نیست.', 500);
  }

  const url = new URL(request.url);
  const typeParam = (url.searchParams.get('type') || '').trim();
  const majorParam = (url.searchParams.get('major') || '').trim();
  const queryParam = (url.searchParams.get('q') || '').trim().slice(0, 120);

  if (typeParam && !VALID_TYPES.has(typeParam)) {
    return errorResponse('نوع آگهی نامعتبر است.', 400);
  }

  const conditions = ["l.status = 'active'"];
  const bindings = [];

  if (typeParam) {
    conditions.push('l.type = ?');
    bindings.push(typeParam);
  }

  if (majorParam && majorParam !== 'all') {
    conditions.push('(l.major_id = ? OR m.name = ?)');
    bindings.push(majorParam, majorParam);
  }

  if (queryParam) {
    const normalizedQuery = queryParam
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/[\u200c\u200f]/g, ' ');
    const likePattern = `%${normalizedQuery}%`;
    conditions.push(
      "(replace(l.title, char(8204), ' ') LIKE ? OR replace(l.author, char(8204), ' ') LIKE ? OR replace(l.course_name, char(8204), ' ') LIKE ? OR replace(m.name, char(8204), ' ') LIKE ?)"
    );
    bindings.push(likePattern, likePattern, likePattern, likePattern);
  }

  const sql = `
    SELECT
      l.id,
      l.type,
      l.title,
      l.author,
      l.course_name,
      l.major_id,
      m.name AS major_name,
      l.condition,
      l.price,
      l.is_free_or_exchange,
      l.cover_image_key,
      l.edition,
      l.publisher,
      l.description,
      l.created_at
    FROM listings l
    LEFT JOIN majors m ON m.id = l.major_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY l.created_at DESC
    LIMIT 100
  `;

  try {
    const stmt = env.DB.prepare(sql);
    const bound = bindings.length > 0 ? stmt.bind(...bindings) : stmt;
    const { results } = await bound.all();
    const mapped = (results ?? []).map(mapListingRow);

    return jsonResponse(mapped, 200, {
      'cache-control': 'no-store',
    });
  } catch {
    return errorResponse('دریافت فهرست کتاب‌ها از پایگاه داده با خطا مواجه شد.', 500);
  }
}
