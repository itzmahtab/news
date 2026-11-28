// Mirrors .open-next/assets to the R2 bucket used by cloudflare/r2-assets-entry.ts.
import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join, relative, extname } from "node:path";

const ROOT = ".open-next/assets";
const BUCKET = process.env.STATIC_BUCKET ?? "kalikagoj-static";
const TYPES = { ".js": "application/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json", ".txt": "text/plain", ".map": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg" };

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

for (const file of walk(ROOT)) {
  const key = relative(ROOT, file).split("\\").join("/");
  const type = TYPES[extname(file)] ?? "application/octet-stream";
  execFileSync("npx", ["wrangler", "r2", "object", "put", `${BUCKET}/${key}`, "--file", file, "--content-type", type, "--remote"], { stdio: "ignore" });
  console.log("↑", key);
}
