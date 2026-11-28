/**
 * Pure, dependency-free parsing for the free/keyless news sources:
 * RSS 2.0, Atom, Google News RSS and the Hacker News (Algolia) JSON API.
 * No network here — see `free-news.ts`.
 */

export interface FeedEntry {
  title: string;
  url: string;
  description: string;
  image: string | null;
  publishedAt: string | null;
  sourceName: string;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  laquo: "«",
  raquo: "»",
  copy: "©",
  reg: "®",
  trade: "™",
  eacute: "é",
  egrave: "è",
  aacute: "á",
  iacute: "í",
  oacute: "ó",
  uacute: "ú",
  ntilde: "ñ",
  ouml: "ö",
  uuml: "ü",
  auml: "ä",
  middot: "·",
  bull: "•",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const point =
        code[1] === "x" || code[1] === "X"
          ? parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10);
      if (!Number.isFinite(point) || point <= 0 || point > 0x10ffff) return match;
      try {
        return String.fromCodePoint(point);
      } catch {
        return match;
      }
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

function unwrapCdata(text: string): string {
  return text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
}

export function stripHtml(html: string): string {
  // Feeds often entity-escape their HTML (`&lt;p&gt;`), so unescape first.
  const source = /&lt;\/?[a-z]/i.test(html) ? decodeEntities(html) : html;
  return decodeEntities(
    source
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<\/(p|div|li|h\d)>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

export function truncate(text: string, max = 260): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–—-]+$/, "")}…`;
}

function escapeTag(tag: string): string {
  return tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Inner text of the first `<tag>…</tag>` (namespaced tags allowed). */
export function tagText(block: string, tag: string): string | null {
  const re = new RegExp(
    `<${escapeTag(tag)}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escapeTag(tag)}>`,
    "i",
  );
  const match = block.match(re);
  return match ? unwrapCdata(match[1]).trim() : null;
}

/** All opening/self-closing tags named `tag`, as raw strings. */
function openTags(block: string, tag: string): string[] {
  const re = new RegExp(`<${escapeTag(tag)}(?:\\s[^>]*)?\\/?>`, "gi");
  return block.match(re) ?? [];
}

export function attr(tagSource: string, name: string): string | null {
  const re = new RegExp(`\\s${escapeTag(name)}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i");
  const match = tagSource.match(re);
  if (!match) return null;
  return decodeEntities(match[2] ?? match[3] ?? "");
}

function isHttpUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function firstImgSrc(html: string): string | null {
  const decoded = html.includes("&lt;img") ? decodeEntities(html) : html;
  const match = decoded.match(/<img\b[^>]*?\ssrc\s*=\s*["']([^"']+)["']/i);
  return match ? decodeEntities(match[1]) : null;
}

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif)(\?|#|$)/i;

export function extractImage(block: string): string | null {
  const candidates: (string | null)[] = [];

  for (const tag of openTags(block, "media:content")) {
    const medium = attr(tag, "medium");
    const type = attr(tag, "type");
    const url = attr(tag, "url");
    if (
      medium === "image" ||
      type?.startsWith("image/") ||
      (!medium && !type && url && IMAGE_EXT.test(url))
    ) {
      candidates.push(url);
    }
  }
  for (const tag of openTags(block, "media:thumbnail")) {
    candidates.push(attr(tag, "url"));
  }
  for (const tag of openTags(block, "enclosure")) {
    const type = attr(tag, "type");
    const url = attr(tag, "url");
    if (type?.startsWith("image/") || (!type && url && IMAGE_EXT.test(url))) {
      candidates.push(url);
    }
  }
  for (const tag of openTags(block, "itunes:image")) {
    candidates.push(attr(tag, "href"));
  }

  const html = [
    tagText(block, "content:encoded"),
    tagText(block, "content"),
    tagText(block, "description"),
    tagText(block, "summary"),
  ]
    .filter(Boolean)
    .join(" ");
  candidates.push(firstImgSrc(html));

  const found = candidates.find(isHttpUrl);
  return found ? found.replace(/^http:\/\//, "https://") : null;
}

export function toIsoDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const millis = new Date(value.trim()).getTime();
  return Number.isNaN(millis) ? null : new Date(millis).toISOString();
}

function atomLink(block: string): string | null {
  const links = openTags(block, "link");
  const alternate =
    links.find((tag) => {
      const rel = attr(tag, "rel");
      return !rel || rel === "alternate";
    }) ?? links[0];
  return alternate ? attr(alternate, "href") : null;
}

/** Hostname without `www.`, e.g. "theverge.com". */
export function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/**
 * Google News titles look like "Headline - Publisher". Strip the publisher
 * suffix when it matches the `<source>` name (or any trailing " - X" when
 * no source is known).
 */
export function cleanGoogleNewsTitle(title: string, source: string): string {
  if (source && title.endsWith(` - ${source}`)) {
    return title.slice(0, -(source.length + 3)).trim();
  }
  return title;
}

/** Parse an RSS 2.0 or Atom document into entries. Never throws. */
export function parseFeed(xml: string, fallbackSource = ""): FeedEntry[] {
  if (typeof xml !== "string" || xml.length === 0) return [];

  const channelTitle = (() => {
    const head = xml.split(/<(item|entry)[\s>]/i)[0] ?? "";
    const title = tagText(head, "title");
    return title ? stripHtml(title) : "";
  })();
  const feedSource = fallbackSource || channelTitle;

  const isAtom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const blockRe = isAtom
    ? /<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi
    : /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi;

  const entries: FeedEntry[] = [];
  for (const match of xml.matchAll(blockRe)) {
    const block = match[1];

    const rawTitle = tagText(block, "title");
    const url = isAtom
      ? atomLink(block)
      : (tagText(block, "link") ?? tagText(block, "guid"));
    if (!rawTitle || !isHttpUrl(url?.trim())) continue;

    const sourceTag = tagText(block, "source");
    const itemSource = sourceTag ? stripHtml(sourceTag) : "";
    const sourceName = itemSource || feedSource || hostLabel(url!);

    let title = stripHtml(rawTitle);
    if (itemSource) title = cleanGoogleNewsTitle(title, itemSource);
    if (!title) continue;

    const descriptionHtml =
      tagText(block, "description") ??
      tagText(block, "summary") ??
      tagText(block, "content") ??
      tagText(block, "content:encoded") ??
      "";
    let description = truncate(stripHtml(descriptionHtml));
    // Google News descriptions just repeat the title + source.
    if (
      description.startsWith(title) &&
      description.length < title.length + sourceName.length + 8
    ) {
      description = "";
    }

    const publishedAt = toIsoDate(
      tagText(block, "pubDate") ??
        tagText(block, "published") ??
        tagText(block, "updated") ??
        tagText(block, "dc:date"),
    );

    entries.push({
      title,
      url: url!.trim(),
      description,
      image: extractImage(block),
      publishedAt,
      sourceName,
    });
  }

  return entries;
}

interface HackerNewsHit {
  title?: string | null;
  story_title?: string | null;
  url?: string | null;
  story_url?: string | null;
  objectID?: string;
  created_at?: string | null;
  points?: number | null;
  num_comments?: number | null;
}

/** Parse a hn.algolia.com search response. Never throws. */
export function parseHackerNews(json: unknown): FeedEntry[] {
  const hits = (json as { hits?: HackerNewsHit[] } | null)?.hits;
  if (!Array.isArray(hits)) return [];

  const entries: FeedEntry[] = [];
  for (const hit of hits) {
    const title = (hit.title ?? hit.story_title ?? "").trim();
    const url = hit.url ?? hit.story_url ?? null;
    if (!title || !isHttpUrl(url)) continue;

    const points = hit.points ?? 0;
    const comments = hit.num_comments ?? 0;
    const host = hostLabel(url);
    entries.push({
      title,
      url,
      description: `${points} point${points === 1 ? "" : "s"} · ${comments} comment${comments === 1 ? "" : "s"} on Hacker News${host ? ` · ${host}` : ""}`,
      image: null,
      publishedAt: toIsoDate(hit.created_at),
      sourceName: host || "Hacker News",
    });
  }
  return entries;
}

/** Lowercase alnum title key for near-duplicate detection across sources. */
export function titleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 10)
    .join(" ");
}

function urlKey(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname.replace(/^www\./, "")}${parsed.pathname.replace(/\/$/, "")}`;
  } catch {
    return url;
  }
}

/** Dedupe by URL (ignoring query/hash) and by normalized title. Keeps first. */
export function dedupeEntries<T extends { url: string; title: string }>(
  items: T[],
): T[] {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  return items.filter((item) => {
    const u = urlKey(item.url);
    const t = titleKey(item.title);
    if (seenUrls.has(u) || (t && seenTitles.has(t))) return false;
    seenUrls.add(u);
    if (t) seenTitles.add(t);
    return true;
  });
}

export function sortByDateDesc<T extends { publishedAt: string | null }>(
  items: T[],
): T[] {
  const millis = (value: string | null) => {
    const ms = value ? new Date(value).getTime() : 0;
    return Number.isNaN(ms) ? 0 : ms;
  };
  return [...items].sort((a, b) => millis(b.publishedAt) - millis(a.publishedAt));
}
