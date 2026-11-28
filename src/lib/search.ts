import "server-only";
import { getDB } from "./cf";
import type { PostCard } from "./data/public";
import type { Locale } from "./i18n/config";
import { MARK_CLOSE, MARK_OPEN, buildMatch, highlightTerms, likePattern, parseQuery, snippetToHtml, type ParsedQuery } from "./search-query";
import { hydrateCovers } from "./unsplash";

export type SearchSort = "relevance" | "newest" | "oldest";

export interface SearchHit extends PostCard {
  titleHtml: string;
  snippetHtml: string;
}

export interface SearchResult {
  parsed: ParsedQuery;
  hits: SearchHit[];
  total: number;
  facets: { slug: string; name: string; color: string; n: number }[];
  tookMs: number;
}

interface Filters {
  category?: string;
  tag?: string;
  sort?: SearchSort;
  limit: number;
  offset: number;
}

/**
 * Ranked full-text search over one language edition.
 * - FTS5 trigram index (bm25, title weighted ×10, excerpt ×4, body ×1)
 * - short words (<3 chars) fall back to LIKE
 * - "phrases" and -exclusions
 * - category / tag filters, sort, pagination, per-category facet counts
 */
export async function searchPosts(locale: Locale, raw: string, f: Filters): Promise<SearchResult> {
  const started = Date.now();
  const parsed = parseQuery(raw);
  const empty: SearchResult = { parsed, hits: [], total: 0, facets: [], tookMs: 0 };
  if (!parsed.fts.length && !parsed.short.length) return empty;

  const db = await getDB();
  const match = buildMatch(parsed);
  const binds: unknown[] = [locale, Date.now()];
  const where: string[] = ["p.status = 'published'", "p.published_at <= ?2"];
  let from = `FROM post_translations t
    JOIN posts p ON p.id = t.post_id
    JOIN users u ON u.id = p.author_id
    LEFT JOIN categories c ON c.id = p.category_id`;

  if (match) {
    binds.push(match);
    from = `FROM post_search
      JOIN post_translations t ON t.id = post_search.rowid
      JOIN posts p ON p.id = t.post_id
      JOIN users u ON u.id = p.author_id
      LEFT JOIN categories c ON c.id = p.category_id`;
    where.push(`post_search MATCH ?${binds.length}`);
  }
  where.push("t.locale = ?1");
  for (const term of parsed.short) {
    binds.push(likePattern(term));
    const i = binds.length;
    where.push(`(t.title LIKE ?${i} ESCAPE '\\' OR t.excerpt LIKE ?${i} ESCAPE '\\' OR t.body LIKE ?${i} ESCAPE '\\')`);
  }
  if (!match) {
    for (const ex of parsed.exclude) {
      binds.push(likePattern(ex));
      const i = binds.length;
      where.push(`NOT (t.title LIKE ?${i} ESCAPE '\\' OR t.body LIKE ?${i} ESCAPE '\\')`);
    }
  }
  if (f.tag) {
    binds.push(f.tag);
    where.push(`EXISTS (SELECT 1 FROM post_tags pt JOIN tags tg ON tg.id = pt.tag_id WHERE pt.post_id = p.id AND tg.slug = ?${binds.length})`);
  }
  const baseWhere = where.join(" AND ");
  const facetBinds = [...binds];

  const whereWithCat = [...where];
  if (f.category) {
    binds.push(f.category);
    whereWithCat.push(`c.slug = ?${binds.length}`);
  }
  const whereSql = whereWithCat.join(" AND ");

  const sort = f.sort ?? (match ? "relevance" : "newest");
  const order =
    sort === "relevance" && match
      ? "bm25(post_search, 10.0, 4.0, 1.0) ASC, p.published_at DESC"
      : sort === "oldest"
        ? "p.published_at ASC"
        : "p.published_at DESC";

  const name = locale === "bn" ? "name_bn" : "name_en";
  const snippetCol = match
    ? `snippet(post_search, 2, '${MARK_OPEN}', '${MARK_CLOSE}', ' … ', 40) AS snip, highlight(post_search, 0, '${MARK_OPEN}', '${MARK_CLOSE}') AS hl_title`
    : `substr(t.excerpt, 1, 220) AS snip, NULL AS hl_title`;

  const pageBinds = [...binds, f.limit, f.offset];
  const [rows, count, facets] = await db.batch([
    db
      .prepare(
        `SELECT p.id, t.slug, t.title, t.excerpt, p.cover_url, p.published_at, t.reading_min, p.featured,
           c.slug AS category_slug, c.${name} AS category_name, c.color AS category_color, u.name AS author_name,
           ${snippetCol}
         ${from} WHERE ${whereSql} ORDER BY ${order} LIMIT ?${pageBinds.length - 1} OFFSET ?${pageBinds.length}`,
      )
      .bind(...pageBinds),
    db.prepare(`SELECT COUNT(*) AS n ${from} WHERE ${whereSql}`).bind(...binds),
    db
      .prepare(
        `SELECT c.slug, c.${name} AS name, c.color, COUNT(*) AS n ${from}
         WHERE ${baseWhere} AND c.id IS NOT NULL GROUP BY c.id ORDER BY n DESC, c.sort_order`,
      )
      .bind(...facetBinds),
  ]);

  type Row = PostCard & { snip: string | null; hl_title: string | null };
  const terms = [...parsed.fts, ...parsed.short];
  const hits = (rows.results as Row[]).map(({ snip, hl_title, ...card }) => ({
    ...card,
    titleHtml: hl_title ? snippetToHtml(hl_title) : highlightTerms(card.title, terms),
    snippetHtml: match ? snippetToHtml(snip) : highlightTerms(snip ?? "", terms),
  }));

  return {
    parsed,
    hits: await hydrateCovers(hits),
    total: (count.results[0] as { n: number }).n,
    facets: facets.results as SearchResult["facets"],
    tookMs: Date.now() - started,
  };
}

/** Lightweight title suggestions for the live search box. */
export async function suggest(locale: Locale, raw: string, limit = 6) {
  const parsed = parseQuery(raw);
  const db = await getDB();
  const match = buildMatch(parsed);
  if (match) {
    const { results } = await db
      .prepare(
        `SELECT t.slug, t.title, highlight(post_search, 0, '${MARK_OPEN}', '${MARK_CLOSE}') AS hl
         FROM post_search JOIN post_translations t ON t.id = post_search.rowid JOIN posts p ON p.id = t.post_id
         WHERE post_search MATCH ?1 AND t.locale = ?2 AND p.status = 'published' AND p.published_at <= ?3
         ORDER BY bm25(post_search, 10.0, 4.0, 1.0) LIMIT ?4`,
      )
      .bind(match, locale, Date.now(), limit)
      .all<{ slug: string; title: string; hl: string }>();
    return results.map((r) => ({ slug: r.slug, title: r.title, html: snippetToHtml(r.hl) }));
  }
  if (!parsed.short.length) return [];
  const { results } = await db
    .prepare(
      `SELECT t.slug, t.title FROM post_translations t JOIN posts p ON p.id = t.post_id
       WHERE t.locale = ?1 AND t.title LIKE ?2 ESCAPE '\\' AND p.status = 'published' AND p.published_at <= ?3
       ORDER BY p.published_at DESC LIMIT ?4`,
    )
    .bind(locale, likePattern(parsed.short[0]), Date.now(), limit)
    .all<{ slug: string; title: string }>();
  return results.map((r) => ({ slug: r.slug, title: r.title, html: highlightTerms(r.title, parsed.short) }));
}
