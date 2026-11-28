import { siteUrl } from "@/lib/cf";
import { getCategories, getSettings, listPosts } from "@/lib/data/public";

// llms.txt — a plain-text map of the site for AI assistants (llmstxt.org).
export async function GET() {
  const [base, s, cats, en, bn] = await Promise.all([siteUrl(), getSettings(), getCategories(), listPosts("en", { limit: 50 }), listPosts("bn", { limit: 50 })]);
  const body = `# ${s.site_title_en} (${s.site_title_bn})

> ${s.tagline_en}

${s.about_en}

## Sections
${cats.map((c) => `- [${c.name_en} / ${c.name_bn}](${base}/en/category/${c.slug}): ${c.desc_en ?? ""}`).join("\n")}

## English posts
${en.items.map((p) => `- [${p.title}](${base}/en/post/${encodeURIComponent(p.slug)}): ${p.excerpt}`).join("\n")}

## বাংলা লেখা
${bn.items.map((p) => `- [${p.title}](${base}/bn/post/${encodeURIComponent(p.slug)}): ${p.excerpt}`).join("\n")}

## Feeds
- [RSS (English)](${base}/en/rss.xml)
- [RSS (বাংলা)](${base}/bn/rss.xml)
- [Sitemap](${base}/sitemap.xml)
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
