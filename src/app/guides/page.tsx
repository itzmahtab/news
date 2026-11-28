import type { Metadata } from "next";
import { guidePageCount, guidesForPage } from "@/lib/guides";
import { GuidesListing } from "@/components/site/guides-listing";
import { absoluteUrl } from "@/lib/site";

const title = "Fully Funded Scholarship Guides for Europe and the USA";
const description =
  "In-depth, practical guides to fully funded master's and PhD scholarships in Europe and the USA: DAAD, Erasmus Mundus, Fulbright, Chevening, funded PhDs and application tips.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl("/guides") },
  openGraph: { title, description, url: absoluteUrl("/guides"), type: "website" },
};

export default function GuidesPage() {
  return (
    <GuidesListing
      title="Scholarship guides"
      intro="Practical, independent guides to winning fully funded master's and PhD places in Europe and the USA – from choosing programs to writing your statement of purpose."
      guides={guidesForPage(1)}
      page={1}
      pageCount={guidePageCount()}
      hrefFor={(n) => (n === 1 ? "/guides" : `/guides/page/${n}`)}
      crumbs={[{ name: "Guides", href: "/guides" }]}
    />
  );
}
