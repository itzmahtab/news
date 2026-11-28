"use server";

import { z } from "zod";
import { getDB } from "@/lib/cf";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { rateLimit } from "@/lib/rate-limit";
import { ipHash } from "@/lib/request";
import { getSettings } from "@/lib/data/public";

export type FormState = { ok: boolean; message: string } | null;

function localeOf(fd: FormData): Locale {
  const l = fd.get("locale");
  return isLocale(l) ? l : "en";
}

const emailSchema = z.email().max(254);

export async function subscribeAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const locale = localeOf(fd);
  const t = getDictionary(locale).newsletter;
  if (fd.get("website")) return { ok: true, message: t.ok }; // honeypot: pretend success
  const parsed = emailSchema.safeParse(String(fd.get("email") ?? "").trim());
  if (!parsed.success) return { ok: false, message: t.invalid };
  if (!(await rateLimit(`sub:${await ipHash()}`, 5, 60 * 60 * 1000))) return { ok: false, message: t.rateLimited };
  const db = await getDB();
  await db
    .prepare(
      `INSERT INTO subscribers (email, locale, status, created_at) VALUES (?, ?, 'active', ?)
       ON CONFLICT(email) DO UPDATE SET status = 'active', locale = excluded.locale`,
    )
    .bind(parsed.data.toLowerCase(), locale, Date.now())
    .run();
  return { ok: true, message: t.ok };
}

const commentSchema = z.object({
  postId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(60),
  email: z.email().max(254),
  body: z.string().trim().min(3).max(3000),
});

export async function commentAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const locale = localeOf(fd);
  const t = getDictionary(locale).comments;
  if (fd.get("website")) return { ok: true, message: t.pending };
  const parsed = commentSchema.safeParse({
    postId: fd.get("postId"),
    name: fd.get("name"),
    email: String(fd.get("email") ?? "").trim(),
    body: fd.get("body"),
  });
  if (!parsed.success) return { ok: false, message: t.invalid };
  // Reject obvious link spam.
  if ((parsed.data.body.match(/https?:\/\//g) ?? []).length > 2) return { ok: false, message: t.invalid };

  const ip = await ipHash();
  if (!(await rateLimit(`cmt:${ip}`, 5, 10 * 60 * 1000))) return { ok: false, message: t.rateLimited };

  const db = await getDB();
  const post = await db
    .prepare("SELECT allow_comments FROM posts WHERE id = ? AND status = 'published' AND published_at <= ?")
    .bind(parsed.data.postId, Date.now())
    .first<{ allow_comments: number }>();
  if (!post || !post.allow_comments) return { ok: false, message: t.closed };

  const settings = await getSettings();
  const status = settings.comments_moderation === "off" ? "approved" : "pending";
  await db
    .prepare(
      "INSERT INTO comments (post_id, locale, name, email, body, status, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(parsed.data.postId, locale, parsed.data.name, parsed.data.email.toLowerCase(), parsed.data.body, status, ip, Date.now())
    .run();
  return { ok: true, message: t.pending };
}
