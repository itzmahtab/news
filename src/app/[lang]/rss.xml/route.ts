import { siteUrl } from "@/lib/cf";
import { getSettings, listPosts } from "@/lib/data/public";
import { isLocale } from "@/lib/i18n/config";
import { escapeHtml } from "@/lib/markdown";

export async function GET(_req: Request, ctx: RouteContext<"/[lang]/rss.xml">) {
  const { lang } = await ctx.params;
  if (!isLocale(lang)) return new Response("Not found", { status: 404 });
  const [base, s, { items }] = await Promise.all([siteUrl(), getSettings(), listPosts(lang, { limit: 30 })]);
  const title = s[`site_title_${lang}`] ?? "Kali o Kagoj";
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${escapeHtml(title)}</title>
<link>${base}/${lang}</link>
<description>${escapeHtml(s[`tagline_${lang}`] ?? "")}</description>
<language>${lang === "bn" ? "bn-BD" : "en-GB"}</language>
<atom:link href="${base}/${lang}/rss.xml" rel="self" type="application/rss+xml"/>
${items
  .map(
    (p) => `<item>
<title>${escapeHtml(p.title)}</title>
<link>${base}/${lang}/post/${encodeURIComponent(p.slug)}</link>
<guid isPermaLink="true">${base}/${lang}/post/${encodeURIComponent(p.slug)}</guid>
<pubDate>${new Date(p.published_at).toUTCString()}</pubDate>
<description>${escapeHtml(p.excerpt)}</description>
</item>`,
  )
  .join("\n")}
</channel>
</rss>`;
  return new Response(xml, {
    headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=900" },
  });
}
