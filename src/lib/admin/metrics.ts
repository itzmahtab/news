import "server-only";
import { getDB, getEnv } from "../cf";

const DAY = 24 * 60 * 60 * 1000;

/** Day buckets in Asia/Dhaka (UTC+6, no DST). */
const TZ_OFFSET = 6 * 60 * 60 * 1000;

export function dayKey(ms: number) {
  return new Date(ms + TZ_OFFSET).toISOString().slice(0, 10);
}

export async function dailyViews(days: number) {
  const db = await getDB();
  const since = Date.now() - days * DAY;
  const { results } = await db
    .prepare(
      `SELECT date((created_at + ${TZ_OFFSET}) / 1000, 'unixepoch') AS day, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors
       FROM page_views WHERE created_at >= ? GROUP BY day ORDER BY day`,
    )
    .bind(since)
    .all<{ day: string; views: number; visitors: number }>();
  const byDay = new Map(results.map((r) => [r.day, r]));
  const out: { key: string; label: string; views: number; visitors: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const key = dayKey(Date.now() - i * DAY);
    const r = byDay.get(key);
    out.push({ key, label: key.slice(5).replace("-", "/"), views: r?.views ?? 0, visitors: r?.visitors ?? 0 });
  }
  return out;
}

export async function overview() {
  const db = await getDB();
  const now = Date.now();
  const row = await db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM page_views WHERE created_at >= ?1) AS views7,
        (SELECT COUNT(DISTINCT visitor_hash) FROM page_views WHERE created_at >= ?1) AS visitors7,
        (SELECT COUNT(*) FROM posts WHERE status = 'published') AS published,
        (SELECT COUNT(*) FROM posts WHERE status IN ('draft','review')) AS drafts,
        (SELECT COUNT(*) FROM comments WHERE status = 'pending') AS pending,
        (SELECT COUNT(*) FROM subscribers WHERE status = 'active') AS subscribers,
        (SELECT COUNT(*) FROM error_logs WHERE created_at >= ?2) AS errors24`,
    )
    .bind(now - 7 * DAY, now - DAY)
    .first<{ views7: number; visitors7: number; published: number; drafts: number; pending: number; subscribers: number; errors24: number }>();
  return row!;
}

async function top(sql: string, days = 30, limit = 8) {
  const db = await getDB();
  const { results } = await db.prepare(sql).bind(Date.now() - days * DAY, limit).all<{ k: string | null; n: number; title?: string }>();
  return results;
}

export async function breakdowns() {
  const [pages, referrers, countries, devices, langs] = await Promise.all([
    top(
      `SELECT v.path AS k, COUNT(*) AS n, (SELECT title FROM post_translations t WHERE t.post_id = v.post_id AND t.locale = v.locale) AS title
       FROM page_views v WHERE v.created_at >= ?1 GROUP BY v.path ORDER BY n DESC LIMIT ?2`,
    ),
    top(`SELECT referrer AS k, COUNT(*) AS n FROM page_views WHERE created_at >= ?1 GROUP BY referrer ORDER BY n DESC LIMIT ?2`),
    top(`SELECT country AS k, COUNT(*) AS n FROM page_views WHERE created_at >= ?1 GROUP BY country ORDER BY n DESC LIMIT ?2`),
    top(`SELECT device AS k, COUNT(*) AS n FROM page_views WHERE created_at >= ?1 GROUP BY device ORDER BY n DESC LIMIT ?2`),
    top(`SELECT locale AS k, COUNT(*) AS n FROM page_views WHERE created_at >= ?1 GROUP BY locale ORDER BY n DESC LIMIT ?2`),
  ]);
  return { pages, referrers, countries, devices, langs };
}

export async function healthChecks() {
  const env = await getEnv();
  const out = { database: { ok: false, ms: 0 }, storage: { ok: false, ms: 0 } };
  let t = Date.now();
  try {
    await env.DB.prepare("SELECT 1").first();
    out.database = { ok: true, ms: Date.now() - t };
  } catch {}
  t = Date.now();
  try {
    await env.MEDIA.list({ limit: 1 });
    out.storage = { ok: true, ms: Date.now() - t };
  } catch {}
  return out;
}

export const TRACKED_TABLES = [
  "posts", "post_translations", "comments", "subscribers", "users", "sessions", "media", "page_views", "error_logs", "audit_logs", "rate_limits",
] as const;

export async function tableSizes() {
  const db = await getDB();
  const res = await db.batch(TRACKED_TABLES.map((t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`)));
  return TRACKED_TABLES.map((t, i) => ({ table: t, rows: (res[i].results[0] as { n: number }).n }));
}

export async function postViews(postId: number, days = 30) {
  const db = await getDB();
  const r = await db
    .prepare("SELECT COUNT(*) AS n FROM page_views WHERE post_id = ? AND created_at >= ?")
    .bind(postId, Date.now() - days * DAY)
    .first<{ n: number }>();
  return r?.n ?? 0;
}
