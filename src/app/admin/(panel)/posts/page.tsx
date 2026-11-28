import Link from "next/link";
import { FileText, PenLine, Search } from "lucide-react";
import { Notice, PageTitle, Table, td, th } from "@/components/admin/widgets";
import { Badge, Button, ButtonLink, EmptyState, Input, Select } from "@/components/ui";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Posts" };

const PER = 25;
const statusColor: Record<string, string> = { draft: "muted", review: "yellow", published: "mint", archived: "ink" };

export default async function PostsList({ searchParams }: PageProps<"/admin/posts">) {
  const user = await requireUser("post:create");
  const { locale, t } = await adminT();
  const sp = await searchParams;
  const status = typeof sp.status === "string" && ["draft", "review", "published", "archived"].includes(sp.status) ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const page = Math.max(1, Number(sp.page) || 1);

  const where: string[] = [];
  const binds: unknown[] = [locale];
  if (status) {
    binds.push(status);
    where.push(`p.status = ?${binds.length}`);
  }
  if (!can(user.role, "post:edit-any")) {
    binds.push(user.id);
    where.push(`p.author_id = ?${binds.length}`);
  }
  if (q) {
    binds.push(`%${q.replace(/[%_\\]/g, (m) => "\\" + m)}%`);
    where.push(`EXISTS (SELECT 1 FROM post_translations x WHERE x.post_id = p.id AND (x.title LIKE ?${binds.length} ESCAPE '\\' OR x.slug LIKE ?${binds.length} ESCAPE '\\'))`);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const db = await getDB();
  const [rows, count] = await db.batch([
    db
      .prepare(
        `SELECT p.id, p.status, p.featured, p.published_at, p.updated_at, u.name AS author,
           COALESCE(c.name_${locale === "bn" ? "bn" : "en"}, '') AS category,
           COALESCE((SELECT title FROM post_translations WHERE post_id = p.id AND locale = ?1), (SELECT title FROM post_translations WHERE post_id = p.id LIMIT 1)) AS title,
           (SELECT group_concat(locale, ' ') FROM post_translations WHERE post_id = p.id) AS langs,
           (SELECT COUNT(*) FROM page_views v WHERE v.post_id = p.id) AS views
         FROM posts p JOIN users u ON u.id = p.author_id LEFT JOIN categories c ON c.id = p.category_id
         ${w} ORDER BY p.updated_at DESC LIMIT ${PER} OFFSET ${(page - 1) * PER}`,
      )
      .bind(...binds),
    (() => { const s = db.prepare(`SELECT COUNT(*) AS n FROM posts p ${w}`); return binds.length > 1 ? s.bind(...binds) : s; })(),
  ]);
  type Row = { id: number; status: string; featured: number; published_at: number | null; updated_at: number; author: string; category: string; title: string; langs: string; views: number };
  const items = rows.results as Row[];
  const total = (count.results[0] as { n: number }).n;
  const pages = Math.max(1, Math.ceil(total / PER));
  const now = Date.now();
  const qs = (p: number) => `/admin/posts?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), page: String(p) })}`;

  return (
    <>
      {sp.deleted ? <Notice>{t.posts.deleted}</Notice> : null}
      <PageTitle title={t.nav.posts} sub={`${total}`} actions={<ButtonLink href="/admin/posts/new"><PenLine /> {t.nav.newPost}</ButtonLink>} />
      <form className="mb-5 flex flex-wrap gap-2" role="search">
        <label htmlFor="q" className="sr-only">{t.common.search}</label>
        <Input id="q" name="q" defaultValue={q} placeholder={t.common.search} className="max-w-xs" />
        <label htmlFor="status" className="sr-only">{t.common.status}</label>
        <Select id="status" name="status" defaultValue={status} className="max-w-[12rem]">
          <option value="">{t.common.all}</option>
          {(["draft", "review", "published", "archived"] as const).map((s) => (
            <option key={s} value={s}>{t.posts.statuses[s]}</option>
          ))}
        </Select>
        <Button type="submit" variant="ink"><Search /> {t.common.filter}</Button>
      </form>
      {items.length ? (
        <Table>
          <thead>
            <tr>
              <th className={th}>{t.posts.title}</th>
              <th className={th}>{t.common.status}</th>
              <th className={th}>{t.posts.languages}</th>
              <th className={th}>{t.posts.category}</th>
              <th className={th}>{t.posts.author}</th>
              <th className={`${th} text-right`}>{t.mon.views}</th>
              <th className={th}>{t.posts.updated}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td className={td}>
                  <Link href={`/admin/posts/${p.id}`} className="font-semibold hover:text-pink-ink">{p.title}</Link>
                  {p.featured ? <span className="ml-2"><Badge color="yellow">{t.posts.featured}</Badge></span> : null}
                </td>
                <td className={td}>
                  <Badge color={statusColor[p.status]}>
                    {p.status === "published" && p.published_at && p.published_at > now ? t.posts.scheduled : t.posts.statuses[p.status as keyof typeof t.posts.statuses]}
                  </Badge>
                </td>
                <td className={`${td} font-mono text-xs uppercase`}>{p.langs}</td>
                <td className={td}>{p.category}</td>
                <td className={td}>{p.author}</td>
                <td className={`${td} text-right font-mono tabular-nums`}>{p.views}</td>
                <td className={`${td} whitespace-nowrap font-mono text-xs text-muted`}>{formatDate(p.updated_at, locale)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <EmptyState icon={<FileText />} title={t.common.none} action={<ButtonLink href="/admin/posts/new">{t.nav.newPost}</ButtonLink>} />
      )}
      {pages > 1 ? (
        <nav className="mt-5 flex items-center justify-between" aria-label="Pagination">
          {page > 1 ? <ButtonLink href={qs(page - 1)} variant="ghost" size="sm">{t.common.previous}</ButtonLink> : <span />}
          <span className="font-mono text-sm text-muted">{page} / {pages}</span>
          {page < pages ? <ButtonLink href={qs(page + 1)} variant="ghost" size="sm">{t.common.next}</ButtonLink> : <span />}
        </nav>
      ) : null}
    </>
  );
}
