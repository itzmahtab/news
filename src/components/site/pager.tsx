import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cx } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { pageWindow } from "@/lib/pagination";

/** Numbered pagination: ← 1 … 4 5 [6] 7 8 … 20 → (links, no JS). */
export function Pager({
  page,
  pages,
  hrefFor,
  locale,
  t,
}: {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
  locale: Locale;
  t: Dictionary;
}) {
  if (pages <= 1) return null;
  const cell = "grid h-10 min-w-10 place-items-center rounded-[0.5rem] px-3 text-sm font-semibold transition-colors duration-150";
  return (
    <nav aria-label={t.pager.label} className="mt-14 flex flex-wrap items-center justify-center gap-1.5 border-t-2 border-dashed border-line pt-8">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className={cx(cell, "mr-auto gap-1.5 border-[1.5px] border-line hover:bg-surface-2 [&_svg]:size-4")}>
          <span className="inline-flex items-center gap-1.5"><ArrowLeft aria-hidden="true" /> {t.pager.prev}</span>
        </Link>
      ) : (
        <span className="mr-auto" />
      )}
      {pageWindow(page, pages).map((n, i) =>
        n === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-muted" aria-hidden="true">…</span>
        ) : (
          <Link
            key={n}
            href={hrefFor(n)}
            aria-label={`${t.pager.page} ${n}`}
            aria-current={n === page ? "page" : undefined}
            className={cx(cell, n === page ? "bg-pink text-paper" : "border-[1.5px] border-line hover:bg-yellow hover:text-ink")}
          >
            {formatNumber(n, locale)}
          </Link>
        ),
      )}
      {page < pages ? (
        <Link href={hrefFor(page + 1)} rel="next" className={cx(cell, "ml-auto bg-ink text-paper hover:bg-pink dark:bg-paper dark:text-ink [&_svg]:size-4")}>
          <span className="inline-flex items-center gap-1.5">{t.pager.next} <ArrowRight aria-hidden="true" /></span>
        </Link>
      ) : (
        <span className="ml-auto" />
      )}
    </nav>
  );
}

/** Pill links used for sort / filter choices. */
export function Chips({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: React.ReactNode; active: boolean; count?: React.ReactNode; color?: string }[];
}) {
  const ink: Record<string, string> = { pink: "bg-pink text-paper", blue: "bg-blue text-paper", yellow: "bg-yellow text-ink", mint: "bg-mint text-paper" };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted">{label}</span>
      {items.map((it, i) => (
        <Link
          key={i}
          href={it.href}
          aria-current={it.active ? "true" : undefined}
          scroll={false}
          className={cx(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium transition-colors duration-150",
            it.active ? (it.color ? ink[it.color] : "bg-ink text-paper dark:bg-paper dark:text-ink") : "border-[1.5px] border-line hover:bg-surface-2",
          )}
        >
          {it.label}
          {it.count !== undefined ? <span className="font-mono text-xs opacity-80">{it.count}</span> : null}
        </Link>
      ))}
    </div>
  );
}
