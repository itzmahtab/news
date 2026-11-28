import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { X } from "lucide-react";
import { ViewTracker } from "@/components/site/client";
import { Listing, PageHeading } from "@/components/site/listing";
import { Chips } from "@/components/site/pager";
import { categoryCounts, categoryName, getCategories, listPosts, parseSort, popularTags, postYears, type SortKey } from "@/lib/data/public";
import { formatNumber } from "@/lib/format";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { clampPage, hrefWith } from "@/lib/pagination";

const PER_PAGE = 12;

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/blog">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  const sp = await searchParams;
  const page = clampPage(sp.page);
  const filtered = Boolean(sp.category || sp.tag || sp.year || sp.sort);
  return {
    title: page > 1 ? `${t.blog.title} · ${t.pager.page} ${page}` : t.blog.title,
    description: t.blog.sub,
    alternates: {
      canonical: page > 1 && !filtered ? `/${lang}/blog?page=${page}` : `/${lang}/blog`,
      languages: { en: "/en/blog", bn: "/bn/blog" },
    },
    // Filter combinations are useful for readers, not for the index.
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function BlogIndex({ params, searchParams }: PageProps<"/[lang]/blog">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  const sp = await searchParams;

  const [categories, counts, years, tags] = await Promise.all([getCategories(), categoryCounts(lang), postYears(lang), popularTags(lang, 16)]);
  const category = typeof sp.category === "string" ? categories.find((c) => c.slug === sp.category) : undefined;
  const tag = typeof sp.tag === "string" ? tags.find((x) => x.slug === sp.tag)?.slug ?? sp.tag.slice(0, 40) : undefined;
  const year = Number(sp.year) && years.some((y) => y.year === Number(sp.year)) ? Number(sp.year) : undefined;
  const sort: SortKey = parseSort(sp.sort);
  const requested = clampPage(sp.page);

  const { items, total } = await listPosts(lang, {
    limit: PER_PAGE,
    offset: (requested - 1) * PER_PAGE,
    categoryId: category?.id,
    tagSlug: tag,
    year,
    sort,
  });
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  if (requested > pages && total > 0) notFound();
  const page = requested;

  const state = { category: category?.slug, tag, year, sort: sort === "newest" ? undefined : sort };
  const base = `/${lang}/blog`;
  const link = (over: Partial<typeof state> & { page?: number }) => hrefWith(base, { ...state, page: undefined, ...over });
  const totalAll = [...counts.values()].reduce((a, b) => a + b, 0);
  const from = total ? (page - 1) * PER_PAGE + 1 : 0;
  const to = Math.min(page * PER_PAGE, total);
  const filtered = Boolean(category || tag || year || sort !== "newest");

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
      <ViewTracker path={`/${lang}/blog`} locale={lang} />
      <PageHeading kicker={`${formatNumber(total, lang)} ${t.category.posts}`} title={t.blog.title} sub={t.blog.sub} color="yellow" />

      <section aria-label={t.sort.label} className="mb-10 grid gap-4 rounded-[0.5rem] border-2 border-fg bg-surface p-4 sm:p-5">
        <Chips
          label={t.nav.categories}
          items={[
            { href: link({ category: undefined }), label: t.blog.all, active: !category, count: formatNumber(totalAll, lang) },
            ...categories
              .filter((c) => counts.get(c.id))
              .map((c) => ({
                href: link({ category: c.slug }),
                label: categoryName(c, lang),
                active: category?.id === c.id,
                count: formatNumber(counts.get(c.id) ?? 0, lang),
                color: c.color,
              })),
          ]}
        />
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <Chips
            label={t.sort.label}
            items={(["newest", "oldest", "popular", "az"] as const).map((k) => ({
              href: link({ sort: k === "newest" ? undefined : k }),
              label: t.sort[k],
              active: sort === k,
            }))}
          />
          {years.length > 1 ? (
            <Chips
              label={t.blog.year}
              items={[
                { href: link({ year: undefined }), label: t.blog.all, active: !year },
                ...years.map((y) => ({ href: link({ year: y.year }), label: formatNumber(y.year, lang).replace(/[,،]/g, ""), active: year === y.year, count: formatNumber(y.n, lang) })),
              ]}
            />
          ) : null}
        </div>
        {tags.length ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-4">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted">{t.blog.tags}</span>
            {tags.map((x) => (
              <Link
                key={x.slug}
                href={link({ tag: tag === x.slug ? undefined : x.slug })}
                scroll={false}
                aria-current={tag === x.slug ? "true" : undefined}
                className={
                  tag === x.slug
                    ? "rounded-full bg-pink px-2.5 py-0.5 font-mono text-xs text-paper"
                    : "rounded-full border-[1.5px] border-line px-2.5 py-0.5 font-mono text-xs hover:border-pink"
                }
              >
                #{x.name}
              </Link>
            ))}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 font-mono text-xs text-muted" role="status">
          <span>
            {t.blog.showing} {formatNumber(from, lang)}–{formatNumber(to, lang)} {t.blog.of} {formatNumber(total, lang)}
          </span>
          {filtered ? (
            <Link href={base} className="inline-flex items-center gap-1 font-sans text-sm font-semibold text-pink-ink hover:underline [&_svg]:size-3.5">
              <X aria-hidden="true" /> {t.blog.clear}
            </Link>
          ) : null}
        </div>
      </section>

      <Listing items={items} locale={lang} t={t} page={page} pages={pages} hrefFor={(p) => link({ page: p })} empty={t.category.empty} />
    </div>
  );
}
