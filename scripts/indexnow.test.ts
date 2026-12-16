import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INDEXNOW_KEY, indexNowPayload, sitemapUrls } from "./indexnow";

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>https://www.shubham-aggarwal.tech/</loc><priority>1</priority></url>
<url>
  <loc>https://www.shubham-aggarwal.tech/work/x-ev</loc>
</url>
</urlset>`;

describe("IndexNow", () => {
  it("uses a key IndexNow accepts", () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{8,128}$/);
  });

  it("serves the key file at the site root with the key as its only content", () => {
    const body = readFileSync(new URL(`../public/${INDEXNOW_KEY}.txt`, import.meta.url), "utf8");
    expect(body.trim()).toBe(INDEXNOW_KEY);
  });

  it("reads every page address out of the sitemap", () => {
    expect(sitemapUrls(SITEMAP)).toEqual([
      "https://www.shubham-aggarwal.tech/",
      "https://www.shubham-aggarwal.tech/work/x-ev",
    ]);
  });

  it("builds a payload on the sitemap's own host, with the key file beside it", () => {
    const urls = sitemapUrls(SITEMAP);
    expect(indexNowPayload(urls)).toEqual({
      host: "www.shubham-aggarwal.tech",
      key: INDEXNOW_KEY,
      keyLocation: `https://www.shubham-aggarwal.tech/${INDEXNOW_KEY}.txt`,
      urlList: urls,
    });
  });

  it("refuses an empty sitemap or one that mixes hosts", () => {
    expect(() => indexNowPayload([])).toThrow(/no urls/i);
    expect(() =>
      indexNowPayload(["https://www.shubham-aggarwal.tech/", "https://example.com/"]),
    ).toThrow(/host/i);
  });
});
