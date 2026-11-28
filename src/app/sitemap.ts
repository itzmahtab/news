import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/cf";
import { getCategories, sitemapEntries } from "@/lib/data/public";
import { locales } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await siteUrl();
  const [posts, categories] = await Promise.all([sitemapEntries(), getCategories()]);
  const statics = locales.flatMap((l) => [
    { url: `${base}/${l}`, changeFrequency: "daily" as const, priority: 1 },
    { url: `${base}/${l}/about`, changeFrequency: "monthly" as const, priority: 0.3 },
    ...categories.map((c) => ({ url: `${base}/${l}/category/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
  ]);
  return [
    ...statics,
    ...posts.flatMap((p) => {
      const url = `${base}/${p.locale}/post/${encodeURIComponent(p.slug)}`;
      const alternates = { languages: Object.fromEntries(posts.filter((o) => o.post_id === p.post_id).map((o) => [o.locale, `${base}/${o.locale}/post/${encodeURIComponent(o.slug)}`])) };
      return Array.from({ length: Math.max(1, p.pages) }, (_, i) => ({
        url: i === 0 ? url : `${url}?page=${i + 1}`,
        lastModified: new Date(p.updated_at),
        priority: i === 0 ? 0.8 : 0.6,
        alternates: i === 0 ? alternates : undefined,
      }));
    }),
  ];
}
