-- RamaBook Cloudflare D1 Schema (SQLite)
-- دانشکده علوم اجتماعی دانشگاه بین‌المللی امام خمینی (ره) — انجمن علمی مدیریت

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS majors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('sale', 'request')),
  title TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  course_name TEXT NOT NULL DEFAULT '',
  major_id TEXT NOT NULL,
  condition TEXT NOT NULL DEFAULT 'در حد نو',
  price INTEGER,
  is_free_or_exchange INTEGER NOT NULL DEFAULT 0,
  cover_image_key TEXT,
  edition TEXT,
  publisher TEXT,
  description TEXT NOT NULL DEFAULT '',
  telegram_user_id TEXT NOT NULL,
  telegram_username TEXT,
  telegram_display_name TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'removed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (major_id) REFERENCES majors(id)
);

CREATE INDEX IF NOT EXISTS idx_listings_type_status_created
  ON listings (type, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_listings_major_status
  ON listings (major_id, status);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (listing_id) REFERENCES listings(id)
);

CREATE INDEX IF NOT EXISTS idx_reports_listing_id
  ON reports (listing_id);

CREATE TABLE IF NOT EXISTS bot_sessions (
  chat_id TEXT PRIMARY KEY,
  step TEXT NOT NULL,
  draft_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Seed the 8 official departments of Faculty of Social Sciences (IKIU)
INSERT OR IGNORE INTO majors (id, name, sort_order) VALUES
  ('futures', 'آینده‌پژوهی', 1),
  ('psychology', 'روانشناسی', 2),
  ('sociology', 'جامعه‌شناسی', 3),
  ('political-science', 'علوم سیاسی', 4),
  ('accounting', 'حسابداری', 5),
  ('sport-sciences', 'علوم ورزشی', 6),
  ('law', 'حقوق', 7),
  ('industrial-management', 'مدیریت صنعتی', 8);
