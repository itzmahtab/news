import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/site/listing";
import { getDB } from "@/lib/cf";
import { getSettings } from "@/lib/data/public";
import { formatNumber } from "@/lib/format";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: isLocale(lang) ? getDictionary(lang).nav.about : "About",
    alternates: { canonical: `/${lang}/about`, languages: { en: "/en/about", bn: "/bn/about" } },
  };
}

export default async function About({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  const s = await getSettings();
  const db = await getDB();
  const stats = await db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM post_translations t JOIN posts p ON p.id = t.post_id WHERE p.status='published' AND p.published_at <= ?1 AND t.locale = ?2) AS posts,
        (SELECT COUNT(*) FROM users WHERE disabled = 0) AS writers,
        (SELECT COUNT(*) FROM comments WHERE status = 'approved') AS letters`,
    )
    .bind(Date.now(), lang)
    .first<{ posts: number; writers: number; letters: number }>();

  const items = [
    { n: stats?.posts ?? 0, label: lang === "bn" ? "প্রকাশিত লেখা" : "Published posts", color: "bg-pink text-paper" },
    { n: stats?.writers ?? 0, label: lang === "bn" ? "লেখক" : "Writers", color: "bg-blue text-paper" },
    { n: stats?.letters ?? 0, label: lang === "bn" ? "পাঠকের চিঠি" : "Reader letters", color: "bg-yellow text-ink" },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
      <PageHeading title={t.nav.about} color="yellow" />
      <div className="grid gap-10 md:grid-cols-12">
        <p className="text-xl leading-relaxed md:col-span-7">{s[`about_${lang}`]}</p>
        <ul className="grid gap-4 md:col-span-4 md:col-start-9">
          {items.map((it, i) => (
            <li key={it.label} className={`rounded-[0.5rem] p-5 ${it.color} ${i === 1 ? "md:-ml-6" : ""}`}>
              <p className="text-4xl font-bold">{formatNumber(it.n, lang)}</p>
              <p className="font-medium">{it.label}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
