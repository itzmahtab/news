"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { Check, Link2, Moon, Sun } from "lucide-react";
import { subscribeAction, type FormState } from "@/app/[lang]/actions";
import { Button, Input } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";

export function ThemeToggle({ label }: { label: string }) {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("kk-theme", next ? "dark" : "light");
    } catch {}
    setDark(next);
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="grid size-10 place-items-center rounded-[0.5rem] border-[1.5px] border-line transition-colors duration-150 hover:bg-yellow hover:text-ink [&_svg]:size-4"
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}

/** Swaps the /en|/bn prefix of the current URL. Post pages resolve the translation server-side. */
export function LangSwitch({ locale, labels }: { locale: Locale; labels: Record<Locale, string> }) {
  const pathname = usePathname() || `/${locale}`;
  const target: Locale = locale === "en" ? "bn" : "en";
  const href = pathname.replace(/^\/(en|bn)(?=\/|$)/, `/${target}`);
  return (
    <Link
      href={href}
      hrefLang={target}
      lang={target}
      prefetch={false}
      className="inline-flex h-10 items-center rounded-[0.5rem] bg-blue px-3 text-sm font-semibold text-paper transition-colors duration-150 hover:bg-pink"
    >
      {labels[target]}
    </Link>
  );
}

export function ViewTracker({ path, postId, locale }: { path: string; postId?: number; locale: Locale }) {
  useEffect(() => {
    const body = JSON.stringify({ path, postId, locale, ref: document.referrer || null });
    try {
      if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
        fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
      }
    } catch {}
  }, [path, postId, locale]);
  return null;
}

export function CopyLink({ label, done }: { label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {}
      }}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-ink transition-colors duration-150 hover:text-pink-ink [&_svg]:size-4"
    >
      {copied ? <Check /> : <Link2 />}
      {copied ? done : label}
    </button>
  );
}

export function NewsletterForm({
  locale,
  t,
}: {
  locale: Locale;
  t: { email: string; submit: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribeAction, null);
  return (
    <form action={action} className="flex flex-col gap-2 sm:flex-row" noValidate>
      <input type="hidden" name="locale" value={locale} />
      {/* honeypot */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label htmlFor="nl-email" className="sr-only">
        {t.email}
      </label>
      <Input
        id="nl-email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder={t.email}
        className="sm:max-w-xs"
        aria-invalid={state?.ok === false || undefined}
      />
      <Button type="submit" variant="ink" disabled={pending}>
        {t.submit}
      </Button>
      {state?.message ? (
        <p role="status" className={state.ok ? "text-sm font-semibold text-fg" : "text-sm text-danger"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
