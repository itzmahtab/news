import Link from "next/link";
import { categories } from "@/lib/config/categories";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border/40 bg-muted/40">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="flex flex-col gap-2">
          <span className="font-heading text-xl font-semibold">Signal</span>
          <p className="max-w-sm text-sm text-muted-foreground">
            Headlines across seven verticals, refreshed every few minutes from
            free public feeds. Every story links to its original publisher.
          </p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <span className="font-medium">Sections</span>
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={`/${category.slug}`}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {category.name}
            </Link>
          ))}
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <span className="font-medium">Sources</span>
          <p className="text-muted-foreground">
            Publisher RSS feeds, Google News RSS and the Hacker News API. No
            API keys, no tracking.
          </p>
          <Link href="/trending" className="text-muted-foreground hover:text-foreground">
            Trending now
          </Link>
          <Link href="/search" className="text-muted-foreground hover:text-foreground">
            Search
          </Link>
        </div>
      </div>
    </footer>
  );
}
