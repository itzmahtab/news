/** Numbered page window with ellipses: 1 … 4 5 [6] 7 8 … 20 */
export function pageWindow(page: number, pages: number, radius = 1): (number | "gap")[] {
  if (pages <= 1) return [1];
  const p = Math.min(Math.max(1, page), pages);
  const set = new Set<number>([1, pages]);
  for (let i = p - radius; i <= p + radius; i++) if (i >= 1 && i <= pages) set.add(i);
  // Avoid a lone gap hiding a single page.
  if (set.has(3) && !set.has(2)) set.add(2);
  if (set.has(pages - 2) && !set.has(pages - 1)) set.add(pages - 1);
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push("gap");
    out.push(n);
  });
  return out;
}

export function clampPage(raw: unknown, pages = Infinity): number {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, Math.max(1, pages));
}

/** Build a URL keeping current filters, dropping empty values and page=1. */
export function hrefWith(base: string, params: Record<string, string | number | undefined | null>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    if (k === "page" && Number(v) === 1) continue;
    q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}
