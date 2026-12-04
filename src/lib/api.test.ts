import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildListingsUrl,
  getListings,
  getMajors,
  normalizeMajors,
  reportListing,
} from './api.js';

function createJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

test('buildListingsUrl constructs relative /api/listings URL with type, major, and q params', () => {
  assert.equal(buildListingsUrl({}), '/api/listings');
  assert.equal(
    buildListingsUrl({ type: 'sale', majorId: 'all', search: '   ' }),
    '/api/listings?type=sale'
  );
  assert.equal(
    buildListingsUrl({ type: 'sale', majorId: 'accounting', search: 'حسابداری' }),
    '/api/listings?type=sale&major=accounting&q=%D8%AD%D8%B3%D8%A7%D8%A8%D8%AF%D8%A7%D8%B1%DB%8C'
  );
});

test('normalizeMajors supports both string arrays and object arrays', () => {
  assert.deepEqual(normalizeMajors(['حقوق', 'روانشناسی']), [
    { id: 'حقوق', name: 'حقوق' },
    { id: 'روانشناسی', name: 'روانشناسی' },
  ]);
  assert.deepEqual(
    normalizeMajors([{ id: 'law', name: 'حقوق' }, { id: 'psych', name: 'روانشناسی' }]),
    [
      { id: 'law', name: 'حقوق' },
      { id: 'psych', name: 'روانشناسی' },
    ]
  );
});

test('getMajors fetches GET /api/majors and returns normalized majors', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = '';

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    capturedUrl = String(input);
    return createJsonResponse([{ id: 'ind', name: 'مدیریت صنعتی' }]);
  }) as typeof fetch;

  try {
    const majors = await getMajors();
    assert.equal(capturedUrl, '/api/majors');
    assert.deepEqual(majors, [{ id: 'ind', name: 'مدیریت صنعتی' }]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('getListings fetches GET /api/listings with query parameters and handles empty array', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = '';

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    capturedUrl = String(input);
    return createJsonResponse([]);
  }) as typeof fetch;

  try {
    const items = await getListings({ type: 'request', majorId: 'law', search: 'مدنی' });
    assert.equal(
      capturedUrl,
      '/api/listings?type=request&major=law&q=%D9%85%D8%AF%D9%86%DB%8C'
    );
    assert.deepEqual(items, []);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('reportListing sends POST /api/reports with { listingId, reason } and validates inputs', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedInit = init;
    return createJsonResponse({ ok: true, listingId: '42', reason: 'فروخته شده' });
  }) as typeof fetch;

  try {
    await assert.rejects(() => reportListing('', 'reason'), /شناسه آگهی/);
    await assert.rejects(() => reportListing('42', ''), /دلیل گزارش/);

    const result = await reportListing('42', 'فروخته شده');
    assert.equal(capturedUrl, '/api/reports');
    assert.equal(capturedInit?.method, 'POST');
    assert.deepEqual(JSON.parse(String(capturedInit?.body)), {
      listingId: '42',
      reason: 'فروخته شده',
    });
    assert.equal(result.ok, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('API client throws readable Persian errors on HTTP 500 or non-JSON responses', async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async () =>
    new Response('<html>Not Found</html>', {
      status: 404,
      headers: { 'content-type': 'text/html' },
    })) as typeof fetch;

  try {
    await assert.rejects(() => getMajors(), /سرور پیدا نشد/);
  } finally {
    globalThis.fetch = originalFetch;
  }

  globalThis.fetch = (async () => createJsonResponse({}, 500)) as typeof fetch;
  try {
    await assert.rejects(() => getListings({ type: 'sale' }), /خطای داخلی سرور/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
