import { expect, test } from "@playwright/test";

// Every page loads with its words in place and nothing in the console.
// New pages join this list as their PR lands.
const PAGES = [
  { path: "/", heading: /Shubham/ },
  { path: "/plain", heading: /Shubham/ },
];

for (const page of PAGES) {
  test(`${page.path} loads with no console errors`, async ({ page: tab }) => {
    const errors: string[] = [];
    // Vercel Analytics serves its script only on Vercel, so the local
    // server answers 404 for it. Stand in an empty script here.
    await tab.route("**/_vercel/insights/**", (route) =>
      route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
    );
    // Name the address of anything that fails, not just the console line.
    tab.on("response", (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`);
    });
    tab.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    tab.on("pageerror", (err) => errors.push(err.message));

    const res = await tab.goto(page.path);
    expect(res?.status()).toBe(200);
    await expect(tab.getByRole("heading", { level: 1 })).toContainText(page.heading);
    await tab.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });
}
