import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/auth-forms";
import { getSessionUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/admin");
  const { t } = await adminT();
  const db = await getDB();
  const admins = await db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND disabled = 0").first<{ n: number }>();
  return (
    <>
      <p className="font-mono text-xs uppercase tracking-wider text-muted">{t.brand}</p>
      <h1 className="mb-6 mt-1 text-3xl font-bold tracking-tight">{t.login.title}</h1>
      <LoginForm t={t} />
      {(admins?.n ?? 0) === 0 ? (
        <p className="mt-5 text-sm">
          <Link href="/admin/setup" className="font-semibold text-blue-ink underline underline-offset-4 hover:text-pink-ink">
            {t.login.setupHint}
          </Link>
        </p>
      ) : null}
      <p className="mt-6 text-sm">
        <Link href="/" className="text-muted hover:text-pink-ink">← {t.nav.viewSite}</Link>
      </p>
    </>
  );
}
