import { isLocale } from "@/lib/i18n/config";
import { rateLimit } from "@/lib/rate-limit";
import { ipHash } from "@/lib/request";
import { suggest } from "@/lib/search";

/** Live title suggestions for the search box: GET /api/search?q=…&lang=bn */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const lang = url.searchParams.get("lang");
  if (!isLocale(lang) || [...q].length < 2) return Response.json({ items: [] });
  if (!(await rateLimit(`suggest:${await ipHash()}`, 60, 60 * 1000))) {
    return Response.json({ items: [] }, { status: 429 });
  }
  const items = await suggest(lang, q);
  return Response.json(
    { items: items.map((i) => ({ href: `/${lang}/post/${encodeURIComponent(i.slug)}`, title: i.title, html: i.html })) },
    { headers: { "cache-control": "no-store" } },
  );
}
