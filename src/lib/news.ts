import type { NewsItem } from "@/lib/api/mediastack-parse";

export function publishedMillis(publishedAt: string | null): number {
  const millis = publishedAt ? new Date(publishedAt).getTime() : 0;
  return Number.isNaN(millis) ? 0 : millis;
}

export function rankByRecency(items: NewsItem[]): number {
  return items.reduce(
    (latest, item) => Math.max(latest, publishedMillis(item.publishedAt)),
    0,
  );
}

/** "just now", "5m ago", "3h ago", "2d ago", else "Mar 4". */
export function timeAgo(publishedAt: string | null, now = Date.now()): string {
  const millis = publishedMillis(publishedAt);
  if (!millis) return "";
  const seconds = Math.max(0, Math.round((now - millis) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(millis).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/** "November 28, 2026" for ISO dates (UTC, so it never shifts a day). */
export function formatDate(iso: string): string {
  const date = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
