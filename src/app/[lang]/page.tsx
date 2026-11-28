import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Newspaper } from "lucide-react";
import { ViewTracker } from "@/components/site/client";
import { PostCard } from "@/components/site/post-card";
import { ButtonLink, EmptyState, cx } from "@/components/ui";
import { categoryName, getCategories, getFeatured, getSettings, listPosts } from "@/lib/data/public";
import { formatDate, formatNumber } from "@/lib/format";
import { isLocale, otherLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

const inkBg: Record<string, string> = {
  pink: "bg-pink text-paper",
  blue: "bg-blue text-paper",
  yellow: "bg-yellow text-ink",
  mint: "bg-mint text-paper",
};

export default async function Home({ params, searchParams }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const t = getDictionary(lang);
  const settings = await getSettings();
  const perPage = Number(settings.posts_per_page) || 9;

  const [featured, categories] = await Promise.all([getFeatured(lang), getCategories()]);
  const { items, total } = await listPosts(lang, {
    limit: perPage,
    offset: (page - 1) * perPage,
    excludeId: featured?.id,
  });
  const pages = Math.max(1, Math.ceil(total / perPage));

  if (!featured) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
        <EmptyState
          icon={<Newspaper />}
          title={t.home.empty}
          body={t.home.emptyHint}
          action={<ButtonLink href={`/${otherLocale(lang)}`} variant="ghost">{t.home.readOther}</ButtonLink>}
        />
      </div>
    );
  }

  const [lead, second, ...rest] = items;

  return (
    <>
      <ViewTracker path={`/${lang}`} locale={lang} />
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Masthead strip */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line py-4 font-mono text-xs uppercase tracking-wider text-muted">
          <span>
            {t.home.issue} {formatNumber(total + 1, lang)}
          </span>
          <span>{formatDate(Date.now(), lang)}</span>
        </div>

        {page === 1 ? (
          <section aria-label={t.home.featured} className="py-[clamp(2.5rem,6vw,5rem)]">
            <PostCard post={featured} locale={lang} t={t} variant="hero" />
          </section>
        ) : null}

        <section aria-labelledby="latest" className={cx(page === 1 ? "" : "pt-12")}>
          <h2 id="latest" className="mb-8 flex items-center gap-3 text-2xl font-bold tracking-tight">
            <span className="inline-block h-3 w-10 bg-pink" aria-hidden="true" />
            {t.home.latest}
          </h2>

          {/* Asymmetric grid: wide lead + tall second, then a 2:1 rhythm. */}
          <div className="grid gap-x-8 gap-y-12 md:grid-cols-12">
            {lead ? <PostCard post={lead} locale={lang} t={t} variant="wide" className="md:col-span-7" /> : null}
            {second ? <PostCard post={second} locale={lang} t={t} className="md:col-span-5 md:mt-16" /> : null}
            {rest.length ? (
              <div className="md:col-span-8">
                {rest.map((p) => (
                  <PostCard key={p.id} post={p} locale={lang} t={t} variant="row" />
                ))}
              </div>
            ) : null}
            <aside className={cx("md:col-span-4", rest.length ? "" : "md:col-start-9")} aria-labelledby="sections">
              <h2 id="sections" className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted">
                {t.home.sections}
              </h2>
              <ul className="grid gap-3">
                {categories.map((c, i) => (
                  <li key={c.id}>
                    <Link
                      href={`/${lang}/category/${c.slug}`}
                      className={cx(
                        "flex items-center justify-between rounded-[0.5rem] px-4 py-3 font-semibold transition-transform duration-150 hover:-translate-y-0.5",
                        inkBg[c.color],
                        i % 2 ? "ml-4" : "mr-4",
                      )}
                    >
                      {categoryName(c, lang)}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </section>

        {pages > 1 ? (
          <nav className="mt-14 flex items-center justify-between gap-4" aria-label="Pagination">
            {page > 1 ? (
              <ButtonLink href={`/${lang}?page=${page - 1}`} variant="ghost">
                <ArrowLeft /> {t.home.newer}
              </ButtonLink>
            ) : <span />}
            <span className="font-mono text-sm text-muted">
              {formatNumber(page, lang)} / {formatNumber(pages, lang)}
            </span>
            {page < pages ? (
              <ButtonLink href={`/${lang}?page=${page + 1}`} variant="ghost">
                {t.home.more} <ArrowRight />
              </ButtonLink>
            ) : <span />}
          </nav>
        ) : null}
      </div>
    </>
  );
}
