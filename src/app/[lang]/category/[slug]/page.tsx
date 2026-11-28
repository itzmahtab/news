import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTracker } from "@/components/site/client";
import { Listing, PageHeading } from "@/components/site/listing";
import { Chips } from "@/components/site/pager";
import { categoryCounts, categoryName, getCategories, getSettings, listPosts, parseSort } from "@/lib/data/public";
import { formatNumber } from "@/lib/format";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { clampPage, hrefWith } from "@/lib/pagination";

async function find(slug: string) {
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/category/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const c = await find(slug);
  if (!c) return {};
  const sp = await searchParams;
  const page = clampPage(sp.page);
  const t = getDictionary(lang);
  const name = categoryName(c, lang);
  return {
    title: page > 1 ? `${name} · ${t.pager.page} ${page}` : name,
    description: (lang === "bn" ? c.desc_bn : c.desc_en) ?? undefined,
    alternates: {
      canonical: `/${lang}/category/${slug}${page > 1 && !sp.sort ? `?page=${page}` : ""}`,
      languages: { en: `/en/category/${slug}`, bn: `/bn/category/${slug}` },
    },
    robots: sp.sort ? { index: false, follow: true } : undefined,
  };
}

const ink: Record<string, string> = {
  pink: "border-pink hover:bg-pink hover:text-paper",
  blue: "border-blue hover:bg-blue hover:text-paper",
  yellow: "border-yellow hover:bg-yellow hover:text-ink",
  mint: "border-mint hover:bg-mint hover:text-paper",
};

export default async function CategoryPage({ params, searchParams }: PageProps<"/[lang]/category/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const c = await find(slug);
  if (!c) notFound();
  const t = getDictionary(lang);
  const sp = await searchParams;
  const sort = parseSort(sp.sort);
  const requested = clampPage(sp.page);
  const [settings, categories, counts] = await Promise.all([getSettings(), getCategories(), categoryCounts(lang)]);
  const perPage = Number(settings.posts_per_page) || 9;
  const { items, total } = await listPosts(lang, { limit: perPage, offset: (requested - 1) * perPage, categoryId: c.id, sort });
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (requested > pages && total > 0) notFound();
  const base = `/${lang}/category/${slug}`;
  const link = (over: { sort?: string; page?: number }) => hrefWith(base, { sort: sort === "newest" ? undefined : sort, ...over });
  const others = categories.filter((o) => o.id !== c.id && counts.get(o.id));

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
      <ViewTracker path={base} locale={lang} />
      <PageHeading
        kicker={`${formatNumber(total, lang)} ${t.category.posts}`}
        title={categoryName(c, lang)}
        sub={lang === "bn" ? c.desc_bn : c.desc_en}
        color={c.color}
      />
      {total > 1 ? (
        <div className="mb-10">
          <Chips
            label={t.sort.label}
            items={(["newest", "oldest", "popular", "az"] as const).map((k) => ({
              href: link({ sort: k === "newest" ? undefined : k }),
              label: t.sort[k],
              active: sort === k,
            }))}
          />
        </div>
      ) : null}
      <Listing
        items={items}
        locale={lang}
        t={t}
        page={requested}
        pages={pages}
        hrefFor={(p) => link({ page: p })}
        empty={t.category.empty}
      />
      {others.length ? (
        <nav aria-label={t.category.other} className="mt-16">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted">{t.category.other}</h2>
          <ul className="flex flex-wrap gap-3">
            {others.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/${lang}/category/${o.slug}`}
                  className={`inline-flex items-center gap-2 rounded-[0.5rem] border-2 px-4 py-2 font-semibold transition-colors duration-150 ${ink[o.color]}`}
                >
                  {categoryName(o, lang)} <span className="font-mono text-xs opacity-70">{formatNumber(counts.get(o.id) ?? 0, lang)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
