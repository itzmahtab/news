import "server-only";
import { cache } from "react";
import { getDB } from "../cf";
import type { Locale } from "../i18n/config";
import { hydrateCovers, type UnsplashPhoto } from "../unsplash";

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
  /** Present when the cover came from the Unsplash API (credit shown on the post page). */
  cover_credit?: UnsplashPhoto | null;
}

export type SortKey = "newest" | "oldest" | "popular" | "az";
export const SORT_KEYS: SortKey[] = ["newest", "oldest", "popular", "az"];
export function parseSort(v: unknown, fallback: SortKey = "newest"): SortKey {
  return typeof v === "string" && (SORT_KEYS as string[]).includes(v) ? (v as SortKey) : fallback;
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
  // Secrets (e.g. the Unsplash access key) are never loaded into page props.
  const { results } = await db
    .prepare("SELECT key, value FROM settings WHERE key NOT LIKE '%_key' AND key NOT LIKE '%secret%'")
    .all<{ key: string; value: string }>();
  return Object.fromEntries(results.map((r) => [r.key, r.value]));
});

export const getCategories = cache(async (): Promise<Category[]> => {
  const db = await getDB();
  const { results } = await db.prepare("SELECT * FROM categories ORDER BY sort_order, id").all<Category>();
  return results;
});

const ORDER: Record<SortKey, string> = {
  newest: "p.published_at DESC",
  oldest: "p.published_at ASC",
  popular: "views DESC, p.published_at DESC",
  az: "t.title COLLATE NOCASE ASC",
};

export async function listPosts(
  locale: Locale,
  opts: {
    limit: number;
    offset?: number;
    categoryId?: number;
    tagSlug?: string;
    excludeId?: number;
    year?: number;
    sort?: SortKey;
  },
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
  if (opts.year) {
    binds.push(Date.UTC(opts.year, 0, 1), Date.UTC(opts.year + 1, 0, 1));
    where.push(`p.published_at >= ?${binds.length - 1} AND p.published_at < ?${binds.length}`);
  }
  if (opts.excludeId) {
    binds.push(opts.excludeId);
    where.push(`p.id != ?${binds.length}`);
  }
  const whereSql = where.join(" AND ");
  const sort = opts.sort ?? "newest";
  const views = sort === "popular" ? `, (SELECT COUNT(*) FROM page_views v WHERE v.post_id = p.id) AS views` : "";
  binds.push(opts.limit, opts.offset ?? 0);
  const [rows, count] = await db.batch([
    db
      .prepare(
        `SELECT ${cardColumns(locale)}${views} ${cardFrom}${joinTag} WHERE ${whereSql}
         ORDER BY ${ORDER[sort]} LIMIT ?${binds.length - 1} OFFSET ?${binds.length}`,
      )
      .bind(...binds),
    db.prepare(`SELECT COUNT(*) AS n ${cardFrom}${joinTag} WHERE ${whereSql}`).bind(...binds.slice(0, -2)),
  ]);
  return {
    items: await hydrateCovers(rows.results as unknown as PostCard[]),
    total: (count.results[0] as { n: number } | undefined)?.n ?? 0,
  };
}

/** Years that have published posts in this language (for the archive filter). */
export async function postYears(locale: Locale): Promise<{ year: number; n: number }[]> {
  const db = await getDB();
  const { results } = await db
    .prepare(
      `SELECT CAST(strftime('%Y', p.published_at / 1000, 'unixepoch') AS INTEGER) AS year, COUNT(*) AS n
       FROM posts p JOIN post_translations t ON t.post_id = p.id AND t.locale = ?1
       WHERE ${isLive} GROUP BY year ORDER BY year DESC`,
    )
    .bind(locale, Date.now())
    .all<{ year: number; n: number }>();
  return results;
}

/** Live post counts per category for this language. */
export async function categoryCounts(locale: Locale): Promise<Map<number, number>> {
  const db = await getDB();
  const { results } = await db
    .prepare(
      `SELECT p.category_id AS id, COUNT(*) AS n FROM posts p JOIN post_translations t ON t.post_id = p.id AND t.locale = ?1
       WHERE ${isLive} AND p.category_id IS NOT NULL GROUP BY p.category_id`,
    )
    .bind(locale, Date.now())
    .all<{ id: number; n: number }>();
  return new Map(results.map((r) => [r.id, r.n]));
}

/** Most used tags in this language. */
export async function popularTags(locale: Locale, limit = 24): Promise<{ slug: string; name: string; n: number }[]> {
  const db = await getDB();
  const { results } = await db
    .prepare(
      `SELECT tg.slug, tg.name, COUNT(*) AS n FROM tags tg
       JOIN post_tags pt ON pt.tag_id = tg.id
       JOIN posts p ON p.id = pt.post_id
       JOIN post_translations t ON t.post_id = p.id AND t.locale = ?1
       WHERE ${isLive} GROUP BY tg.id ORDER BY n DESC, tg.name LIMIT ?3`,
    )
    .bind(locale, Date.now(), limit)
    .all<{ slug: string; name: string; n: number }>();
  return results;
}

export async function getFeatured(locale: Locale): Promise<PostCard | null> {
  const db = await getDB();
  const row = await db
    .prepare(`SELECT ${cardColumns(locale)} ${cardFrom} WHERE ${isLive} ORDER BY p.featured DESC, p.published_at DESC LIMIT 1`)
    .bind(locale, Date.now())
    .first<PostCard>();
  return row ? (await hydrateCovers([row]))[0] : null;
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
  const [withCover] = await hydrateCovers([post]);
  return {
    ...withCover,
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
