import { describe, expect, it } from "vitest";
import { extractToc, plainText, renderMarkdown, safeUrl, splitPages } from "./markdown";

describe("renderMarkdown (XSS hardening)", () => {
  it("escapes raw HTML instead of passing it through", () => {
    const html = renderMarkdown('hello <script>alert(1)</script> <img src=x onerror=alert(1)>');
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;script&gt;");
  });
  it("drops javascript: and data: links but keeps the text", () => {
    const html = renderMarkdown("[click](javascript:alert(1)) [x](JaVa\nScRiPt:alert(1)) [d](data:text/html,hi)");
    expect(html).not.toMatch(/href="(javascript|data)/i);
    expect(html).toContain("click");
  });
  it("adds rel=noopener to external links", () => {
    expect(renderMarkdown("[a](https://example.com)")).toContain('rel="noopener noreferrer nofollow"');
  });
  it("demotes h1 to h2 and adds ids", () => {
    expect(renderMarkdown("# Title")).toContain('<h2 id="title">');
  });
  it("escapes attributes in images", () => {
    expect(renderMarkdown('![a" onload="x](https://e.com/i.png)')).not.toContain('" onload="');
  });
});

describe("safeUrl", () => {
  it.each([
    ["https://a.b", true],
    ["/media/x.png", true],
    ["#h", true],
    ["//evil.com", false],
    ["javascript:alert(1)", false],
    [" \tjavascript:x", false],
    ["vbscript:x", false],
  ])("%s → %s", (u, ok) => expect(safeUrl(u) !== null).toBe(ok));
});

describe("toc, text and pages", () => {
  it("builds a toc from h2/h3 ignoring code blocks", () => {
    const toc = extractToc("## One\n```\n## not\n```\n### Two");
    expect(toc.map((t) => t.text)).toEqual(["One", "Two"]);
  });
  it("supports Bangla heading ids", () => {
    expect(extractToc("## বাংলা শিরোনাম")[0].id).toBe("বাংলা-শিরোনাম");
  });
  it("plainText strips markdown and truncates", () => {
    expect(plainText("## Hi **there** [link](https://x)", 100)).toBe("Hi there link");
    expect(plainText("a".repeat(300), 10)).toHaveLength(10);
  });
  it("splits pages on pagebreak comments", () => {
    expect(splitPages("one\n<!-- pagebreak -->\ntwo\n  <!--pagebreak-->  \nthree")).toEqual(["one", "two", "three"]);
    expect(splitPages("single")).toEqual(["single"]);
    expect(splitPages("")).toEqual([""]);
  });
});
