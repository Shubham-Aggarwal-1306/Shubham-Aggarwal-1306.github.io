import { expect, test } from "@playwright/test";
import { STATIONS, OFF_TOPIC } from "../lib/radio";

// The radio works from the keyboard alone: the hidden HTML controls drive the
// same state as the 3D set in the hut (ticket 11).
test("the radio answers from the keyboard", async ({ page }) => {
  await page.route("**/_vercel/insights/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
  );
  // keep the walk even if this test machine draws slowly
  await page.addInitScript(() => window.localStorage.setItem("sa-walk", "1"));
  await page.goto("/");
  // past the storm; it may end on its own while the click is on the way
  const skip = page.getByRole("button", { name: "Skip intro" });
  await skip.click({ timeout: 3_000 }).catch(() => {});
  await expect(skip).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator("html")).not.toHaveClass(/sa-lock/, { timeout: 15_000 });
  // a browser that can't draw the city gets the light version, which has no radio
  test.skip(await page.locator(".lightv").count() > 0, "this browser can't draw the city here");

  const screen = page.locator("[data-radio-screen]");

  // keyboard focus coming in from outside brings the camera to the radio
  const preset = page.getByRole("button", { name: "Tune to skills" });
  await preset.focus();
  await expect
    .poll(() => page.evaluate(() => document.getElementById("console")!.getBoundingClientRect().top))
    .toBeLessThan(0);
  await page.keyboard.press("Enter");
  await expect(screen).toContainText(STATIONS[1].answer);

  // Tab walks on along the presets to the TX line
  for (let i = 0; i < STATIONS.length - 1; i++) await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: "Ask the radio about my work" })).toBeFocused();
  await page.keyboard.type("where did you study?");
  await page.keyboard.press("Enter");
  await expect(screen).toContainText(STATIONS[4].answer);

  await page.keyboard.type("what's the weather like?");
  await page.keyboard.press("Enter");
  await expect(screen).toContainText(OFF_TOPIC);
});

// Step F: a typed question goes to /api/radio; the screen says where the
// answer came from. The server is stubbed here so the test never calls Claude.
test("typed questions show live, from the log and offline answers", async ({ page }) => {
  await page.route("**/_vercel/insights/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
  );
  let calls = 0;
  await page.route("**/api/radio", async (route) => {
    calls++;
    const body = route.request().postDataJSON() as { q: string };
    if (body.q.includes("Poker")) {
      await route.fulfill({ json: { a: "I led the backend for Days of Poker.", src: "live" } });
    } else if (body.q.includes("again")) {
      await route.fulfill({ json: { a: "Asked before, answered from the log.", src: "log" } });
    } else {
      await route.fulfill({ status: 500, json: { error: "down" } });
    }
  });
  await page.addInitScript(() => window.localStorage.setItem("sa-walk", "1"));
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Skip intro" });
  await skip.click({ timeout: 3_000 }).catch(() => {});
  await expect(skip).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator("html")).not.toHaveClass(/sa-lock/, { timeout: 15_000 });
  test.skip(await page.locator(".lightv").count() > 0, "this browser can't draw the city here");

  const screen = page.locator("[data-radio-screen]");
  const input = page.getByRole("textbox", { name: "Ask the radio about my work" });

  // a preset is answered in the page and never sent
  await page.getByRole("button", { name: "Tune to skills" }).focus();
  await page.keyboard.press("Enter");
  await expect(screen.locator("[data-src]").last()).toHaveAttribute("data-src", "log");
  expect(calls).toBe(0);

  await input.focus();
  await page.keyboard.type("What did you do at Days of Poker?");
  await page.keyboard.press("Enter");
  await expect(screen).toContainText("I led the backend for Days of Poker.");
  await expect(screen.locator("[data-src]").last()).toHaveText("live · written just now");

  await page.keyboard.type("ask it again");
  await page.keyboard.press("Enter");
  await expect(screen).toContainText("Asked before, answered from the log.");
  await expect(screen.locator("[data-src]").last()).toHaveText("from the log · asked before");

  // when the server fails, the saved answer shows, marked offline
  await page.keyboard.type("where did you study?");
  await page.keyboard.press("Enter");
  await expect(screen).toContainText(STATIONS[4].answer);
  await expect(screen.locator("[data-src]").last()).toHaveText("offline · saved answer");
  expect(calls).toBe(3);
});

test("the radio's own page reads in full, with its Markdown copy", async ({ page, request }) => {
  await page.route("**/_vercel/insights/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
  );
  await page.goto("/how-the-radio-works");
  await expect(page.getByRole("heading", { level: 1, name: "How the radio works" })).toBeVisible();
  for (const h of ["What happens when you ask", "The pieces", "What it won’t do", "What it costs", "Privacy"]) {
    await expect(page.getByRole("heading", { level: 2, name: h })).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "Ask the radio" })).toHaveAttribute("href", "/#console");
  const md = await request.get("/how-the-radio-works.md");
  expect(md.ok()).toBe(true);
  expect(await md.text()).toContain("# How the radio works");
});
