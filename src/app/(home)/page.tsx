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
      <main className="mx-auto flex w-full max-w-6xl grow flex-col px-4 py-16 sm:px-6">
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
