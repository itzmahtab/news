import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types/index.ts";

export type { D1Database, R2Bucket };

export interface AppEnv {
  DB: D1Database;
  MEDIA: R2Bucket;
  SITE_URL?: string;
  HASH_SALT?: string;
  SETUP_TOKEN?: string;
}

export async function getEnv(): Promise<AppEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as AppEnv;
}

export async function getDB(): Promise<D1Database> {
  return (await getEnv()).DB;
}

export async function siteUrl(): Promise<string> {
  const env = await getEnv();
  return (env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
