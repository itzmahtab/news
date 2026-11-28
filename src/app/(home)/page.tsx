import { connection } from "next/server";
import type { Metadata } from "next";
import { categories, getCategory } from "@/lib/config/categories";
import { fetchSignalNews } from "@/lib/api/free-news";
import { publishedMillis, rankByRecency } from "@/lib/news";
import { CategoryRail } from "@/components/site/category-rail";
import { SignalStrip, type StripItem } from "@/components/site/signal-strip";
import { FeaturedStory } from "@/components/site/featured-story";
import { NewsCard } from "@/components/site/news-card";
import { EmptyState } from "@/components/site/empty-state";
import Link from "next/link";
import { guides } from "@/lib/guides";
import { GuideCard } from "@/components/site/guide-card";

function GuidesShowcase() {
  return (
    <section aria-labelledby="guides-heading" className="flex flex-col gap-5 rounded-sm bg-[#2f6b45]/[0.06] p-5 ring-1 ring-[#2f6b45]/20 sm:p-8 dark:bg-[#2f6b45]/15">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2f6b45] dark:text-[#7cc49a]">
            Study abroad, fully funded
          </p>
          <h2 id="guides-heading" className="font-heading text-2xl font-semibold tracking-tight md:text-3xl">
            Scholarship guides for Europe & the USA
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            In-depth, free guides to DAAD, Erasmus Mundus, Fulbright, Chevening, funded PhDs and winning applications.
          </p>
        </div>
        <Link href="/guides" className="text-sm font-medium text-foreground underline-offset-4 hover:underline">
          All {guides.length} guides →
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {guides.slice(0, 3).map((guide) => (
          <GuideCard key={guide.slug} guide={guide} />
        ))}
      </div>
    </section>
  );
}

export const metadata: Metadata = {
  title: { absolute: "Signal — news, markets, sports, culture & scholarships" },
  description:
    "Live headlines across AI & technology, jobs, markets, sports, celebrity, movies, anime, and fully funded scholarships in Europe and the USA — from free public feeds, linking to original reporting.",
};

export default async function Home() {
  // Render per request; each feed is still fetch-cached (REVALIDATE_SECONDS).
  await connection();
  const news = await fetchSignalNews();

  const active = categories
    .map((category) => ({ category, items: news[category.slug] }))
    .filter((entry) => entry.items.length > 0);

  if (active.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-6xl grow flex-col gap-14 px-4 py-16 sm:px-6">
        <GuidesShowcase />
        <EmptyState />
      </main>
    );
  }

  const sorted = [...active].sort(
    (a, b) => rankByRecency(b.items) - rankByRecency(a.items),
  );

  const everything = active
    .flatMap(({ category, items }) => items.map((item) => ({ item, category })))
    .sort((a, b) => publishedMillis(b.item.publishedAt) - publishedMillis(a.item.publishedAt));

  // Lead with the freshest story that has a real image.
  const featured = everything.find(({ item }) => item.image) ?? everything[0];
  const latest = everything.filter(({ item }) => item.url !== featured.item.url).slice(0, 6);
  const shown = new Set([featured.item.url, ...latest.map(({ item }) => item.url)]);

  const stripItems: StripItem[] = everything.slice(0, 16).map(({ item, category }) => ({
    title: item.title,
    url: item.url,
    categoryName: category.name,
    color: category.color,
  }));

  return (
    <>
      <SignalStrip items={stripItems} />

      <main className="mx-auto flex w-full max-w-6xl grow flex-col gap-14 px-4 py-8 sm:px-6 sm:py-10">
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-[1.7fr_1fr]">
          <FeaturedStory
            item={featured.item}
            categoryName={featured.category.name}
            color={featured.category.color}
          />
          <aside aria-labelledby="latest-heading" className="flex flex-col">
            <div className="flex items-center gap-2 border-b border-border/40 pb-2">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-wire-red opacity-70 motion-reduce:hidden" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-wire-red" />
              </span>
              <h2
                id="latest-heading"
                className="text-xs font-semibold uppercase tracking-wider"
              >
                Latest
              </h2>
            </div>
            <div className="flex flex-col divide-y divide-border/30">
              {latest.map(({ item, category }, index) => (
                <NewsCard
                  key={item.url}
                  item={item}
                  categoryName={getCategory(category.slug).name}
                  color={category.color}
                  layout="compact"
                  index={index}
                />
              ))}
            </div>
          </aside>
        </section>

        <GuidesShowcase />

        {sorted.map(({ category, items }) => (
          <CategoryRail
            key={category.slug}
            category={category}
            items={items.filter((item) => !shown.has(item.url))}
          />
        ))}
      </main>
    </>
  );
}
