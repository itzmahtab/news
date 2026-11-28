import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { getGuide, guides, relatedGuides } from "@/lib/guides";
import { readingMinutes, renderMarkdown, slugify } from "@/lib/guides/markdown";
import { formatDate } from "@/lib/news";
import { absoluteUrl, site } from "@/lib/site";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { GuideCard, GuideCover } from "@/components/site/guide-card";
import { JsonLd } from "@/components/site/json-ld";
import { AdSlot } from "@/components/site/ad-slot";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return {};
  const url = absoluteUrl(`/guides/${guide.slug}`);
  return {
    title: guide.title,
    description: guide.description,
    keywords: guide.tags,
    authors: [{ name: site.author, url: absoluteUrl("/about") }],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url,
      publishedTime: guide.published,
      modifiedTime: guide.updated,
      authors: [site.author],
      tags: guide.tags,
    },
    twitter: { card: "summary_large_image", title: guide.title, description: guide.description },
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  const { html, headings } = renderMarkdown(guide.body);
  // Split the article roughly in half at an h2 so an in-article ad can sit between sections.
  const parts = html.split(/(?=<h2 )/);
  const mid = Math.max(1, Math.floor(parts.length / 2));
  const firstHalf = parts.slice(0, mid).join("");
  const secondHalf = parts.slice(mid).join("");
  const minutes = readingMinutes(guide.body);
  const related = relatedGuides(guide);
  const url = absoluteUrl(`/guides/${guide.slug}`);
  const toc = headings.filter((h) => h.level === 2);

  return (
    <main className="mx-auto flex w-full max-w-6xl grow flex-col gap-8 px-4 py-10 sm:px-6">
      <Breadcrumbs
        items={[
          { name: "Guides", href: "/guides" },
          { name: guide.title, href: `/guides/${guide.slug}` },
        ]}
      />

      <article className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="flex min-w-0 flex-col gap-6">
          <header className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              {guide.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/guides/tag/${slugify(tag)}`}
                  className="rounded-full border border-border/30 px-2.5 py-0.5 text-xs text-muted-foreground hover:border-border hover:text-foreground"
                >
                  {tag}
                </Link>
              ))}
            </div>
            <h1 className="font-heading text-3xl font-semibold leading-tight tracking-tight md:text-5xl">
              {guide.title}
            </h1>
            <p className="text-lg text-muted-foreground">{guide.description}</p>
            <div className="flex flex-wrap items-center gap-2 border-y border-border/30 py-3 text-sm text-muted-foreground">
              <span>
                By{" "}
                <Link href="/about" className="font-medium text-foreground hover:underline">
                  {site.author}
                </Link>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Updated <time dateTime={guide.updated}>{formatDate(guide.updated)}</time>
              </span>
              <span aria-hidden="true">·</span>
              <span>{minutes} min read</span>
            </div>
          </header>

          <GuideCover guide={guide} className="aspect-[21/9] rounded-sm" />

          {toc.length > 2 ? (
            <details className="rounded-sm border border-border/30 bg-muted/40 p-4 lg:hidden" open>
              <summary className="cursor-pointer text-sm font-semibold">In this guide</summary>
              <ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-5 text-sm">
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-muted-foreground hover:text-foreground">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          ) : null}

          <div className="prose-guide" dangerouslySetInnerHTML={{ __html: firstHalf }} />
          <AdSlot
            client={env.NEXT_PUBLIC_ADSENSE_CLIENT}
            slot={env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE}
            className="my-2"
          />
          <div className="prose-guide" dangerouslySetInnerHTML={{ __html: secondHalf }} />

          {guide.faq && guide.faq.length > 0 ? (
            <section aria-labelledby="faq" className="mt-6 flex flex-col gap-3">
              <h2 id="faq" className="font-heading text-2xl font-semibold tracking-tight">
                Frequently asked questions
              </h2>
              {guide.faq.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-sm border border-border/30 bg-card p-4 open:shadow-sm"
                >
                  <summary className="cursor-pointer list-none font-medium marker:hidden">
                    <span className="mr-2 inline-block transition-transform group-open:rotate-90">
                      ›
                    </span>
                    {item.question}
                  </summary>
                  <p className="mt-2 text-muted-foreground">{item.answer}</p>
                </details>
              ))}
            </section>
          ) : null}

          <aside className="rounded-sm border border-border/30 bg-muted/40 p-4 text-sm text-muted-foreground">
            <strong className="text-foreground">Disclaimer:</strong> scholarship rules, amounts and
            deadlines change every year. Always confirm details on the official program website
            before applying. Read our{" "}
            <Link href="/editorial-policy" className="underline">
              editorial policy
            </Link>
            .
          </aside>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-32 flex flex-col gap-6">
            {toc.length > 2 ? (
              <nav aria-label="Table of contents" className="flex flex-col gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  In this guide
                </h2>
                <ol className="flex flex-col gap-1.5 border-l border-border/30 text-sm">
                  {toc.map((h) => (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        className="-ml-px block border-l border-transparent pl-3 text-muted-foreground hover:border-foreground hover:text-foreground"
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}
            <Link
              href="/scholarships"
              className="rounded-sm bg-[#2f6b45] p-4 text-sm text-white transition-opacity hover:opacity-90"
            >
              <span className="block font-heading text-base font-semibold">
                Latest scholarship news →
              </span>
              <span className="text-white/80">New fully funded calls in Europe and the USA.</span>
            </Link>
          </div>
        </aside>
      </article>

      {related.length > 0 ? (
        <section aria-labelledby="related" className="flex flex-col gap-4 border-t border-border/40 pt-8">
          <h2 id="related" className="font-heading text-2xl font-semibold tracking-tight">
            Keep reading
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((g) => (
              <GuideCard key={g.slug} guide={g} />
            ))}
          </div>
        </section>
      ) : null}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: guide.title,
          description: guide.description,
          datePublished: guide.published,
          dateModified: guide.updated,
          mainEntityOfPage: url,
          url,
          image: [`${url}/opengraph-image`],
          keywords: guide.tags.join(", "),
          wordCount: guide.body.split(/\s+/).filter(Boolean).length,
          author: { "@type": "Organization", name: site.author, url: absoluteUrl("/about") },
          publisher: {
            "@type": "Organization",
            name: site.name,
            url: site.url,
            logo: { "@type": "ImageObject", url: absoluteUrl("/icon.png") },
          },
        }}
      />
      {guide.faq && guide.faq.length > 0 ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: guide.faq.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
          }}
        />
      ) : null}
    </main>
  );
}
