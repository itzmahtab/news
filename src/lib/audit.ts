import "server-only";
import { getDB } from "./cf";
import { ipHash } from "./request";

export async function audit(
  user: { id: number; email: string } | null,
  action: string,
  entity?: string,
  entityId?: string | number,
  meta?: Record<string, unknown>,
): Promise<void> {
  try {
    const db = await getDB();
    await db
      .prepare(
        "INSERT INTO audit_logs (user_id, user_email, action, entity, entity_id, meta, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(
        user?.id ?? null,
        user?.email ?? null,
        action,
        entity ?? null,
        entityId != null ? String(entityId) : null,
        meta ? JSON.stringify(meta).slice(0, 2000) : null,
        await ipHash(),
        Date.now(),
      )
      .run();
  } catch (e) {
    console.error("[audit] failed", e);
  }
}

export async function logError(entry: {
  message: string;
  digest?: string;
  path?: string;
  method?: string;
  stack?: string;
  level?: "error" | "warn";
}): Promise<void> {
  try {
    const db = await getDB();
    await db
      .prepare(
        "INSERT INTO error_logs (level, message, digest, path, method, stack, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(
        entry.level ?? "error",
        entry.message.slice(0, 1000),
        entry.digest ?? null,
        entry.path?.slice(0, 300) ?? null,
        entry.method ?? null,
        entry.stack?.slice(0, 4000) ?? null,
        Date.now(),
      )
      .run();
  } catch (e) {
    console.error("[logError] failed", e);
  }
}
