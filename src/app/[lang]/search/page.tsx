import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, Lightbulb, Search } from "lucide-react";
import { PageHeading } from "@/components/site/listing";
import { Chips, Pager } from "@/components/site/pager";
import { SearchBox } from "@/components/site/search-box";
import { Badge, EmptyState } from "@/components/ui";
import { popularTags } from "@/lib/data/public";
import { formatDate, formatNumber } from "@/lib/format";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { clampPage, hrefWith } from "@/lib/pagination";
import { rateLimit } from "@/lib/rate-limit";
import { ipHash } from "@/lib/request";
import { searchPosts, type SearchSort } from "@/lib/search";

const PER_PAGE = 10;

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const { lang } = await params;
  const q = (await searchParams).q;
  const t = isLocale(lang) ? getDictionary(lang) : null;
  return {
    title: typeof q === "string" && q ? `“${q.slice(0, 60)}” · ${t?.nav.search ?? "Search"}` : t?.search.title ?? "Search",
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 120);
  const category = typeof sp.category === "string" ? sp.category.slice(0, 60) : undefined;
  const tag = typeof sp.tag === "string" ? sp.tag.slice(0, 40) : undefined;
  const sort: SearchSort = sp.sort === "newest" || sp.sort === "oldest" ? sp.sort : "relevance";
  const page = clampPage(sp.page, 50);

  let result = null;
  let limited = false;
  if ([...q].length >= 2) {
    limited = !(await rateLimit(`search:${await ipHash()}`, 40, 60 * 1000));
    if (!limited) result = await searchPosts(lang, q, { category, tag, sort, limit: PER_PAGE, offset: (page - 1) * PER_PAGE });
  }
  const tags = result ? [] : await popularTags(lang, 20);
  const base = `/${lang}/search`;
  const state = { q, category, tag, sort: sort === "relevance" ? undefined : sort };
  const link = (over: Partial<typeof state> & { page?: number }) => hrefWith(base, { ...state, page: undefined, ...over });
  const pages = result ? Math.max(1, Math.ceil(result.total / PER_PAGE)) : 1;
  const facetTotal = result?.facets.reduce((a, f) => a + f.n, 0) ?? 0;

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
      <PageHeading title={t.search.title} color="mint" />
      <SearchBox
        locale={lang}
        defaultValue={q}
        hidden={{ category, tag }}
        t={{ placeholder: t.search.placeholder, submit: t.search.submit, suggestions: t.search.suggestions, clear: t.search.clear }}
      />
      <p className="mt-3 flex max-w-2xl items-start gap-2 text-sm text-muted [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
        <Lightbulb aria-hidden="true" /> {t.search.tips}
      </p>

      <div className="mt-10">
        {limited ? (
          <p className="text-danger" role="alert">{t.newsletter.rateLimited}</p>
        ) : result ? (
          <div className="grid gap-10 lg:grid-cols-12">
            <aside className="lg:col-span-3" aria-label={t.search.sections}>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{t.search.sections}</h2>
              <ul className="grid gap-1.5">
                <li>
                  <Link
                    href={link({ category: undefined })}
                    aria-current={!category ? "true" : undefined}
                    className={`flex items-center justify-between rounded-[0.5rem] px-3 py-2 text-sm font-medium ${!category ? "bg-ink text-paper dark:bg-paper dark:text-ink" : "hover:bg-surface-2"}`}
                  >
                    {t.search.anySection} <span className="font-mono text-xs">{formatNumber(facetTotal, lang)}</span>
                  </Link>
                </li>
                {result.facets.map((f) => (
                  <li key={f.slug}>
                    <Link
                      href={link({ category: f.slug })}
                      aria-current={category === f.slug ? "true" : undefined}
                      className={`flex items-center justify-between rounded-[0.5rem] px-3 py-2 text-sm font-medium ${category === f.slug ? "bg-ink text-paper dark:bg-paper dark:text-ink" : "hover:bg-surface-2"}`}
                    >
                      <span className="flex items-center gap-2">
                        <span className={`size-2.5 rounded-full ${{ pink: "bg-pink", blue: "bg-blue", yellow: "bg-yellow", mint: "bg-mint" }[f.color] ?? "bg-muted"}`} aria-hidden="true" />
                        {f.name}
                      </span>
                      <span className="font-mono text-xs">{formatNumber(f.n, lang)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>

            <div className="lg:col-span-9">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-sm text-muted" role="status">
                  {formatNumber(result.total, lang)} {t.search.results} “{result.parsed.normalized}” · {t.search.took} {formatNumber(result.tookMs, lang)} ms
                </p>
                <Chips
                  label={t.sort.label}
                  items={(["relevance", "newest", "oldest"] as const).map((k) => ({
                    href: link({ sort: k === "relevance" ? undefined : k }),
                    label: t.sort[k],
                    active: sort === k,
                  }))}
                />
              </div>
              {tag ? (
                <p className="mb-4 text-sm">
                  {t.tag.title}: <span className="font-mono">#{tag}</span>{" "}
                  <Link href={link({ tag: undefined })} className="font-semibold text-pink-ink hover:underline">×</Link>
                </p>
              ) : null}

              {result.hits.length ? (
                <ol className="grid gap-4">
                  {result.hits.map((h, i) => (
                    <li key={h.id} className="group grid gap-4 rounded-[0.5rem] border border-line bg-surface p-4 transition-shadow duration-150 hover:shadow-[5px_5px_0_0_var(--yellow)] sm:grid-cols-[1fr_9rem]">
                      <div className="flex min-w-0 flex-col gap-2">
                        <p className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted">
                          <span>#{formatNumber((page - 1) * PER_PAGE + i + 1, lang)}</span>
                          {h.category_name ? <Badge color={h.category_color ?? "muted"}>{h.category_name}</Badge> : null}
                          <time dateTime={new Date(h.published_at).toISOString()}>{formatDate(h.published_at, lang)}</time>
                          <span className="inline-flex items-center gap-1 [&_svg]:size-3.5"><Clock aria-hidden="true" /> {formatNumber(h.reading_min, lang)} {t.post.minRead}</span>
                        </p>
                        <h3 className="text-xl font-bold leading-snug [&_mark]:bg-yellow [&_mark]:text-ink">
                          <Link href={`/${lang}/post/${h.slug}`} className="group-hover:text-pink-ink" dangerouslySetInnerHTML={{ __html: h.titleHtml }} />
                        </h3>
                        <p className="text-sm leading-relaxed text-muted [&_mark]:rounded-sm [&_mark]:bg-yellow [&_mark]:px-0.5 [&_mark]:text-ink" dangerouslySetInnerHTML={{ __html: h.snippetHtml }} />
                      </div>
                      {h.cover_url ? (
                        <Link href={`/${lang}/post/${h.slug}`} tabIndex={-1} aria-hidden="true" className="hidden overflow-hidden rounded-[0.5rem] bg-surface-2 sm:block">
                          <img src={h.cover_url} alt="" loading="lazy" className="riso-img aspect-[4/3] h-full w-full object-cover" />
                        </Link>
                      ) : null}
                    </li>
                  ))}
                </ol>
              ) : (
                <EmptyState icon={<Search />} title={t.search.none} body={t.search.tips} />
              )}
              <Pager page={page} pages={pages} hrefFor={(p) => link({ page: p })} locale={lang} t={t} />
            </div>
          </div>
        ) : (
          <div className="grid gap-6">
            <p className="text-muted">{t.search.hint}</p>
            {tags.length ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">{t.blog.tags}</span>
                {tags.map((x) => (
                  <Link key={x.slug} href={`/${lang}/tag/${x.slug}`} className="rounded-full border-[1.5px] border-line px-3 py-1 font-mono text-xs hover:border-pink hover:bg-pink hover:text-paper">
                    #{x.name}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
