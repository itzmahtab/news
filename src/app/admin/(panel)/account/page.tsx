import { PasswordForm } from "@/components/admin/forms";
import { PageTitle, Section, Table, td, th } from "@/components/admin/widgets";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { formatDate } from "@/lib/format";

export const metadata = { title: "My account" };

export default async function Account() {
  const user = await requireUser();
  const { locale, t } = await adminT();
  const { results } = await (await getDB())
    .prepare("SELECT id, created_at, expires_at, user_agent FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC")
    .bind(user.id, Date.now())
    .all<{ id: string; created_at: number; expires_at: number; user_agent: string | null }>();
  return (
    <>
      <PageTitle title={t.nav.account} sub={`${user.name} · ${user.email} · ${t.users.roles[user.role]}`} />
      <div className="grid gap-6 lg:grid-cols-12">
        <Section title={t.account.next} className="lg:col-span-5"><PasswordForm t={t} /></Section>
        <Section title={t.account.sessions} className="lg:col-span-7">
          <Table>
            <thead><tr><th className={th}>Device</th><th className={th}>{t.common.date}</th></tr></thead>
            <tbody>
              {results.map((s) => (
                <tr key={s.id}>
                  <td className={`${td} max-w-xs truncate font-mono text-xs`}>{s.id === user.sessionId ? "● " : ""}{s.user_agent || "—"}</td>
                  <td className={`${td} font-mono text-xs text-muted`}>{formatDate(s.created_at, locale, true)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Section>
      </div>
    </>
  );
}
