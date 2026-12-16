// Tells IndexNow (Bing, Yandex, Seznam, Naver and others) that the site's
// pages changed, so they are crawled again within minutes rather than weeks.
// Runs after each production deploy (.github/workflows/indexnow.yml) or by
// hand: `npm run indexnow`. The key is public by design: IndexNow checks
// that public/<key>.txt on the same host holds it.
import { pathToFileURL } from "node:url";

export const INDEXNOW_KEY = "e4ced3d19d89eb14fd9206fedc359b91";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const SITE = (process.env.SITE_URL ?? "https://www.shubham-aggarwal.tech").replace(/\/$/, "");

export function sitemapUrls(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
}

export function indexNowPayload(urls: string[]) {
  if (urls.length === 0) throw new Error("IndexNow: the sitemap has no URLs");
  const origin = new URL(urls[0]);
  if (urls.some((u) => new URL(u).host !== origin.host)) {
    throw new Error("IndexNow: every URL must share one host");
  }
  return {
    host: origin.host,
    key: INDEXNOW_KEY,
    keyLocation: `${origin.origin}/${INDEXNOW_KEY}.txt`,
    urlList: urls,
  };
}

async function main() {
  const res = await fetch(`${SITE}/sitemap.xml`);
  if (!res.ok) throw new Error(`IndexNow: sitemap returned ${res.status}`);
  const payload = indexNowPayload(sitemapUrls(await res.text()));
  const sent = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  // 200 and 202 both mean accepted; 202 while IndexNow is still checking the key.
  if (sent.status !== 200 && sent.status !== 202) {
    throw new Error(`IndexNow: ${sent.status} ${await sent.text()}`);
  }
  console.log(`IndexNow: sent ${payload.urlList.length} URLs (${sent.status})`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
