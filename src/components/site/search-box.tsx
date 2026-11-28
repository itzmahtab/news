"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";

type Item = { href: string; title: string; html: string };

/**
 * Search input with live suggestions (debounced, keyboard navigable, ARIA
 * combobox). Works without JS as a plain GET form.
 */
export function SearchBox({
  locale,
  defaultValue,
  hidden,
  t,
}: {
  locale: Locale;
  defaultValue: string;
  hidden?: Record<string, string | undefined>;
  t: { placeholder: string; submit: string; suggestions: string; clear: string };
}) {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState(defaultValue);
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    const q = value.trim();
    if ([...q].length < 2 || q === defaultValue.trim()) {
      setItems([]);
      return;
    }
    const timer = setTimeout(async () => {
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      try {
        const res = await fetch(`/api/search?lang=${locale}&q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const json = (await res.json()) as { items: Item[] };
        setItems(json.items);
        setOpen(true);
        setActive(-1);
      } catch {}
    }, 180);
    return () => clearTimeout(timer);
  }, [value, locale, defaultValue]);

  return (
    <form role="search" action={`/${locale}/search`} className="relative flex max-w-2xl gap-2" onSubmit={() => setOpen(false)}>
      {Object.entries(hidden ?? {}).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <div className="relative flex-1">
        <label htmlFor="q" className="sr-only">{t.placeholder}</label>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id="q"
          name="q"
          type="search"
          value={value}
          autoComplete="off"
          maxLength={120}
          placeholder={t.placeholder}
          role="combobox"
          aria-expanded={open && items.length > 0}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => items.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (!open || !items.length) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => (a + 1) % items.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
            } else if (e.key === "Enter" && active >= 0) {
              e.preventDefault();
              router.push(items[active].href);
            } else if (e.key === "Escape") setOpen(false);
          }}
          className="h-12 w-full rounded-[0.5rem] border-2 border-fg bg-surface pl-10 pr-10 text-base text-fg placeholder:text-muted focus:outline-2 focus:outline-offset-2 focus:outline-pink"
        />
        {value ? (
          <button
            type="button"
            aria-label={t.clear}
            onClick={() => {
              setValue("");
              setItems([]);
            }}
            className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded text-muted hover:text-fg [&_svg]:size-4"
          >
            <X />
          </button>
        ) : null}
        {open && items.length ? (
          <ul
            id={listId}
            role="listbox"
            aria-label={t.suggestions}
            className="absolute inset-x-0 top-full z-[200] mt-2 overflow-hidden rounded-[0.5rem] border-2 border-fg bg-bg shadow-[5px_5px_0_0_var(--blue)]"
          >
            {items.map((it, i) => (
              <li key={it.href} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                <a
                  href={it.href}
                  className={`block px-4 py-2.5 text-sm [&_mark]:bg-yellow [&_mark]:text-ink ${i === active ? "bg-surface-2" : "hover:bg-surface-2"}`}
                  dangerouslySetInnerHTML={{ __html: it.html }}
                />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <button type="submit" className="h-12 rounded-[0.5rem] bg-ink px-5 font-semibold text-paper transition-colors duration-150 hover:bg-pink dark:bg-paper dark:text-ink">
        {t.submit}
      </button>
    </form>
  );
}
