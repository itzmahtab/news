// Pure, unit-tested helpers for the search engine (no I/O).

export interface ParsedQuery {
  /** Terms/phrases long enough for the trigram index (≥ 3 chars). */
  fts: string[];
  /** Short terms (1–2 chars) matched with LIKE instead. */
  short: string[];
  /** Terms prefixed with "-" to exclude. */
  exclude: string[];
  /** Normalised query echoed back to the UI. */
  normalized: string;
}

const MAX_TERMS = 8;

/** Unicode-aware length (Bangla vowel signs count as characters). */
function len(s: string) {
  return [...s].length;
}

/**
 * Supports:  words · "exact phrases" · -excluded · -"excluded phrase"
 */
export function parseQuery(raw: string): ParsedQuery {
  const input = raw.normalize("NFC").replace(/[\u0000-\u001f]/g, " ").slice(0, 120);
  const out: ParsedQuery = { fts: [], short: [], exclude: [], normalized: input.trim().replace(/\s+/g, " ") };
  const re = /(-?)"([^"]+)"|(-?)(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input)) && out.fts.length + out.short.length + out.exclude.length < MAX_TERMS) {
    const negative = (m[1] || m[3]) === "-";
    const term = (m[2] ?? m[4] ?? "")
      .replace(/["*^(){}:]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
    if (!term) continue;
    if (negative) {
      if (len(term) >= 3) out.exclude.push(term);
    } else if (len(term) >= 3) out.fts.push(term);
    else out.short.push(term);
  }
  out.fts = [...new Set(out.fts)];
  out.short = [...new Set(out.short)];
  out.exclude = [...new Set(out.exclude)];
  return out;
}

const quote = (t: string) => `"${t.replace(/"/g, '""')}"`;

/** FTS5 MATCH expression, or null when there are no indexable terms. */
export function buildMatch(q: ParsedQuery): string | null {
  if (!q.fts.length) return null;
  let expr = q.fts.map(quote).join(" AND ");
  for (const ex of q.exclude) expr += ` NOT ${quote(ex)}`;
  return expr;
}

export function likePattern(term: string): string {
  return `%${term.replace(/[%_\\]/g, (c) => "\\" + c)}%`;
}

export const MARK_OPEN = "\u0002";
export const MARK_CLOSE = "\u0003";

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/**
 * Turn an FTS snippet with control-char markers into safe HTML: everything is
 * escaped first, then only our markers become <mark>. Markdown noise removed.
 */
export function snippetToHtml(snippet: string | null | undefined): string {
  if (!snippet) return "";
  const cleaned = snippet
    .replace(/```[a-z]*/gi, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  let html = escapeHtml(cleaned).split(MARK_OPEN).join("<mark>").split(MARK_CLOSE).join("</mark>");
  // Balance any mark cut off at the snippet edge.
  const opens = (html.match(/<mark>/g) ?? []).length;
  const closes = (html.match(/<\/mark>/g) ?? []).length;
  if (opens > closes) html += "</mark>";
  return html;
}

/** Highlight query terms in plain text (used for short-term / title matches). */
export function highlightTerms(text: string, terms: string[]): string {
  const safe = escapeHtml(text);
  const list = terms.filter(Boolean).map((t) => escapeHtml(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!list.length) return safe;
  return safe.replace(new RegExp(`(${list.join("|")})`, "gi"), "<mark>$1</mark>");
}
