# Signal

**Live headlines across eight sections, from free public feeds. No API keys,
no accounts, $0 to run.**

🔗 **Live site:** https://signal-news-bice.vercel.app

Signal pulls stories from publisher RSS feeds, Google News and Hacker
News. It removes duplicates, sorts stories newest first, and shows them in
an editorial layout with dark mode. Every story links to the original
publisher.

---

## Sections

| Section | Route | What it covers | Sources |
|---|---|---|---|
| **AI & Technology** | `/ai-tech` | Artificial intelligence, software, gadgets and the tech industry. | The Verge, Ars Technica, TechCrunch (AI), BBC Technology, Hacker News front page, Google News |
| **Jobs & Careers** | `/jobs` | Hiring, layoffs, job reports and the state of work. | Google News (hiring / layoffs / job market) |
| **Markets** | `/markets` | Stocks, business and the economy. | CNBC, BBC Business, Yahoo Finance, Google News |
| **Sports** | `/sports` | Scores, transfers and sports news worldwide. | BBC Sport, ESPN, Google News |
| **Celebrity** | `/celebrity` | Celebrity and entertainment news. | BBC Entertainment & Arts, E! News, Google News |
| **Movies** | `/movies` | Film releases, trailers, box office and industry news. | Variety (Film), Deadline (Film), /Film, Google News |
| **Anime** | `/anime` | Anime and manga releases and announcements. | Anime News Network, Anime Corner, Google News |
| **Scholarships** 🎓 | `/scholarships` | **Fully funded** master's, PhD, postdoc and fellowship opportunities for **higher studies in Europe and the USA** (DAAD, Erasmus Mundus, Fulbright, Chevening, university awards, and more). | Scholars4Dev, Opportunity Desk, Scholarship Positions, Opportunities for Africans, Google News ("fully funded" + Europe/USA) |

All feeds are configured in [`src/lib/config/sources.ts`](src/lib/config/sources.ts).

### How the Scholarships section stays on topic
- Publisher posts must mention **study/funding terms** (scholarship,
  fellowship, funded, PhD, master's, DAAD, Erasmus, Fulbright…) **and** a
  **Europe/USA term** (a country, a region or a well-known program or
  university). Anything else is dropped.
- The Google News query targets `"fully funded"` opportunities in Europe,
  the USA, the UK and Germany from the last 30 days.
- Calls stay open for months, so this section keeps posts for up to 60 days.
  Other sections keep them for 14.

> Always check deadlines and eligibility on the official university or
> program website before applying.

## Pages

| Page | Route | Description |
|---|---|---|
| **Front page** | `/` | Top story with a large image, a numbered **Latest** list, a scrolling headline ticker, and a rail for every section (lead story + 4, with "See all"). |
| **Section page** | `/[section]` | Lead story, a list of stories with images and summaries, links to the other sections, and page-by-page navigation (`?page=2`). |
| **Trending** | `/trending` | The 24 newest stories across every section. |
| **Search** | `/search?q=…` | Searches any topic through Google News and Hacker News, with suggested topics. Each result is labelled with its likely section. |
| **404 / error** | — | Themed not-found page and error page with a retry button. |

## Features
- 🔑 **No API keys.** It runs on free, public RSS feeds and JSON APIs only.
- 🧹 **Duplicates removed** by link and by headline across sources. Publisher
  stories with images win over plain Google News copies of the same story.
- 🛟 **Keeps working when a source fails.** Each feed has an 8-second timeout,
  and Google News backs up every section, so one broken feed never empties a
  page.
- ⏱️ **Fresh but fast.** Feeds are cached for 15 minutes
  (`REVALIDATE_SECONDS`), pages are built on each request, and times read
  like "3h ago".
- 🖼️ **Image fallbacks.** Missing images, or images the publisher blocks,
  show a coloured panel for the section instead of a broken icon.
- 🌗 **Light/dark mode** that remembers your choice, plus loading
  placeholders, responsive layouts for 360px to desktop, and reduced-motion
  support.
- 🔎 **SEO:** sitemap, robots.txt, canonical and Open Graph tags on each page.

## Tech stack
- [Next.js 16](https://nextjs.org) (App Router, Turbopack) + React 19
- Tailwind CSS v4 + shadcn/ui primitives, Fraunces + Public Sans fonts
- A small built-in RSS/Atom parser with no extra dependencies
  ([`src/lib/api/feed-parse.ts`](src/lib/api/feed-parse.ts))
- Zod for env validation, Vitest for tests
- Deployed on Vercel

## Project structure

```
src/
  app/
    (home)/page.tsx         # front page (+ loading skeleton)
    [category]/page.tsx     # section pages, ?page= pagination
    search/page.tsx         # Google News + Hacker News search
    trending/page.tsx       # newest across all sections
    layout.tsx              # global header, footer, fonts, theme
    sitemap.ts, robots.ts, not-found.tsx, error.tsx
  components/site/          # header, footer, news cards, featured story, rails, image fallback
  lib/
    api/free-news.ts        # fetching, merging, dedupe, pagination, search
    api/feed-parse.ts       # pure RSS / Atom / Google News / Hacker News parsing
    config/categories.ts    # the 8 sections (name, colour, description)
    config/sources.ts       # feeds + Google News queries + filters per section
    news.ts, pagination.ts  # recency + "time ago" helpers, paging
docs/                       # product docs and session handoff notes
```

## Run locally

```bash
pnpm install
```

```bash
pnpm dev
```

Open http://localhost:3000.

Optional `.env.local`:

```
SITE_URL=https://your-domain.com   # canonical / Open Graph / sitemap URLs
REVALIDATE_SECONDS=900             # feed cache lifetime in seconds (default 15 min)
```

## Test & build

```bash
pnpm test
```

```bash
pnpm build
```

The test suite covers feed parsing (RSS, Atom, Google News, Hacker News),
duplicate removal, source failures, pagination, the Scholarships
Europe/USA filter, "time ago" formatting and the section config.

## Deploy on Vercel
1. Import the repository at https://vercel.com/new. The default Next.js
   settings work as they are.
2. Add `SITE_URL` (your production URL) under **Settings → Environment
   Variables**.
3. Every push to the production branch redeploys automatically.

## Adding a section
1. Add the section to `categories` in `src/lib/config/categories.ts`.
2. Add its feeds, Google News query and optional `mustMatch` filters in
   `src/lib/config/sources.ts`.
3. Add search keywords to `verticalKeywords` (same file), then run
   `pnpm test`.
