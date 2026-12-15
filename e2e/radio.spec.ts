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
