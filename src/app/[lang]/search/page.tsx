import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Search } from "lucide-react";
import { PostCard } from "@/components/site/post-card";
import { PageHeading } from "@/components/site/listing";
import { Button, EmptyState, Input } from "@/components/ui";
import { listPosts } from "@/lib/data/public";
import { formatNumber } from "@/lib/format";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { rateLimit } from "@/lib/rate-limit";
import { ipHash } from "@/lib/request";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  const raw = (await searchParams).q;
  const q = (typeof raw === "string" ? raw : "").trim().slice(0, 80);
  let results = null;
  let limited = false;
  if (q.length >= 2) {
    limited = !(await rateLimit(`search:${await ipHash()}`, 30, 60 * 1000));
    if (!limited) results = await listPosts(lang, { limit: 30, q });
  }
  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
      <PageHeading title={t.search.title} color="mint" />
      <form role="search" action={`/${lang}/search`} className="mb-12 flex max-w-xl gap-2">
        <label htmlFor="q" className="sr-only">
          {t.search.placeholder}
        </label>
        <Input id="q" name="q" type="search" defaultValue={q} placeholder={t.search.placeholder} minLength={2} maxLength={80} />
        <Button type="submit" variant="ink">
          <Search aria-hidden="true" /> {t.search.submit}
        </Button>
      </form>
      {limited ? (
        <p className="text-danger">{t.newsletter.rateLimited}</p>
      ) : results ? (
        results.items.length ? (
          <>
            <p className="mb-6 font-mono text-sm text-muted" role="status">
              {formatNumber(results.total, lang)} {t.search.results} “{q}”
            </p>
            <div className="max-w-3xl">
              {results.items.map((p) => (
                <PostCard key={p.id} post={p} locale={lang} t={t} variant="row" />
              ))}
            </div>
          </>
        ) : (
          <EmptyState icon={<Search />} title={t.search.none} />
        )
      ) : (
        <p className="text-muted">{t.search.hint}</p>
      )}
    </div>
  );
}
