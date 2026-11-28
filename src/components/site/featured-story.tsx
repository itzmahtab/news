import type { NewsItem } from "@/lib/types";
import { timeAgo } from "@/lib/news";
import { StoryImage } from "@/components/site/story-image";

interface FeaturedStoryProps {
  item: NewsItem;
  categoryName: string;
  color: string;
}

export function FeaturedStory({ item, categoryName, color }: FeaturedStoryProps) {
  const ago = timeAgo(item.publishedAt);
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative block overflow-hidden rounded-sm bg-ink text-paper"
    >
      <StoryImage
        src={item.image}
        color={color}
        label=""
        eager
        className="aspect-[4/5] w-full transition-transform duration-700 group-hover:scale-[1.02] motion-reduce:group-hover:scale-100 sm:aspect-[16/10]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-white/80">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: color }}
            aria-hidden="true"
          />
          {categoryName}
          <span className="rounded-sm bg-wire-red px-1.5 py-0.5 text-[10px] font-semibold text-white">
            Top story
          </span>
        </div>
        <h1 className="font-heading text-2xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
          {item.title}
        </h1>
        {item.description ? (
          <p className="line-clamp-2 max-w-2xl text-sm text-white/80 sm:text-base">
            {item.description}
          </p>
        ) : null}
        <div className="flex items-center gap-2 text-sm text-white/70">
          <span className="font-medium text-white">{item.sourceName}</span>
          {ago ? (
            <>
              <span aria-hidden="true">·</span>
              <time dateTime={item.publishedAt ?? undefined}>{ago}</time>
            </>
          ) : null}
        </div>
      </div>
    </a>
  );
}
