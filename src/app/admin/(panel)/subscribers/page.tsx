import { Download, Mail, Trash2 } from "lucide-react";
import { deleteSubscriberAction } from "@/app/admin/_actions/manage";
import { ConfirmButton } from "@/components/admin/client";
import { Notice, PageTitle, Table, td, th } from "@/components/admin/widgets";
import { EmptyState, buttonClass } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Subscribers" };

export default async function Subscribers({ searchParams }: PageProps<"/admin/subscribers">) {
  await requireUser("subscriber:view");
  const { locale, t } = await adminT();
  const sp = await searchParams;
  const { results } = await (await getDB())
    .prepare("SELECT id, email, locale, status, created_at FROM subscribers ORDER BY created_at DESC LIMIT 500")
    .all<{ id: number; email: string; locale: string; status: string; created_at: number }>();
  return (
    <>
      {sp.saved ? <Notice>{t.common.saved}</Notice> : null}
      <PageTitle
        title={t.nav.subscribers}
        sub={String(results.length)}
        actions={<a href="/admin/subscribers/export" className={buttonClass("ghost", "sm")}><Download /> {t.subs.export}</a>}
      />
      {results.length ? (
        <Table>
          <thead><tr><th className={th}>{t.subs.email}</th><th className={th}>{t.subs.locale}</th><th className={th}>{t.common.status}</th><th className={th}>{t.subs.joined}</th><th className={th}></th></tr></thead>
          <tbody>
            {results.map((s) => (
              <tr key={s.id}>
                <td className={`${td} font-mono text-xs`}>{s.email}</td>
                <td className={`${td} uppercase`}>{s.locale}</td>
                <td className={td}>{s.status}</td>
                <td className={`${td} font-mono text-xs text-muted`}>{formatDate(s.created_at, locale)}</td>
                <td className={`${td} text-right`}>
                  <form action={deleteSubscriberAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <ConfirmButton message={t.common.confirmDelete} aria-label={t.common.delete}><Trash2 /></ConfirmButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : <EmptyState icon={<Mail />} title={t.common.none} />}
    </>
  );
}
