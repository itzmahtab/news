import "server-only";
import { headers } from "next/headers";
import { sha256 } from "./auth/crypto";
import { getEnv } from "./cf";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("cf-connecting-ip") ||
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "0.0.0.0"
  );
}

/** Salted, non-reversible IP fingerprint. Raw IPs are never stored. */
export async function ipHash(): Promise<string> {
  const env = await getEnv();
  return (await sha256(`${env.HASH_SALT ?? "dev-salt"}|${await clientIp()}`)).slice(0, 22);
}

export async function userAgent(): Promise<string> {
  return ((await headers()).get("user-agent") ?? "").slice(0, 200);
}

export async function country(): Promise<string | null> {
  const c = (await headers()).get("cf-ipcountry");
  return c && c !== "XX" && c !== "T1" ? c : null;
}
