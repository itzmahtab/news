import "server-only";
import { getDB, getEnv } from "./cf";

/**
 * Unsplash API integration.
 *
 *   Markdown body:  ![Alt text](unsplash:research-paper-desk)
 *   Cover image:    unsplash:research-paper-desk
 *
 * The keywords (hyphen-separated) are searched once through the Unsplash API,
 * and the chosen photo is pinned in D1 so it never changes afterwards. Every
 * photo is hotlinked from images.unsplash.com and credited to its
 * photographer, as the Unsplash API guidelines require.
 *
 * The access key comes from the UNSPLASH_ACCESS_KEY Worker secret, or from
 * the admin Settings page. With no key, images fall back to a placeholder.
 */

export interface UnsplashPhoto {
  id: string;
  url: string; // hotlink URL (images.unsplash.com), sized for the web
  thumb: string;
  alt: string;
  color: string | null;
  author: string;
  authorUrl: string;
  photoUrl: string;
}

const UTM = "utm_source=kali_o_kagoj&utm_medium=referral";
const PREFIX = "unsplash:";
const RETRY_FAILED_MS = 24 * 60 * 60 * 1000;

export function isUnsplashRef(v: string | null | undefined): v is string {
  return !!v && v.startsWith(PREFIX);
}

/** "unsplash:research-paper-desk" → "research paper desk" */
export function unsplashQuery(ref: string): string {
  let q = ref.slice(PREFIX.length);
  try {
    q = decodeURIComponent(q);
  } catch {}
  return q.replace(/[-_+]+/g, " ").trim().toLowerCase().slice(0, 100);
}

export async function unsplashKey(): Promise<string | null> {
  const env = (await getEnv()) as unknown as { UNSPLASH_ACCESS_KEY?: string };
  if (env.UNSPLASH_ACCESS_KEY) return env.UNSPLASH_ACCESS_KEY;
  const db = await getDB();
  const row = await db.prepare("SELECT value FROM settings WHERE key = 'unsplash_access_key'").first<{ value: string }>();
  return row?.value || null;
}

interface ApiPhoto {
  id: string;
  alt_description: string | null;
  description: string | null;
  color: string | null;
  urls: { raw: string; regular: string; small: string };
  links: { html: string; download_location: string };
  user: { name: string; links: { html: string } };
}

function toPhoto(p: ApiPhoto): UnsplashPhoto {
  const sep = p.urls.raw.includes("?") ? "&" : "?";
  return {
    id: p.id,
    url: `${p.urls.raw}${sep}w=1600&q=80&fm=jpg&fit=max`,
    thumb: p.urls.small,
    alt: p.alt_description || p.description || "",
    color: p.color,
    author: p.user.name,
    authorUrl: `${p.user.links.html}?${UTM}`,
    photoUrl: `${p.links.html}?${UTM}`,
  };
}

async function api(path: string, key: string): Promise<Response> {
  return fetch(`https://api.unsplash.com${path}`, {
    headers: { Authorization: `Client-ID ${key}`, "Accept-Version": "v1" },
  });
}

/** Free-text search, used by the admin Media picker (not cached). */
export async function searchUnsplash(query: string, perPage = 12): Promise<UnsplashPhoto[] | null> {
  const key = await unsplashKey();
  if (!key) return null;
  const res = await api(
    `/search/photos?query=${encodeURIComponent(query)}&per_page=${perPage}&orientation=landscape&content_filter=high`,
    key,
  );
  if (!res.ok) return [];
  const json = (await res.json()) as { results: ApiPhoto[] };
  return json.results.map(toPhoto);
}

/** Resolve many unsplash: refs at once (D1 cache first, then the API). */
export async function resolveUnsplash(refs: string[]): Promise<Map<string, UnsplashPhoto | null>> {
  const queries = [...new Set(refs.filter(isUnsplashRef).map(unsplashQuery).filter(Boolean))];
  const out = new Map<string, UnsplashPhoto | null>();
  if (!queries.length) return out;

  const db = await getDB();
  const placeholders = queries.map(() => "?").join(",");
  const { results } = await db
    .prepare(`SELECT query, data, fetched_at FROM unsplash_cache WHERE query IN (${placeholders})`)
    .bind(...queries)
    .all<{ query: string; data: string | null; fetched_at: number }>();
  const cached = new Map(results.map((r) => [r.query, r]));

  const now = Date.now();
  const missing: string[] = [];
  for (const q of queries) {
    const row = cached.get(q);
    if (row?.data) out.set(q, JSON.parse(row.data) as UnsplashPhoto);
    else if (row && now - row.fetched_at < RETRY_FAILED_MS) out.set(q, null);
    else missing.push(q);
  }
  if (!missing.length) return out;

  const key = await unsplashKey();
  if (!key) {
    for (const q of missing) out.set(q, null);
    return out;
  }

  // Sequential and capped per request: friendly to the 50 req/hour demo tier.
  for (const q of missing.slice(0, 12)) {
    let photo: UnsplashPhoto | null = null;
    try {
      const res = await api(`/search/photos?query=${encodeURIComponent(q)}&per_page=1&orientation=landscape&content_filter=high`, key);
      if (res.ok) {
        const json = (await res.json()) as { results: ApiPhoto[] };
        const hit = json.results[0];
        if (hit) {
          photo = toPhoto(hit);
          // Unsplash guideline: register a "download" when a photo is chosen for use.
          await api(new URL(hit.links.download_location).pathname + new URL(hit.links.download_location).search, key).catch(() => null);
        }
      } else if (res.status === 403 || res.status === 429) {
        out.set(q, null);
        continue; // rate limited: don't pin a negative result
      }
    } catch {
      photo = null;
    }
    out.set(q, photo);
    await db
      .prepare("INSERT INTO unsplash_cache (query, data, fetched_at) VALUES (?, ?, ?) ON CONFLICT(query) DO UPDATE SET data = excluded.data, fetched_at = excluded.fetched_at")
      .bind(q, photo ? JSON.stringify(photo) : null, now)
      .run();
  }
  for (const q of missing.slice(12)) out.set(q, null);
  return out;
}

export function lookup(map: Map<string, UnsplashPhoto | null>, ref: string | null | undefined): UnsplashPhoto | null {
  if (!isUnsplashRef(ref)) return null;
  return map.get(unsplashQuery(ref)) ?? null;
}

/** Collect every unsplash: image ref in a Markdown body. */
export function unsplashRefsInMarkdown(md: string): string[] {
  return [...md.matchAll(/!\[[^\]]*\]\((unsplash:[^)\s]+)\)/g)].map((m) => m[1]);
}

/** Replace unsplash: covers on a list of posts with real URLs (null when unresolved). */
export async function hydrateCovers<T extends { cover_url: string | null }>(items: T[]): Promise<(T & { cover_credit?: UnsplashPhoto | null })[]> {
  const refs = items.map((i) => i.cover_url).filter(isUnsplashRef);
  if (!refs.length) return items;
  const map = await resolveUnsplash(refs);
  return items.map((i) => {
    if (!isUnsplashRef(i.cover_url)) return i;
    const photo = lookup(map, i.cover_url);
    return { ...i, cover_url: photo?.url ?? null, cover_credit: photo };
  });
}

/** Fetch one photo by id, pin it in the cache and return its `unsplash:` ref. */
export async function pinUnsplashPhoto(id: string): Promise<string | null> {
  const key = await unsplashKey();
  if (!key) return null;
  const res = await api(`/photos/${encodeURIComponent(id)}`, key);
  if (!res.ok) return null;
  const hit = (await res.json()) as ApiPhoto;
  const photo = toPhoto(hit);
  const ref = `unsplash:pick-${id}`;
  await api(new URL(hit.links.download_location).pathname + new URL(hit.links.download_location).search, key).catch(() => null);
  const db = await getDB();
  await db
    .prepare("INSERT INTO unsplash_cache (query, data, fetched_at) VALUES (?, ?, ?) ON CONFLICT(query) DO UPDATE SET data = excluded.data, fetched_at = excluded.fetched_at")
    .bind(unsplashQuery(ref), JSON.stringify(photo), Date.now())
    .run();
  return ref;
}

export const unsplashUtm = UTM;
