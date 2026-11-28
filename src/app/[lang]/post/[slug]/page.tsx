import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Languages, Mail } from "lucide-react";
import { CommentForm } from "@/components/site/comment-form";
import { CopyLink, ViewTracker } from "@/components/site/client";
import { PostCard } from "@/components/site/post-card";
import { Badge, ButtonLink, EmptyState } from "@/components/ui";
import { getDB } from "@/lib/cf";
import { getApprovedComments, getPostBySlug, listPosts } from "@/lib/data/public";
import { formatDate, formatNumber } from "@/lib/format";
import { isLocale, localeLabel, otherLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { extractToc, plainText, renderMarkdown, splitPages } from "@/lib/markdown";
import { resolveUnsplash, unsplashRefsInMarkdown } from "@/lib/unsplash";

function decode(slug: string) {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/post/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const pageNo = Math.max(1, Number((await searchParams).page) || 1);
  if (!isLocale(lang)) return {};
  const post = await getPostBySlug(lang, decode(slug));
  if (!post) return {};
  const description = post.seo_desc || post.excerpt || plainText(post.body);
  const languages = Object.fromEntries(post.alternates.map((a) => [a.locale, `/${a.locale}/post/${a.slug}`]));
  return {
    title: pageNo > 1 ? `${post.seo_title || post.title} (${pageNo})` : post.seo_title || post.title,
    description,
    alternates: { canonical: `/${lang}/post/${post.slug}${pageNo > 1 ? `?page=${pageNo}` : ""}`, languages },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      publishedTime: new Date(post.published_at).toISOString(),
      modifiedTime: new Date(post.updated_at).toISOString(),
      authors: [post.author_name],
      images: post.cover_url ? [{ url: post.cover_url }] : undefined,
    },
    twitter: { card: "summary_large_image", title: post.title, description },
  };
}

/** Slug exists in the other language? Send the reader to the matching translation. */
async function findTranslation(locale: Locale, slug: string) {
  const db = await getDB();
  return db
    .prepare(
      `SELECT t2.slug FROM post_translations t1
       JOIN post_translations t2 ON t2.post_id = t1.post_id AND t2.locale = ?
       WHERE t1.slug = ? LIMIT 1`,
    )
    .bind(locale, slug)
    .first<{ slug: string }>();
}

export default async function PostPage({ params, searchParams }: PageProps<"/[lang]/post/[slug]">) {
  const { lang, slug: rawSlug } = await params;
  const requestedPage = Math.max(1, Number((await searchParams).page) || 1);
  if (!isLocale(lang)) notFound();
  const slug = decode(rawSlug);
  const t = getDictionary(lang);
  const post = await getPostBySlug(lang, slug);

  if (!post) {
    const translated = await findTranslation(lang, slug);
    if (translated) redirect(`/${lang}/post/${encodeURIComponent(translated.slug)}`);
    // Exists only in the other language?
    const other = otherLocale(lang);
    const inOther = await getPostBySlug(other, slug);
    if (!inOther) notFound();
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
        <EmptyState
          icon={<Languages />}
          title={t.home.empty}
          body={inOther.title}
          action={
            <ButtonLink href={`/${other}/post/${inOther.slug}`} variant="primary">
              {t.post.alsoIn}: {localeLabel[other]}
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const [comments, related] = await Promise.all([
    getApprovedComments(post.id),
    post.category_id ? listPosts(lang, { limit: 3, categoryId: post.category_id, excludeId: post.id }) : null,
  ]);
  const bodyPages = splitPages(post.body);
  const pageCount = bodyPages.length;
  if (requestedPage > pageCount) notFound();
  const pageNo = requestedPage;
  const pageBody = bodyPages[pageNo - 1];
  const photos = await resolveUnsplash(unsplashRefsInMarkdown(pageBody));
  const html = renderMarkdown(pageBody, photos);
  const toc = extractToc(pageBody);
  const pageHref = (n: number) => `/${lang}/post/${post.slug}${n > 1 ? `?page=${n}` : ""}`;
  const alt = post.alternates.find((a) => a.locale !== lang);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: new Date(post.published_at).toISOString(),
    dateModified: new Date(post.updated_at).toISOString(),
    inLanguage: lang,
    author: { "@type": "Person", name: post.author_name },
    image: post.cover_url ?? undefined,
  };

  return (
    <>
      <ViewTracker path={pageHref(pageNo)} postId={post.id} locale={lang} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <header className="grid gap-8 py-[clamp(2rem,5vw,4rem)] md:grid-cols-12 md:items-end">
          <div className="flex flex-col gap-5 md:col-span-7">
            <Link href={`/${lang}`} className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted hover:text-pink-ink [&_svg]:size-4">
              <ArrowLeft aria-hidden="true" /> {t.post.back}
            </Link>
            {post.category_name ? (
              <Link href={`/${lang}/category/${post.category_slug}`} className="self-start">
                <Badge color={post.category_color ?? "muted"}>{post.category_name}</Badge>
              </Link>
            ) : null}
            <h1 className="misreg text-[clamp(2.5rem,5vw,4rem)] font-bold leading-[1.05] tracking-tight" data-text={post.title}>
              {post.title}
            </h1>
            <p className="max-w-[60ch] text-xl text-muted">{post.excerpt}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line py-3 font-mono text-xs text-muted">
              <span>
                {t.post.by} <strong className="font-semibold text-fg">{post.author_name}</strong>
              </span>
              <time dateTime={new Date(post.published_at).toISOString()}>
                {t.post.publishedOn} {formatDate(post.published_at, lang)}
              </time>
              <span>
                {formatNumber(post.reading_min, lang)} {t.post.minRead}
              </span>
              <CopyLink label={t.post.share} done={t.post.copied} />
            </div>
            {alt ? (
              <Link
                href={`/${alt.locale}/post/${alt.slug}`}
                hrefLang={alt.locale}
                className="inline-flex items-center gap-2 self-start rounded-[0.5rem] bg-blue px-3 py-1.5 text-sm font-semibold text-paper hover:bg-pink [&_svg]:size-4"
              >
                <Languages aria-hidden="true" /> {t.post.alsoIn}: <span lang={alt.locale}>{localeLabel[alt.locale]}</span>
              </Link>
            ) : null}
          </div>
          {post.cover_url ? (
            <div className="md:col-span-5">
              <div className={`plate plate-${post.category_color ?? "pink"} overflow-hidden rounded-[0.5rem] bg-surface-2 md:rotate-1`}>
                <img src={post.cover_url} alt={post.cover_credit?.alt ?? ""} className="riso-img aspect-[4/3] w-full object-cover" fetchPriority="high" />
              </div>
              {post.cover_credit ? (
                <p className="mt-3 text-right text-xs text-muted">
                  Photo by{" "}
                  <a href={post.cover_credit.authorUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2 hover:text-pink-ink">
                    {post.cover_credit.author}
                  </a>{" "}
                  on{" "}
                  <a href={post.cover_credit.photoUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2 hover:text-pink-ink">
                    Unsplash
                  </a>
                </p>
              ) : null}
            </div>
          ) : (
            <div className="hidden md:col-span-5 md:block" aria-hidden="true">
              <div className={`plate plate-${post.category_color ?? "pink"} halftone aspect-[4/3] w-full rounded-[0.5rem] bg-[color-mix(in_srgb,var(--yellow)_35%,var(--surface-2))] text-pink md:rotate-1`} />
            </div>
          )}
        </header>

        <div className="grid gap-10 md:grid-cols-12">
          {toc.length > 1 ? (
            <nav aria-label="Contents" className="hidden md:col-span-3 md:block">
              <ol className="sticky top-28 grid gap-2 border-l-4 border-yellow pl-4 text-sm">
                {toc.map((h) => (
                  <li key={h.id} className={h.depth === 3 ? "pl-3" : ""}>
                    <a href={`#${h.id}`} className="text-muted transition-colors duration-150 hover:text-pink-ink">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <div className={toc.length > 1 ? "md:col-span-9" : "md:col-span-9 md:col-start-2"}>
            {pageCount > 1 ? (
              <p className="mb-6 font-mono text-xs uppercase tracking-wider text-muted">
                {t.post.page} {formatNumber(pageNo, lang)} / {formatNumber(pageCount, lang)}
              </p>
            ) : null}
            <div className="prose-riso" dangerouslySetInnerHTML={{ __html: html }} />
            {pageCount > 1 ? (
              <nav aria-label={t.post.pages} className="mt-12 flex flex-wrap items-center gap-2 border-t-2 border-dashed border-line pt-6">
                {pageNo > 1 ? (
                  <Link href={pageHref(pageNo - 1)} rel="prev" className="mr-2 inline-flex h-10 items-center gap-1.5 rounded-[0.5rem] border-[1.5px] border-line px-4 text-sm font-semibold hover:bg-surface-2 [&_svg]:size-4">
                    <ArrowLeft aria-hidden="true" /> {t.post.prevPage}
                  </Link>
                ) : null}
                {bodyPages.map((_, i) => (
                  <Link
                    key={i}
                    href={pageHref(i + 1)}
                    aria-current={i + 1 === pageNo ? "page" : undefined}
                    className={i + 1 === pageNo ? "grid size-10 place-items-center rounded-[0.5rem] bg-pink font-semibold text-paper" : "grid size-10 place-items-center rounded-[0.5rem] border-[1.5px] border-line font-semibold hover:bg-yellow hover:text-ink"}
                  >
                    {formatNumber(i + 1, lang)}
                  </Link>
                ))}
                {pageNo < pageCount ? (
                  <Link href={pageHref(pageNo + 1)} rel="next" className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-[0.5rem] bg-ink px-4 text-sm font-semibold text-paper hover:bg-pink dark:bg-paper dark:text-ink [&_svg]:size-4">
                    {t.post.nextPage} <ArrowRight aria-hidden="true" />
                  </Link>
                ) : null}
              </nav>
            ) : null}

            {post.tags.length ? (
              <div className="mt-10 flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">{t.post.tags}:</span>
                {post.tags.map((tag) => (
                  <Link
                    key={tag.slug}
                    href={`/${lang}/tag/${tag.slug}`}
                    className="rounded-full border-[1.5px] border-line px-3 py-1 font-mono text-xs transition-colors duration-150 hover:border-pink hover:bg-pink hover:text-paper"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            ) : null}

            <section aria-labelledby="letters" className="mt-16 max-w-[72ch]">
              <h2 id="letters" className="mb-6 flex items-center gap-2 text-2xl font-bold [&_svg]:size-5">
                <Mail aria-hidden="true" className="text-pink" /> {t.comments.title}
                <span className="font-mono text-sm font-normal text-muted">({formatNumber(comments.length, lang)})</span>
              </h2>
              {comments.length ? (
                <ol className="mb-10 grid gap-4">
                  {comments.map((c) => (
                    <li key={c.id} className="rounded-[0.5rem] border border-line bg-surface p-4">
                      <p className="mb-1 text-sm">
                        <strong>{c.name}</strong>{" "}
                        <time className="font-mono text-xs text-muted" dateTime={new Date(c.created_at).toISOString()}>
                          {formatDate(c.created_at, lang)}
                        </time>
                      </p>
                      <p className="whitespace-pre-line">{c.body}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mb-8 text-muted">{t.comments.none}</p>
              )}
              {post.allow_comments ? (
                <CommentForm postId={post.id} locale={lang} t={t.comments} />
              ) : (
                <p className="text-muted">{t.comments.closed}</p>
              )}
            </section>
          </div>
        </div>

        {related && related.items.length ? (
          <section aria-labelledby="related" className="mt-[clamp(4rem,8vw,6rem)] border-t-2 border-fg pt-10">
            <h2 id="related" className="mb-8 text-2xl font-bold tracking-tight">
              {t.post.related}
            </h2>
            <div className="grid gap-10 md:grid-cols-12">
              {related.items.map((p, i) => (
                <PostCard key={p.id} post={p} locale={lang} t={t} className={i === 0 ? "md:col-span-6" : "md:col-span-3"} />
              ))}
            </div>
          </section>
        ) : null}
      </article>
    </>
  );
}
