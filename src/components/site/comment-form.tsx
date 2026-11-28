"use client";

import { useActionState } from "react";
import { commentAction, type FormState } from "@/app/[lang]/actions";
import { Button, Field, Input, Textarea } from "@/components/ui";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

export function CommentForm({ postId, locale, t }: { postId: number; locale: Locale; t: Dictionary["comments"] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(commentAction, null);
  if (state?.ok) {
    return (
      <p role="status" className="rounded-[0.5rem] bg-yellow p-4 font-semibold text-ink">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="locale" value={locale} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <Field label={t.name} htmlFor="c-name">
        <Input id="c-name" name="name" required minLength={2} maxLength={60} autoComplete="name" />
      </Field>
      <Field label={t.email} htmlFor="c-email">
        <Input id="c-email" name="email" type="email" required maxLength={254} autoComplete="email" />
      </Field>
      <Field label={t.body} htmlFor="c-body" className="sm:col-span-2" error={state?.ok === false ? state.message : null}>
        <Textarea id="c-body" name="body" required minLength={3} maxLength={3000} rows={5} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {t.submit}
        </Button>
      </div>
    </form>
  );
}
