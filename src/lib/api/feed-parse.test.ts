import { describe, expect, it } from "vitest";
import {
  cleanGoogleNewsTitle,
  decodeEntities,
  dedupeEntries,
  extractImage,
  parseFeed,
  parseHackerNews,
  sortByDateDesc,
  stripHtml,
  truncate,
} from "@/lib/api/feed-parse";

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
  <title>BBC News - Technology</title>
  <link>https://www.bbc.co.uk/news</link>
  <item>
    <title><![CDATA[Chipmaker &amp; partner unveil new AI processor]]></title>
    <description><![CDATA[<p>The chip is <b>twice</b> as fast.</p>]]></description>
    <link>https://www.bbc.co.uk/news/articles/abc123</link>
    <pubDate>Fri, 27 Nov 2026 10:30:00 GMT</pubDate>
    <media:thumbnail width="240" height="135" url="https://ichef.bbci.co.uk/img.jpg"/>
  </item>
  <item>
    <title>No link item</title>
  </item>
  <item>
    <title>Enclosure story</title>
    <link>https://example.com/b</link>
    <enclosure url="http://cdn.example.com/b.png" type="image/png" length="0"/>
    <pubDate>not a date</pubDate>
  </item>
</channel>
</rss>`;

const ATOM = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title type="text">The Verge</title>
  <entry>
    <title type="html">Phone review: it&#8217;s good</title>
    <link rel="alternate" type="text/html" href="https://www.theverge.com/review/1"/>
    <published>2026-11-27T12:00:00-05:00</published>
    <content type="html">&lt;figure&gt;&lt;img alt="" src="https://cdn.vox.com/phone.jpg?w=1200&amp;q=80" /&gt;&lt;/figure&gt;&lt;p&gt;Long review text.&lt;/p&gt;</content>
  </entry>
</feed>`;

const GOOGLE = `<rss version="2.0"><channel><title>"anime" - Google News</title>
<item>
  <title>Big anime sequel announced - Anime News Network</title>
  <link>https://news.google.com/rss/articles/CBMi123?oc=5</link>
  <pubDate>Sat, 28 Nov 2026 08:00:00 GMT</pubDate>
  <description>&lt;a href="https://news.google.com/rss/articles/CBMi123"&gt;Big anime sequel announced&lt;/a&gt;&amp;nbsp;&amp;nbsp;&lt;font color="#6f6f6f"&gt;Anime News Network&lt;/font&gt;</description>
  <source url="https://www.animenewsnetwork.com">Anime News Network</source>
</item>
</channel></rss>`;

describe("entities and html", () => {
  it("decodes named and numeric entities", () => {
    expect(decodeEntities("a &amp; b &#8217; &#x2014; &hellip; &bogus;")).toBe(
      "a & b ’ — … &bogus;",
    );
  });

  it("strips tags and collapses whitespace", () => {
    expect(stripHtml("<p>Hello <b>world</b></p>\n<script>x()</script>")).toBe(
      "Hello world",
    );
  });

  it("truncates on a word boundary with an ellipsis", () => {
    const text = "word ".repeat(100);
    const out = truncate(text, 50);
    expect(out.length).toBeLessThanOrEqual(51);
    expect(out.endsWith("…")).toBe(true);
    expect(truncate("short", 50)).toBe("short");
  });
});

describe("parseFeed — RSS", () => {
  const entries = parseFeed(RSS, "BBC News");

  it("skips items without a valid link", () => {
    expect(entries).toHaveLength(2);
  });

  it("reads title, link, description, date, thumbnail", () => {
    expect(entries[0]).toEqual({
      title: "Chipmaker & partner unveil new AI processor",
      url: "https://www.bbc.co.uk/news/articles/abc123",
      description: "The chip is twice as fast.",
      image: "https://ichef.bbci.co.uk/img.jpg",
      publishedAt: "2026-11-27T10:30:00.000Z",
      sourceName: "BBC News",
    });
  });

  it("upgrades http enclosures to https and tolerates bad dates", () => {
    expect(entries[1].image).toBe("https://cdn.example.com/b.png");
    expect(entries[1].publishedAt).toBeNull();
  });

  it("falls back to the channel title for source", () => {
    expect(parseFeed(RSS)[0].sourceName).toBe("BBC News - Technology");
  });
});

describe("parseFeed — Atom", () => {
  const [entry] = parseFeed(ATOM);

  it("reads href links and escaped html content", () => {
    expect(entry.title).toBe("Phone review: it’s good");
    expect(entry.url).toBe("https://www.theverge.com/review/1");
    expect(entry.image).toBe("https://cdn.vox.com/phone.jpg?w=1200&q=80");
    expect(entry.description).toBe("Long review text.");
    expect(entry.publishedAt).toBe("2026-11-27T17:00:00.000Z");
    expect(entry.sourceName).toBe("The Verge");
  });
});

describe("parseFeed — Google News", () => {
  const [entry] = parseFeed(GOOGLE);

  it("strips the publisher suffix and uses <source>", () => {
    expect(entry.title).toBe("Big anime sequel announced");
    expect(entry.sourceName).toBe("Anime News Network");
  });

  it("drops descriptions that only repeat the headline", () => {
    expect(entry.description).toBe("");
  });

  it("cleanGoogleNewsTitle leaves unrelated dashes alone", () => {
    expect(cleanGoogleNewsTitle("A - B - Reuters", "Reuters")).toBe("A - B");
    expect(cleanGoogleNewsTitle("Spider-Man - review", "Reuters")).toBe(
      "Spider-Man - review",
    );
  });
});

describe("parseFeed — robustness", () => {
  it("returns [] for empty or garbage input", () => {
    expect(parseFeed("")).toEqual([]);
    expect(parseFeed("<html><body>blocked</body></html>")).toEqual([]);
    expect(parseFeed(undefined as unknown as string)).toEqual([]);
  });
});

describe("extractImage", () => {
  it("ignores non-image media:content", () => {
    expect(
      extractImage(
        `<media:content url="https://x.com/v.mp4" type="video/mp4"/><media:content url="https://x.com/p.jpg" medium="image"/>`,
      ),
    ).toBe("https://x.com/p.jpg");
  });

  it("returns null when nothing usable exists", () => {
    expect(extractImage("<title>x</title>")).toBeNull();
    expect(extractImage(`<media:thumbnail url="javascript:alert(1)"/>`)).toBeNull();
  });
});

describe("parseHackerNews", () => {
  it("maps hits and skips Ask HN posts without URLs", () => {
    const entries = parseHackerNews({
      hits: [
        {
          title: "Show HN: a thing",
          url: "https://www.example.org/thing",
          points: 120,
          num_comments: 1,
          created_at: "2026-11-28T01:00:00.000Z",
        },
        { title: "Ask HN: why?", url: null, points: 5 },
      ],
    });
    expect(entries).toHaveLength(1);
    expect(entries[0].sourceName).toBe("example.org");
    expect(entries[0].description).toBe(
      "120 points · 1 comment on Hacker News · example.org",
    );
  });

  it("returns [] for bad shapes", () => {
    expect(parseHackerNews(null)).toEqual([]);
    expect(parseHackerNews({ hits: "nope" })).toEqual([]);
  });
});

describe("dedupeEntries / sortByDateDesc", () => {
  it("dedupes by url (ignoring query) and by normalized title", () => {
    const items = [
      { url: "https://a.com/x?utm=1", title: "Hello World!" },
      { url: "https://www.a.com/x", title: "Different" },
      { url: "https://b.com/y", title: "hello, world" },
      { url: "https://c.com/z", title: "Unique" },
    ];
    expect(dedupeEntries(items).map((i) => i.url)).toEqual([
      "https://a.com/x?utm=1",
      "https://c.com/z",
    ]);
  });

  it("sorts newest first with nulls last", () => {
    const sorted = sortByDateDesc([
      { publishedAt: null },
      { publishedAt: "2026-01-01T00:00:00Z" },
      { publishedAt: "2026-06-01T00:00:00Z" },
    ]);
    expect(sorted.map((i) => i.publishedAt)).toEqual([
      "2026-06-01T00:00:00Z",
      "2026-01-01T00:00:00Z",
      null,
    ]);
  });
});
