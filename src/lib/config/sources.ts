import type { VerticalSlug } from "@/lib/config/categories";

/**
 * Free, keyless sources per vertical. Every vertical also gets a Google News
 * RSS query as a safety net so a single dead publisher feed never empties a
 * section.
 */
export interface FeedSource {
  name: string;
  url: string;
}

export interface VerticalSources {
  feeds: FeedSource[];
  /** Google News RSS search query (always keyless). */
  googleNewsQuery: string;
  /** Pull the Hacker News front page into this vertical. */
  hackerNews?: boolean;
  /**
   * Publisher-feed entries must match every pattern (title + description).
   * Google News results are already query-targeted and skip this filter.
   */
  mustMatch?: RegExp[];
  /** Drop stories older than this when enough fresh ones exist (default 14). */
  maxAgeDays?: number;
}

const STUDY_TERMS =
  /\b(scholarships?|fellowships?|funded|stipend|tuition|bursary|grants?|ph\.?d|doctoral|master'?s|msc|mba|postdoc|studentships?|erasmus|fulbright|chevening|daad)\b/i;
const EUROPE_USA_TERMS =
  /\b(europe(an)?|eu|erasmus|usa|u\.s\.?|us|united states|america(n)?|uk|united kingdom|britain|england|scotland|ireland|germany|german|daad|france|french|netherlands|dutch|belgium|sweden|swedish|norway|denmark|finland|switzerland|swiss|eth zurich|austria|italy|spain|portugal|poland|czech|hungary|fulbright|chevening|rhodes|gates cambridge|oxford|cambridge|harvard|stanford|mit|yale|princeton|columbia)\b/i;

export const verticalSources: Record<VerticalSlug, VerticalSources> = {
  "ai-tech": {
    feeds: [
      { name: "The Verge", url: "https://www.theverge.com/rss/index.xml" },
      { name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/technology-lab" },
      { name: "TechCrunch", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
      { name: "BBC News", url: "https://feeds.bbci.co.uk/news/technology/rss.xml" },
    ],
    googleNewsQuery: "artificial intelligence OR AI OR tech when:2d",
    hackerNews: true,
  },
  jobs: {
    feeds: [],
    googleNewsQuery: "hiring OR layoffs OR \"job market\" OR jobs report when:3d",
  },
  markets: {
    feeds: [
      { name: "CNBC", url: "https://www.cnbc.com/id/100003114/device/rss/rss.html" },
      { name: "BBC News", url: "https://feeds.bbci.co.uk/news/business/rss.xml" },
      { name: "Yahoo Finance", url: "https://finance.yahoo.com/news/rssindex" },
    ],
    googleNewsQuery: "stock market OR stocks OR economy when:2d",
  },
  sports: {
    feeds: [
      { name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml" },
      { name: "ESPN", url: "https://www.espn.com/espn/rss/news" },
    ],
    googleNewsQuery: "sports when:1d",
  },
  celebrity: {
    feeds: [
      { name: "BBC News", url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml" },
      { name: "E! News", url: "https://www.eonline.com/syndication/feeds/rssfeeds/topstories.xml" },
    ],
    googleNewsQuery: "celebrity when:2d",
  },
  movies: {
    feeds: [
      { name: "Variety", url: "https://variety.com/v/film/feed/" },
      { name: "Deadline", url: "https://deadline.com/category/film/feed/" },
      { name: "/Film", url: "https://www.slashfilm.com/feed/" },
    ],
    googleNewsQuery: "movie OR film box office OR trailer when:3d",
  },
  anime: {
    feeds: [
      { name: "Anime News Network", url: "https://www.animenewsnetwork.com/all/rss.xml?ann-edition=w" },
      { name: "Anime Corner", url: "https://animecorner.me/feed/" },
    ],
    googleNewsQuery: "anime when:3d",
  },
  scholarships: {
    feeds: [
      { name: "Scholars4Dev", url: "https://www.scholars4dev.com/feed/" },
      { name: "Opportunity Desk", url: "https://opportunitydesk.org/category/scholarships/feed/" },
      { name: "Scholarship Positions", url: "https://scholarship-positions.com/feed/" },
      { name: "Opportunities for Africans", url: "https://www.opportunitiesforafricans.com/category/scholarships/feed/" },
    ],
    googleNewsQuery:
      '"fully funded" (scholarship OR fellowship OR PhD OR masters) (Europe OR USA OR UK OR Germany OR "United States") when:30d',
    mustMatch: [STUDY_TERMS, EUROPE_USA_TERMS],
    maxAgeDays: 60,
  },
};

export function googleNewsSearchUrl(query: string): string {
  const params = new URLSearchParams({
    q: query,
    hl: "en-US",
    gl: "US",
    ceid: "US:en",
  });
  return `https://news.google.com/rss/search?${params}`;
}

export const HACKER_NEWS_FRONT_PAGE =
  "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=30";

export function hackerNewsSearchUrl(query: string): string {
  const params = new URLSearchParams({
    query,
    tags: "story",
    hitsPerPage: "15",
  });
  return `https://hn.algolia.com/api/v1/search?${params}`;
}

/** Keyword hints to guess a vertical for free-text search results. */
export const verticalKeywords: Record<VerticalSlug, string[]> = {
  scholarships: ["scholarship", "scholarships", "fully funded", "fellowship", "phd", "masters", "erasmus", "fulbright", "chevening", "daad", "study abroad", "admission", "university"],
  anime: ["anime", "manga", "crunchyroll", "studio ghibli", "one piece", "isekai"],
  movies: ["movie", "film", "box office", "trailer", "director", "oscar", "cinema", "netflix", "sequel"],
  jobs: ["hiring", "layoff", "layoffs", "jobs", "job market", "unemployment", "workers", "career", "recruit"],
  markets: ["stock", "stocks", "market", "nasdaq", "dow", "s&p", "fed", "inflation", "earnings", "economy", "bitcoin", "shares"],
  sports: ["nfl", "nba", "mlb", "nhl", "fifa", "premier league", "football", "soccer", "tennis", "cricket", "match", "championship", "coach"],
  celebrity: ["celebrity", "singer", "actor", "actress", "star", "grammy", "red carpet", "kardashian", "taylor swift"],
  "ai-tech": ["ai", "openai", "google", "apple", "microsoft", "software", "chip", "startup", "tech", "app", "iphone", "robot"],
};
