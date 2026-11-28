import { Marked, type Tokens } from "marked";

/**
 * Markdown → HTML with XSS protection:
 *  - raw HTML in the source is escaped, never passed through
 *  - link/image URLs are restricted to http(s), mailto, relative and #anchors
 *  - external links get rel="noopener noreferrer nofollow"
 */
const SAFE_URL = /^(https?:\/\/|mailto:|\/(?!\/)|#|\.\.?\/)/i;

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function safeUrl(href: string | null | undefined): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  // Strip control chars/whitespace attackers use to smuggle "java\nscript:"
  const probe = trimmed.replace(/[\u0000- ]/g, "");
  if (!SAFE_URL.test(probe)) return null;
  return trimmed;
}

function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z#0-9]+;/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/** Resolved Unsplash photo, as produced by lib/unsplash.ts (kept structural to stay client-safe). */
export interface InlinePhoto {
  url: string;
  alt: string;
  color: string | null;
  author: string;
  authorUrl: string;
  photoUrl: string;
}

let currentPhotos: Map<string, InlinePhoto | null> | null = null;

function unsplashKeyOf(href: string): string {
  let q = href.slice("unsplash:".length);
  try {
    q = decodeURIComponent(q);
  } catch {}
  return q.replace(/[-_+]+/g, " ").trim().toLowerCase().slice(0, 100);
}

function figure(alt: string, photo: InlinePhoto | null | undefined): string {
  const caption = escapeHtml(alt);
  if (!photo) {
    // No key / no match: a riso placeholder instead of a broken image.
    return `<span class="riso-figure riso-figure--empty" role="img" aria-label="${caption}"><span class="riso-figure__ph halftone" aria-hidden="true"></span>${caption ? `<span class="riso-figure__cap">${caption}</span>` : ""}</span>`;
  }
  const bg = photo.color && /^#[0-9a-f]{6}$/i.test(photo.color) ? ` style="background:${photo.color}"` : "";
  return (
    `<span class="riso-figure"><img src="${escapeHtml(photo.url)}" alt="${caption || escapeHtml(photo.alt)}" loading="lazy" decoding="async"${bg}>` +
    `<span class="riso-figure__cap">${caption ? `${caption} · ` : ""}Photo by <a href="${escapeHtml(photo.authorUrl)}" rel="noopener noreferrer nofollow" target="_blank">${escapeHtml(photo.author)}</a> on <a href="${escapeHtml(photo.photoUrl)}" rel="noopener noreferrer nofollow" target="_blank">Unsplash</a></span></span>`
  );
}

const md = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    html({ text }: Tokens.HTML | Tokens.Tag) {
      return escapeHtml(text);
    },
    link({ href, title, tokens }: Tokens.Link) {
      const text = this.parser.parseInline(tokens);
      const url = safeUrl(href);
      if (!url) return text;
      const external = /^https?:\/\//i.test(url);
      const t = title ? ` title="${escapeHtml(title)}"` : "";
      const rel = external ? ` rel="noopener noreferrer nofollow" target="_blank"` : "";
      return `<a href="${escapeHtml(url)}"${t}${rel}>${text}</a>`;
    },
    image({ href, title, text }: Tokens.Image) {
      if (href?.startsWith("unsplash:")) return figure(text, currentPhotos?.get(unsplashKeyOf(href)));
      const url = safeUrl(href);
      if (!url) return escapeHtml(text);
      const t = title ? ` title="${escapeHtml(title)}"` : "";
      return `<img src="${escapeHtml(url)}" alt="${escapeHtml(text)}"${t} loading="lazy" decoding="async">`;
    },
    heading({ tokens, depth }: Tokens.Heading) {
      const inner = this.parser.parseInline(tokens);
      const level = Math.min(Math.max(depth, 2), 4); // h1 is reserved for the post title
      const id = headingId(inner);
      return `<h${level} id="${escapeHtml(id)}">${inner}</h${level}>\n`;
    },
  },
});

export function renderMarkdown(source: string, photos?: Map<string, InlinePhoto | null>): string {
  currentPhotos = photos ?? null;
  try {
    return md.parse(source, { async: false }) as string;
  } finally {
    currentPhotos = null;
  }
}

export interface TocItem {
  id: string;
  text: string;
  depth: number;
}

export function extractToc(source: string): TocItem[] {
  const out: TocItem[] = [];
  const noCode = source.replace(/```[\s\S]*?```/g, "");
  for (const line of noCode.split("\n")) {
    const m = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line);
    if (m) {
      const text = m[2].replace(/[*_`]/g, "");
      out.push({ id: headingId(escapeHtml(text)), text, depth: m[1].length });
    }
  }
  return out;
}

export function plainText(source: string, max = 160): string {
  const t = source
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t;
}

/** Split a long post into pages on lines containing only `<!-- pagebreak -->`. */
export const PAGE_BREAK = /^[ \t]*<!--\s*pagebreak\s*-->[ \t]*$/im;

export function splitPages(source: string): string[] {
  const pages = source
    .split(new RegExp(PAGE_BREAK.source, "gim"))
    .map((p) => p.trim())
    .filter(Boolean);
  return pages.length ? pages : [""];
}
