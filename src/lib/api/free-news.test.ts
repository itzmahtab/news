import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCategoryNews, fetchSearchNews, guessVertical } from "@/lib/api/free-news";

afterEach(() => {
  vi.unstubAllGlobals();
});

function textResponse(status: number, body: string) {
  return { ok: status >= 200 && status < 300, status, text: vi.fn().mockResolvedValue(body) };
}

const rssWith = (title: string, url: string) =>
  `<rss><channel><title>Feed</title><item><title>${title}</title><link>${url}</link><pubDate>${new Date().toUTCString()}</pubDate></item></channel></rss>`;

describe("guessVertical", () => {
  it("classifies by keyword", () => {
    expect(guessVertical("New anime season from Crunchyroll")).toBe("anime");
    expect(guessVertical("Nasdaq stocks fall as Fed holds")).toBe("markets");
    expect(guessVertical("Weather tomorrow")).toBeNull();
  });
});

describe("fetchSearchNews", () => {
  it("merges Google News + Hacker News and survives one source failing", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes("news.google.com")) {
        return textResponse(200, rssWith("Nvidia stock jumps - Reuters", "https://news.google.com/a"));
      }
      return textResponse(500, "");
    });
    vi.stubGlobal("fetch", fetchMock);

    const items = await fetchSearchNews("nvidia");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(items).toHaveLength(1);
    expect(items[0].category).toBe("markets");
  });

  it("returns [] when every source throws", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await fetchSearchNews("anything")).toEqual([]);
  });
});

describe("fetchCategoryNews", () => {
  it("paginates the merged pool in memory", async () => {
    let n = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        n += 1;
        const items = Array.from(
          { length: 10 },
          (_, i) =>
            `<item><title>Story ${n}-${i} about things</title><link>https://s${n}.com/${i}</link><pubDate>${new Date(Date.now() - (n * 10 + i) * 60000).toUTCString()}</pubDate></item>`,
        ).join("");
        return textResponse(200, `<rss><channel><title>F${n}</title>${items}</channel></rss>`);
      }),
    );

    const page1 = await fetchCategoryNews("sports", 1, 12);
    const page2 = await fetchCategoryNews("sports", 2, 12);
    expect(page1.items).toHaveLength(12);
    expect(page1.total).toBe(30); // 2 feeds + Google News, 10 each
    expect(page2.items).toHaveLength(12);
    expect(page2.items[0].url).not.toBe(page1.items[0].url);
  });
});
