import Link from "next/link";
import { Check, MessageSquare, ShieldAlert, Trash2 } from "lucide-react";
import { moderateCommentAction } from "@/app/admin/_actions/manage";
import { Notice, PageTitle } from "@/components/admin/widgets";
import { Button, EmptyState, cx } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Comments" };

export default async function Comments({ searchParams }: PageProps<"/admin/comments">) {
  await requireUser("comment:moderate");
  const { locale, t } = await adminT();
  const sp = await searchParams;
  const status = sp.status === "approved" || sp.status === "spam" ? sp.status : "pending";
  const db = await getDB();
  const { results } = await db
    .prepare(
      `SELECT c.id, c.name, c.email, c.body, c.locale, c.created_at, c.post_id,
        (SELECT title FROM post_translations WHERE post_id = c.post_id AND locale = c.locale) AS title,
        (SELECT slug FROM post_translations WHERE post_id = c.post_id AND locale = c.locale) AS slug
       FROM comments c WHERE c.status = ? ORDER BY c.created_at DESC LIMIT 100`,
    )
    .bind(status)
    .all<{ id: number; name: string; email: string; body: string; locale: string; created_at: number; post_id: number; title: string | null; slug: string | null }>();
  const tabs = [
    { k: "pending", label: t.comments.pendingTab },
    { k: "approved", label: t.comments.approvedTab },
    { k: "spam", label: t.comments.spamTab },
  ];
  const back = `/admin/comments?status=${status}`;
  return (
    <>
      {sp.saved ? <Notice>{t.common.saved}</Notice> : null}
      <PageTitle title={t.nav.comments} />
      <div className="mb-5 flex gap-2" role="tablist">
        {tabs.map((x) => (
          <Link key={x.k} href={`/admin/comments?status=${x.k}`} role="tab" aria-selected={x.k === status}
            className={cx("rounded-[0.5rem] px-4 py-2 text-sm font-semibold transition-colors duration-150", x.k === status ? "bg-ink text-paper dark:bg-paper dark:text-ink" : "border-[1.5px] border-line hover:bg-surface-2")}>
            {x.label}
          </Link>
        ))}
      </div>
      {results.length ? (
        <ul className="grid gap-3">
          {results.map((c) => (
            <li key={c.id} className="rounded-[0.5rem] border border-line bg-surface p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm">
                  <strong>{c.name}</strong> <span className="font-mono text-xs text-muted">&lt;{c.email}&gt;</span>
                </p>
                <p className="font-mono text-xs text-muted">{formatDate(c.created_at, locale, true)} · {c.locale.toUpperCase()}</p>
              </div>
              <p className="my-2 whitespace-pre-line">{c.body}</p>
              <p className="mb-3 text-sm text-muted">
                {t.comments.on}:{" "}
                {c.slug ? <Link href={`/${c.locale}/post/${c.slug}`} target="_blank" className="font-medium text-blue-ink hover:text-pink-ink">{c.title}</Link> : `#${c.post_id}`}
              </p>
              <form action={moderateCommentAction} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="back" value={back} />
                {status !== "approved" ? <Button name="op" value="approved" size="sm" variant="ink"><Check /> {t.comments.approve}</Button> : null}
                {status !== "spam" ? <Button name="op" value="spam" size="sm" variant="ghost"><ShieldAlert /> {t.comments.spam}</Button> : null}
                <Button name="op" value="delete" size="sm" variant="danger"><Trash2 /> {t.common.delete}</Button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={<MessageSquare />} title={t.common.none} />
      )}
    </>
  );
}
