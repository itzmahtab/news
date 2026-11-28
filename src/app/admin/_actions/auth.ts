"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/auth/crypto";
import { createSession, destroySession, getSessionUser } from "@/lib/auth/session";
import { getDB, getEnv } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";
import { clearRateLimit, rateLimit } from "@/lib/rate-limit";
import { ipHash } from "@/lib/request";
import { timingSafeEqual } from "@/lib/auth/crypto";

export type ActionState = { ok: boolean; message: string; fields?: Record<string, string> } | null;

const LOCK_AFTER = 5;
const LOCK_MS = 15 * 60 * 1000;

const loginSchema = z.object({ email: z.email().max(254), password: z.string().min(1).max(200) });

export async function loginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { t } = await adminT();
  const parsed = loginSchema.safeParse({ email: String(fd.get("email") ?? "").trim().toLowerCase(), password: fd.get("password") });
  if (!parsed.success) return { ok: false, message: t.login.invalid };

  const ip = await ipHash();
  if (!(await rateLimit(`login:${ip}`, 10, LOCK_MS))) {
    await audit(null, "login.rate_limited", "user", undefined, { email: parsed.data.email });
    return { ok: false, message: t.login.locked };
  }

  const db = await getDB();
  const user = await db
    .prepare("SELECT id, email, password_hash, disabled, failed_attempts, locked_until FROM users WHERE email = ?")
    .bind(parsed.data.email)
    .first<{ id: number; email: string; password_hash: string; disabled: number; failed_attempts: number; locked_until: number | null }>();

  const now = Date.now();
  if (user?.locked_until && user.locked_until > now) {
    await verifyPassword(parsed.data.password, DUMMY_HASH);
    return { ok: false, message: t.login.locked };
  }
  // Always run the KDF, even for unknown users, to avoid a timing oracle.
  const valid = await verifyPassword(parsed.data.password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !valid || user.disabled) {
    if (user) {
      const attempts = user.failed_attempts + 1;
      await db
        .prepare("UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?")
        .bind(attempts >= LOCK_AFTER ? 0 : attempts, attempts >= LOCK_AFTER ? now + LOCK_MS : null, user.id)
        .run();
    }
    await audit(user ? { id: user.id, email: user.email } : null, "login.failed", "user", user?.id, user ? undefined : { email: parsed.data.email });
    return { ok: false, message: t.login.invalid };
  }

  await db.prepare("UPDATE users SET failed_attempts = 0, locked_until = NULL, last_login_at = ? WHERE id = ?").bind(now, user.id).run();
  await clearRateLimit(`login:${ip}`);
  await createSession(user.id);
  await audit({ id: user.id, email: user.email }, "login.success", "user", user.id);
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  const user = await getSessionUser();
  await destroySession();
  if (user) await audit(user, "logout", "user", user.id);
  redirect("/admin/login");
}

const setupSchema = z.object({
  token: z.string().min(1).max(200),
  name: z.string().trim().min(2).max(80),
  email: z.email().max(254),
  password: z.string().min(10).max(200),
});

export async function setupAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { t } = await adminT();
  const env = await getEnv();
  const db = await getDB();
  const existing = await db.prepare("SELECT COUNT(*) AS n FROM users WHERE disabled = 0 AND role = 'admin'").first<{ n: number }>();
  if ((existing?.n ?? 0) > 0) return { ok: false, message: t.setup.done };

  if (!(await rateLimit(`setup:${await ipHash()}`, 5, LOCK_MS))) return { ok: false, message: t.login.locked };
  const parsed = setupSchema.safeParse({
    token: fd.get("token"),
    name: fd.get("name"),
    email: String(fd.get("email") ?? "").trim().toLowerCase(),
    password: fd.get("password"),
  });
  if (!parsed.success) return { ok: false, message: t.common.error };
  const enc = new TextEncoder();
  if (!env.SETUP_TOKEN || !timingSafeEqual(enc.encode(parsed.data.token), enc.encode(env.SETUP_TOKEN))) {
    await audit(null, "setup.bad_token");
    return { ok: false, message: t.common.denied };
  }
  const res = await db
    .prepare("INSERT INTO users (email, name, password_hash, role, created_at) VALUES (?, ?, ?, 'admin', ?) RETURNING id")
    .bind(parsed.data.email, parsed.data.name, await hashPassword(parsed.data.password), Date.now())
    .first<{ id: number }>();
  await audit({ id: res!.id, email: parsed.data.email }, "setup.admin_created", "user", res!.id);
  await createSession(res!.id);
  redirect("/admin");
}

export async function setAdminLocale(fd: FormData): Promise<void> {
  const l = fd.get("locale");
  if (isLocale(l)) (await cookies()).set(LOCALE_COOKIE, l, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const back = String(fd.get("back") ?? "/admin");
  redirect(back.startsWith("/admin") ? back : "/admin");
}
