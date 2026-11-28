import Link from "next/link";
import { PenLine } from "lucide-react";
import { BarChart, HealthRow, Notice, PageTitle, Section, StatTile } from "@/components/admin/widgets";
import { Badge, ButtonLink } from "@/components/ui";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { dailyViews, healthChecks, overview } from "@/lib/admin/metrics";
import { formatDate, timeAgo } from "@/lib/format";

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const user = await requireUser();
  const { locale, t } = await adminT();
  const sp = await searchParams;
  const db = await getDB();
  const mine = user.role === "author" ? "WHERE p.author_id = ?" : "";
  const recentStmt = db.prepare(
    `SELECT p.id, p.status, p.updated_at, p.published_at,
      COALESCE((SELECT title FROM post_translations WHERE post_id = p.id AND locale = ?1), (SELECT title FROM post_translations WHERE post_id = p.id LIMIT 1)) AS title
     FROM posts p ${mine.replace("?", "?2")} ORDER BY p.updated_at DESC LIMIT 6`,
  );
  const [stats, traffic, health, recent, queue] = await Promise.all([
    overview(),
    dailyViews(14),
    healthChecks(),
    (user.role === "author" ? recentStmt.bind(locale, user.id) : recentStmt.bind(locale)).all<{ id: number; status: string; updated_at: number; published_at: number | null; title: string }>(),
    can(user.role, "comment:moderate")
      ? db.prepare("SELECT c.id, c.name, c.body, c.created_at FROM comments c WHERE c.status = 'pending' ORDER BY c.created_at DESC LIMIT 5").all<{ id: number; name: string; body: string; created_at: number }>()
      : null,
  ]);

  const statusColor: Record<string, string> = { draft: "muted", review: "yellow", published: "mint", archived: "ink" };

  return (
    <>
      {sp.denied ? <Notice kind="error">{t.common.denied}</Notice> : null}
      <PageTitle
        title={`${t.dash.hello}, ${user.name.split(" ")[0]}`}
        sub={formatDate(Date.now(), locale)}
        actions={can(user.role, "post:create") ? <ButtonLink href="/admin/posts/new"><PenLine /> {t.nav.newPost}</ButtonLink> : null}
      />

      {/* Asymmetric KPI band: two hero tiles + a stacked column. */}
      <div className="grid gap-4 md:grid-cols-12">
        <StatTile className="md:col-span-4" label={t.dash.views7} value={stats.views7} locale={locale} ink="blue" />
        <StatTile className="md:col-span-3" label={t.dash.visitors7} value={stats.visitors7} locale={locale} ink="pink" />
        <div className="grid grid-cols-2 gap-4 md:col-span-5">
          <StatTile label={t.dash.published} value={stats.published} locale={locale} ink="mint" />
          <StatTile label={t.dash.drafts} value={stats.drafts} locale={locale} ink="yellow" />
          <StatTile label={t.dash.pending} value={stats.pending} locale={locale} ink="pink" />
          <StatTile label={t.dash.errors24} value={stats.errors24} locale={locale} ink={stats.errors24 ? "pink" : "mint"} />
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-12">
        <Section title={t.dash.traffic} className="md:col-span-8">
          <BarChart
            data={traffic.map((d) => ({ key: d.key, label: d.label, value: d.views }))}
            locale={locale}
            label={t.dash.traffic}
            tableLabel={t.mon.tableView}
          />
        </Section>
        <Section title={t.dash.health} className="md:col-span-4" actions={can(user.role, "monitor:view") ? <Link href="/admin/monitoring" className="text-sm font-medium text-blue-ink hover:text-pink-ink">{t.nav.monitoring} →</Link> : null}>
          <ul className="divide-y divide-line">
            <HealthRow label={t.mon.database} ok={health.database.ok} detail={`${health.database.ms} ms`} />
            <HealthRow label={t.mon.storage} ok={health.storage.ok} detail={`${health.storage.ms} ms`} />
          </ul>
          <p className="mt-4 font-mono text-xs text-muted">
            {t.dash.subscribers}: {stats.subscribers}
          </p>
        </Section>

        <Section title={t.dash.recent} className="md:col-span-7">
          {recent.results.length ? (
            <ul className="divide-y divide-line">
              {recent.results.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/admin/posts/${p.id}`} className="min-w-0 truncate font-medium hover:text-pink-ink">
                    {p.title}
                  </Link>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge color={statusColor[p.status]}>{t.posts.statuses[p.status as keyof typeof t.posts.statuses]}</Badge>
                    <span className="font-mono text-xs text-muted">{timeAgo(p.updated_at)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{t.common.none}</p>
          )}
        </Section>

        {queue ? (
          <Section title={t.dash.queue} className="md:col-span-5" actions={<Link href="/admin/comments" className="text-sm font-medium text-blue-ink hover:text-pink-ink">{t.nav.comments} →</Link>}>
            {queue.results.length ? (
              <ul className="grid gap-3">
                {queue.results.map((c) => (
                  <li key={c.id} className="rounded-[0.5rem] bg-surface-2 p-3 text-sm">
                    <p className="font-semibold">{c.name} <span className="font-mono text-xs font-normal text-muted">{timeAgo(c.created_at)}</span></p>
                    <p className="line-clamp-2 text-muted">{c.body}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{t.common.none}</p>
            )}
          </Section>
        ) : null}
      </div>
    </>
  );
}
