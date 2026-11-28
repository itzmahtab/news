"use server";

import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { can } from "@/lib/auth/roles";
import { AuthError, assertCan, getSessionUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { readingMinutes, slugify } from "@/lib/format";
import { locales } from "@/lib/i18n/config";
import { renderMarkdown } from "@/lib/markdown";
import { postFromForm } from "@/lib/validation";
import type { ActionState } from "./auth";

export async function savePostAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { t } = await adminT();
  const user = await getSessionUser();
  if (!user || !can(user.role, "post:create")) return { ok: false, message: t.common.denied };

  const parsed = postFromForm(fd);
  if (!parsed.success) {
    return { ok: false, message: `${t.common.error} (${parsed.error.issues.map((i) => i.path.join(".")).join(", ")})` };
  }
  const input = parsed.data;
  const db = await getDB();
  const now = Date.now();

  // Ownership & role checks.
  if (input.id) {
    const existing = await db.prepare("SELECT author_id, status FROM posts WHERE id = ?").bind(input.id).first<{ author_id: number; status: string }>();
    if (!existing) return { ok: false, message: t.common.error };
    const isOwner = existing.author_id === user.id;
    if (!(can(user.role, "post:edit-any") || (isOwner && can(user.role, "post:edit-own")))) return { ok: false, message: t.common.denied };
    if (!can(user.role, "post:publish") && (existing.status === "published" || existing.status === "archived")) {
      return { ok: false, message: t.common.denied };
    }
  }
  if (!can(user.role, "post:publish")) {
    if (input.status === "published" || input.status === "archived") input.status = "review";
    input.featured = false;
  }

  const langs = locales.filter((l) => input[l].title.trim());
  if (!langs.length) return { ok: false, message: t.posts.needOne };

  // Resolve slugs & uniqueness per language.
  for (const l of langs) {
    const tr = input[l];
    tr.slug = slugify(tr.slug || tr.title) || `post-${now.toString(36)}`;
    const clash = await db
      .prepare("SELECT post_id FROM post_translations WHERE locale = ? AND slug = ? AND post_id != ?")
      .bind(l, tr.slug, input.id ?? 0)
      .first();
    if (clash) return { ok: false, message: `${t.posts.slugTaken} (${l}: ${tr.slug})` };
  }

  let publishedAt = input.published_at;
  if (input.status === "published" && !publishedAt) publishedAt = now;

  let postId = input.id;
  if (postId) {
    await db
      .prepare(
        `UPDATE posts SET category_id = ?, status = ?, cover_url = ?, featured = ?, allow_comments = ?, published_at = ?, updated_at = ? WHERE id = ?`,
      )
      .bind(input.category_id, input.status, input.cover_url, input.featured ? 1 : 0, input.allow_comments ? 1 : 0, publishedAt, now, postId)
      .run();
  } else {
    const row = await db
      .prepare(
        `INSERT INTO posts (author_id, category_id, status, cover_url, featured, allow_comments, published_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      )
      .bind(user.id, input.category_id, input.status, input.cover_url, input.featured ? 1 : 0, input.allow_comments ? 1 : 0, publishedAt, now, now)
      .first<{ id: number }>();
    postId = row!.id;
  }

  const stmts = [];
  for (const l of locales) {
    const tr = input[l];
    if (tr.title.trim()) {
      stmts.push(
        db
          .prepare(
            `INSERT INTO post_translations (post_id, locale, slug, title, excerpt, body, seo_title, seo_desc, reading_min)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(post_id, locale) DO UPDATE SET slug = excluded.slug, title = excluded.title, excerpt = excluded.excerpt,
               body = excluded.body, seo_title = excluded.seo_title, seo_desc = excluded.seo_desc, reading_min = excluded.reading_min`,
          )
          .bind(postId, l, tr.slug, tr.title.trim(), tr.excerpt, tr.body, tr.seo_title ?? null, tr.seo_desc ?? null, readingMinutes(tr.body, l)),
      );
    } else {
      stmts.push(db.prepare("DELETE FROM post_translations WHERE post_id = ? AND locale = ?").bind(postId, l));
    }
  }
  if (input.featured) stmts.push(db.prepare("UPDATE posts SET featured = 0 WHERE id != ?").bind(postId));

  // Tags
  stmts.push(db.prepare("DELETE FROM post_tags WHERE post_id = ?").bind(postId));
  for (const tag of input.tags) {
    stmts.push(db.prepare("INSERT INTO tags (slug, name) VALUES (?, ?) ON CONFLICT(slug) DO NOTHING").bind(tag, tag));
    stmts.push(db.prepare("INSERT OR IGNORE INTO post_tags (post_id, tag_id) SELECT ?, id FROM tags WHERE slug = ?").bind(postId, tag));
  }
  await db.batch(stmts);

  await audit(user, input.id ? "post.update" : "post.create", "post", postId, { status: input.status, langs });
  redirect(`/admin/posts/${postId}?saved=1`);
}

export async function deletePostAction(fd: FormData): Promise<void> {
  let user;
  try {
    user = await assertCan("post:delete");
  } catch (e) {
    if (e instanceof AuthError) redirect("/admin?denied=1");
    throw e;
  }
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id) || id <= 0) redirect("/admin/posts");
  const db = await getDB();
  await db.prepare("DELETE FROM posts WHERE id = ?").bind(id).run();
  await audit(user, "post.delete", "post", id);
  redirect("/admin/posts?deleted=1");
}

export async function previewAction(markdown: string): Promise<string> {
  const user = await getSessionUser();
  if (!user) return "";
  return renderMarkdown(String(markdown).slice(0, 200_000));
}
