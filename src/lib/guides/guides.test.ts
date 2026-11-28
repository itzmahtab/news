import { describe, expect, it } from "vitest";
import {
  allTags,
  getGuide,
  guidePageCount,
  guides,
  guidesByTag,
  guidesForPage,
  relatedGuides,
  GUIDES_PER_PAGE,
} from "@/lib/guides";
import { readingMinutes, renderInline, renderMarkdown, slugify } from "@/lib/guides/markdown";
import { categories } from "@/lib/config/categories";

describe("markdown renderer", () => {
  it("renders headings with unique ids and collects them", () => {
    const { html, headings } = renderMarkdown("## Hello World\n\ntext\n\n## Hello World\n\n### Sub & More");
    expect(headings.map((h) => h.id)).toEqual(["hello-world", "hello-world-2", "sub-and-more"]);
    expect(html).toContain('<h2 id="hello-world">Hello World</h2>');
    expect(html).toContain('<h3 id="sub-and-more">Sub &amp; More</h3>');
  });

  it("renders lists, quotes and tables", () => {
    const { html } = renderMarkdown(
      "- a\n- b\n\n1. one\n2. two\n\n> **Tip:** quote\n\n| A | B |\n|---|---|\n| 1 | 2 |",
    );
    expect(html).toContain("<ul><li>a</li><li>b</li></ul>");
    expect(html).toContain("<ol><li>one</li><li>two</li></ol>");
    expect(html).toContain("<blockquote><p><strong>Tip:</strong> quote</p></blockquote>");
    expect(html).toContain("<th>A</th>");
    expect(html).toContain("<td>2</td>");
    expect(html).not.toContain("---");
  });

  it("escapes HTML and neutralises unsafe links", () => {
    expect(renderInline("<script>x</script>")).toBe("&lt;script&gt;x&lt;/script&gt;");
    expect(renderInline("[x](javascript:alert(1))")).toContain('href="#"');
    expect(renderInline("[x](https://a.com)")).toContain('rel="noopener noreferrer"');
    expect(renderInline("[x](/guides)")).toBe('<a href="/guides">x</a>');
    expect(renderInline("`a*b*c`")).toBe("<code>a*b*c</code>");
  });

  it("slugifies and estimates reading time", () => {
    expect(slugify("Master's & PhD")).toBe("master-s-and-phd");
    expect(readingMinutes("word ".repeat(1100))).toBe(5);
  });
});

describe("guides content", () => {
  const routes = new Set([
    "/",
    "/guides",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/disclaimer",
    "/editorial-policy",
    "/trending",
    "/search",
    ...categories.map((c) => `/${c.slug}`),
    ...guides.map((g) => `/guides/${g.slug}`),
  ]);

  it("has unique, url-safe slugs", () => {
    const slugs = guides.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it.each(guides.map((g) => [g.slug, g] as const))("%s meets SEO basics", (_, g) => {
    expect(g.title.length).toBeGreaterThan(20);
    expect(g.title.length).toBeLessThanOrEqual(90);
    expect(g.description.length).toBeGreaterThanOrEqual(110);
    expect(g.description.length).toBeLessThanOrEqual(170);
    expect(g.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(g.updated >= g.published).toBe(true);
    expect(g.tags.length).toBeGreaterThan(0);
    expect(g.body.split(/\s+/).length).toBeGreaterThan(600);
    expect(renderMarkdown(g.body).headings.filter((h) => h.level === 2).length).toBeGreaterThanOrEqual(4);
  });

  it("only links to internal pages that exist", () => {
    for (const g of guides) {
      for (const [, href] of g.body.matchAll(/\]\((\/[^)\s#]*)/g)) {
        expect(routes.has(href), `${g.slug} → ${href}`).toBe(true);
      }
    }
  });

  it("paginates, tags and relates guides", () => {
    expect(guidePageCount()).toBe(Math.ceil(guides.length / GUIDES_PER_PAGE));
    expect(guidesForPage(1)).toHaveLength(Math.min(GUIDES_PER_PAGE, guides.length));
    const tag = allTags()[0];
    expect(guidesByTag(tag.slug)).toHaveLength(tag.count);
    const first = guides[0];
    expect(getGuide(first.slug)).toBe(first);
    expect(relatedGuides(first).every((g) => g.slug !== first.slug)).toBe(true);
  });
});
