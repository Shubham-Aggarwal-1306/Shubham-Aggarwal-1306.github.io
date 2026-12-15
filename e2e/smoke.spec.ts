import { expect, test } from "@playwright/test";

// Every page loads with its words in place and nothing in the console.
// New pages join this list as their PR lands.
const PAGES = [{ path: "/", heading: /Shubham/ }];

for (const page of PAGES) {
  test(`${page.path} loads with no console errors`, async ({ page: tab }) => {
    const errors: string[] = [];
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
