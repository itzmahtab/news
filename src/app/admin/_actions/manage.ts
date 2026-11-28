"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { hashPassword, randomToken, verifyPassword } from "@/lib/auth/crypto";
import { isRole } from "@/lib/auth/roles";
import { AuthError, assertCan, createSession, getSessionUser, type SessionUser } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/roles";
import { getDB, getEnv } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { slugify } from "@/lib/format";
import { passwordSchema } from "@/lib/validation";
import type { ActionState } from "./auth";

/** Permission gate for form actions that redirect: never trust the UI to hide buttons. */
async function gate(permission: Permission): Promise<SessionUser> {
  try {
    return await assertCan(permission);
  } catch (e) {
    if (e instanceof AuthError) redirect("/admin?denied=1");
    throw e;
  }
}

function backTo(fd: FormData, fallback: string, flag = "saved=1") {
  const b = String(fd.get("back") ?? "");
  const base = b.startsWith("/admin") && !b.startsWith("//") ? b.split("?")[0] : fallback;
  redirect(`${base}?${flag}`);
}

const intId = z.coerce.number().int().positive();

/* ---- Categories --------------------------------------------------- */

const categorySchema = z.object({
  id: intId.optional(),
  slug: z.string().trim().max(60),
  name_en: z.string().trim().min(1).max(60),
  name_bn: z.string().trim().min(1).max(60),
  desc_en: z.string().trim().max(300),
  desc_bn: z.string().trim().max(300),
  color: z.enum(["pink", "blue", "yellow", "mint"]),
  sort_order: z.coerce.number().int().min(0).max(999),
});

export async function saveCategoryAction(fd: FormData) {
  const user = await gate("category:manage");
  const p = categorySchema.safeParse({
    id: fd.get("id") || undefined,
    slug: fd.get("slug") ?? "",
    name_en: fd.get("name_en"),
    name_bn: fd.get("name_bn"),
    desc_en: fd.get("desc_en") ?? "",
    desc_bn: fd.get("desc_bn") ?? "",
    color: fd.get("color"),
    sort_order: fd.get("sort_order") || 0,
  });
  if (!p.success) redirect("/admin/categories?error=1");
  const d = p.data;
  const slug = slugify(d.slug || d.name_en);
  if (!slug) redirect("/admin/categories?error=1");
  const db = await getDB();
  try {
    if (d.id) {
      await db
        .prepare("UPDATE categories SET slug=?, name_en=?, name_bn=?, desc_en=?, desc_bn=?, color=?, sort_order=? WHERE id=?")
        .bind(slug, d.name_en, d.name_bn, d.desc_en || null, d.desc_bn || null, d.color, d.sort_order, d.id)
        .run();
    } else {
      await db
        .prepare("INSERT INTO categories (slug, name_en, name_bn, desc_en, desc_bn, color, sort_order, created_at) VALUES (?,?,?,?,?,?,?,?)")
        .bind(slug, d.name_en, d.name_bn, d.desc_en || null, d.desc_bn || null, d.color, d.sort_order, Date.now())
        .run();
    }
  } catch {
    redirect("/admin/categories?error=1"); // most likely a duplicate slug
  }
  await audit(user, d.id ? "category.update" : "category.create", "category", d.id ?? slug);
  redirect("/admin/categories?saved=1");
}

export async function deleteCategoryAction(fd: FormData) {
  const user = await gate("category:manage");
  const id = intId.parse(fd.get("id"));
  await (await getDB()).prepare("DELETE FROM categories WHERE id = ?").bind(id).run();
  await audit(user, "category.delete", "category", id);
  redirect("/admin/categories?saved=1");
}

/* ---- Comments ----------------------------------------------------- */

export async function moderateCommentAction(fd: FormData) {
  const user = await gate("comment:moderate");
  const op = String(fd.get("op"));
  const ids = fd.getAll("id").map((v) => intId.safeParse(v)).filter((r) => r.success).map((r) => r.data).slice(0, 100);
  if (ids.length) {
    const db = await getDB();
    const placeholders = ids.map(() => "?").join(",");
    if (op === "delete") {
      await db.prepare(`DELETE FROM comments WHERE id IN (${placeholders})`).bind(...ids).run();
    } else if (op === "approved" || op === "spam" || op === "pending") {
      await db.prepare(`UPDATE comments SET status = ? WHERE id IN (${placeholders})`).bind(op, ...ids).run();
    }
    await audit(user, `comment.${op}`, "comment", ids.join(","));
  }
  backTo(fd, "/admin/comments");
}

/* ---- Subscribers -------------------------------------------------- */

export async function deleteSubscriberAction(fd: FormData) {
  const user = await gate("subscriber:view");
  const id = intId.parse(fd.get("id"));
  await (await getDB()).prepare("DELETE FROM subscribers WHERE id = ?").bind(id).run();
  await audit(user, "subscriber.delete", "subscriber", id);
  redirect("/admin/subscribers?saved=1");
}

/* ---- Media -------------------------------------------------------- */

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
const MAX_BYTES = 5 * 1024 * 1024;

function sniff(bytes: Uint8Array): string | null {
  const b = (i: number) => bytes[i];
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "image/jpeg";
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return "image/png";
  if (b(0) === 0x47 && b(1) === 0x49 && b(2) === 0x46) return "image/gif";
  const ascii = (s: number, e: number) => String.fromCharCode(...bytes.slice(s, e));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && /avi[fs]/.test(ascii(8, 12))) return "image/avif";
  return null;
}

export async function uploadMediaAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { t } = await adminT();
  let user;
  try {
    user = await assertCan("media:upload");
  } catch {
    return { ok: false, message: t.common.denied };
  }
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: t.common.error };
  if (file.size > MAX_BYTES) return { ok: false, message: t.media.tooBig };
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Trust magic bytes, not the client-supplied MIME type. SVG is rejected (script vector).
  const type = sniff(bytes);
  if (!type || !IMAGE_TYPES[type]) return { ok: false, message: t.media.badType };
  const alt = String(fd.get("alt") ?? "").trim().slice(0, 200);
  const d = new Date();
  const key = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${randomToken(9).toLowerCase().replace(/[^a-z0-9]/g, "x")}.${IMAGE_TYPES[type]}`;
  const env = await getEnv();
  await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: type } });
  await env.DB.prepare("INSERT INTO media (key, filename, content_type, size, alt, uploaded_by, created_at) VALUES (?,?,?,?,?,?,?)")
    .bind(key, file.name.slice(0, 200), type, file.size, alt || null, user.id, Date.now())
    .run();
  await audit(user, "media.upload", "media", key, { size: file.size });
  return { ok: true, message: `/media/${key}` };
}

export async function deleteMediaAction(fd: FormData) {
  const user = await gate("media:delete");
  const id = intId.parse(fd.get("id"));
  const env = await getEnv();
  const row = await env.DB.prepare("SELECT key FROM media WHERE id = ?").bind(id).first<{ key: string }>();
  if (row) {
    await env.MEDIA.delete(row.key);
    await env.DB.prepare("DELETE FROM media WHERE id = ?").bind(id).run();
    await audit(user, "media.delete", "media", row.key);
  }
  redirect("/admin/media?saved=1");
}

/* ---- Users -------------------------------------------------------- */

const newUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(254),
  role: z.enum(["admin", "editor", "author"]),
  password: passwordSchema,
});

export async function createUserAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { t } = await adminT();
  let user;
  try {
    user = await assertCan("user:manage");
  } catch {
    return { ok: false, message: t.common.denied };
  }
  const p = newUserSchema.safeParse({
    name: fd.get("name"),
    email: String(fd.get("email") ?? "").trim().toLowerCase(),
    role: fd.get("role"),
    password: fd.get("password"),
  });
  if (!p.success) return { ok: false, message: t.common.error };
  const db = await getDB();
  try {
    const row = await db
      .prepare("INSERT INTO users (email, name, password_hash, role, created_at) VALUES (?,?,?,?,?) RETURNING id")
      .bind(p.data.email, p.data.name, await hashPassword(p.data.password), p.data.role, Date.now())
      .first<{ id: number }>();
    await audit(user, "user.create", "user", row!.id, { role: p.data.role });
  } catch {
    return { ok: false, message: t.common.error };
  }
  redirect("/admin/users?saved=1");
}

export async function updateUserAction(fd: FormData) {
  const user = await gate("user:manage");
  const id = intId.parse(fd.get("id"));
  const op = String(fd.get("op"));
  const db = await getDB();
  if (id === user.id && op !== "revoke") redirect("/admin/users?self=1");
  if (op === "role") {
    const role = fd.get("role");
    if (!isRole(role)) redirect("/admin/users?error=1");
    await db.prepare("UPDATE users SET role = ? WHERE id = ?").bind(role, id).run();
    await audit(user, "user.role", "user", id, { role });
  } else if (op === "disable" || op === "enable") {
    await db.batch([
      db.prepare("UPDATE users SET disabled = ? WHERE id = ?").bind(op === "disable" ? 1 : 0, id),
      ...(op === "disable" ? [db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id)] : []),
    ]);
    await audit(user, `user.${op}`, "user", id);
  } else if (op === "revoke") {
    await db.prepare("DELETE FROM sessions WHERE user_id = ? AND id != ?").bind(id, user.sessionId).run();
    await audit(user, "user.revoke_sessions", "user", id);
  }
  redirect("/admin/users?saved=1");
}

/* ---- Settings ----------------------------------------------------- */

const settingsSchema = z.object({
  site_title_en: z.string().trim().min(1).max(80),
  site_title_bn: z.string().trim().min(1).max(80),
  tagline_en: z.string().trim().max(200),
  tagline_bn: z.string().trim().max(200),
  about_en: z.string().trim().max(4000),
  about_bn: z.string().trim().max(4000),
  comments_moderation: z.enum(["on", "off"]),
  posts_per_page: z.coerce.number().int().min(3).max(30),
});

export async function saveSettingsAction(fd: FormData) {
  const user = await gate("settings:manage");
  const p = settingsSchema.safeParse({
    site_title_en: fd.get("site_title_en"),
    site_title_bn: fd.get("site_title_bn"),
    tagline_en: fd.get("tagline_en") ?? "",
    tagline_bn: fd.get("tagline_bn") ?? "",
    about_en: fd.get("about_en") ?? "",
    about_bn: fd.get("about_bn") ?? "",
    comments_moderation: fd.get("comments_moderation") === "on" ? "on" : "off",
    posts_per_page: fd.get("posts_per_page"),
  });
  if (!p.success) redirect("/admin/settings?error=1");
  const db = await getDB();
  const unsplashKey = String(fd.get("unsplash_access_key") ?? "").trim();
  const clearUnsplash = fd.get("unsplash_clear") === "on";
  await db.batch([
    ...(clearUnsplash
      ? [db.prepare("DELETE FROM settings WHERE key = 'unsplash_access_key'")]
      : /^[A-Za-z0-9_-]{20,100}$/.test(unsplashKey)
        ? [db.prepare("INSERT INTO settings (key, value) VALUES ('unsplash_access_key', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(unsplashKey)]
        : []),
    ...Object.entries(p.data).map(([k, v]) =>
      db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(k, String(v)),
    ),
  ]);
  await audit(user, "settings.update", "settings", undefined, { unsplash: clearUnsplash ? "cleared" : unsplashKey ? "updated" : "unchanged" });
  redirect("/admin/settings?saved=1");
}

/* ---- Account ------------------------------------------------------ */

export async function changePasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { t } = await adminT();
  const user = await getSessionUser();
  if (!user) return { ok: false, message: t.common.denied };
  const current = String(fd.get("current") ?? "");
  const next = passwordSchema.safeParse(fd.get("next"));
  if (!next.success) return { ok: false, message: t.users.passwordHint };
  if (next.data !== fd.get("confirm")) return { ok: false, message: t.account.mismatch };
  const db = await getDB();
  const row = await db.prepare("SELECT password_hash FROM users WHERE id = ?").bind(user.id).first<{ password_hash: string }>();
  if (!row || !(await verifyPassword(current, row.password_hash))) {
    await audit(user, "password.change_failed", "user", user.id);
    return { ok: false, message: t.account.wrong };
  }
  await db.batch([
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(await hashPassword(next.data), user.id),
    db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id),
  ]);
  await createSession(user.id); // rotate this session too
  await audit(user, "password.change", "user", user.id);
  return { ok: true, message: t.account.changed };
}

/* ---- Monitoring --------------------------------------------------- */

export async function purgeMonitoringAction() {
  const user = await gate("monitor:view");
  const db = await getDB();
  const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  await db.batch([
    db.prepare("DELETE FROM page_views WHERE created_at < ?").bind(cutoff),
    db.prepare("DELETE FROM error_logs WHERE created_at < ?").bind(cutoff),
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    db.prepare("DELETE FROM rate_limits WHERE reset_at < ?").bind(now),
  ]);
  await audit(user, "monitoring.purge");
  redirect("/admin/monitoring?purged=1");
}

export async function clearErrorsAction() {
  const user = await gate("monitor:view");
  await (await getDB()).prepare("DELETE FROM error_logs").run();
  await audit(user, "monitoring.clear_errors");
  redirect("/admin/monitoring?purged=1");
}

/* ---- Unsplash picker --------------------------------------------- */

/** Pin a specific Unsplash photo so `unsplash:pick-<id>` always shows it. */
export async function pinUnsplashAction(fd: FormData) {
  const user = await gate("media:upload");
  const id = String(fd.get("id") ?? "");
  const back = String(fd.get("back") ?? "/admin/media");
  if (!/^[A-Za-z0-9_-]{5,40}$/.test(id)) redirect("/admin/media?error=1");
  const { pinUnsplashPhoto } = await import("@/lib/unsplash");
  const ref = await pinUnsplashPhoto(id);
  await audit(user, "unsplash.pin", "media", id);
  const base = back.startsWith("/admin/media") ? back.split("#")[0] : "/admin/media";
  redirect(`${base}${base.includes("?") ? "&" : "?"}picked=${encodeURIComponent(ref ?? "")}`);
}
