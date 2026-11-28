import "server-only";
import { cache } from "react";
import { getDB } from "../cf";
import type { Locale } from "../i18n/config";

export type InkColor = "pink" | "blue" | "yellow" | "mint";

export interface Category {
  id: number;
  slug: string;
  name_en: string;
  name_bn: string;
  desc_en: string | null;
  desc_bn: string | null;
  color: InkColor;
  sort_order: number;
}

export interface PostCard {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  cover_url: string | null;
  published_at: number;
  reading_min: number;
  featured: number;
  category_slug: string | null;
  category_name: string | null;
  category_color: InkColor | null;
  author_name: string;
}

export interface PostFull extends PostCard {
  body: string;
  seo_title: string | null;
  seo_desc: string | null;
  updated_at: number;
  allow_comments: number;
  category_id: number | null;
  tags: { slug: string; name: string }[];
  alternates: { locale: Locale; slug: string }[];
}

export function categoryName(c: Pick<Category, "name_en" | "name_bn">, locale: Locale) {
  return locale === "bn" ? c.name_bn : c.name_en;
}

const cardColumns = (locale: Locale) => `
  p.id, t.slug, t.title, t.excerpt, p.cover_url, p.published_at, t.reading_min, p.featured,
  c.slug AS category_slug, c.${locale === "bn" ? "name_bn" : "name_en"} AS category_name, c.color AS category_color,
  u.name AS author_name`;

const cardFrom = `
  FROM posts p
  JOIN post_translations t ON t.post_id = p.id AND t.locale = ?1
  JOIN users u ON u.id = p.author_id
  LEFT JOIN categories c ON c.id = p.category_id`;

// Scheduled posts: status=published with a future published_at stay hidden until then.
const isLive = `p.status = 'published' AND p.published_at <= ?2`;

export const getSettings = cache(async (): Promise<Record<string, string>> => {
  const db = await getDB();
  const { results } = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  return Object.fromEntries(results.map((r) => [r.key, r.value]));
});

export const getCategories = cache(async (): Promise<Category[]> => {
  const db = await getDB();
  const { results } = await db.prepare("SELECT * FROM categories ORDER BY sort_order, id").all<Category>();
  return results;
});

export async function listPosts(
  locale: Locale,
  opts: { limit: number; offset?: number; categoryId?: number; tagSlug?: string; q?: string; excludeId?: number },
): Promise<{ items: PostCard[]; total: number }> {
  const db = await getDB();
  const where: string[] = [isLive];
  const binds: unknown[] = [locale, Date.now()];
  let joinTag = "";
  if (opts.categoryId) {
    binds.push(opts.categoryId);
    where.push(`p.category_id = ?${binds.length}`);
  }
  if (opts.tagSlug) {
    binds.push(opts.tagSlug);
    joinTag = ` JOIN post_tags pt ON pt.post_id = p.id JOIN tags tg ON tg.id = pt.tag_id AND tg.slug = ?${binds.length}`;
  }
  if (opts.q) {
    const like = `%${opts.q.replace(/[%_\\]/g, (m) => "\\" + m)}%`;
    binds.push(like);
    const i = binds.length;
    where.push(`(t.title LIKE ?${i} ESCAPE '\\' OR t.excerpt LIKE ?${i} ESCAPE '\\' OR t.body LIKE ?${i} ESCAPE '\\')`);
  }
  if (opts.excludeId) {
    binds.push(opts.excludeId);
    where.push(`p.id != ?${binds.length}`);
  }
  const whereSql = where.join(" AND ");
  binds.push(opts.limit, opts.offset ?? 0);
  const [rows, count] = await db.batch([
    db
      .prepare(
        `SELECT ${cardColumns(locale)} ${cardFrom}${joinTag} WHERE ${whereSql}
         ORDER BY p.published_at DESC LIMIT ?${binds.length - 1} OFFSET ?${binds.length}`,
      )
      .bind(...binds),
    db.prepare(`SELECT COUNT(*) AS n ${cardFrom}${joinTag} WHERE ${whereSql}`).bind(...binds.slice(0, -2)),
  ]);
  return {
    items: rows.results as unknown as PostCard[],
    total: (count.results[0] as { n: number } | undefined)?.n ?? 0,
  };
}

export async function getFeatured(locale: Locale): Promise<PostCard | null> {
  const db = await getDB();
  return db
    .prepare(`SELECT ${cardColumns(locale)} ${cardFrom} WHERE ${isLive} ORDER BY p.featured DESC, p.published_at DESC LIMIT 1`)
    .bind(locale, Date.now())
    .first<PostCard>();
}

export const getPostBySlug = cache(async (locale: Locale, slug: string): Promise<PostFull | null> => {
  const db = await getDB();
  const post = await db
    .prepare(
      `SELECT ${cardColumns(locale)}, t.body, t.seo_title, t.seo_desc, p.updated_at, p.allow_comments, p.category_id
       ${cardFrom} WHERE ${isLive} AND t.slug = ?3`,
    )
    .bind(locale, Date.now(), slug)
    .first<Omit<PostFull, "tags" | "alternates">>();
  if (!post) return null;
  const [tags, alts] = await db.batch([
    db.prepare("SELECT tg.slug, tg.name FROM post_tags pt JOIN tags tg ON tg.id = pt.tag_id WHERE pt.post_id = ? ORDER BY tg.name").bind(post.id),
    db.prepare("SELECT locale, slug FROM post_translations WHERE post_id = ?").bind(post.id),
  ]);
  return {
    ...post,
    tags: tags.results as { slug: string; name: string }[],
    alternates: alts.results as { locale: Locale; slug: string }[],
  };
});

export async function getApprovedComments(postId: number) {
  const db = await getDB();
  const { results } = await db
    .prepare("SELECT id, name, body, created_at FROM comments WHERE post_id = ? AND status = 'approved' ORDER BY created_at ASC LIMIT 200")
    .bind(postId)
    .all<{ id: number; name: string; body: string; created_at: number }>();
  return results;
}

export async function getTag(slug: string) {
  const db = await getDB();
  return db.prepare("SELECT id, slug, name FROM tags WHERE slug = ?").bind(slug).first<{ id: number; slug: string; name: string }>();
}

export async function sitemapEntries() {
  const db = await getDB();
  const { results } = await db
    .prepare(
      `SELECT t.post_id, t.locale, t.slug, p.updated_at,
         1 + (length(t.body) - length(replace(t.body, '<!-- pagebreak -->', ''))) / 18 AS pages
       FROM posts p JOIN post_translations t ON t.post_id = p.id
       WHERE p.status = 'published' AND p.published_at <= ? ORDER BY p.published_at DESC LIMIT 5000`,
    )
    .bind(Date.now())
    .all<{ post_id: number; locale: Locale; slug: string; updated_at: number; pages: number }>();
  return results;
}
