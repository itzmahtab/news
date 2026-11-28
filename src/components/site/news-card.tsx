import { cn } from "cn";
import type { NewsItem } from "@/lib/types";
import { timeAgo } from "@/lib/news";
import { StoryImage } from "@/components/site/story-image";

interface NewsCardProps {
  item: NewsItem;
  categoryName: string;
  color: string;
  layout?: "card" | "row" | "compact";
  label?: string;
  index?: number;
}

function Meta({
  item,
  label,
  color,
}: {
  item: NewsItem;
  label: string;
  color: string;
}) {
  const ago = timeAgo(item.publishedAt);
  return (
    <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
      <span className="flex shrink-0 items-center gap-1.5 font-medium text-foreground/80">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color }}
        />
        {label}
      </span>
      {item.sourceName ? (
        <>
          <span aria-hidden="true">·</span>
          <span className="truncate">{item.sourceName}</span>
        </>
      ) : null}
      {ago ? (
        <>
          <span aria-hidden="true">·</span>
          <time className="shrink-0" dateTime={item.publishedAt ?? undefined}>
            {ago}
          </time>
        </>
      ) : null}
    </div>
  );
}

export function NewsCard({
  item,
  categoryName,
  color,
  layout = "card",
  label,
  index,
}: NewsCardProps) {
  const displayLabel = label ?? categoryName;
  const linkProps = {
    href: item.url,
    target: "_blank",
    rel: "noopener noreferrer",
  } as const;

  if (layout === "compact") {
    return (
      <a {...linkProps} className="group flex gap-4 py-3">
        {index !== undefined ? (
          <span className="w-8 shrink-0 font-heading text-2xl font-semibold leading-none text-muted-foreground/60 tabular-nums">
            {String(index + 1).padStart(2, "0")}
          </span>
        ) : null}
        <div className="flex min-w-0 flex-col gap-1.5">
          <h3 className="line-clamp-3 font-heading text-base font-medium leading-snug transition-colors group-hover:text-foreground/70">
            {item.title}
          </h3>
          <Meta item={item} label={displayLabel} color={color} />
        </div>
      </a>
    );
  }

  if (layout === "row") {
    return (
      <a
        {...linkProps}
        className="group flex flex-col gap-4 border-b border-border/30 py-5 last:border-b-0 sm:flex-row"
      >
        <StoryImage
          src={item.image}
          color={color}
          label={displayLabel}
          className="aspect-video w-full shrink-0 rounded-sm sm:aspect-[4/3] sm:w-48"
        />
        <div className="flex min-w-0 grow flex-col gap-2">
          <Meta item={item} label={displayLabel} color={color} />
          <h3 className="line-clamp-2 font-heading text-lg font-semibold leading-snug tracking-tight transition-colors group-hover:text-foreground/70 sm:text-xl">
            {item.title}
          </h3>
          {item.description ? (
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {item.description}
            </p>
          ) : null}
        </div>
      </a>
    );
  }

  return (
    <a
      {...linkProps}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-sm bg-card ring-1 ring-foreground/10 transition-all",
        "hover:-translate-y-0.5 hover:shadow-lg hover:ring-foreground/20 motion-reduce:hover:translate-y-0",
      )}
    >
      <div className="overflow-hidden">
        <StoryImage
          src={item.image}
          color={color}
          label={displayLabel}
          className="aspect-video w-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
        />
      </div>
      <div className="flex grow flex-col gap-2 p-4">
        <Meta item={item} label={displayLabel} color={color} />
        <h3 className="line-clamp-3 font-heading text-base font-semibold leading-snug tracking-tight">
          {item.title}
        </h3>
        {item.description ? (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {item.description}
          </p>
        ) : null}
      </div>
    </a>
  );
}
