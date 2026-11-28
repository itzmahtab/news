import Link from "next/link";
import { Clock } from "lucide-react";
import { Badge, cx } from "@/components/ui";
import type { PostCard as Post } from "@/lib/data/public";
import { formatDate, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const plateFor: Record<string, string> = { pink: "plate-pink", blue: "plate-blue", yellow: "plate-yellow", mint: "plate-mint" };

function Meta({ post, locale, t }: { post: Post; locale: Locale; t: Dictionary }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted">
      <time dateTime={new Date(post.published_at).toISOString()}>{formatDate(post.published_at, locale)}</time>
      <span className="inline-flex items-center gap-1 [&_svg]:size-3.5">
        <Clock aria-hidden="true" /> {formatNumber(post.reading_min, locale)} {t.post.minRead}
      </span>
    </p>
  );
}

export function PostCard({
  post,
  locale,
  t,
  variant = "normal",
  className,
}: {
  post: Post;
  locale: Locale;
  t: Dictionary;
  variant?: "hero" | "normal" | "wide" | "row";
  className?: string;
}) {
  const href = `/${locale}/post/${post.slug}`;
  const plate = plateFor[post.category_color ?? "pink"];

  if (variant === "row") {
    return (
      <article className={cx("group grid grid-cols-[5.5rem_1fr] gap-4 border-b border-line py-5 sm:grid-cols-[9rem_1fr]", className)}>
        <Link href={href} tabIndex={-1} aria-hidden="true" className="block overflow-hidden rounded-[0.5rem] bg-surface-2">
          {post.cover_url ? <img src={post.cover_url} alt="" loading="lazy" className="riso-img aspect-square w-full object-cover sm:aspect-[4/3]" /> : null}
        </Link>
        <div className="flex flex-col gap-1.5">
          {post.category_name ? <Badge color={post.category_color ?? "muted"} className="self-start">{post.category_name}</Badge> : null}
          <h3 className="text-lg font-bold leading-snug">
            <Link href={href} className="transition-colors duration-150 group-hover:text-pink-ink">
              {post.title}
            </Link>
          </h3>
          <Meta post={post} locale={locale} t={t} />
        </div>
      </article>
    );
  }

  if (variant === "hero") {
    return (
      <article className={cx("group grid gap-6 md:grid-cols-[1.25fr_1fr] md:items-end", className)}>
        <Link href={href} tabIndex={-1} aria-hidden="true" className={cx("plate relative block overflow-hidden rounded-[0.5rem] bg-blue/20", plate)}>
          {post.cover_url ? (
            <img src={post.cover_url} alt="" className="riso-img aspect-[4/3] w-full object-cover" fetchPriority="high" />
          ) : (
            <div className="halftone aspect-[4/3] w-full text-blue" />
          )}
          <span className="absolute left-3 top-3">
            <Badge color="yellow">{t.home.featured}</Badge>
          </span>
        </Link>
        <div className="flex flex-col gap-4 md:pb-4">
          {post.category_name ? <Badge color={post.category_color ?? "muted"} className="self-start">{post.category_name}</Badge> : null}
          <h2 className="text-[clamp(2rem,4.4vw,3.4rem)] font-bold leading-[1.05] tracking-tight">
            <Link href={href} className="misreg transition-colors duration-150 group-hover:text-pink-ink" data-text={post.title}>
              {post.title}
            </Link>
          </h2>
          <p className="max-w-[60ch] text-lg text-muted">{post.excerpt}</p>
          <Meta post={post} locale={locale} t={t} />
        </div>
      </article>
    );
  }

  return (
    <article className={cx("group flex flex-col gap-3", className)}>
      <Link href={href} tabIndex={-1} aria-hidden="true" className={cx("plate block overflow-hidden rounded-[0.5rem] bg-surface-2", plate)}>
        {post.cover_url ? (
          <img
            src={post.cover_url}
            alt=""
            loading="lazy"
            className={cx("riso-img w-full object-cover", variant === "wide" ? "aspect-[16/9]" : "aspect-[4/3]")}
          />
        ) : (
          <div className={cx("halftone w-full text-pink", variant === "wide" ? "aspect-[16/9]" : "aspect-[4/3]")} />
        )}
      </Link>
      <div className="mt-2 flex flex-col gap-2">
        {post.category_name ? <Badge color={post.category_color ?? "muted"} className="self-start">{post.category_name}</Badge> : null}
        <h3 className={cx("font-bold leading-snug tracking-tight", variant === "wide" ? "text-2xl" : "text-xl")}>
          <Link href={href} className="transition-colors duration-150 group-hover:text-pink-ink">
            {post.title}
          </Link>
        </h3>
        <p className="line-clamp-3 text-muted">{post.excerpt}</p>
        <Meta post={post} locale={locale} t={t} />
      </div>
    </article>
  );
}
