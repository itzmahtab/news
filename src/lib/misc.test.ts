import { describe, expect, it } from "vitest";
import { deviceClass, isBot, isTrackablePath, referrerHost } from "./analytics";
import { formatNumber, readingMinutes, slugify } from "./format";
import { negotiateLocale } from "./i18n/config";
import { getDictionary } from "./i18n/dictionaries";
import { getAdminDictionary } from "./i18n/admin";
import { fromLocalInput, parseTags, postFromForm, toLocalInput } from "./validation";

function keys(o: object, p = ""): string[] {
  return Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort();
}

describe("i18n", () => {
  it("negotiates locale from Accept-Language", () => {
    expect(negotiateLocale("bn-BD,bn;q=0.9,en;q=0.8")).toBe("bn");
    expect(negotiateLocale("en-US,en;q=0.9")).toBe("en");
    expect(negotiateLocale("fr;q=1, bn;q=0.5")).toBe("bn");
    expect(negotiateLocale(null)).toBe("en");
  });
  it("Bangla dictionaries have every English key", () => {
    expect(keys(getDictionary("bn"))).toEqual(keys(getDictionary("en")));
    expect(keys(getAdminDictionary("bn"))).toEqual(keys(getAdminDictionary("en")));
  });
  it("formats Bangla digits", () => {
    expect(formatNumber(2026, "bn")).toBe("২,০২৬");
  });
});

describe("format", () => {
  it("slugifies Latin and keeps Bangla", () => {
    expect(slugify("Hello, World! It's 2026")).toBe("hello-world-its-2026");
    expect(slugify("রিসোগ্রাফ কেন ফিরে এল")).toBe("রিসোগ্রাফ-কেন-ফিরে-এল");
    expect(slugify("  --  ")).toBe("");
  });
  it("reading time has a floor of 1", () => {
    expect(readingMinutes("short", "en")).toBe(1);
    expect(readingMinutes("word ".repeat(1000), "en")).toBe(5);
  });
});

describe("analytics helpers", () => {
  it("filters bots", () => {
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("")).toBe(true);
    expect(isBot("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile Safari")).toBe(false);
  });
  it("classifies devices", () => {
    expect(deviceClass("Mozilla/5.0 (iPhone) Mobile")).toBe("mobile");
    expect(deviceClass("Mozilla/5.0 (iPad)")).toBe("tablet");
    expect(deviceClass("Mozilla/5.0 (X11; Linux x86_64)")).toBe("desktop");
  });
  it("keeps only foreign referrer hosts", () => {
    expect(referrerHost("https://www.google.com/search?q=x", "blog.example.com")).toBe("google.com");
    expect(referrerHost("https://blog.example.com/en", "blog.example.com")).toBeNull();
    expect(referrerHost("javascript:alert(1)", "x")).toBeNull();
  });
  it("only tracks public locale paths", () => {
    expect(isTrackablePath("/en/post/x")).toBe(true);
    expect(isTrackablePath("/admin")).toBe(false);
    expect(isTrackablePath("x".repeat(400))).toBe(false);
  });
});

describe("post validation", () => {
  it("converts Dhaka local time", () => {
    const ms = Date.UTC(2026, 0, 1, 0, 0);
    expect(toLocalInput(ms)).toBe("2026-01-01T06:00");
    expect(fromLocalInput("2026-01-01T06:00")).toBe(ms);
    expect(fromLocalInput("garbage")).toBeNull();
  });
  it("parses and dedupes tags", () => {
    expect(parseTags("Zines, zines , Type Design,,")).toEqual(["zines", "type-design"]);
  });
  it("rejects unsafe cover URLs", () => {
    const fd = new FormData();
    fd.set("status", "draft");
    fd.set("title_en", "Hi");
    fd.set("cover_url", "javascript:alert(1)");
    expect(postFromForm(fd).success).toBe(false);
    fd.set("cover_url", "/media/2026/01/abc.png");
    expect(postFromForm(fd).success).toBe(true);
  });
  it("rejects unknown status", () => {
    const fd = new FormData();
    fd.set("status", "hacked");
    expect(postFromForm(fd).success).toBe(false);
  });
});
