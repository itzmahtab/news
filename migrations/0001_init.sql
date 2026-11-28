-- Kali o Kagoj — initial schema (Cloudflare D1 / SQLite)
-- All timestamps are unix epoch milliseconds (INTEGER).

CREATE TABLE users (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  email           TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  name            TEXT    NOT NULL,
  password_hash   TEXT    NOT NULL,
  role            TEXT    NOT NULL DEFAULT 'author' CHECK (role IN ('admin','editor','author')),
  bio_en          TEXT,
  bio_bn          TEXT,
  disabled        INTEGER NOT NULL DEFAULT 0,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until    INTEGER,
  last_login_at   INTEGER,
  created_at      INTEGER NOT NULL
);

-- id = SHA-256(token); the raw token only ever lives in the user's cookie.
CREATE TABLE sessions (
  id          TEXT    PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  INTEGER NOT NULL,
  created_at  INTEGER NOT NULL,
  ip_hash     TEXT,
  user_agent  TEXT
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE categories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  slug       TEXT    NOT NULL UNIQUE,
  name_en    TEXT    NOT NULL,
  name_bn    TEXT    NOT NULL,
  desc_en    TEXT,
  desc_bn    TEXT,
  color      TEXT    NOT NULL DEFAULT 'pink' CHECK (color IN ('pink','blue','yellow','mint')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE posts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  author_id    INTEGER NOT NULL REFERENCES users(id),
  category_id  INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  status       TEXT    NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','archived')),
  cover_url    TEXT,
  featured     INTEGER NOT NULL DEFAULT 0,
  allow_comments INTEGER NOT NULL DEFAULT 1,
  published_at INTEGER,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);
CREATE INDEX idx_posts_status_pub ON posts(status, published_at DESC);
CREATE INDEX idx_posts_category ON posts(category_id);

-- One row per (post, language). A post may exist in one or both languages.
CREATE TABLE post_translations (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id     INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  locale      TEXT    NOT NULL CHECK (locale IN ('en','bn')),
  slug        TEXT    NOT NULL,
  title       TEXT    NOT NULL,
  excerpt     TEXT    NOT NULL DEFAULT '',
  body        TEXT    NOT NULL DEFAULT '',
  seo_title   TEXT,
  seo_desc    TEXT,
  reading_min INTEGER NOT NULL DEFAULT 1,
  UNIQUE (post_id, locale),
  UNIQUE (locale, slug)
);

CREATE TABLE tags (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);
CREATE TABLE post_tags (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tag_id  INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);

CREATE TABLE comments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id    INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  locale     TEXT    NOT NULL,
  name       TEXT    NOT NULL,
  email      TEXT    NOT NULL,
  body       TEXT    NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','spam')),
  ip_hash    TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_comments_post ON comments(post_id, status);
CREATE INDEX idx_comments_status ON comments(status, created_at DESC);

CREATE TABLE subscribers (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  email      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  locale     TEXT    NOT NULL DEFAULT 'en',
  status     TEXT    NOT NULL DEFAULT 'active' CHECK (status IN ('active','unsubscribed')),
  created_at INTEGER NOT NULL
);

CREATE TABLE media (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  key          TEXT    NOT NULL UNIQUE,
  filename     TEXT    NOT NULL,
  content_type TEXT    NOT NULL,
  size         INTEGER NOT NULL,
  alt          TEXT,
  uploaded_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at   INTEGER NOT NULL
);

CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Monitoring ------------------------------------------------------------

-- No raw IPs are stored. visitor_hash = SHA-256(day + ip + ua + HASH_SALT),
-- so a visitor is countable for one day and not trackable across days.
CREATE TABLE page_views (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  path         TEXT    NOT NULL,
  post_id      INTEGER,
  locale       TEXT,
  referrer     TEXT,
  country      TEXT,
  device       TEXT,
  visitor_hash TEXT,
  created_at   INTEGER NOT NULL
);
CREATE INDEX idx_views_created ON page_views(created_at);
CREATE INDEX idx_views_post ON page_views(post_id, created_at);

CREATE TABLE error_logs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  level      TEXT    NOT NULL DEFAULT 'error',
  message    TEXT    NOT NULL,
  digest     TEXT,
  path       TEXT,
  method     TEXT,
  stack      TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_errors_created ON error_logs(created_at);

CREATE TABLE audit_logs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER,
  user_email TEXT,
  action     TEXT    NOT NULL,
  entity     TEXT,
  entity_id  TEXT,
  meta       TEXT,
  ip_hash    TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_audit_created ON audit_logs(created_at);

-- Fixed-window rate limiting (login, comments, newsletter, tracking).
CREATE TABLE rate_limits (
  key      TEXT    PRIMARY KEY,
  count    INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
