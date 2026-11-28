import { audit } from "@/lib/audit";
import { can } from "@/lib/auth/roles";
import { getSessionUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";

function csvCell(v: string) {
  // Neutralise spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || !can(user.role, "subscriber:view")) return new Response("Forbidden", { status: 403 });
  const { results } = await (await getDB())
    .prepare("SELECT email, locale, status, created_at FROM subscribers ORDER BY created_at")
    .all<{ email: string; locale: string; status: string; created_at: number }>();
  const lines = ["email,locale,status,joined", ...results.map((r) => [r.email, r.locale, r.status, new Date(r.created_at).toISOString()].map(csvCell).join(","))];
  await audit(user, "subscriber.export", "subscriber", undefined, { count: results.length });
  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
