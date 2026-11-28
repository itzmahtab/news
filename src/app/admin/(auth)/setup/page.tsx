import type { Metadata } from "next";
import Link from "next/link";
import { SetupForm } from "@/components/admin/auth-forms";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";

export const metadata: Metadata = { title: "Setup" };

export default async function SetupPage() {
  const { t } = await adminT();
  const db = await getDB();
  const admins = await db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND disabled = 0").first<{ n: number }>();
  if ((admins?.n ?? 0) > 0) {
    return (
      <>
        <h1 className="mb-3 text-2xl font-bold">{t.setup.title}</h1>
        <p className="mb-5">{t.setup.done}</p>
        <Link href="/admin/login" className="font-semibold text-blue-ink underline underline-offset-4">{t.login.submit}</Link>
      </>
    );
  }
  return (
    <>
      <p className="font-mono text-xs uppercase tracking-wider text-muted">{t.brand}</p>
      <h1 className="mb-6 mt-1 text-3xl font-bold tracking-tight">{t.setup.title}</h1>
      <SetupForm t={t} />
    </>
  );
}
