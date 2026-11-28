# Kali o Kagoj · কালি ও কাগজ

A bilingual (English / বাংলা) zine-style blog with an editorial admin panel and built-in monitoring, running entirely on Cloudflare's edge.

**Live:** https://blog.mahtabmahi.me · **Admin:** https://blog.mahtabmahi.me/admin

The design follows the Risograph Zine system: paper `#FDFBF6`, ink `#1C1C5E`, fluorescent pink `#E63E85`, riso blue `#0078BF`, yellow `#FFE800` and mint `#00A95C`. It uses Work Sans, Hind Siliguri for Bangla and JetBrains Mono, with grain overlays, multiply blending, misregistered headlines and offset "second plate" shadows.

---

## System design

```
                 Browser
                    │  HTTPS (blog.coutechnova.xyz, Cloudflare edge)
                    ▼
 ┌─────────────────────────────────────────────────────────┐
 │  Cloudflare Worker  "kalikagoj-blog"  (Next.js 16 via   │
 │  OpenNext)                                              │
 │                                                         │
 │  proxy.ts ── locale routing (/ → /en|/bn), CSP nonce,   │
 │              security headers, optimistic admin gate    │
 │      │                                                  │
 │      ├── /[lang]/…      public site (RSC, dynamic)      │
 │      ├── /admin/…       editor's desk (RBAC per action) │
 │      ├── /api/track     privacy-safe view beacon        │
 │      ├── /api/health    D1 + R2 health probe            │
 │      ├── /media/…       user uploads from R2            │
 │      └── sitemap · robots · rss · llms.txt · manifest   │
 │                                                         │
 │  instrumentation.ts ── onRequestError → error_logs      │
 └──────────┬──────────────────────┬───────────────────────┘
            ▼                      ▼
   D1 (SQLite) kalikagoj-db    R2 kalikagoj-media (uploads)
   posts, translations,        R2 kalikagoj-static (build
   comments, users, sessions,  assets; fallback deploy only)
   page_views, error_logs,
   audit_logs, rate_limits
```

| Concern | Choice |
|---|---|
| Framework | Next.js 16.4 App Router, React 19, Tailwind CSS v4 |
| Runtime | Cloudflare Workers (`@opennextjs/cloudflare`) |
| Database | Cloudflare D1. Schema lives in `migrations/` |
| Files | Cloudflare R2, served from `/media/<key>` with `sandbox` CSP |
| Observability | Workers Observability logs, plus in-app monitoring in D1 |

### Bilingual model

- A **post** holds the shared fields: status, section, cover, author, dates and featured flag.
- **post_translations** holds one row per language (`en` and `bn`) with its own slug, title, excerpt, body and SEO fields. A post can exist in one language or both.
- Each language edition is its own URL tree (`/en/…`, `/bn/…`), linked with `hreflang` alternates in page metadata and in the sitemap.
- The language switch keeps your place. If you open a post slug under the other language, the server redirects to the matching translation. If the post has no translation, the page offers the other edition instead.
- The UI is translated through `src/lib/i18n/dictionaries.ts` (public) and `src/lib/i18n/admin.ts` (admin). A unit test fails if a Bangla key is missing.
- Bangla digits and dates come from `Intl` with `bn-BD`. Bangla text uses Hind Siliguri at 1.75 line height and no letter-spacing.

### Search

- **Index.** An SQLite FTS5 index with the trigram tokenizer (`post_search`, migration `0004`). Triggers on `post_translations` keep it in sync, so it is updated whichever way a post is written: the admin editor, the publishing script or raw SQL.
- **Languages.** Trigrams match substrings in any script, so Bangla searches work exactly like English ones, including partial words.
- **Ranking.** Results are ranked with `bm25`: the title counts ×10, the excerpt ×4 and the body ×1.
- **Query syntax.** You can use `"exact phrases"` and `-excluded` words. Words shorter than 3 characters fall back to `LIKE`.
- **Results page.** Matches in titles and snippets are highlighted; the snippets are escaped first, so they can't inject HTML. You can filter by section (with result counts per section) and by tag, sort by best match, newest or oldest, and page through numbered results.
- **Live suggestions.** `GET /api/search?q=…&lang=bn` powers the search box. It is debounced, works with arrow keys and Enter, follows the ARIA combobox pattern, and is rate-limited.

### Blog index and pagination

- `/[lang]/blog` lists every post, with filters for section (with counts), tag, year and sort (newest, oldest, most read, A–Z).
- The blog, section, tag and search pages share numbered pagination (`1 … 4 5 [6] 7 8 … 20`).
- Paginated pages get their own canonical URLs. Filtered views are `noindex,follow`, and pages past the end return 404.

### Unsplash images

- **Inline images.** Write `![Alt text](unsplash:research-library-books)` in a post body. The keywords are searched through the Unsplash API, and the first good landscape photo is used.
- **Cover images.** Set the post's cover to `unsplash:keywords` and it is resolved the same way.
- **Exact photos.** Admin → Media → *Find on Unsplash* lets you search, choose a specific photo, and get an `unsplash:pick-<id>` code that always shows that photo.
- **Caching.** Each chosen photo is cached in D1 (`unsplash_cache`), so it never changes and API calls stay low. Images load directly from `images.unsplash.com`, and each one gets a *Photo by … on Unsplash* credit, as Unsplash's API guidelines require.
- **Key.** Set the Worker secret `UNSPLASH_ACCESS_KEY`, or paste the key in Admin → Settings. Without a key, readers see a riso placeholder instead of a broken image.

### Publishing Markdown files

```bash
node scripts/publish-content.mjs content/research-guide.bn.md --local
NODE_USE_ENV_PROXY=1 node scripts/publish-content.mjs content/research-guide.bn.md --remote   # needs CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID
```

The script reads front matter (`locale`, `slug`, `title`, `excerpt`, `category`, `cover`, `tags` and `featured`). Running it again updates the same post, matched by language and slug.

### Multi-page posts

To split a long post into pages, put this on its own line in the Markdown body:

```
<!-- pagebreak -->
```

Readers get `?page=N` navigation with `rel=prev/next`. Every page has its own canonical URL and appears in `sitemap.xml`.

---

## Admin panel (`/admin`)

| Area | What it does |
|---|---|
| Dashboard | KPIs (views and visitors over 7 days, published, drafts, pending comments, errors in 24h), 14-day traffic chart, health, recent edits, moderation queue |
| Posts | Search and filter, bilingual editor with English/Bangla tabs, Markdown with live preview, scheduling (a future publish date), featured flag, tags, SEO fields, per-post views |
| Sections | Bilingual categories with ink colours |
| Comments | Pending / approved / spam queues |
| Media | Image upload to R2. Type is checked by magic bytes, not the file extension; 5 MB limit; SVG is rejected |
| Subscribers | Newsletter list with CSV export (protected against formula injection) |
| Monitoring | 30-day traffic, top pages, referrers, countries, devices, language split, D1/R2 latency, server error log, sign-in activity, table sizes, 90-day retention purge |
| Audit log | Every privileged action with who, what and when, plus a salted IP hash |
| Users | Create users, change roles, disable accounts, sign users out everywhere |
| Settings | Bilingual site title, tagline and about text; comment moderation; posts per page |
| My account | Change password (rotates all sessions); list of active sessions |

The admin UI itself is bilingual. Use the বাংলা / English button in the sidebar.

**Roles**

| | admin | editor | author |
|---|:-:|:-:|:-:|
| Write posts / submit for review | ✓ | ✓ | ✓ (own posts) |
| Publish, schedule, feature, delete | ✓ | ✓ | – |
| Sections, comments, media delete, subscribers, monitoring | ✓ | ✓ | – |
| Users, settings, audit log | ✓ | – | – |

## Security

- **Authentication.** Passwords are hashed with PBKDF2-SHA256 (100k iterations, per-user salt). The hash check uses constant-time compare and a dummy hash for unknown emails, so response timing doesn't reveal which accounts exist.
- **Sessions.** Each session is a 256-bit random token in an `HttpOnly; Secure; SameSite=Lax` cookie named `__Host-kk_session`. The database stores only the token's SHA-256. Sessions last 7 days and slide; disabling a user or changing a password revokes them.
- **Brute-force protection.** Logins are limited to 10 per IP per 15 minutes, and an account locks for 15 minutes after 5 failures. Every attempt is written to the audit log.
- **Authorization.** Every admin page and server action re-checks the role on the server. The proxy redirect is only a convenience, not the security boundary.
- **First admin.** `/admin/setup` works only while no admin exists, and needs the `SETUP_TOKEN` Worker secret.
- **CSRF.** Mutations go through Next.js Server Actions, which check the request origin. Cookies are `SameSite=Lax`.
- **XSS.** Markdown is rendered with raw HTML escaped. Links and images are restricted to `http(s)`, `mailto` or relative URLs. External links get `rel="noopener noreferrer nofollow"`.
- **CSP.** A fresh nonce is generated per request with `strict-dynamic`, plus `frame-ancestors 'none'`, `object-src 'none'` and `form-action 'self'`.
- **Headers.** HSTS, `X-Frame-Options: DENY`, `nosniff`, a strict Referrer-Policy, Permissions-Policy and COOP. Admin pages are sent `no-store` and `noindex`.
- **Spam.** Comments and newsletter sign-ups use a honeypot field and rate limits. Comments with heavy link content are rejected, and comments are held for moderation by default.
- **Privacy.** No raw IPs are stored. Visitors are counted with a daily-rotating salted hash, bots are filtered out, and referrers are reduced to the host name.
- **Validation.** Zod validates every input. All SQL uses parameterized queries.

## SEO

- Per-page `<title>`, description, canonical URL, `hreflang` alternates, Open Graph and Twitter cards
- `BlogPosting` JSON-LD on posts
- `/sitemap.xml` covers both languages, every post page and sections, with hreflang alternates
- `/robots.txt` disallows `/admin` and `/api/`
- `/en/rss.xml` and `/bn/rss.xml`
- `/llms.txt`, `/humans.txt`, `/.well-known/security.txt` and `/manifest.webmanifest`

---

## Domain

- **Canonical:** `blog.mahtabmahi.me`. The domain is registered at Namecheap, and DNS is on Cloudflare (nameservers `jill.ns.cloudflare.com` and `matias.ns.cloudflare.com`). The blog is attached as a Workers Custom Domain.
- **Other records:** `mahtabmahi.me` and `www` still point to Vercel (DNS-only, not proxied). Namecheap email forwarding (MX and SPF) was kept.
- **Legacy host:** `blog.coutechnova.xyz` sends a 301 redirect to the same path on the canonical host (`LEGACY_HOSTS` in `src/proxy.ts`).

## Development

```bash
pnpm install
cp .dev.vars.example .dev.vars        # HASH_SALT, SETUP_TOKEN for local dev
pnpm db:migrate:local                 # creates + seeds the local D1
pnpm dev                              # http://localhost:3000 → /admin/setup
pnpm test                             # vitest (security, i18n, markdown, validation)
pnpm typecheck
```

## Deploy

Run this one-time setup first:

```bash
wrangler d1 migrations apply kalikagoj-db --remote
wrangler secret put HASH_SALT          # long random string
wrangler secret put SETUP_TOKEN        # one-time token for /admin/setup
```

Then deploy with the standard path, which uses Workers Static Assets:

```bash
pnpm deploy
```

The fallback path serves static assets from R2. Use it where the Static Assets upload is blocked, such as behind an auth-rewriting proxy:

```bash
pnpm deploy:r2
```

After the first deploy, open `/admin/setup`, enter the `SETUP_TOKEN`, and create the admin account. Setup then locks itself.

Add new schema changes as new files in `migrations/` (`0003_….sql`) and apply them with `pnpm db:migrate:remote`.
