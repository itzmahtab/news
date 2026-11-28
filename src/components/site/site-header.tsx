import Link from "next/link";
import { Search, Flame, GraduationCap } from "lucide-react";
import { categories } from "@/lib/config/categories";
import { ThemeToggle } from "@/components/site/theme-toggle";

export function SiteHeader() {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <header className="sticky top-0 z-40 border-b border-border/40 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-baseline gap-3">
          <span className="flex items-center gap-2 font-heading text-2xl font-semibold tracking-tight">
            <span aria-hidden="true" className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-signal" />
            </span>
            Signal
          </span>
          <span className="hidden text-xs text-muted-foreground lg:inline">{today}</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-3">
          <Link
            href="/guides"
            className="flex items-center gap-1.5 rounded-sm px-2 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Guides</span>
          </Link>
          <Link
            href="/trending"
            className="flex items-center gap-1.5 rounded-sm px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Trending</span>
          </Link>
          <Link
            href="/search"
            aria-label="Search"
            className="flex items-center gap-1.5 rounded-sm px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
          </Link>
          <ThemeToggle />
        </div>
      </div>
      <nav
        aria-label="Sections"
        className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2 text-sm [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category) => (
          <Link
            key={category.slug}
            href={`/${category.slug}`}
            className="flex shrink-0 items-center gap-2 rounded-full border border-border/30 px-3 py-1 text-muted-foreground transition-colors hover:border-border hover:text-foreground"
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: category.color }}
            />
            {category.name}
          </Link>
        ))}
      </nav>
    </header>
  );
}
