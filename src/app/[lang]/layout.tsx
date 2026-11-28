import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site/chrome";
import { getCategories, getSettings } from "@/lib/data/public";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const s = await getSettings();
  const title = s[`site_title_${lang}`] ?? "Kali o Kagoj";
  return {
    title: { default: title, template: `%s · ${title}` },
    description: s[`tagline_${lang}`],
    alternates: {
      languages: { en: "/en", bn: "/bn", "x-default": "/en" },
      types: { "application/rss+xml": `/${lang}/rss.xml` },
    },
    openGraph: { siteName: title, locale: lang === "bn" ? "bn_BD" : "en_GB", type: "website" },
  };
}

export default async function PublicLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  const t = getDictionary(locale);
  const title = settings[`site_title_${locale}`] ?? "Kali o Kagoj";
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <SiteHeader locale={locale} t={t} title={title} categories={categories} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter locale={locale} t={t} title={title} tagline={settings[`tagline_${locale}`] ?? ""} />
    </div>
  );
}
