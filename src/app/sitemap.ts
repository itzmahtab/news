import type { MetadataRoute } from "next";
import { categories } from "@/lib/config/categories";
import { allTags, guidePageCount, guides } from "@/lib/guides";
import { absoluteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const latestGuide = guides.reduce(
    (latest, g) => (g.updated > latest ? g.updated : latest),
    "1970-01-01",
  );

  const staticPages = ["/about", "/contact", "/editorial-policy", "/privacy-policy", "/terms", "/disclaimer"];

  return [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: absoluteUrl("/guides"), lastModified: new Date(latestGuide), changeFrequency: "weekly", priority: 0.9 },
    ...guides.map((g) => ({
      url: absoluteUrl(`/guides/${g.slug}`),
      lastModified: new Date(g.updated),
      changeFrequency: "monthly" as const,
      priority: 0.9,
      images: [absoluteUrl(`/guides/${g.slug}/opengraph-image`)],
    })),
    ...Array.from({ length: guidePageCount() - 1 }, (_, i) => ({
      url: absoluteUrl(`/guides/page/${i + 2}`),
      lastModified: new Date(latestGuide),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...allTags().map((t) => ({
      url: absoluteUrl(`/guides/tag/${t.slug}`),
      lastModified: new Date(latestGuide),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...categories.map((c) => ({
      url: absoluteUrl(`/${c.slug}`),
      lastModified: now,
      changeFrequency: "hourly" as const,
      priority: c.slug === "scholarships" ? 0.8 : 0.7,
    })),
    { url: absoluteUrl("/trending"), lastModified: now, changeFrequency: "hourly", priority: 0.6 },
    ...staticPages.map((path) => ({
      url: absoluteUrl(path),
      lastModified: new Date("2026-11-28"),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
  ];
}
