/**
 * RamaBook Production API Client (Cloudflare Pages Functions)
 *
 * Relative endpoints:
 *   - GET  /api/majors
 *   - GET  /api/listings?type=...&major=...&q=...
 *   - POST /api/reports   { listingId, reason }
 */

const PERSIAN_STATUS_ERRORS = {
  400: 'درخواست ارسالی معتبر نیست. لطفاً اطلاعات را بررسی کنید.',
  401: 'دسترسی غیرمجاز است.',
  403: 'شما مجوز انجام این عملیات را ندارید.',
  404: 'سرویس مورد نظر در سرور پیدا نشد.',
  429: 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.',
};

function getHttpErrorMessage(status, serverMessage) {
  if (typeof serverMessage === 'string' && serverMessage.trim().length > 0) {
    return serverMessage.trim();
  }
  if (PERSIAN_STATUS_ERRORS[status]) {
    return PERSIAN_STATUS_ERRORS[status];
  }
  if (status >= 500) {
    return 'خطای داخلی سرور رخ داد. لطفاً دقایقی دیگر دوباره تلاش کنید.';
  }
  return 'دریافت اطلاعات از سرور با خطا مواجه شد. لطفاً دوباره تلاش کنید.';
}

async function parseJsonResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.toLowerCase().includes('application/json');

  let payload = null;
  if (isJson) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const serverMessage =
      payload && typeof payload === 'object'
        ? payload.message || payload.error
        : undefined;
    throw new Error(getHttpErrorMessage(response.status, serverMessage));
  }

  if (!isJson || payload === null) {
    throw new Error('پاسخ معتبر از سرور دریافت نشد. لطفاً دوباره تلاش کنید.');
  }

  return payload;
}

async function fetchJson(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    if (error && error.name === 'AbortError') {
      throw error;
    }
    throw new Error('ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.');
  }

  return parseJsonResponse(response);
}

/**
 * Normalize majors payload into `{ id, name }[]`.
 * Accepts either `[{ id, name }]`, `["نام رشته"]`, or `{ majors: [...] }`.
 */
export function normalizeMajors(payload) {
  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.majors)
      ? payload.majors
      : Array.isArray(payload?.data)
        ? payload.data
        : null;

  if (!rawList) {
    throw new Error('فرمت فهرست رشته‌های دریافتی از سرور معتبر نیست.');
  }

  return rawList
    .map((item) => {
      if (typeof item === 'string') {
        const clean = item.trim();
        return clean ? { id: clean, name: clean } : null;
      }
      if (item && typeof item === 'object') {
        const name = String(item.name ?? item.title ?? item.label ?? '').trim();
        const id = String(item.id ?? item.slug ?? name).trim();
        return id && name ? { id, name } : null;
      }
      return null;
    })
    .filter(Boolean);
}

/**
 * Build relative `/api/listings` URL with `type`, `major`, and `q` query params.
 */
export function buildListingsUrl({ type, majorId, search } = {}) {
  const params = new URLSearchParams();

  if (type && String(type).trim()) {
    params.set('type', String(type).trim());
  }
  if (majorId && String(majorId).trim() && majorId !== 'all') {
    params.set('major', String(majorId).trim());
  }
  if (search && String(search).trim()) {
    params.set('q', String(search).trim());
  }

  const queryString = params.toString();
  return queryString ? `/api/listings?${queryString}` : '/api/listings';
}

/**
 * Fetch faculty majors from `GET /api/majors`.
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Array<{ id: string, name: string }>>}
 */
export async function getMajors(options = {}) {
  const payload = await fetchJson('/api/majors', {
    method: 'GET',
    signal: options.signal,
  });
  return normalizeMajors(payload);
}

/**
 * Fetch book listings or book requests from `GET /api/listings`.
 * @param {{ type?: 'sale' | 'request', majorId?: string, search?: string, signal?: AbortSignal }} [params]
 * @returns {Promise<Array>}
 */
export async function getListings({ type, majorId, search, signal } = {}) {
  const url = buildListingsUrl({ type, majorId, search });
  const payload = await fetchJson(url, {
    method: 'GET',
    signal,
  });

  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.listings)) {
    return payload.listings;
  }
  if (Array.isArray(payload?.items)) {
    return payload.items;
  }
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  throw new Error('فرمت فهرست آگهی‌های دریافتی از سرور معتبر نیست.');
}

/**
 * Report an invalid listing via `POST /api/reports`.
 * @param {string} listingId
 * @param {string} reason
 * @returns {Promise<{ ok: boolean, listingId?: string, reason?: string, reportedAt?: string }>}
 */
export async function reportListing(listingId, reason) {
  const cleanId = String(listingId ?? '').trim();
  const cleanReason = String(reason ?? '').trim();

  if (!cleanId) {
    throw new Error('شناسه آگهی معتبر نیست.');
  }
  if (!cleanReason) {
    throw new Error('لطفاً دلیل گزارش را انتخاب کنید.');
  }

  const payload = await fetchJson('/api/reports', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      listingId: cleanId,
      reason: cleanReason,
    }),
  });

  return payload;
}
