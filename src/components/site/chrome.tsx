import Link from "next/link";
import { Rss, Search } from "lucide-react";
import { categoryName, type Category } from "@/lib/data/public";
import { localeLabel, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { LangSwitch, NewsletterForm, ThemeToggle } from "./client";

export function SiteHeader({
  locale,
  t,
  title,
  categories,
}: {
  locale: Locale;
  t: Dictionary;
  title: string;
  categories: Category[];
}) {
  return (
    <header className="sticky top-0 z-[100] border-b-2 border-fg bg-bg/95 backdrop-blur-sm">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-[300] focus:rounded focus:bg-yellow focus:px-3 focus:py-2 focus:text-ink"
      >
        {t.nav.skip}
      </a>
      <div className="mx-auto flex max-w-[1280px] items-center gap-3 px-4 py-3 sm:px-6">
        <Link href={`/${locale}`} className="group mr-auto flex items-center gap-2.5" aria-label={title}>
          <span className="relative grid size-10 place-items-center" aria-hidden="true">
            <span className="absolute left-0 top-1 size-7 rounded-full bg-pink mix-blend-multiply dark:mix-blend-screen" />
            <span className="absolute right-0 bottom-1 size-7 rounded-full bg-blue opacity-90 mix-blend-multiply dark:mix-blend-screen" />
          </span>
          <span className="text-lg font-bold tracking-tight sm:text-xl">{title}</span>
        </Link>
        <nav aria-label={t.nav.categories} className="hidden items-center gap-1 lg:flex">
          <Link
            href={`/${locale}/blog`}
            className="rounded-[0.5rem] bg-yellow px-3 py-2 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-pink hover:text-paper"
          >
            {t.nav.blog}
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/${locale}/category/${c.slug}`}
              className="rounded-[0.5rem] px-3 py-2 text-sm font-medium transition-colors duration-150 hover:bg-surface-2"
            >
              {categoryName(c, locale)}
            </Link>
          ))}
          <Link
            href={`/${locale}/about`}
            className="rounded-[0.5rem] px-3 py-2 text-sm font-medium transition-colors duration-150 hover:bg-surface-2"
          >
            {t.nav.about}
          </Link>
        </nav>
        <Link
          href={`/${locale}/search`}
          aria-label={t.nav.search}
          title={t.nav.search}
          className="grid size-10 place-items-center rounded-[0.5rem] border-[1.5px] border-line transition-colors duration-150 hover:bg-yellow hover:text-ink [&_svg]:size-4"
        >
          <Search />
        </Link>
        <ThemeToggle label={t.nav.theme} />
        <LangSwitch locale={locale} labels={localeLabel} />
      </div>
      <nav aria-label={t.nav.categories} className="border-t border-line lg:hidden">
        <div className="mx-auto flex max-w-[1280px] gap-1 overflow-x-auto px-4 py-1.5 sm:px-6">
          <Link href={`/${locale}/blog`} className="shrink-0 rounded-[0.5rem] bg-yellow px-3 py-1.5 text-sm font-semibold text-ink">
            {t.nav.blog}
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/${locale}/category/${c.slug}`}
              className="shrink-0 rounded-[0.5rem] px-3 py-1.5 text-sm font-medium hover:bg-surface-2"
            >
              {categoryName(c, locale)}
            </Link>
          ))}
          <Link href={`/${locale}/about`} className="shrink-0 rounded-[0.5rem] px-3 py-1.5 text-sm font-medium hover:bg-surface-2">
            {t.nav.about}
          </Link>
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter({ locale, t, title, tagline }: { locale: Locale; t: Dictionary; title: string; tagline: string }) {
  return (
    <footer className="mt-[clamp(4rem,8vw,8rem)] border-t-2 border-fg">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div className="relative overflow-hidden rounded-[0.5rem] bg-yellow p-6 text-ink sm:p-8">
          <div className="halftone pointer-events-none absolute -right-6 -top-6 size-40 rounded-full text-pink opacity-60" aria-hidden="true" />
          <h2 className="relative text-2xl font-bold tracking-tight">{t.newsletter.title}</h2>
          <p className="relative mt-1 mb-4 max-w-md">{t.newsletter.blurb}</p>
          <div className="relative">
            <NewsletterForm locale={locale} t={{ email: t.newsletter.email, submit: t.newsletter.submit }} />
          </div>
        </div>
        <div className="flex flex-col justify-between gap-6">
          <div>
            <p className="text-xl font-bold">{title}</p>
            <p className="mt-1 text-muted">{tagline}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <Link href={`/${locale}/rss.xml`} className="inline-flex items-center gap-1.5 font-medium hover:text-pink-ink [&_svg]:size-4">
              <Rss /> {t.nav.rss}
            </Link>
            <Link href={`/${locale}/about`} className="font-medium hover:text-pink-ink">
              {t.nav.about}
            </Link>
            <Link href="/admin/login" rel="nofollow" className="font-medium hover:text-pink-ink">
              {t.footer.admin}
            </Link>
          </div>
          <p className="font-mono text-xs text-muted">
            © {new Date().getFullYear()} · {t.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
