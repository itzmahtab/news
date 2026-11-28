import Link from "next/link";
import type { Guide } from "@/lib/guides/types";
import { readingMinutes } from "@/lib/guides/markdown";
import { formatDate } from "@/lib/news";

export function GuideCover({
  guide,
  className = "",
  showTitle = true,
}: {
  guide: Guide;
  className?: string;
  showTitle?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex flex-col justify-end overflow-hidden p-5 ${className}`}
      style={{
        backgroundColor: guide.color ?? "#2f6b45",
        backgroundImage:
          "radial-gradient(120% 90% at 100% 0%, rgba(255,255,255,0.25), transparent 60%), repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 14px)",
      }}
    >
      <span className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
        {guide.tags[0]}
      </span>
      {showTitle ? (
        <span className="line-clamp-3 font-heading text-lg font-semibold leading-snug text-white">
          {guide.title}
        </span>
      ) : (
        <span className="font-heading text-2xl font-semibold text-white/95">{guide.tags.slice(0, 2).join(" · ")}</span>
      )}
    </div>
  );
}

export function GuideCard({ guide }: { guide: Guide }) {
  return (
    <Link
      href={`/guides/${guide.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-sm bg-card ring-1 ring-foreground/10 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:ring-foreground/20 motion-reduce:hover:translate-y-0"
    >
      <GuideCover guide={guide} className="aspect-[16/9]" showTitle={false} />
      <div className="flex grow flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <time dateTime={guide.updated}>{formatDate(guide.updated)}</time>
          <span aria-hidden="true">·</span>
          <span>{readingMinutes(guide.body)} min read</span>
        </div>
        <h3 className="font-heading text-lg font-semibold leading-snug tracking-tight group-hover:text-foreground/80">
          {guide.title}
        </h3>
        <p className="line-clamp-3 text-sm text-muted-foreground">{guide.description}</p>
      </div>
    </Link>
  );
}
