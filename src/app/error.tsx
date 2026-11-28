"use client";

import { useEffect, useState } from "react";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const [lang, setLang] = useState<"en" | "bn">("en");
  useEffect(() => {
    if (document.documentElement.lang === "bn") setLang("bn");
  }, []);
  const t = getDictionary(lang).error;
  return (
    <main className="mx-auto grid min-h-[70dvh] max-w-[640px] place-items-center px-4 text-center">
      <div className="flex flex-col items-center gap-4">
        <p className="misreg text-6xl font-bold" data-text="!?">!?</p>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="text-muted">{t.body}</p>
        {error.digest ? <p className="font-mono text-xs text-muted">ref: {error.digest}</p> : null}
        <button onClick={() => retry()} className="h-11 rounded-[0.5rem] bg-pink px-5 font-semibold text-paper hover:bg-[color-mix(in_srgb,var(--pink),black_8%)]">
          {t.retry}
        </button>
      </div>
    </main>
  );
}
