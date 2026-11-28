import { getDB, getEnv } from "@/lib/cf";
import { deviceClass, isBot, isTrackablePath, referrerHost } from "@/lib/analytics";
import { sha256 } from "@/lib/auth/crypto";
import { isLocale } from "@/lib/i18n/config";

export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua)) return new Response(null, { status: 204 });
  // Same-origin only.
  const origin = req.headers.get("origin");
  const host = new URL(req.url).host;
  if (origin && new URL(origin).host !== host) return new Response(null, { status: 403 });

  let body: { path?: unknown; postId?: unknown; locale?: unknown; ref?: unknown };
  try {
    const text = await req.text();
    if (text.length > 2000) return new Response(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!isTrackablePath(body.path)) return new Response(null, { status: 204 });

  const env = await getEnv();
  const ip = req.headers.get("cf-connecting-ip") ?? "0.0.0.0";
  const day = new Date().toISOString().slice(0, 10);
  const visitor = (await sha256(`${day}|${ip}|${ua}|${env.HASH_SALT ?? "dev-salt"}`)).slice(0, 22);
  const country = req.headers.get("cf-ipcountry");
  const postId = typeof body.postId === "number" && Number.isInteger(body.postId) ? body.postId : null;

  const db = await getDB();
  await db
    .prepare(
      "INSERT INTO page_views (path, post_id, locale, referrer, country, device, visitor_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      body.path,
      postId,
      isLocale(body.locale) ? body.locale : null,
      referrerHost(body.ref, host.split(":")[0]),
      country && country.length === 2 && country !== "XX" ? country : null,
      deviceClass(ua),
      visitor,
      Date.now(),
    )
    .run();
  return new Response(null, { status: 204 });
}
