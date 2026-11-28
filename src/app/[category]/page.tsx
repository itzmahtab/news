import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { categories, getCategory } from "@/lib/config/categories";
import { fetchCategoryNews } from "@/lib/api/free-news";
import { DEFAULT_PAGE_SIZE, parsePage, totalPages } from "@/lib/pagination";
import Link from "next/link";
import { NewsCard } from "@/components/site/news-card";
import { FeaturedStory } from "@/components/site/featured-story";
import { EmptyState } from "@/components/site/empty-state";

interface CategoryPageProps {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ page?: string }>;
}

// Only the configured verticals exist; anything else is a real 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return categories.map((category) => ({ category: category.slug }));
}

export async function generateMetadata({
  params,
  searchParams,
}: CategoryPageProps): Promise<Metadata> {
  const { category: slug } = await params;
  const category = categories.find((c) => c.slug === slug);
  if (!category) return {};

  const { page } = await searchParams;
  const paged = Number(page) > 1;
  return {
    ...(paged ? { robots: { index: false, follow: true } } : {}),
    title: category.name,
    description: category.description,
    alternates: {
      canonical: `${env.SITE_URL.replace(/\/$/, "")}/${slug}`,
    },
    openGraph: {
      title: category.name,
      description: category.description,
      url: `${env.SITE_URL.replace(/\/$/, "")}/${slug}`,
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { category: slug } = await params;
  const { page: pageParam } = await searchParams;

  if (!categories.some((c) => c.slug === slug)) {
    notFound();
  }

  const category = getCategory(slug as (typeof categories)[number]["slug"]);
  const page = parsePage(pageParam);
  const { items, total: totalItems } = await fetchCategoryNews(
    category.slug,
    page,
    DEFAULT_PAGE_SIZE,
  );

  const pageCount = totalPages(totalItems);
  const previousDisabled = page <= 1;
  const nextDisabled = page >= pageCount;

  const [lead, ...rest] = page === 1 ? items : [undefined, ...items];

  return (
    <main className="mx-auto flex w-full max-w-5xl grow flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="border-l-2 pl-4" style={{ borderLeftColor: category.color }}>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Section{page > 1 ? ` · Page ${page}` : ""}
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight md:text-5xl">
          {category.name}
        </h1>
        <p className="mt-1 text-muted-foreground">{category.description}</p>
      </header>

      {category.slug === "scholarships" ? (
        <Link
          href="/guides"
          className="flex flex-col gap-1 rounded-sm bg-[#2f6b45] p-5 text-white transition-opacity hover:opacity-95 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>
            <span className="block font-heading text-xl font-semibold">
              New to scholarships? Start with our free guides →
            </span>
            <span className="text-sm text-white/80">
              DAAD, Erasmus Mundus, Fulbright, Chevening, funded PhDs, SOPs and recommendation letters.
            </span>
          </span>
        </Link>
      ) : null}

      {items.length > 0 ? (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_280px]">
          <div className="flex flex-col">
            {lead ? (
              <div className="mb-4">
                <FeaturedStory
                  item={lead}
                  categoryName={category.name}
                  color={category.color}
                />
              </div>
            ) : null}
            {rest.map((item) =>
              item ? (
                <NewsCard
                  key={item.url}
                  item={item}
                  categoryName={category.name}
                  color={category.color}
                  layout="row"
                />
              ) : null,
            )}
          </div>
          <aside className="flex flex-col gap-3 lg:sticky lg:top-32 lg:self-start">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              More sections
            </h2>
            <div className="flex flex-wrap gap-2 lg:flex-col">
              {categories
                .filter((c) => c.slug !== category.slug)
                .map((c) => (
                  <Link
                    key={c.slug}
                    href={`/${c.slug}`}
                    className="flex items-center gap-2 rounded-sm border border-border/30 px-3 py-2 text-sm transition-colors hover:border-border hover:bg-muted"
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    {c.name}
                  </Link>
                ))}
            </div>
          </aside>
        </div>
      ) : (
        <EmptyState
          title="Nothing on this wire yet"
          message="This section's feeds didn't respond. They refresh every few minutes — check back shortly."
        />
      )}

      {pageCount > 1 ? (
        <nav
          aria-label="Pagination"
          className="flex items-center justify-between border-t border-border/40 pt-4 text-sm"
        >
          {previousDisabled ? (
            <span className="text-muted-foreground/50">← Newer</span>
          ) : (
            <Link
              href={page - 1 === 1 ? `/${slug}` : `/${slug}?page=${page - 1}`}
              className="font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              ← Newer
            </Link>
          )}
          <span className="text-muted-foreground">
            Page {page} of {pageCount}
          </span>
          {nextDisabled ? (
            <span className="text-muted-foreground/50">Older →</span>
          ) : (
            <Link
              href={`/${slug}?page=${page + 1}`}
              className="font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Older →
            </Link>
          )}
        </nav>
      ) : null}
    </main>
  );
}
