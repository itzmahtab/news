import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { guidePageCount, guidesForPage } from "@/lib/guides";
import { GuidesListing } from "@/components/site/guides-listing";
import { absoluteUrl } from "@/lib/site";

interface Props {
  params: Promise<{ page: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return Array.from({ length: guidePageCount() - 1 }, (_, i) => ({
    page: String(i + 2),
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  const url = absoluteUrl(`/guides/page/${page}`);
  return {
    title: `Scholarship Guides – Page ${page}`,
    description: `Page ${page} of our guides to fully funded scholarships in Europe and the USA.`,
    alternates: { canonical: url },
    openGraph: { url },
  };
}

export default async function GuidesPagedPage({ params }: Props) {
  const { page: raw } = await params;
  const page = Number(raw);
  if (page === 1) permanentRedirect("/guides");
  if (!Number.isInteger(page) || page < 1 || page > guidePageCount()) notFound();

  return (
    <GuidesListing
      title="Scholarship guides"
      intro="More practical guides to fully funded study in Europe and the USA."
      guides={guidesForPage(page)}
      page={page}
      pageCount={guidePageCount()}
      hrefFor={(n) => (n === 1 ? "/guides" : `/guides/page/${n}`)}
      crumbs={[
        { name: "Guides", href: "/guides" },
        { name: `Page ${page}`, href: `/guides/page/${page}` },
      ]}
    />
  );
}
