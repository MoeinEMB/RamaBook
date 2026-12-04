const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

const SAFE_IMAGE_KEY_REGEX = /^[a-zA-Z0-9_-]{8,96}\.(jpg|jpeg|png|webp)$/i;

export function toPersianDigits(input) {
  return String(input).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'x-content-type-options': 'nosniff',
      ...extraHeaders,
    },
  });
}

export function errorResponse(message, status = 400) {
  return jsonResponse({ error: message, message }, status);
}

export function isSafeImageKey(key) {
  return typeof key === 'string' && SAFE_IMAGE_KEY_REGEX.test(key);
}

export function formatPersianRelativeDate(isoDate) {
  if (!isoDate) return 'امروز';

  const normalized = String(isoDate).includes('T')
    ? String(isoDate)
    : `${String(isoDate).replace(' ', 'T')}Z`;
  const parsed = Date.parse(normalized);
  if (Number.isNaN(parsed)) return 'امروز';

  const diffMs = Date.now() - parsed;
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 5) return 'لحظاتی پیش';
  if (diffMinutes < 60) return `${toPersianDigits(diffMinutes)} دقیقه پیش`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${toPersianDigits(diffHours)} ساعت پیش`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'دیروز';
  if (diffDays < 7) return `${toPersianDigits(diffDays)} روز پیش`;

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) return `${toPersianDigits(diffWeeks)} هفته پیش`;

  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(parsed));
  } catch {
    return `${toPersianDigits(diffDays)} روز پیش`;
  }
}

export function pickCoverTone(majorId) {
  const toneMap = {
    futures: 'navy',
    psychology: 'navy',
    sociology: 'olive',
    'political-science': 'slate',
    accounting: 'teal',
    'sport-sciences': 'teal',
    law: 'burgundy',
    'industrial-management': 'terracotta',
  };
  return toneMap[majorId] || 'slate';
}

export function mapListingRow(row) {
  const postedAt = formatPersianRelativeDate(row.created_at);

  if (row.type === 'request') {
    return {
      id: row.id,
      title: row.title,
      major: row.major_name || row.major_id,
      majorId: row.major_id,
      courseOrProfessor: row.course_name || 'درس عمومی دانشکده',
      postedAt,
      notes: row.description || undefined,
    };
  }

  return {
    id: row.id,
    title: row.title,
    author: row.author || 'نامشخص',
    courseName: row.course_name || 'عمومی',
    major: row.major_name || row.major_id,
    majorId: row.major_id,
    condition: row.condition || 'در حد نو',
    price: row.price === null || row.price === undefined ? null : Number(row.price),
    isFreeOrExchange: Boolean(row.is_free_or_exchange) || row.price === null || Number(row.price) <= 0,
    coverImage:
      row.cover_image_key && isSafeImageKey(row.cover_image_key)
        ? `/api/images/${encodeURIComponent(row.cover_image_key)}`
        : null,
    coverTone: pickCoverTone(row.major_id),
    edition: row.edition || undefined,
    publisher: row.publisher || undefined,
    description: row.description || 'تحویل حضوری در دانشکده علوم اجتماعی.',
    postedAt,
  };
}

export function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const encoder = new TextEncoder();
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);
  if (bytesA.length !== bytesB.length) return false;
  let diff = 0;
  for (let i = 0; i < bytesA.length; i += 1) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}
