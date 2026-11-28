// Publish (or update) a Markdown post with front matter into D1.
//
//   node scripts/publish-content.mjs content/research-guide.bn.md --local
//   node scripts/publish-content.mjs content/research-guide.bn.md --remote
//
// Idempotent: the post is matched by (locale, slug). Search index rows are
// maintained by the post_translations triggers.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [file, mode = "--local"] = process.argv.slice(2);
if (!file) throw new Error("usage: publish-content.mjs <file.md> [--local|--remote]");

const raw = readFileSync(file, "utf8");
const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
if (!m) throw new Error("missing front matter");
const meta = Object.fromEntries(
  m[1].split("\n").filter(Boolean).map((line) => {
    const i = line.indexOf(":");
    return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
  }),
);
const body = m[2].trim();
for (const k of ["locale", "slug", "title"]) if (!meta[k]) throw new Error(`front matter: ${k} required`);

const q = (v) => (v === null || v === undefined || v === "" ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
const words = body.replace(/```[\s\S]*?```/g, " ").replace(/[#>*_`\-[\]()!|]/g, " ").split(/\s+/).filter(Boolean).length;
const reading = Math.max(1, Math.round(words / (meta.locale === "bn" ? 150 : 200)));
const now = Date.now();
const tags = (meta.tags ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
const featured = meta.featured === "true" ? 1 : 0;
const existing = `(SELECT post_id FROM post_translations WHERE locale = ${q(meta.locale)} AND slug = ${q(meta.slug)})`;

const sql = [
  `INSERT INTO posts (author_id, category_id, status, cover_url, featured, allow_comments, published_at, created_at, updated_at)
   SELECT COALESCE((SELECT id FROM users WHERE role = 'admin' AND disabled = 0 ORDER BY id LIMIT 1), 1),
          (SELECT id FROM categories WHERE slug = ${q(meta.category)}), 'published', ${q(meta.cover)}, ${featured}, 1, ${now}, ${now}, ${now}
   WHERE NOT EXISTS (SELECT 1 FROM post_translations WHERE locale = ${q(meta.locale)} AND slug = ${q(meta.slug)});`,
  `INSERT INTO post_translations (post_id, locale, slug, title, excerpt, body, seo_title, seo_desc, reading_min)
   VALUES (COALESCE(${existing}, last_insert_rowid()), ${q(meta.locale)}, ${q(meta.slug)}, ${q(meta.title)}, ${q(meta.excerpt ?? "")}, ${q(body)}, ${q(meta.seo_title)}, ${q(meta.seo_desc)}, ${reading})
   ON CONFLICT(locale, slug) DO UPDATE SET title = excluded.title, excerpt = excluded.excerpt, body = excluded.body,
     seo_title = excluded.seo_title, seo_desc = excluded.seo_desc, reading_min = excluded.reading_min;`,
  `UPDATE posts SET category_id = (SELECT id FROM categories WHERE slug = ${q(meta.category)}), cover_url = ${q(meta.cover)},
     featured = ${featured}, status = 'published', updated_at = ${now} WHERE id = ${existing};`,
  ...(featured ? [`UPDATE posts SET featured = 0 WHERE id != ${existing};`] : []),
  `DELETE FROM post_tags WHERE post_id = ${existing};`,
  ...tags.flatMap((t) => [
    `INSERT INTO tags (slug, name) VALUES (${q(t)}, ${q(t)}) ON CONFLICT(slug) DO NOTHING;`,
    `INSERT OR IGNORE INTO post_tags (post_id, tag_id) SELECT ${existing}, id FROM tags WHERE slug = ${q(t)};`,
  ]),
].join("\n");

if (mode === "--local") {
  const dir = mkdtempSync(join(tmpdir(), "publish-"));
  const out = join(dir, "post.sql");
  writeFileSync(out, sql);
  execFileSync("npx", ["wrangler", "d1", "execute", "kalikagoj-db", "--local", "--file", out], { stdio: "inherit" });
} else if (mode === "--remote") {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const dbId = process.env.D1_DATABASE_ID ?? "986a5a22-1bb7-4b6f-b494-40ab69904289";
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${dbId}/query`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
    body: JSON.stringify({ sql }),
  });
  const json = await res.json();
  if (!json.success) throw new Error(JSON.stringify(json.errors));
  console.log(`published ${meta.locale}/${meta.slug} (${reading} min read, ${tags.length} tags)`);
}
