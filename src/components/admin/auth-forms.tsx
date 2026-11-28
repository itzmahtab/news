"use client";

import { useActionState } from "react";
import { loginAction, setupAction, type ActionState } from "@/app/admin/_actions/auth";
import { Button, Field, Input } from "@/components/ui";
import type { AdminDictionary } from "@/lib/i18n/admin";

export function LoginForm({ t }: { t: AdminDictionary }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(loginAction, null);
  return (
    <form action={action} className="grid gap-4">
      <Field label={t.login.email} htmlFor="email">
        <Input id="email" name="email" type="email" required autoComplete="username" autoFocus maxLength={254} />
      </Field>
      <Field label={t.login.password} htmlFor="password" error={state && !state.ok ? state.message : null}>
        <Input id="password" name="password" type="password" required autoComplete="current-password" maxLength={200} />
      </Field>
      <Button type="submit" disabled={pending}>{t.login.submit}</Button>
    </form>
  );
}

export function SetupForm({ t }: { t: AdminDictionary }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(setupAction, null);
  return (
    <form action={action} className="grid gap-4">
      <Field label={t.setup.token} htmlFor="token" hint={t.setup.tokenHint}>
        <Input id="token" name="token" type="password" required autoComplete="off" />
      </Field>
      <Field label={t.setup.name} htmlFor="name">
        <Input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" />
      </Field>
      <Field label={t.login.email} htmlFor="email">
        <Input id="email" name="email" type="email" required autoComplete="username" />
      </Field>
      <Field label={t.login.password} htmlFor="password" hint={t.users.passwordHint} error={state && !state.ok ? state.message : null}>
        <Input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" />
      </Field>
      <Button type="submit" disabled={pending}>{t.common.create}</Button>
    </form>
  );
}
