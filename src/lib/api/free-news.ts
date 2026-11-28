/**
 * Keyless news provider: publisher RSS/Atom feeds + Google News RSS +
 * Hacker News (Algolia). No API keys, no accounts, $0.
 *
 * Network + orchestration only; parsing lives in `feed-parse.ts`.
 */
import { env } from "@/lib/env";
import { categories, type VerticalSlug } from "@/lib/config/categories";
import {
  HACKER_NEWS_FRONT_PAGE,
  googleNewsSearchUrl,
  hackerNewsSearchUrl,
  verticalKeywords,
  verticalSources,
} from "@/lib/config/sources";
import {
  dedupeEntries,
  parseFeed,
  parseHackerNews,
  sortByDateDesc,
  type FeedEntry,
} from "@/lib/api/feed-parse";
import type { NewsItem } from "@/lib/types";

export type { NewsItem };

const REQUEST_TIMEOUT_MS = 8000;
const USER_AGENT =
  "Mozilla/5.0 (compatible; SignalNewsReader/1.0; +https://github.com/)";

/** Max stories kept per vertical (pagination happens in memory). */
const POOL_SIZE = 60;
/** Cap per single feed so one prolific publisher can't drown the rest. */
const PER_FEED_CAP = 20;

async function fetchText(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        "user-agent": USER_AGENT,
        accept:
          "application/rss+xml, application/atom+xml, application/xml, text/xml, application/json;q=0.9, */*;q=0.8",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      next: { revalidate: env.REVALIDATE_SECONDS },
    });
    if (!response.ok) {
      console.error(`[news] ${response.status} from ${new URL(url).hostname}`);
      return null;
    }
    return await response.text();
  } catch (error) {
    console.error(
      `[news] request failed for ${new URL(url).hostname}:`,
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

async function fetchFeed(url: string, sourceName = ""): Promise<FeedEntry[]> {
  const xml = await fetchText(url);
  return xml ? parseFeed(xml, sourceName).slice(0, PER_FEED_CAP) : [];
}

async function fetchHackerNews(url: string): Promise<FeedEntry[]> {
  const text = await fetchText(url);
  if (!text) return [];
  try {
    return parseHackerNews(JSON.parse(text));
  } catch {
    return [];
  }
}

function toNewsItem(entry: FeedEntry, slug: VerticalSlug): NewsItem {
  return {
    url: entry.url,
    title: entry.title,
    description: entry.description,
    sourceName: entry.sourceName,
    publishedAt: entry.publishedAt,
    image: entry.image,
    category: slug,
    mediaStackCategory: null,
  };
}

/**
 * Interleave publisher feeds before Google News so that, after sorting by
 * date, image-rich publisher stories win the dedupe tie against Google
 * News' image-less duplicates.
 */
async function fetchVertical(slug: VerticalSlug): Promise<NewsItem[]> {
  const sources = verticalSources[slug];

  const jobs: Promise<FeedEntry[]>[] = [
    ...sources.feeds.map((feed) => fetchFeed(feed.url, feed.name)),
    ...(sources.hackerNews ? [fetchHackerNews(HACKER_NEWS_FRONT_PAGE)] : []),
    fetchFeed(googleNewsSearchUrl(sources.googleNewsQuery)),
  ];

  const results = await Promise.all(jobs);
  const matches = (e: FeedEntry) =>
    (sources.mustMatch ?? []).every((re) => re.test(`${e.title} ${e.description}`));
  const primary = results.slice(0, -1).flat().filter(matches);
  const google = results.at(-1) ?? [];

  const merged = dedupeEntries([
    ...sortByDateDesc(primary.filter((e) => e.image)),
    ...sortByDateDesc(primary.filter((e) => !e.image)),
    ...sortByDateDesc(google),
  ]);

  // Drop anything that looks stale when we have enough fresh stories.
  const cutoff = Date.now() - (sources.maxAgeDays ?? 14) * 24 * 60 * 60 * 1000;
  const fresh = merged.filter(
    (e) => !e.publishedAt || new Date(e.publishedAt).getTime() >= cutoff,
  );
  const pool = fresh.length >= 12 ? fresh : merged;

  return sortByDateDesc(pool)
    .slice(0, POOL_SIZE)
    .map((entry) => toNewsItem(entry, slug));
}

/** Request-level memo so home + trending don't refetch within one render. */
const inflight = new Map<VerticalSlug, { at: number; promise: Promise<NewsItem[]> }>();
const MEMO_MS = 60_000;

function getVertical(slug: VerticalSlug): Promise<NewsItem[]> {
  const hit = inflight.get(slug);
  if (hit && Date.now() - hit.at < MEMO_MS) return hit.promise;
  const promise = fetchVertical(slug).catch((error) => {
    console.error(`[news] vertical ${slug} failed:`, error);
    return [] as NewsItem[];
  });
  inflight.set(slug, { at: Date.now(), promise });
  return promise;
}

export async function fetchSignalNews(): Promise<Record<VerticalSlug, NewsItem[]>> {
  const lists = await Promise.all(categories.map((c) => getVertical(c.slug)));

  // A story can surface in two verticals (e.g. a tech layoff). Keep it once,
  // in whichever vertical lists it first by config order.
  const seen = new Set<string>();
  return Object.fromEntries(
    categories.map((category, index) => [
      category.slug,
      lists[index].filter((item) => {
        if (seen.has(item.url)) return false;
        seen.add(item.url);
        return true;
      }),
    ]),
  ) as Record<VerticalSlug, NewsItem[]>;
}

export async function fetchCategoryNews(
  slug: VerticalSlug,
  page = 1,
  pageSize = 12,
): Promise<{ items: NewsItem[]; total: number }> {
  const all = await getVertical(slug);
  const start = (page - 1) * pageSize;
  return { items: all.slice(start, start + pageSize), total: all.length };
}

export function guessVertical(text: string): VerticalSlug | null {
  const haystack = ` ${text.toLowerCase().replace(/[^a-z0-9&]+/g, " ")} `;
  let best: { slug: VerticalSlug; score: number } | null = null;
  for (const [slug, words] of Object.entries(verticalKeywords) as [
    VerticalSlug,
    string[],
  ][]) {
    const score = words.reduce(
      (sum, word) => sum + (haystack.includes(` ${word} `) ? 1 : 0),
      0,
    );
    if (score > 0 && (!best || score > best.score)) best = { slug, score };
  }
  return best?.slug ?? null;
}

export async function fetchSearchNews(query: string): Promise<NewsItem[]> {
  const [google, hn] = await Promise.all([
    fetchFeed(googleNewsSearchUrl(query)),
    fetchHackerNews(hackerNewsSearchUrl(query)),
  ]);

  return dedupeEntries([...google.slice(0, 30), ...hn])
    .slice(0, 40)
    .map((entry) => {
      const guessed = guessVertical(`${entry.title} ${entry.description}`);
      return {
        ...toNewsItem(entry, guessed ?? "ai-tech"),
        mediaStackCategory: guessed ? null : "general",
      };
    });
}
