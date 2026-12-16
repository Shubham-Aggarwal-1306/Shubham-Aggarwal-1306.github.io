import { expect, test, type Page } from "@playwright/test";
import { LIVE_WRITING, RECOMMENDATIONS } from "../content";

// Proof links, the LinkedIn recommendations and the writing list (tickets 26
// and 27).
async function open(page: Page) {
  await page.route("**/_vercel/insights/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
  );
  await page.addInitScript(() => window.localStorage.setItem("sa-walk", "1"));
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Skip intro" });
  await skip.click({ timeout: 3_000 }).catch(() => {});
  await expect(skip).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator("html")).not.toHaveClass(/sa-lock/, { timeout: 15_000 });
  test.skip((await page.locator(".lightv").count()) > 0, "this browser shows the light version here");
}

test("Read all opens and folds a recommendation from the keyboard", async ({ page }) => {
  await open(page);
  const win = page.getByRole("complementary", { name: "Recommendations from LinkedIn" });
  const krishan = RECOMMENDATIONS.find((r) => r.id === "rec-krishan")!;
  const msg = win.getByRole("listitem").filter({ hasText: krishan.name });
  const more = msg.getByRole("button", { name: "Read all ↓" });
  await expect(msg.locator("blockquote")).toContainText(krishan.excerpt);

  await more.focus();
  await page.keyboard.press("Enter");
  const less = msg.getByRole("button", { name: "Show less ↑" });
  await expect(less).toHaveAttribute("aria-expanded", "true");
  await expect(msg.locator("blockquote")).toContainText(krishan.text);

  await page.keyboard.press("Space");
  await expect(msg.getByRole("button", { name: "Read all ↓" })).toHaveAttribute("aria-expanded", "false");
  await expect(msg.locator("blockquote")).not.toContainText("AWS WAF");
});

test("jobs carry proof and each post links to its page", async ({ page }) => {
  await open(page);
  const daffodil = page.getByRole("list", { name: /Proof for Daffodil Unthinkable/ });
  await expect(daffodil.getByRole("link", { name: /daysofpoker\.com/ })).toHaveAttribute(
    "href",
    "https://www.daysofpoker.com",
  );
  await expect(daffodil.getByRole("link", { name: /LinkedIn recommendation/ })).toHaveAttribute("href", "#recognition");

  const writing = page.locator("#writing");
  for (const w of LIVE_WRITING) {
    await expect(writing.getByRole("link", { name: new RegExp(w.title.slice(0, 20)) })).toHaveAttribute("href", w.href!);
  }
  // the radio's own page lists first and opens on this site, not in a new tab
  const radio = writing.getByRole("link", { name: /How the radio works/ });
  await expect(radio).toHaveAttribute("href", "/how-the-radio-works");
  await expect(radio).not.toHaveAttribute("target", "_blank");
});
