import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeImageKey, mapListingRow, timingSafeEqual } from './http.js';
import { onRequestGet as getMajorsHandler } from '../api/majors.js';
import { onRequestGet as getListingsHandler } from '../api/listings.js';
import { onRequestPost as postReportsHandler } from '../api/reports.js';
import { onRequestGet as getImageHandler } from '../api/images/[key].js';
import { onRequestPost as telegramWebhookHandler } from '../api/telegram/webhook.js';

interface RecordedQuery {
  sql: string;
  params: unknown[];
}

function createMockDb(handlers: {
  all?: (sql: string, params: unknown[]) => unknown[];
  first?: (sql: string, params: unknown[]) => unknown;
  run?: (sql: string, params: unknown[]) => { meta: { changes: number } };
}) {
  const queries: RecordedQuery[] = [];

  const db = {
    queries,
    prepare(sql: string) {
      let params: unknown[] = [];
      const stmt = {
        bind(...args: unknown[]) {
          params = args;
          return stmt;
        },
        async all() {
          queries.push({ sql, params });
          return { results: handlers.all ? handlers.all(sql, params) : [] };
        },
        async first() {
          queries.push({ sql, params });
          return handlers.first ? handlers.first(sql, params) : null;
        },
        async run() {
          queries.push({ sql, params });
          return handlers.run ? handlers.run(sql, params) : { meta: { changes: 1 } };
        },
      };
      return stmt;
    },
  };

  return db;
}

test('isSafeImageKey accepts valid flat image keys and rejects traversal or unsafe extensions', () => {
  assert.equal(isSafeImageKey('cover_12345678-abcd.jpg'), true);
  assert.equal(isSafeImageKey('cover_abcdef1234.webp'), true);
  assert.equal(isSafeImageKey('../secret.jpg'), false);
  assert.equal(isSafeImageKey('dir/cover_12345678.jpg'), false);
  assert.equal(isSafeImageKey('cover_12345678.svg'), false);
  assert.equal(isSafeImageKey('cover_12345678.html'), false);
});

test('timingSafeEqual compares secret strings accurately', () => {
  assert.equal(timingSafeEqual('secret-token-123', 'secret-token-123'), true);
  assert.equal(timingSafeEqual('secret-token-123', 'secret-token-124'), false);
  assert.equal(timingSafeEqual('short', 'much-longer-secret'), false);
});

test('mapListingRow formats D1 sale and request rows for frontend contract', () => {
  const sale = mapListingRow({
    id: 'bk1',
    type: 'sale',
    title: 'اصول حسابداری ۱',
    author: 'دکتر اسکندری',
    course_name: 'حسابداری ۱',
    major_id: 'accounting',
    major_name: 'حسابداری',
    condition: 'نو',
    price: 210000,
    is_free_or_exchange: 0,
    cover_image_key: 'cover_12345678.jpg',
    description: 'کاملاً نو',
    created_at: new Date().toISOString(),
  });

  assert.equal(sale.id, 'bk1');
  assert.equal(sale.major, 'حسابداری');
  assert.equal(sale.coverImage, '/api/images/cover_12345678.jpg');
  assert.equal(sale.isFreeOrExchange, false);

  const req = mapListingRow({
    id: 'rq1',
    type: 'request',
    title: 'حقوق مدنی ۱',
    course_name: 'دکتر نادری',
    major_id: 'law',
    major_name: 'حقوق',
    created_at: new Date().toISOString(),
  });

  assert.equal(req.id, 'rq1');
  assert.equal(req.courseOrProfessor, 'دکتر نادری');
  assert.equal(req.major, 'حقوق');
});

test('GET /api/majors returns ordered majors from D1', async () => {
  const db = createMockDb({
    all: () => [
      { id: 'futures', name: 'آینده‌پژوهی' },
      { id: 'law', name: 'حقوق' },
    ],
  });

  const res = await getMajorsHandler({ env: { DB: db } });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.length, 2);
  assert.equal(body[0].name, 'آینده‌پژوهی');
});

test('GET /api/listings uses parameterized bindings and rejects invalid type', async () => {
  const db = createMockDb({
    all: () => [
      {
        id: 'bk2',
        type: 'sale',
        title: 'آینده‌پژوهی',
        author: 'وندل بل',
        course_name: 'مبانی',
        major_id: 'futures',
        major_name: 'آینده‌پژوهی',
        condition: 'در حد نو',
        price: 190000,
        is_free_or_exchange: 0,
        cover_image_key: null,
        description: 'تمیز',
        created_at: new Date().toISOString(),
      },
    ],
  });

  const badRes = await getListingsHandler({
    request: new Request('https://ramabook.pages.dev/api/listings?type=invalid'),
    env: { DB: db },
  });
  assert.equal(badRes.status, 400);

  const okRes = await getListingsHandler({
    request: new Request(
      'https://ramabook.pages.dev/api/listings?type=sale&major=futures&q=%D8%A2%DB%8C%D9%86%D8%AF%D9%87'
    ),
    env: { DB: db },
  });
  assert.equal(okRes.status, 200);
  const items = await okRes.json();
  assert.equal(items.length, 1);
  assert.equal(db.queries[0].params[0], 'sale');
  assert.equal(db.queries[0].params[1], 'futures');
});

test('POST /api/reports validates input, checks active listing, and persists report', async () => {
  const db = createMockDb({
    first: (_sql, params) =>
      params[0] === 'bk1'
        ? { id: 'bk1', title: 'اصول حسابداری ۱', major_id: 'accounting', major_name: 'حسابداری' }
        : null,
  });

  const missingRes = await postReportsHandler({
    request: new Request('https://ramabook.pages.dev/api/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ listingId: 'bk1', reason: '' }),
    }),
    env: { DB: db },
  });
  assert.equal(missingRes.status, 400);

  const notFoundRes = await postReportsHandler({
    request: new Request('https://ramabook.pages.dev/api/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ listingId: 'unknown', reason: 'فروخته شده' }),
    }),
    env: { DB: db },
  });
  assert.equal(notFoundRes.status, 404);

  const okRes = await postReportsHandler({
    request: new Request('https://ramabook.pages.dev/api/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ listingId: 'bk1', reason: 'کتاب فروخته شده است' }),
    }),
    env: { DB: db },
  });
  assert.equal(okRes.status, 201);
  const body = await okRes.json();
  assert.equal(body.ok, true);
  assert.equal(body.listingId, 'bk1');
});

test('GET /api/images/[key] enforces key validation and streams from R2', async () => {
  const mockR2 = {
    async get(key: string) {
      if (key === 'cover_12345678.jpg') {
        return {
          body: new Uint8Array([255, 216, 255]),
          httpMetadata: { contentType: 'image/jpeg' },
          httpEtag: '"etag-1"',
        };
      }
      return null;
    },
  };

  const badRes = await getImageHandler({
    params: { key: '../etc/passwd' },
    env: { IMAGES: mockR2 },
  });
  assert.equal(badRes.status, 400);

  const missingRes = await getImageHandler({
    params: { key: 'cover_99999999.jpg' },
    env: { IMAGES: mockR2 },
  });
  assert.equal(missingRes.status, 404);

  const okRes = await getImageHandler({
    params: { key: 'cover_12345678.jpg' },
    env: { IMAGES: mockR2 },
  });
  assert.equal(okRes.status, 200);
  assert.equal(okRes.headers.get('content-type'), 'image/jpeg');
  assert.equal(okRes.headers.get('x-content-type-options'), 'nosniff');
});

test('POST /api/telegram/webhook enforces secret token and admin authorization', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ ok: true, result: {} }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })) as typeof fetch;

  try {
    const db = createMockDb({});
    const env = {
      DB: db,
      TELEGRAM_BOT_TOKEN: 'test-token',
      TELEGRAM_WEBHOOK_SECRET: 'super-secret-hook',
      TELEGRAM_ADMIN_CHAT_IDS: '1001,1002',
    };

    const unauthRes = await telegramWebhookHandler({
      request: new Request('https://ramabook.pages.dev/api/telegram/webhook', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      }),
      env,
    });
    assert.equal(unauthRes.status, 401);

    // Non-admin attempting admin_remove must NOT mutate DB
    const nonAdminRes = await telegramWebhookHandler({
      request: new Request('https://ramabook.pages.dev/api/telegram/webhook', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': 'super-secret-hook',
        },
        body: JSON.stringify({
          callback_query: {
            id: 'cb1',
            from: { id: 9999 },
            message: { chat: { id: 9999 }, message_id: 10 },
            data: 'admin_remove:bk1:rp1',
          },
        }),
      }),
      env,
    });
    assert.equal(nonAdminRes.status, 200);
    assert.equal(db.queries.length, 0);

    // Authorized admin attempting admin_remove updates listings & reports
    const adminRes = await telegramWebhookHandler({
      request: new Request('https://ramabook.pages.dev/api/telegram/webhook', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': 'super-secret-hook',
        },
        body: JSON.stringify({
          callback_query: {
            id: 'cb2',
            from: { id: 1001 },
            message: { chat: { id: 1001 }, message_id: 11 },
            data: 'admin_remove:bk1:rp1',
          },
        }),
      }),
      env,
    });
    assert.equal(adminRes.status, 200);
    assert.equal(db.queries.length, 2);
    assert.match(db.queries[0].sql, /UPDATE listings SET status = 'removed'/);
    assert.deepEqual(db.queries[0].params, ['bk1']);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('worker/index.js routes API endpoints, enforces methods, and delegates frontend routes to ASSETS', async () => {
  const { default: worker } = await import('../../worker/index.js');
  const db = createMockDb({
    all: () => [{ id: 'law', name: 'حقوق' }],
  });
  let assetsRequestedPath = '';
  const env = {
    DB: db,
    ASSETS: {
      async fetch(req: Request) {
        assetsRequestedPath = new URL(req.url).pathname;
        return new Response('<html>ok</html>', { status: 200 });
      },
    },
  };

  const majorsRes = await worker.fetch(
    new Request('https://ramabook.workers.dev/api/majors'),
    env,
    undefined
  );
  assert.equal(majorsRes.status, 200);
  assert.deepEqual(await majorsRes.json(), [{ id: 'law', name: 'حقوق' }]);

  const methodRes = await worker.fetch(
    new Request('https://ramabook.workers.dev/api/majors', { method: 'POST' }),
    env,
    undefined
  );
  assert.equal(methodRes.status, 405);

  const notFoundApi = await worker.fetch(
    new Request('https://ramabook.workers.dev/api/unknown'),
    env,
    undefined
  );
  assert.equal(notFoundApi.status, 404);

  const pageRes = await worker.fetch(
    new Request('https://ramabook.workers.dev/'),
    env,
    undefined
  );
  assert.equal(pageRes.status, 200);
  assert.equal(assetsRequestedPath, '/');
});
