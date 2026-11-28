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

## Scholarship guides (blog)

`/guides` holds original, long-form articles that pass AdSense review and
rank in search. They are written in Markdown inside TypeScript files under
[`src/content/guides/`](src/content/guides):

| Guide | Route |
|---|---|
| Fully Funded Scholarships in Europe and the USA: The Complete Guide | `/guides/fully-funded-scholarships-europe-usa` |
| DAAD Scholarships: How to Study in Germany Fully Funded | `/guides/daad-scholarships-germany-guide` |
| Erasmus Mundus Joint Masters | `/guides/erasmus-mundus-joint-masters-guide` |
| Fulbright Foreign Student Program | `/guides/fulbright-foreign-student-program-guide` |
| Chevening, Commonwealth, Gates Cambridge and Rhodes | `/guides/chevening-and-uk-scholarships-guide` |
| How to Get a Fully Funded PhD in the USA | `/guides/fully-funded-phd-usa-guide` |
| How to Write a Statement of Purpose That Wins Scholarships | `/guides/how-to-write-a-statement-of-purpose-for-scholarships` |
| Recommendation Letters for Scholarships | `/guides/recommendation-letters-for-scholarships` |
| Scholarship Application Checklist and 12-Month Timeline | `/guides/scholarship-application-checklist-timeline` |
| Can You Study in Europe or the USA Without IELTS? | `/guides/study-in-europe-without-ielts` |
| How to Spot Scholarship Scams | `/guides/how-to-spot-scholarship-scams` |

Each guide page has a table of contents, FAQ, related guides, a byline with
the update date, `Article` + `FAQPage` + `BreadcrumbList` structured data, a
generated share image, and an in-article ad slot. The index is split into
pages (`/guides/page/2`), and there are topic pages (`/guides/tag/europe`)
and an RSS feed (`/feed.xml`).

**Add a guide:** copy any file in `src/content/guides/`, change the slug,
title, description (110–170 characters), dates, tags, body and FAQ. Then
register it in `src/lib/guides/index.ts`. `pnpm test` checks length, SEO
fields and internal links.

## Pages

| Page | Route | Description |
|---|---|---|
| **Front page** | `/` | Top story with a large image, a numbered **Latest** list, a scrolling headline ticker, and a rail for every section (lead story + 4, with "See all"). |
| **Section page** | `/[section]` | Lead story, a list of stories with images and summaries, links to the other sections, and page-by-page navigation (`?page=2`). |
| **Trending** | `/trending` | The 24 newest stories across every section. |
| **Search** | `/search?q=…` | Searches any topic through Google News and Hacker News, with suggested topics. Each result is labelled with its likely section. |
| **Guides** | `/guides`, `/guides/page/2`, `/guides/tag/…`, `/guides/[slug]` | Scholarship blog (see above). |
| **About / Contact** | `/about`, `/contact` | Who we are, how to reach us. |
| **Legal** | `/privacy-policy`, `/terms`, `/disclaimer`, `/editorial-policy` | Required for AdSense and trust. The privacy policy includes the required Google AdSense cookie disclosures. |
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
- 🔎 **SEO:**
  - `sitemap.xml` (every page and guide), `robots.txt`, `feed.xml` (RSS), `manifest.webmanifest`
  - canonical URLs, Open Graph and Twitter tags, generated share images
  - structured data: Organization, WebSite + SearchAction, Article, FAQPage, BreadcrumbList
  - search results are kept out of the index, and section pages after page 1 are `noindex`
- 💰 **AdSense-ready:** the AdSense script, `google-adsense-account` tag, `ads.txt` and labelled ad slots are switched on by one environment variable.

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

Optional `.env.local` (or Vercel → Settings → Environment Variables):

```
SITE_URL=https://your-domain.com            # canonical / Open Graph / sitemap URLs
REVALIDATE_SECONDS=900                      # feed cache lifetime in seconds (default 15 min)
CONTACT_EMAIL=hello@your-domain.com         # shown on /contact
NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX   # turns on AdSense + ads.txt
NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE=1234567890          # optional in-article ad unit
GOOGLE_SITE_VERIFICATION=xxxxxxxx           # Google Search Console meta tag
BING_SITE_VERIFICATION=xxxxxxxx             # Bing Webmaster Tools meta tag
```

## AdSense & Search Console checklist
1. Connect a **custom domain** in Vercel and set `SITE_URL` to it.
2. Verify the domain in **Google Search Console**: paste the token into
   `GOOGLE_SITE_VERIFICATION`, redeploy, then submit `/sitemap.xml`.
3. Set `CONTACT_EMAIL` so `/contact` shows a real address.
4. Apply at **google.com/adsense**, set `NEXT_PUBLIC_ADSENSE_CLIENT` to your
   `ca-pub-…` id and redeploy. The site then serves the AdSense script, the
   verification meta tag and `/ads.txt` automatically.
5. In AdSense, turn on **Auto ads**, and set up the **Privacy & messaging**
   consent message for visitors from the EEA, the UK and Switzerland.
6. Keep publishing guides. Reviewers look for plenty of original, useful
   content.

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
