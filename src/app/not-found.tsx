import { headers } from "next/headers";
import { FileQuestion } from "lucide-react";
import { ButtonLink, EmptyState } from "@/components/ui";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default async function NotFound() {
  const l = (await headers()).get("x-locale");
  const locale = isLocale(l) ? l : defaultLocale;
  const t = getDictionary(locale).notFound;
  return (
    <main className="mx-auto grid min-h-[70dvh] max-w-[720px] place-items-center px-4">
      <div className="w-full">
        <p className="misreg mb-6 text-center text-[clamp(5rem,18vw,10rem)] font-bold leading-none" data-text="404">404</p>
        <EmptyState
          icon={<FileQuestion />}
          title={t.title}
          body={t.body}
          action={<ButtonLink href={`/${locale}`}>{t.home}</ButtonLink>}
        />
      </div>
    </main>
  );
}
