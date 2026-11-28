import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allTags, guidesByTag } from "@/lib/guides";
import { GuidesListing } from "@/components/site/guides-listing";
import { absoluteUrl } from "@/lib/site";

interface Props {
  params: Promise<{ tag: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return allTags().map((tag) => ({ tag: tag.slug }));
}

function findTag(slug: string) {
  return allTags().find((t) => t.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag: slug } = await params;
  const tag = findTag(slug);
  if (!tag) return {};
  const url = absoluteUrl(`/guides/tag/${slug}`);
  const title = `${tag.name} – Scholarship Guides`;
  const description = `${tag.count} guide${tag.count === 1 ? "" : "s"} about ${tag.name.toLowerCase()} for students seeking fully funded study in Europe and the USA.`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url },
  };
}

export default async function TagPage({ params }: Props) {
  const { tag: slug } = await params;
  const tag = findTag(slug);
  if (!tag) notFound();
  const list = guidesByTag(slug);

  return (
    <GuidesListing
      title={tag.name}
      intro={`All our guides tagged “${tag.name}”.`}
      guides={list}
      page={1}
      pageCount={1}
      hrefFor={() => `/guides/tag/${slug}`}
      crumbs={[
        { name: "Guides", href: "/guides" },
        { name: tag.name, href: `/guides/tag/${slug}` },
      ]}
      activeTag={slug}
    />
  );
}
