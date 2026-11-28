import { Trash2 } from "lucide-react";
import { clearErrorsAction, purgeMonitoringAction } from "@/app/admin/_actions/manage";
import { ConfirmButton } from "@/components/admin/client";
import { BarChart, BarList, HealthRow, Notice, PageTitle, Section, StatTile, Table, td, th } from "@/components/admin/widgets";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { breakdowns, dailyViews, healthChecks, tableSizes } from "@/lib/admin/metrics";
import { formatDate, formatNumber } from "@/lib/format";

export const metadata = { title: "Monitoring" };

const flag = (cc: string) =>
  /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : "";

export default async function Monitoring({ searchParams }: PageProps<"/admin/monitoring">) {
  await requireUser("monitor:view");
  const { locale, t } = await adminT();
  const sp = await searchParams;
  const db = await getDB();
  const [traffic, b, health, sizes, errors, logins] = await Promise.all([
    dailyViews(30),
    breakdowns(),
    healthChecks(),
    tableSizes(),
    db.prepare("SELECT id, level, message, path, method, digest, created_at FROM error_logs ORDER BY created_at DESC LIMIT 25")
      .all<{ id: number; level: string; message: string; path: string | null; method: string | null; digest: string | null; created_at: number }>(),
    db.prepare("SELECT action, user_email, meta, ip_hash, created_at FROM audit_logs WHERE action LIKE 'login.%' OR action LIKE 'setup.%' ORDER BY created_at DESC LIMIT 12")
      .all<{ action: string; user_email: string | null; meta: string | null; ip_hash: string | null; created_at: number }>(),
  ]);
  const totalViews = traffic.reduce((s, d) => s + d.views, 0);
  const totalVisitors = traffic.reduce((s, d) => s + d.visitors, 0);
  const today = traffic.at(-1);

  return (
    <>
      {sp.purged ? <Notice>{t.mon.purged}</Notice> : null}
      <PageTitle title={t.mon.title} sub={formatDate(Date.now(), locale, true)} />

      <div className="grid gap-4 md:grid-cols-12">
        <StatTile className="md:col-span-3" label={`${t.mon.views} · 30d`} value={totalViews} locale={locale} ink="blue" />
        <StatTile className="md:col-span-3" label={`${t.mon.visitors} · Σ daily`} value={totalVisitors} locale={locale} ink="pink" />
        <StatTile className="md:col-span-2" label={`${t.mon.views} · today`} value={today?.views ?? 0} locale={locale} ink="yellow" />
        <Section title={t.mon.health} className="md:col-span-4">
          <ul className="divide-y divide-line">
            <HealthRow label={t.mon.database} ok={health.database.ok} detail={`${t.mon.latency} ${health.database.ms} ms`} />
            <HealthRow label={t.mon.storage} ok={health.storage.ok} detail={`${t.mon.latency} ${health.storage.ms} ms`} />
          </ul>
          <p className="mt-2 font-mono text-xs text-muted">GET /api/health</p>
        </Section>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-12">
        <Section title={t.mon.traffic} className="md:col-span-12">
          <BarChart data={traffic.map((d) => ({ key: d.key, label: d.label, value: d.views }))} locale={locale} label={t.mon.traffic} tableLabel={t.mon.tableView} height={200} />
        </Section>

        <Section title={t.mon.topPosts} className="md:col-span-7">
          <BarList
            locale={locale}
            empty={t.common.none}
            rows={b.pages.map((r) => ({ key: r.k ?? "-", value: r.n, label: <span title={r.k ?? ""}>{r.title ?? <span className="font-mono text-xs">{r.k}</span>}</span> }))}
          />
        </Section>
        <Section title={t.mon.referrers} className="md:col-span-5">
          <BarList locale={locale} empty={t.common.none} rows={b.referrers.map((r) => ({ key: r.k ?? "direct", value: r.n, label: r.k ?? t.mon.direct }))} />
        </Section>
        <Section title={t.mon.countries} className="md:col-span-4">
          <BarList locale={locale} empty={t.common.none} rows={b.countries.map((r) => ({ key: r.k ?? "??", value: r.n, label: r.k ? `${flag(r.k)} ${r.k}` : "—" }))} />
        </Section>
        <Section title={t.mon.devices} className="md:col-span-4">
          <BarList locale={locale} empty={t.common.none} rows={b.devices.map((r) => ({ key: r.k ?? "?", value: r.n, label: r.k ?? "—" }))} />
        </Section>
        <Section title={t.mon.languages} className="md:col-span-4">
          <BarList locale={locale} empty={t.common.none} rows={b.langs.map((r) => ({ key: r.k ?? "?", value: r.n, label: r.k === "bn" ? "বাংলা" : r.k === "en" ? "English" : "—" }))} />
        </Section>

        <Section
          title={t.mon.errors}
          className="md:col-span-12"
          actions={errors.results.length ? (
            <form action={clearErrorsAction}><ConfirmButton message={t.common.confirmDelete}><Trash2 /> {t.common.delete}</ConfirmButton></form>
          ) : null}
        >
          {errors.results.length ? (
            <Table>
              <thead><tr><th className={th}>{t.audit.when}</th><th className={th}>Route</th><th className={th}>Message</th></tr></thead>
              <tbody className="font-mono text-xs">
                {errors.results.map((e) => (
                  <tr key={e.id}>
                    <td className={`${td} whitespace-nowrap text-muted`}>{formatDate(e.created_at, locale, true)}</td>
                    <td className={td}>{e.method} {e.path}</td>
                    <td className={`${td} text-danger`}>{e.message}{e.digest ? <span className="block text-muted">digest {e.digest}</span> : null}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <p className="text-sm text-muted">{t.mon.noErrors}</p>
          )}
        </Section>

        <Section title={t.mon.logins} className="md:col-span-7">
          <ul className="divide-y divide-line font-mono text-xs">
            {logins.results.map((l, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 py-2">
                <span className={/fail|bad_|rate_limited/.test(l.action) ? "font-semibold text-danger" : "font-semibold"}>{l.action}</span>
                <span>{l.user_email ?? (() => { try { return JSON.parse(l.meta ?? "{}").email ?? "—"; } catch { return "—"; } })()}</span>
                <span className="text-muted">{l.ip_hash?.slice(0, 8)} · {formatDate(l.created_at, locale, true)}</span>
              </li>
            ))}
            {!logins.results.length ? <li className="py-2 text-muted">{t.common.none}</li> : null}
          </ul>
        </Section>

        <Section title={t.mon.tables} className="md:col-span-5">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-xs">
            {sizes.map((s) => (
              <li key={s.table} className="flex justify-between border-b border-line py-1"><span>{s.table}</span><span className="tabular-nums">{formatNumber(s.rows, locale)}</span></li>
            ))}
          </ul>
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="font-semibold">{t.mon.retention}</h3>
            <p className="mb-3 text-sm text-muted">{t.mon.retentionHint}</p>
            <form action={purgeMonitoringAction}><ConfirmButton message={t.mon.retentionHint} variant="ghost">{t.mon.purge}</ConfirmButton></form>
          </div>
        </Section>
      </div>
    </>
  );
}
