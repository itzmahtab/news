import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CategoryConfig } from "@/lib/config/categories";
import type { NewsItem } from "@/lib/types";
import { NewsCard } from "@/components/site/news-card";

interface CategoryRailProps {
  category: CategoryConfig;
  items: NewsItem[];
  limit?: number;
}

export function CategoryRail({ category, items, limit = 5 }: CategoryRailProps) {
  const [lead, ...rest] = items.slice(0, limit);

  return (
    <section id={category.slug} className="scroll-mt-28">
      <div className="mb-5 flex items-end justify-between gap-4 border-b border-border/30 pb-3">
        <div className="border-l-2 pl-4" style={{ borderLeftColor: category.color }}>
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            {category.name}
          </h2>
          <p className="text-sm text-muted-foreground">{category.description}</p>
        </div>
        <Link
          href={`/${category.slug}`}
          className="flex shrink-0 items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          See all
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      {lead ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:row-span-2">
            <NewsCard item={lead} categoryName={category.name} color={category.color} />
          </div>
          {rest.map((item) => (
            <NewsCard
              key={item.url}
              item={item}
              categoryName={category.name}
              color={category.color}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          No stories in this feed right now.
        </p>
      )}
    </section>
  );
}
