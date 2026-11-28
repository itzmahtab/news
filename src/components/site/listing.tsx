import { ArrowLeft, ArrowRight, Inbox } from "lucide-react";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { PostCard as Post } from "@/lib/data/public";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { PostCard } from "./post-card";

export function Listing({
  items,
  locale,
  t,
  page,
  pages,
  hrefFor,
  empty,
}: {
  items: Post[];
  locale: Locale;
  t: Dictionary;
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
  empty: string;
}) {
  if (!items.length) return <EmptyState icon={<Inbox />} title={empty} />;
  const [first, ...rest] = items;
  return (
    <>
      <div className="grid gap-x-8 gap-y-12 md:grid-cols-12">
        <PostCard post={first} locale={locale} t={t} variant="wide" className="md:col-span-7" />
        <div className="md:col-span-5">
          {rest.slice(0, 3).map((p) => (
            <PostCard key={p.id} post={p} locale={locale} t={t} variant="row" />
          ))}
        </div>
        {rest.slice(3).map((p, i) => (
          <PostCard key={p.id} post={p} locale={locale} t={t} className={i % 3 === 0 ? "md:col-span-6" : "md:col-span-3"} />
        ))}
      </div>
      {pages > 1 ? (
        <nav className="mt-14 flex items-center justify-between gap-4" aria-label="Pagination">
          {page > 1 ? (
            <ButtonLink href={hrefFor(page - 1)} variant="ghost">
              <ArrowLeft /> {t.home.newer}
            </ButtonLink>
          ) : <span />}
          <span className="font-mono text-sm text-muted">
            {formatNumber(page, locale)} / {formatNumber(pages, locale)}
          </span>
          {page < pages ? (
            <ButtonLink href={hrefFor(page + 1)} variant="ghost">
              {t.home.more} <ArrowRight />
            </ButtonLink>
          ) : <span />}
        </nav>
      ) : null}
    </>
  );
}

const bar: Record<string, string> = { pink: "bg-pink", blue: "bg-blue", yellow: "bg-yellow", mint: "bg-mint" };

export function PageHeading({ kicker, title, sub, color = "pink" }: { kicker?: string; title: string; sub?: string | null; color?: string }) {
  return (
    <header className="grid gap-3 py-[clamp(2.5rem,6vw,4.5rem)]">
      {kicker ? <p className="font-mono text-xs uppercase tracking-wider text-muted">{kicker}</p> : null}
      <h1 className="misreg text-[clamp(2.5rem,5vw,4rem)] font-bold leading-[1.05] tracking-tight" data-text={title}>
        {title}
      </h1>
      <span className={`block h-2 w-24 ${bar[color] ?? bar.pink}`} aria-hidden="true" />
      {sub ? <p className="max-w-[60ch] text-lg text-muted">{sub}</p> : null}
    </header>
  );
}
