import { expect, test } from "@playwright/test";

// Every page loads with its words in place and nothing in the console.
// New pages join this list as their PR lands.
const PAGES = [
  { path: "/", heading: /Shubham/ },
  { path: "/plain", heading: /Shubham/ },
  { path: "/work/days-of-poker", heading: /Days of Poker/ },
  { path: "/work/lore-of-toons", heading: /Lore of Toons/ },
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

// An address that isn't on the map shows "Lost at sea" with a way back, and
// answers 404 (ticket 14).
test("an unknown address answers 404 with a way back", async ({ page: tab }) => {
  const res = await tab.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(tab.getByRole("heading", { level: 1 })).toContainText("Lost at sea");
  await expect(tab.getByText("/no-such-page")).toBeVisible();
  await expect(tab.getByRole("link", { name: "Back to the rooftop" })).toHaveAttribute("href", "/");
});

// Visitors who turn on "reduce motion" get no storm curtain: the words are
// there at once and the page scrolls straight away.
test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const path of ["/", "/work/days-of-poker"]) {
    test(`${path} opens with no curtain`, async ({ page: tab }) => {
      await tab.goto(path);
      await expect(tab.locator(".site")).not.toHaveClass(/is-storm/, { timeout: 1500 });
      await expect(tab.locator(".lede").first()).toHaveCSS("opacity", "1");
      await tab.mouse.wheel(0, 600);
      await expect.poll(() => tab.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    });
  }
});
