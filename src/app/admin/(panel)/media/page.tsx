import { ImageIcon, Trash2 } from "lucide-react";
import { deleteMediaAction } from "@/app/admin/_actions/manage";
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
    </>
  );
}
