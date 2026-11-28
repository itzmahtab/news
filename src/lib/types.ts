import type { VerticalSlug } from "@/lib/config/categories";

export interface NewsItem {
  url: string;
  title: string;
  description: string;
  sourceName: string;
  publishedAt: string | null;
  image: string | null;
  category: VerticalSlug;
  /** Raw upstream category label when the source provides one. */
  mediaStackCategory: string | null;
}
