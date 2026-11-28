import { getDB, getEnv } from "@/lib/cf";

export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  const checks: Record<string, { ok: boolean; ms: number }> = {};
  try {
    const t = Date.now();
    await (await getDB()).prepare("SELECT 1").first();
    checks.database = { ok: true, ms: Date.now() - t };
  } catch {
    checks.database = { ok: false, ms: Date.now() - started };
  }
  try {
    const t = Date.now();
    await (await getEnv()).MEDIA.list({ limit: 1 });
    checks.storage = { ok: true, ms: Date.now() - t };
  } catch {
    checks.storage = { ok: false, ms: 0 };
  }
  const ok = Object.values(checks).every((c) => c.ok);
  return Response.json(
    { status: ok ? "ok" : "degraded", checks, time: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
}
