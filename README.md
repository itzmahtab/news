# Signal

Live headlines across seven verticals (AI & tech, jobs, markets, sports,
celebrity, movies, anime), built on Next.js 16 — powered entirely by
**free, keyless public sources**:

- Publisher RSS/Atom feeds (The Verge, Ars Technica, TechCrunch, BBC, CNBC,
  ESPN, Variety, Deadline, Anime News Network, …) — see `src/lib/config/sources.ts`
- Google News RSS (per-vertical safety net + search)
- Hacker News via the Algolia API (tech vertical + search)

No API keys or accounts are required.

## Run locally

```bash
pnpm install
pnpm dev
```

Optional `.env`:

```
SITE_URL=https://your-domain.com   # canonical/OG/sitemap URLs
REVALIDATE_SECONDS=900             # feed cache lifetime (default 15 min)
```

## Test & build

```bash
pnpm test
pnpm build
```

## Deploy on Vercel

Import the GitHub repo at https://vercel.com/new — the defaults (Next.js,
`pnpm build`) work as-is. Set `SITE_URL` to your production URL in the
project's Environment Variables.
