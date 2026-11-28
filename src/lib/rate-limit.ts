import "server-only";
import { getDB } from "./cf";

/**
 * Fixed-window counter stored in D1. Returns true when the action is allowed.
 * One atomic UPSERT per check; expired windows are reset in the same statement.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const db = await getDB();
  const now = Date.now();
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET
         count    = CASE WHEN rate_limits.reset_at <= ?3 THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= ?3 THEN ?2 ELSE rate_limits.reset_at END
       RETURNING count`,
    )
    .bind(key, now + windowMs, now)
    .first<{ count: number }>();
  return (row?.count ?? 1) <= limit;
}

export async function clearRateLimit(key: string): Promise<void> {
  const db = await getDB();
  await db.prepare("DELETE FROM rate_limits WHERE key = ?").bind(key).run();
}
