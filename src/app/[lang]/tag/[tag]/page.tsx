import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing, PageHeading } from "@/components/site/listing";
import { getTag, listPosts } from "@/lib/data/public";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]/tag/[tag]">): Promise<Metadata> {
  const { lang, tag } = await params;
  return { title: `#${decodeURIComponent(tag)}`, alternates: { canonical: `/${lang}/tag/${tag}` }, robots: { index: false } };
}

export default async function TagPage({ params, searchParams }: PageProps<"/[lang]/tag/[tag]">) {
  const { lang, tag: rawTag } = await params;
  if (!isLocale(lang)) notFound();
  const tag = await getTag(decodeURIComponent(rawTag));
  if (!tag) notFound();
  const t = getDictionary(lang);
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const perPage = 12;
  const { items, total } = await listPosts(lang, { limit: perPage, offset: (page - 1) * perPage, tagSlug: tag.slug });
  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
      <PageHeading kicker={t.tag.title} title={`#${tag.name}`} color="blue" />
      <Listing
        items={items}
        locale={lang}
        t={t}
        page={page}
        pages={Math.max(1, Math.ceil(total / perPage))}
        hrefFor={(p) => `/${lang}/tag/${tag.slug}?page=${p}`}
        empty={t.category.empty}
      />
    </div>
  );
}
