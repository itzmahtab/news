import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTracker } from "@/components/site/client";
import { Listing, PageHeading } from "@/components/site/listing";
import { categoryName, getCategories, getSettings, listPosts } from "@/lib/data/public";
import { formatNumber } from "@/lib/format";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

async function find(slug: string) {
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/category/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const c = await find(slug);
  if (!c) return {};
  return {
    title: categoryName(c, lang),
    description: (lang === "bn" ? c.desc_bn : c.desc_en) ?? undefined,
    alternates: {
      canonical: `/${lang}/category/${slug}`,
      languages: { en: `/en/category/${slug}`, bn: `/bn/category/${slug}` },
    },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[lang]/category/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const c = await find(slug);
  if (!c) notFound();
  const t = getDictionary(lang);
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const perPage = Number((await getSettings()).posts_per_page) || 9;
  const { items, total } = await listPosts(lang, { limit: perPage, offset: (page - 1) * perPage, categoryId: c.id });
  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
      <ViewTracker path={`/${lang}/category/${slug}`} locale={lang} />
      <PageHeading
        kicker={`${formatNumber(total, lang)} ${t.category.posts}`}
        title={categoryName(c, lang)}
        sub={lang === "bn" ? c.desc_bn : c.desc_en}
        color={c.color}
      />
      <Listing
        items={items}
        locale={lang}
        t={t}
        page={page}
        pages={Math.max(1, Math.ceil(total / perPage))}
        hrefFor={(p) => `/${lang}/category/${slug}?page=${p}`}
        empty={t.category.empty}
      />
    </div>
  );
}
