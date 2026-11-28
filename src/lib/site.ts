import { env } from "@/lib/env";

export const site = {
  name: "Signal",
  tagline: "News, markets, sports, culture and fully funded scholarships",
  description:
    "Live headlines across eight sections plus in-depth guides to fully funded master's and PhD scholarships in Europe and the USA.",
  url: env.SITE_URL.replace(/\/$/, ""),
  author: "Signal Editorial Team",
  locale: "en_US",
  repo: "https://github.com/itzmahtab/news",
};

export function absoluteUrl(path = "/"): string {
  return `${site.url}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Serialize JSON-LD safely for a <script> tag (escapes `<`). */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function adsensePublisherId(): string | null {
  const client = env.NEXT_PUBLIC_ADSENSE_CLIENT;
  return client ? client.replace(/^ca-/, "") : null;
}
