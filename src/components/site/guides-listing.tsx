import Link from "next/link";
import type { Guide } from "@/lib/guides/types";
import { allTags } from "@/lib/guides";
import { GuideCard } from "@/components/site/guide-card";
import { Breadcrumbs, type Crumb } from "@/components/site/breadcrumbs";

interface GuidesListingProps {
  title: string;
  intro: string;
  guides: Guide[];
  page: number;
  pageCount: number;
  /** Builds the URL for a given page number. */
  hrefFor: (page: number) => string;
  crumbs: Crumb[];
  activeTag?: string;
}

export function GuidesListing({
  title,
  intro,
  guides,
  page,
  pageCount,
  hrefFor,
  crumbs,
  activeTag,
}: GuidesListingProps) {
  const tags = allTags();
  return (
    <main className="mx-auto flex w-full max-w-6xl grow flex-col gap-8 px-4 py-10 sm:px-6">
      <Breadcrumbs items={crumbs} />
      <header className="flex max-w-3xl flex-col gap-3 border-l-2 border-[#2f6b45] pl-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Scholarship guides{page > 1 ? ` · Page ${page} of ${pageCount}` : ""}
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight md:text-5xl">
          {title}
        </h1>
        <p className="text-muted-foreground md:text-lg">{intro}</p>
      </header>

      <nav aria-label="Topics" className="flex flex-wrap gap-2">
        <Link
          href="/guides"
          className={`rounded-full border px-3 py-1 text-xs transition-colors ${
            !activeTag
              ? "border-foreground bg-foreground text-background"
              : "border-border/30 text-muted-foreground hover:border-border hover:text-foreground"
          }`}
        >
          All guides
        </Link>
        {tags.map((tag) => (
          <Link
            key={tag.slug}
            href={`/guides/tag/${tag.slug}`}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${
              activeTag === tag.slug
                ? "border-foreground bg-foreground text-background"
                : "border-border/30 text-muted-foreground hover:border-border hover:text-foreground"
            }`}
          >
            {tag.name} <span className="opacity-60">({tag.count})</span>
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map((guide) => (
          <GuideCard key={guide.slug} guide={guide} />
        ))}
      </div>

      {pageCount > 1 ? (
        <nav
          aria-label="Pagination"
          className="flex flex-wrap items-center justify-center gap-2 border-t border-border/40 pt-6 text-sm"
        >
          {page > 1 ? (
            <Link
              href={hrefFor(page - 1)}
              rel="prev"
              className="rounded-sm px-3 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              ← Newer
            </Link>
          ) : null}
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) =>
            n === page ? (
              <span
                key={n}
                aria-current="page"
                className="rounded-sm bg-foreground px-3 py-1.5 font-medium text-background"
              >
                {n}
              </span>
            ) : (
              <Link
                key={n}
                href={hrefFor(n)}
                className="rounded-sm px-3 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {n}
              </Link>
            ),
          )}
          {page < pageCount ? (
            <Link
              href={hrefFor(page + 1)}
              rel="next"
              className="rounded-sm px-3 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Older →
            </Link>
          ) : null}
        </nav>
      ) : null}
    </main>
  );
}
