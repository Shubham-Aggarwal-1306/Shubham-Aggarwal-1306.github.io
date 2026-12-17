// Turns the Lighthouse JSON reports in a folder into one Markdown table,
// keeping the better of the runs for each page.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2] ?? "lighthouse";
// --notes prints GitHub notices instead, which show on the pull request's checks
const notes = process.argv.includes("--notes");
const best = new Map();
for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const r = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const page = file.replace(/-\d+\.json$/, "");
  const perf = r.categories?.performance?.score ?? 0;
  if (!best.has(page) || perf > best.get(page).categories.performance.score) best.set(page, r);
}
const items = (a) => a?.details?.items ?? [];
const lcpOf = (a) => {
  const el = items(a["largest-contentful-paint-element"])[0]?.items?.[0]?.node ?? items(a["largest-contentful-paint-element"])[0]?.node;
  return el ? `${el.selector ?? ""} ${String(el.snippet ?? "").slice(0, 120)}` : "none";
};
const consoleOf = (a) => items(a["errors-in-console"]).map((i) => `${i.source}: ${String(i.description).slice(0, 100)} ${i.sourceLocation?.url ?? ""}`).join(" | ") || "none";
const bootOf = (a) =>
  items(a["bootup-time"]).slice(0, 3).map((i) => `${String(i.url).replace(/^https?:\/\/[^/]+/, "")} ${Math.round(i.total)} ms`).join(", ") || "none";
const pct = (c) => (c?.score == null ? "–" : Math.round(c.score * 100));
const ms = (a) => (a?.numericValue == null ? "–" : `${(a.numericValue / 1000).toFixed(2)} s`);
const rows = [...best].map(([page, r]) => {
  const a = r.audits;
  return `| ${page} | ${pct(r.categories.performance)} | ${pct(r.categories.accessibility)} | ${pct(r.categories["best-practices"])} | ${pct(r.categories.seo)} | ${ms(a["first-contentful-paint"])} | ${ms(a["largest-contentful-paint"])} | ${ms(a["total-blocking-time"])} | ${a["cumulative-layout-shift"]?.numericValue?.toFixed(3) ?? "–"} | ${Math.round((a["total-byte-weight"]?.numericValue ?? 0) / 1024)} KB |`;
});
const fails = [...best].flatMap(([page, r]) =>
  Object.values(r.audits)
    .filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== "informative" && a.scoreDisplayMode !== "manual" && a.scoreDisplayMode !== "notApplicable")
    .map((a) => `- ${page}: ${a.title}${a.displayValue ? ` (${a.displayValue})` : ""}`),
);
if (notes) {
  for (const [page, r] of best) {
    const a = r.audits;
    const low = Object.values(a)
      .filter((x) => x.score !== null && x.score < 0.9 && !["informative", "manual", "notApplicable"].includes(x.scoreDisplayMode))
      .map((x) => `${x.title}${x.displayValue ? ` (${x.displayValue})` : ""}`);
    console.log(
      `::notice title=Lighthouse ${page} detail::LCP element: ${lcpOf(a)}. Console: ${consoleOf(a)}. Slowest scripts: ${bootOf(a)}`,
    );
    console.log(
      `::notice title=Lighthouse ${page}::perf ${pct(r.categories.performance)}, a11y ${pct(r.categories.accessibility)}, best ${pct(r.categories["best-practices"])}, seo ${pct(r.categories.seo)}; FCP ${ms(a["first-contentful-paint"])}, LCP ${ms(a["largest-contentful-paint"])}, TBT ${ms(a["total-blocking-time"])}, CLS ${a["cumulative-layout-shift"]?.numericValue?.toFixed(3)}, ${Math.round((a["total-byte-weight"]?.numericValue ?? 0) / 1024)} KB. Under 90: ${low.join("; ") || "none"}`,
    );
  }
  process.exit(0);
}
console.log("## Lighthouse, phone profile\n");
console.log("| Page | Perf | A11y | Best | SEO | FCP | LCP | TBT | CLS | Weight |");
console.log("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
console.log(rows.join("\n"));
console.log("\n### Audits under 90\n");
console.log(fails.join("\n") || "None.");
