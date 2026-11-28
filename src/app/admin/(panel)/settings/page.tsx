import { saveSettingsAction } from "@/app/admin/_actions/manage";
import { Notice, PageTitle, Section } from "@/components/admin/widgets";
import { Button, Field, Input, Textarea } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { getSettings } from "@/lib/data/public";
import { adminT } from "@/lib/admin/locale";
import { getEnv } from "@/lib/cf";
import { unsplashKey } from "@/lib/unsplash";

export const metadata = { title: "Settings" };

export default async function Settings({ searchParams }: PageProps<"/admin/settings">) {
  await requireUser("settings:manage");
  const { t } = await adminT();
  const sp = await searchParams;
  const s = await getSettings();
  const hasKey = Boolean(await unsplashKey());
  const fromSecret = Boolean(((await getEnv()) as unknown as { UNSPLASH_ACCESS_KEY?: string }).UNSPLASH_ACCESS_KEY);
  return (
    <>
      {sp.saved ? <Notice>{t.common.saved}</Notice> : null}
      {sp.error ? <Notice kind="error">{t.common.error}</Notice> : null}
      <PageTitle title={t.nav.settings} />
      <form action={saveSettingsAction} className="grid gap-6 lg:grid-cols-2">
        <Section title={t.common.english}>
          <div className="grid gap-4">
            <Field label={t.settings.titleEn} htmlFor="site_title_en"><Input id="site_title_en" name="site_title_en" defaultValue={s.site_title_en} required maxLength={80} /></Field>
            <Field label={t.settings.taglineEn} htmlFor="tagline_en"><Input id="tagline_en" name="tagline_en" defaultValue={s.tagline_en} maxLength={200} /></Field>
            <Field label={t.settings.aboutEn} htmlFor="about_en"><Textarea id="about_en" name="about_en" defaultValue={s.about_en} rows={6} maxLength={4000} /></Field>
          </div>
        </Section>
        <Section title={t.common.bangla}>
          <div className="grid gap-4" lang="bn">
            <Field label={t.settings.titleBn} htmlFor="site_title_bn"><Input id="site_title_bn" name="site_title_bn" defaultValue={s.site_title_bn} required maxLength={80} /></Field>
            <Field label={t.settings.taglineBn} htmlFor="tagline_bn"><Input id="tagline_bn" name="tagline_bn" defaultValue={s.tagline_bn} maxLength={200} /></Field>
            <Field label={t.settings.aboutBn} htmlFor="about_bn"><Textarea id="about_bn" name="about_bn" defaultValue={s.about_bn} rows={6} maxLength={4000} /></Field>
          </div>
        </Section>
        <Section title={t.settings.unsplash} className="lg:col-span-2">
          <p className="mb-4 text-sm text-muted">{t.settings.unsplashHint}</p>
          <p className="mb-4 font-mono text-xs">
            {hasKey ? (fromSecret ? t.settings.unsplashSecret : t.settings.unsplashSet) : t.settings.unsplashNone}
          </p>
          <div className="flex flex-wrap items-end gap-4">
            <Field label={t.settings.unsplashKey} htmlFor="unsplash_access_key" className="w-full max-w-md">
              <Input id="unsplash_access_key" name="unsplash_access_key" type="password" autoComplete="off" placeholder={hasKey ? "••••••••••••" : ""} className="font-mono text-sm" />
            </Field>
            {hasKey && !fromSecret ? (
              <label className="flex items-center gap-2 pb-3 text-sm font-medium">
                <input type="checkbox" name="unsplash_clear" className="size-4 accent-[var(--pink)]" /> {t.common.delete}
              </label>
            ) : null}
          </div>
        </Section>
        <Section title={t.nav.settings} className="lg:col-span-2">
          <div className="flex flex-wrap items-end gap-6">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="comments_moderation" defaultChecked={s.comments_moderation !== "off"} className="size-4 accent-[var(--pink)]" />
              {t.settings.moderation}
            </label>
            <Field label={t.settings.perPage} htmlFor="posts_per_page" className="w-40">
              <Input id="posts_per_page" name="posts_per_page" type="number" min={3} max={30} defaultValue={s.posts_per_page ?? 9} />
            </Field>
            <Button type="submit">{t.common.save}</Button>
          </div>
        </Section>
      </form>
    </>
  );
}
