"use client";

import { useActionState } from "react";
import { Upload, UserPlus, KeyRound } from "lucide-react";
import { changePasswordAction, createUserAction, uploadMediaAction } from "@/app/admin/_actions/manage";
import type { ActionState } from "@/app/admin/_actions/auth";
import { Button, Field, Input, Select } from "@/components/ui";
import type { AdminDictionary } from "@/lib/i18n/admin";
import { CopyButton } from "./client";

export function UploadForm({ t }: { t: AdminDictionary }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(uploadMediaAction, null);
  return (
    <form action={action} className="grid gap-4">
      <Field label={t.media.file} htmlFor="file" hint={t.media.hint} error={state && !state.ok ? state.message : null}>
        <Input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" required className="py-2" />
      </Field>
      <Field label={t.media.alt} htmlFor="alt"><Input id="alt" name="alt" maxLength={200} /></Field>
      <Button type="submit" disabled={pending}><Upload /> {t.media.upload}</Button>
      {state?.ok ? (
        <div className="flex flex-wrap items-center gap-2 rounded-[0.5rem] bg-yellow p-3 text-sm text-ink">
          <code className="font-mono">{state.message}</code>
          <CopyButton text={state.message} label={t.media.copy} />
        </div>
      ) : null}
    </form>
  );
}

export function NewUserForm({ t }: { t: AdminDictionary }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createUserAction, null);
  return (
    <form action={action} className="grid gap-4">
      <Field label={t.users.name} htmlFor="u-name"><Input id="u-name" name="name" required minLength={2} maxLength={80} /></Field>
      <Field label={t.users.email} htmlFor="u-email"><Input id="u-email" name="email" type="email" required autoComplete="off" /></Field>
      <Field label={t.users.role} htmlFor="u-role">
        <Select id="u-role" name="role" defaultValue="author">
          {(["author", "editor", "admin"] as const).map((r) => <option key={r} value={r}>{t.users.roles[r]}</option>)}
        </Select>
      </Field>
      <Field label={t.users.password} htmlFor="u-pass" hint={t.users.passwordHint} error={state && !state.ok ? state.message : null}>
        <Input id="u-pass" name="password" type="password" required minLength={10} autoComplete="new-password" />
      </Field>
      <Button type="submit" disabled={pending}><UserPlus /> {t.users.add}</Button>
    </form>
  );
}

export function PasswordForm({ t }: { t: AdminDictionary }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(changePasswordAction, null);
  return (
    <form action={action} className="grid max-w-md gap-4">
      {state?.ok ? <p role="status" className="rounded-[0.5rem] bg-yellow p-3 text-sm font-semibold text-ink">{state.message}</p> : null}
      <Field label={t.account.current} htmlFor="current"><Input id="current" name="current" type="password" required autoComplete="current-password" /></Field>
      <Field label={t.account.next} htmlFor="next" hint={t.users.passwordHint}><Input id="next" name="next" type="password" required minLength={10} autoComplete="new-password" /></Field>
      <Field label={t.account.confirm} htmlFor="confirm" error={state && !state.ok ? state.message : null}><Input id="confirm" name="confirm" type="password" required minLength={10} autoComplete="new-password" /></Field>
      <Button type="submit" disabled={pending}><KeyRound /> {t.common.save}</Button>
    </form>
  );
}
