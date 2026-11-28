import { describe, expect, it } from "vitest";
import { renderMarkdown } from "./markdown";
import { clampPage, hrefWith, pageWindow } from "./pagination";
import { MARK_CLOSE, MARK_OPEN, buildMatch, highlightTerms, likePattern, parseQuery, snippetToHtml } from "./search-query";

describe("pagination", () => {
  it("windows with gaps", () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(2, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(6, 20)).toEqual([1, "gap", 5, 6, 7, "gap", 20]);
    expect(pageWindow(1, 20)).toEqual([1, 2, "gap", 20]);
    expect(pageWindow(3, 20)).toEqual([1, 2, 3, 4, "gap", 20]);
    expect(pageWindow(20, 20)).toEqual([1, "gap", 19, 20]);
  });
  it("never repeats or leaves a lone gap", () => {
    for (let pages = 1; pages <= 30; pages++)
      for (let p = 1; p <= pages; p++) {
        const w = pageWindow(p, pages);
        const nums = w.filter((x): x is number => x !== "gap");
        expect(new Set(nums).size).toBe(nums.length);
        expect(nums).toContain(p);
        w.forEach((x, i) => {
          if (x === "gap") expect((w[i + 1] as number) - (w[i - 1] as number)).toBeGreaterThan(2);
        });
      }
  });
  it("clamps and builds hrefs", () => {
    expect(clampPage("abc")).toBe(1);
    expect(clampPage("-3")).toBe(1);
    expect(clampPage("9", 4)).toBe(4);
    expect(hrefWith("/en/blog", { page: 1, sort: "", tag: "x y" })).toBe("/en/blog?tag=x+y");
    expect(hrefWith("/en/blog", { page: 2, sort: undefined })).toBe("/en/blog?page=2");
  });
});

describe("query parser", () => {
  it("splits words, phrases, exclusions and short terms", () => {
    const q = parseQuery('research "literature review" -arxiv ai গবেষণা');
    expect(q.fts).toEqual(["research", "literature review", "গবেষণা"]);
    expect(q.short).toEqual(["ai"]);
    expect(q.exclude).toEqual(["arxiv"]);
  });
  it("neutralises FTS syntax and quotes", () => {
    const q = parseQuery('foo* OR (bar) "a"b"c NEAR(x');
    const m = buildMatch(q)!;
    expect(m).not.toMatch(/[*()]/);
    expect(m.split('"').length % 2).toBe(1); // balanced quotes
  });
  it("returns null match for short-only queries", () => {
    expect(buildMatch(parseQuery("ai ml"))).toBeNull();
  });
  it("counts Bangla length by characters", () => {
    expect(parseQuery("রিসো").fts).toEqual(["রিসো"]);
  });
  it("escapes LIKE wildcards", () => {
    expect(likePattern("50%_x")).toBe("%50\\%\\_x%");
  });
  it("caps the number of terms", () => {
    expect(parseQuery("aa1 bb2 cc3 dd4 ee5 ff6 gg7 hh8 ii9 jj10 kk11").fts.length).toBe(8);
  });
});

describe("highlighting is XSS-safe", () => {
  it("escapes snippet content and only emits our marks", () => {
    const html = snippetToHtml(`<img src=x onerror=1> ${MARK_OPEN}term${MARK_CLOSE} **bold**`);
    expect(html).not.toContain("<img");
    expect(html).toContain("<mark>term</mark>");
    expect(html).not.toContain("**");
  });
  it("balances a cut-off mark", () => {
    expect(snippetToHtml(`a ${MARK_OPEN}b`)).toBe("a <mark>b</mark>");
  });
  it("highlights plain terms safely", () => {
    expect(highlightTerms("<b>AI</b> and ai", ["ai"])).toBe("&lt;b&gt;<mark>AI</mark>&lt;/b&gt; and <mark>ai</mark>");
    expect(highlightTerms("a.b", ["."])).toBe("a<mark>.</mark>b");
  });
});

describe("unsplash figures in markdown", () => {
  const photo = { url: "https://images.unsplash.com/photo-1?w=1600", alt: "desk", color: "#aabbcc", author: "Ada <x>", authorUrl: "https://unsplash.com/@ada?utm_source=k", photoUrl: "https://unsplash.com/photos/1?utm_source=k" };
  it("renders a credited figure when resolved", () => {
    const html = renderMarkdown("![Library](unsplash:research-library)", new Map([["research library", photo]]));
    expect(html).toContain('src="https://images.unsplash.com/photo-1?w=1600"');
    expect(html).toContain("Photo by");
    expect(html).toContain("Ada &lt;x&gt;");
    expect(html).toContain("Unsplash</a>");
  });
  it("renders a placeholder (never a broken img) when unresolved", () => {
    const html = renderMarkdown("![Library](unsplash:nothing-here)");
    expect(html).toContain("riso-figure--empty");
    expect(html).not.toContain("<img");
  });
  it("ignores a hostile color value", () => {
    const html = renderMarkdown("![x](unsplash:a-b)", new Map([["a b", { ...photo, color: 'red;background:url(javascript:1)' }]]));
    expect(html).not.toContain("javascript");
  });
});
