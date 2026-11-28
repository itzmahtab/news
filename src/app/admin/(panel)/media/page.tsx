import { ImageIcon, Trash2 } from "lucide-react";
import { deleteMediaAction, pinUnsplashAction } from "@/app/admin/_actions/manage";
import { Button, Input } from "@/components/ui";
import { searchUnsplash } from "@/lib/unsplash";
import { ConfirmButton, CopyButton } from "@/components/admin/client";
import { UploadForm } from "@/components/admin/forms";
import { Notice, PageTitle, Section } from "@/components/admin/widgets";
import { EmptyState } from "@/components/ui";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";

export const metadata = { title: "Media" };

export default async function Media({ searchParams }: PageProps<"/admin/media">) {
  const user = await requireUser("media:upload");
  const { t } = await adminT();
  const sp = await searchParams;
  const uq = typeof sp.uq === "string" ? sp.uq.trim().slice(0, 80) : "";
  const picked = typeof sp.picked === "string" ? sp.picked.slice(0, 120) : "";
  const unsplash = uq ? await searchUnsplash(uq, 12) : undefined;
  const { results } = await (await getDB())
    .prepare("SELECT id, key, filename, size, alt, created_at FROM media ORDER BY created_at DESC LIMIT 120")
    .all<{ id: number; key: string; filename: string; size: number; alt: string | null; created_at: number }>();
  return (
    <>
      {sp.saved ? <Notice>{t.common.saved}</Notice> : null}
      <PageTitle title={t.nav.media} />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {results.length ? (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {results.map((m) => (
                <li key={m.id} className="overflow-hidden rounded-[0.5rem] border border-line bg-surface">
                  <img src={`/media/${m.key}`} alt={m.alt ?? ""} loading="lazy" className="aspect-square w-full object-cover" />
                  <div className="grid gap-2 p-2.5">
                    <p className="truncate font-mono text-xs" title={m.filename}>{m.filename}</p>
                    <p className="font-mono text-xs text-muted">{(m.size / 1024).toFixed(0)} KB</p>
                    <div className="flex flex-wrap gap-1.5">
                      <CopyButton text={`/media/${m.key}`} label={t.media.copy} />
                      {can(user.role, "media:delete") ? (
                        <form action={deleteMediaAction}>
                          <input type="hidden" name="id" value={m.id} />
                          <ConfirmButton message={t.common.confirmDelete} aria-label={t.common.delete}><Trash2 /></ConfirmButton>
                        </form>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={<ImageIcon />} title={t.common.none} />}
        </div>
        <Section title={t.media.upload} className="self-start lg:col-span-4"><UploadForm t={t} /></Section>
      </div>

      <Section title={t.media.unsplash} className="mt-8">
        {picked ? (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[0.5rem] bg-yellow p-3 text-sm text-ink">
            <span>{t.media.picked}</span>
            <code className="font-mono">{`![](${picked})`}</code>
            <CopyButton text={`![](${picked})`} label={t.media.copy} raw />
          </div>
        ) : null}
        <form className="mb-5 flex max-w-xl gap-2">
          <label htmlFor="uq" className="sr-only">{t.media.unsplash}</label>
          <Input id="uq" name="uq" defaultValue={uq} placeholder={t.media.unsplashPlaceholder} />
          <Button variant="ink">{t.common.search}</Button>
        </form>
        {unsplash === null ? (
          <p className="text-sm text-muted">{t.media.noKey}</p>
        ) : unsplash && unsplash.length ? (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {unsplash.map((p) => (
              <li key={p.id} className="overflow-hidden rounded-[0.5rem] border border-line bg-surface">
                <img src={p.thumb} alt={p.alt} loading="lazy" className="aspect-[4/3] w-full object-cover" style={p.color ? { background: p.color } : undefined} />
                <div className="grid gap-2 p-2.5">
                  <p className="truncate text-xs text-muted">
                    <a href={p.authorUrl} target="_blank" rel="noopener noreferrer" className="underline">{p.author}</a> / Unsplash
                  </p>
                  <form action={pinUnsplashAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="back" value={`/admin/media?uq=${encodeURIComponent(uq)}`} />
                    <Button size="sm" variant="ghost" className="w-full">{t.media.use}</Button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : unsplash ? (
          <p className="text-sm text-muted">{t.common.none}</p>
        ) : null}
      </Section>
    </>
  );
}
