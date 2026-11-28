import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { ExternalLink, LogOut } from "lucide-react";
import { logoutAction, setAdminLocale } from "@/app/admin/_actions/auth";
import { AdminNav, type NavItem } from "@/components/admin/nav";
import { ThemeToggle } from "@/components/site/client";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import { localeLabel } from "@/lib/i18n/config";

export const metadata: Metadata = {
  title: { default: "Editor's Desk", template: "%s · Editor's Desk" },
  robots: { index: false, follow: false },
};

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { locale, t } = await adminT();
  const db = await getDB();
  const pending = await db.prepare("SELECT COUNT(*) AS n FROM comments WHERE status = 'pending'").first<{ n: number }>();
  const back = (await headers()).get("x-pathname") ?? "/admin";

  const all: (NavItem & { show: boolean })[] = [
    { key: "dashboard", href: "/admin", label: t.nav.dashboard, show: true },
    { key: "posts", href: "/admin/posts", label: t.nav.posts, show: can(user.role, "post:create") },
    { key: "newPost", href: "/admin/posts/new", label: t.nav.newPost, show: can(user.role, "post:create") },
    { key: "categories", href: "/admin/categories", label: t.nav.categories, show: can(user.role, "category:manage") },
    { key: "comments", href: "/admin/comments", label: t.nav.comments, show: can(user.role, "comment:moderate"), badge: pending?.n || undefined },
    { key: "media", href: "/admin/media", label: t.nav.media, show: can(user.role, "media:upload") },
    { key: "subscribers", href: "/admin/subscribers", label: t.nav.subscribers, show: can(user.role, "subscriber:view") },
    { key: "monitoring", href: "/admin/monitoring", label: t.nav.monitoring, show: can(user.role, "monitor:view") },
    { key: "audit", href: "/admin/audit", label: t.nav.audit, show: can(user.role, "audit:view") },
    { key: "users", href: "/admin/users", label: t.nav.users, show: can(user.role, "user:manage") },
    { key: "settings", href: "/admin/settings", label: t.nav.settings, show: can(user.role, "settings:manage") },
    { key: "account", href: "/admin/account", label: t.nav.account, show: true },
  ];
  const items = all.filter((i) => i.show).map(({ show: _s, ...i }) => i);
  const target = locale === "en" ? "bn" : "en";

  return (
    <div className="min-h-[100dvh] md:grid md:grid-cols-[15rem_1fr]">
      <aside className="sticky top-0 z-[100] border-b-2 border-fg bg-bg md:h-[100dvh] md:border-b-0 md:border-r-2">
        <div className="flex h-full flex-col gap-3 p-3 md:p-4">
          <div className="flex items-center justify-between gap-2">
            <Link href="/admin" className="flex items-center gap-2 font-bold">
              <span className="relative block size-7" aria-hidden="true">
                <span className="absolute left-0 top-0 size-5 rounded-full bg-pink mix-blend-multiply dark:mix-blend-screen" />
                <span className="absolute bottom-0 right-0 size-5 rounded-full bg-blue mix-blend-multiply dark:mix-blend-screen" />
              </span>
              {t.brand}
            </Link>
            <div className="flex items-center gap-1.5 md:hidden">
              <ThemeToggle label="Theme" />
            </div>
          </div>
          <nav aria-label="Admin">
            <AdminNav items={items} />
          </nav>
          <div className="mt-auto hidden flex-col gap-2 border-t border-line pt-3 md:flex">
            <p className="truncate text-sm">
              <span className="font-semibold">{user.name}</span>
              <span className="block truncate font-mono text-xs text-muted">{t.users.roles[user.role]} · {user.email}</span>
            </p>
            <div className="flex items-center gap-1.5">
              <ThemeToggle label="Theme" />
              <form action={setAdminLocale}>
                <input type="hidden" name="locale" value={target} />
                <input type="hidden" name="back" value={back} />
                <button className="h-10 rounded-[0.5rem] bg-blue px-3 text-sm font-semibold text-paper hover:bg-pink" lang={target}>
                  {localeLabel[target]}
                </button>
              </form>
              <a href={`/${locale}`} target="_blank" rel="noopener" title={t.nav.viewSite} aria-label={t.nav.viewSite} className="grid size-10 place-items-center rounded-[0.5rem] border-[1.5px] border-line hover:bg-surface-2 [&_svg]:size-4">
                <ExternalLink />
              </a>
            </div>
            <form action={logoutAction}>
              <button className="flex w-full items-center gap-2 rounded-[0.5rem] px-3 py-2 text-sm font-medium text-danger hover:bg-danger/10 [&_svg]:size-4">
                <LogOut aria-hidden="true" /> {t.nav.logout}
              </button>
            </form>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 md:py-8">{children}</div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 md:hidden">
          <form action={setAdminLocale}>
            <input type="hidden" name="locale" value={target} />
            <input type="hidden" name="back" value={back} />
            <button className="h-9 rounded-[0.5rem] bg-blue px-3 text-sm font-semibold text-paper">{localeLabel[target]}</button>
          </form>
          <form action={logoutAction}>
            <button className="h-9 rounded-[0.5rem] px-3 text-sm font-medium text-danger">{t.nav.logout}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
