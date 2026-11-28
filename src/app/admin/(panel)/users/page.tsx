import { NewUserForm } from "@/components/admin/forms";
import { updateUserAction } from "@/app/admin/_actions/manage";
import { Notice, PageTitle, Section, Table, td, th } from "@/components/admin/widgets";
import { Badge, Button, Select } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Users" };

export default async function Users({ searchParams }: PageProps<"/admin/users">) {
  const me = await requireUser("user:manage");
  const { locale, t } = await adminT();
  const sp = await searchParams;
  const { results } = await (await getDB())
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.disabled, u.last_login_at, u.locked_until,
        (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > ?) AS sessions,
        (SELECT COUNT(*) FROM posts p WHERE p.author_id = u.id) AS posts
       FROM users u WHERE u.password_hash != '!' ORDER BY u.created_at`,
    )
    .bind(Date.now())
    .all<{ id: number; name: string; email: string; role: "admin" | "editor" | "author"; disabled: number; last_login_at: number | null; locked_until: number | null; sessions: number; posts: number }>();
  return (
    <>
      {sp.saved ? <Notice>{t.common.saved}</Notice> : null}
      {sp.self ? <Notice kind="error">{t.users.self}</Notice> : null}
      <PageTitle title={t.nav.users} />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Table>
            <thead><tr><th className={th}>{t.users.name}</th><th className={th}>{t.users.role}</th><th className={th}>{t.users.lastLogin}</th><th className={th}>{t.common.actions}</th></tr></thead>
            <tbody>
              {results.map((u) => (
                <tr key={u.id}>
                  <td className={td}>
                    <p className="font-semibold">{u.name} {u.id === me.id ? <span className="font-mono text-xs text-muted">(you)</span> : null}</p>
                    <p className="font-mono text-xs text-muted">{u.email}</p>
                    <p className="mt-1 flex gap-1">
                      {u.disabled ? <Badge color="pink">{t.users.disabled}</Badge> : null}
                      {u.locked_until && u.locked_until > Date.now() ? <Badge color="yellow">locked</Badge> : null}
                      <span className="font-mono text-xs text-muted">{u.posts} posts · {u.sessions} sessions</span>
                    </p>
                  </td>
                  <td className={td}>
                    <form action={updateUserAction} className="flex gap-1.5">
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="op" value="role" />
                      <label htmlFor={`role-${u.id}`} className="sr-only">{t.users.role}</label>
                      <Select id={`role-${u.id}`} name="role" defaultValue={u.role} disabled={u.id === me.id} className="h-8 w-28 text-sm">
                        {(["admin", "editor", "author"] as const).map((r) => <option key={r} value={r}>{t.users.roles[r]}</option>)}
                      </Select>
                      {u.id !== me.id ? <Button size="sm" variant="ghost">{t.common.save}</Button> : null}
                    </form>
                  </td>
                  <td className={`${td} font-mono text-xs text-muted`}>{u.last_login_at ? formatDate(u.last_login_at, locale, true) : "—"}</td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-1.5">
                      {u.id !== me.id ? (
                        <form action={updateUserAction}>
                          <input type="hidden" name="id" value={u.id} />
                          <Button name="op" value={u.disabled ? "enable" : "disable"} size="sm" variant={u.disabled ? "ghost" : "danger"}>
                            {u.disabled ? t.users.enable : t.users.disable}
                          </Button>
                        </form>
                      ) : null}
                      <form action={updateUserAction}>
                        <input type="hidden" name="id" value={u.id} />
                        <Button name="op" value="revoke" size="sm" variant="ghost">{t.users.revoke}</Button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <Section title={t.users.add} className="self-start lg:col-span-4"><NewUserForm t={t} /></Section>
      </div>
    </>
  );
}
