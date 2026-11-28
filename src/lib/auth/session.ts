import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDB } from "../cf";
import { ipHash, userAgent } from "../request";
import { randomToken, sha256 } from "./crypto";
import { can, type Permission, type Role } from "./roles";

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RENEW_WHEN_LEFT_MS = 3 * 24 * 60 * 60 * 1000;

// __Host- prefix: Secure, path=/, no Domain — the cookie can't be set by a subdomain.
export const SESSION_COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-kk_session" : "kk_session";

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: Role;
  sessionId: string;
}

export async function createSession(userId: number): Promise<void> {
  const token = randomToken(32);
  const id = await sha256(token);
  const now = Date.now();
  const db = await getDB();
  await db
    .prepare(
      "INSERT INTO sessions (id, user_id, expires_at, created_at, ip_hash, user_agent) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(id, userId, now + SESSION_TTL_MS, now, await ipHash(), await userAgent())
    .run();
  // Opportunistic cleanup of expired sessions.
  await db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now).run();
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDB();
    await db.prepare("DELETE FROM sessions WHERE id = ?").bind(await sha256(token)).run();
  }
  jar.delete(SESSION_COOKIE);
}

/** Validates the session cookie against D1. Cached per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const id = await sha256(token);
  const db = await getDB();
  const row = await db
    .prepare(
      `SELECT s.expires_at, u.id, u.email, u.name, u.role, u.disabled
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
    )
    .bind(id)
    .first<{ expires_at: number; id: number; email: string; name: string; role: Role; disabled: number }>();
  const now = Date.now();
  if (!row || row.expires_at < now || row.disabled) return null;
  if (row.expires_at - now < RENEW_WHEN_LEFT_MS) {
    // Sliding expiry (cookie maxAge is refreshed on next login; DB is the source of truth).
    await db.prepare("UPDATE sessions SET expires_at = ? WHERE id = ?").bind(now + SESSION_TTL_MS, id).run();
  }
  return { id: row.id, email: row.email, name: row.name, role: row.role, sessionId: id };
});

/** For pages: redirect to login when unauthenticated; 403 page when lacking permission. */
export async function requireUser(permission?: Permission): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (permission && !can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

export class AuthError extends Error {}

/** For server actions: throws instead of redirecting. */
export async function assertCan(permission: Permission): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AuthError("Not signed in");
  if (!can(user.role, permission)) throw new AuthError("Forbidden");
  return user;
}
