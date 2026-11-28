export interface FaqItem {
  question: string;
  answer: string;
}

export interface Guide {
  slug: string;
  title: string;
  /** 140–160 chars: used for meta description and cards. */
  description: string;
  /** ISO date (YYYY-MM-DD). */
  published: string;
  updated: string;
  tags: string[];
  /** Markdown body (see lib/guides/markdown.ts for the supported subset). */
  body: string;
  faq?: FaqItem[];
  /** Accent colour for the cover panel. */
  color?: string;
}
