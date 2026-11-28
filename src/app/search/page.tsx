import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { fetchSearchNews } from "@/lib/api/free-news";
import { mediaStackCategoryLabel } from "@/lib/api/mediastack-parse";
import { NewsCard } from "@/components/site/news-card";
import { getCategory } from "@/lib/config/categories";

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const { q } = await searchParams;
  const query = q?.trim();
  return {
    title: query ? `“${query}” — Search` : "Search",
    description: "Search live headlines from thousands of publishers.",
    robots: { index: false },
  };
}

const SUGGESTIONS = [
  "OpenAI",
  "Nvidia earnings",
  "Premier League",
  "Federal Reserve",
  "Marvel",
  "One Piece",
  "layoffs",
  "Taylor Swift",
  "Fully funded PhD Germany",
  "Fulbright",
];

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const query = q?.trim().slice(0, 120);

  const items = query ? await fetchSearchNews(query) : [];

  return (
    <main className="mx-auto flex w-full max-w-4xl grow flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-4">
        <h1 className="font-heading text-3xl font-semibold tracking-tight md:text-4xl">
          Search the wire
        </h1>
        <form action="/search" role="search" className="flex gap-2">
          <label htmlFor="q" className="sr-only">
            Search news
          </label>
          <div className="relative grow">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="q"
              type="search"
              name="q"
              defaultValue={query}
              autoFocus={!query}
              placeholder="Search any topic, team, company, or person…"
              className="w-full rounded-sm border border-input/50 bg-card py-2.5 pr-4 pl-9 text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30"
            />
          </div>
          <button
            type="submit"
            className="rounded-sm bg-primary px-5 py-2 font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Search
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <Link
              key={suggestion}
              href={`/search?q=${encodeURIComponent(suggestion)}`}
              className="rounded-full border border-border/30 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-border hover:text-foreground"
            >
              {suggestion}
            </Link>
          ))}
        </div>
      </header>

      {query ? (
        <section className="flex flex-col">
          <p className="border-b border-border/40 pb-3 text-sm text-muted-foreground">
            {items.length} result{items.length === 1 ? "" : "s"} for “{query}”
          </p>
          {items.length > 0 ? (
            items.map((item) => {
              const category = getCategory(item.category);
              return (
                <NewsCard
                  key={item.url}
                  item={item}
                  categoryName={category.name}
                  color={item.mediaStackCategory ? "#5b6472" : category.color}
                  layout="row"
                  label={
                    item.mediaStackCategory
                      ? mediaStackCategoryLabel[item.mediaStackCategory]
                      : category.name
                  }
                />
              );
            })
          ) : (
            <p className="py-8 text-sm text-muted-foreground">
              No results for “{query}”. Try a broader term.
            </p>
          )}
        </section>
      ) : null}
    </main>
  );
}
