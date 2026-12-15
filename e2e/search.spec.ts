import { expect, test } from "@playwright/test";

// Search and sharing (ticket 22) and the first load (ticket 23). These read
// the built server's answers, so they run once, in Chromium.
test.skip(({ browserName }) => browserName !== "chromium", "server answers, one browser is enough");

const PAGES = ["/", "/plain", "/work/days-of-poker", "/work/lore-of-toons"];

test("each page has its own title, description, canonical URL and Markdown copy", async ({ request }) => {
  const seen = new Set<string>();
  for (const path of PAGES) {
    const html = await (await request.get(path)).text();
    const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
    const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
    const md = /<link rel="alternate" type="text\/markdown" href="([^"]+)"/.exec(html)?.[1];
    expect(title, path).toBeTruthy();
    expect(/<meta name="description" content="[^"]{40,}"/.test(html), path).toBe(true);
    expect(new URL(canonical!).pathname.replace(/^\/$/, "/"), path).toBe(path === "/" ? "/" : path);
    expect(seen.has(title!), `${path} repeats a title`).toBe(false);
    seen.add(title!);
    const copy = await request.get(new URL(md!).pathname);
    expect(copy.status(), md).toBe(200);
    expect(copy.headers()["content-type"]).toContain("text/markdown");
  }
});

test("llms.txt and the Markdown copies answer, and an unknown copy is a 404", async ({ request }) => {
  const llms = await request.get("/llms.txt");
  expect(llms.status()).toBe(200);
  const txt = await llms.text();
  expect(txt.startsWith("# Shubham Aggarwal")).toBe(true);
  for (const m of txt.matchAll(/\]\((https?:\/\/[^)]+\.md)\)/g)) {
    const r = await request.get(new URL(m[1]).pathname);
    expect(r.status(), m[1]).toBe(200);
  }
  expect((await request.get("/work/x-ev.md")).headers()["link"]).toContain("/work/x-ev>; rel=\"canonical\"");
  expect((await request.get("/work/nope.md")).status()).toBe(404);
});

test("robots.txt lets crawlers in and keeps /api out", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toMatch(/User-Agent: \*\nAllow: \/\n/);
  expect(txt).toContain("Disallow: /api/");
  expect(txt).toContain("Sitemap:");
});

test("three.js stays out of the first load", async ({ request }) => {
  for (const path of ["/", "/work/x-ev", "/plain"]) {
    const html = await (await request.get(path)).text();
    const scripts = [...new Set([...html.matchAll(/src="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]))];
    expect(scripts.length, path).toBeGreaterThan(0);
    for (const s of scripts) {
      const js = await (await request.get(s)).text();
      expect(js.includes("WebGLRenderer"), `${path} loads three.js up front in ${s}`).toBe(false);
    }
  }
});
