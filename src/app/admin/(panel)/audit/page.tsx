import { PageTitle, Table, td, th } from "@/components/admin/widgets";
import { ButtonLink, Input, Button } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Audit log" };
const PER = 50;

export default async function Audit({ searchParams }: PageProps<"/admin/audit">) {
  await requireUser("audit:view");
  const { locale, t } = await adminT();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const action = typeof sp.action === "string" ? sp.action.replace(/[^a-z_.]/gi, "").slice(0, 40) : "";
  const db = await getDB();
  const stmt = db.prepare(
    `SELECT id, user_email, action, entity, entity_id, meta, ip_hash, created_at FROM audit_logs
     ${action ? "WHERE action LIKE ?1" : ""} ORDER BY created_at DESC LIMIT ${PER + 1} OFFSET ${(page - 1) * PER}`,
  );
  const { results } = await (action ? stmt.bind(`${action}%`) : stmt).all<{ id: number; user_email: string | null; action: string; entity: string | null; entity_id: string | null; meta: string | null; ip_hash: string | null; created_at: number }>();
  const hasMore = results.length > PER;
  const qs = (p: number) => `/admin/audit?${new URLSearchParams({ ...(action && { action }), page: String(p) })}`;
  return (
    <>
      <PageTitle title={t.nav.audit} />
      <form className="mb-5 flex gap-2">
        <label htmlFor="action" className="sr-only">{t.audit.action}</label>
        <Input id="action" name="action" defaultValue={action} placeholder="login, post, user…" className="max-w-xs font-mono text-sm" />
        <Button variant="ink">{t.common.filter}</Button>
      </form>
      <Table>
        <thead><tr><th className={th}>{t.audit.when}</th><th className={th}>{t.audit.who}</th><th className={th}>{t.audit.action}</th><th className={th}>{t.audit.entity}</th><th className={th}>{t.audit.ip}</th></tr></thead>
        <tbody className="font-mono text-xs">
          {results.slice(0, PER).map((r) => (
            <tr key={r.id}>
              <td className={`${td} whitespace-nowrap text-muted`}>{formatDate(r.created_at, locale, true)}</td>
              <td className={td}>{r.user_email ?? "—"}</td>
              <td className={`${td} font-semibold ${/fail|bad_|rate_limited/.test(r.action) ? "text-danger" : ""}`}>{r.action}</td>
              <td className={td}>{r.entity ? `${r.entity}${r.entity_id ? ` #${r.entity_id}` : ""}` : "—"}{r.meta ? <span className="block max-w-xs truncate text-muted" title={r.meta}>{r.meta}</span> : null}</td>
              <td className={`${td} text-muted`}>{r.ip_hash?.slice(0, 10)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <nav className="mt-5 flex justify-between">
        {page > 1 ? <ButtonLink href={qs(page - 1)} variant="ghost" size="sm">{t.common.previous}</ButtonLink> : <span />}
        {hasMore ? <ButtonLink href={qs(page + 1)} variant="ghost" size="sm">{t.common.next}</ButtonLink> : <span />}
      </nav>
    </>
  );
}
