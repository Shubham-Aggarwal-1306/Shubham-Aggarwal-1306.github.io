import { expect, test, type Page } from "@playwright/test";
import { STATIONS } from "../lib/radio";

// The radio hut on a phone (his words Dec 15 2026: "Radio console is not
// mobile responsive"). Pictures of each size are kept with the test results.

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
}

/** Scrolls to where a link to the hut lands, with the whole radio in view, and lets the camera settle. */
async function toRadio(page: Page) {
  await page.evaluate(() => {
    const s = document.getElementById("console")!;
    const top = s.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.round(top + 0.6 * Math.max(0, s.offsetHeight - window.innerHeight)), behavior: "instant" });
  });
  await page.waitForTimeout(3_000);
}

test("the radio fits a phone and answers a tap", async ({ page }, info) => {
  await open(page);
  test.skip(await page.locator(".lightv").count() > 0, "this browser can't draw the city here");

  await toRadio(page);
  await page.screenshot({ path: info.outputPath("radio-phone.png") });

  // a tap on the 3D screen opens the TX line without moving the page
  const at = await page.evaluate(() => {
    const m = document.querySelector(".nav .shell")!.getBoundingClientRect().bottom + 8;
    return { y: window.scrollY, x: window.innerWidth / 2, tapY: (m + window.innerHeight) / 2 + 70 };
  });
  await page.touchscreen.tap(at.x, at.tapY);
  const input = page.getByRole("textbox", { name: "Ask the radio about my work" });
  await expect(input).toBeFocused();
  // the hidden line sits high on the screen, so a phone's keyboard has nothing to scroll to
  const box = await input.boundingBox();
  const vh = page.viewportSize()!.height;
  expect(box!.y).toBeLessThan(vh * 0.4);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.scrollY)).toBe(at.y);

  await page.keyboard.type("where did you study?");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-radio-screen]")).toContainText(STATIONS[4].answer);
  await page.waitForTimeout(800);
  await page.screenshot({ path: info.outputPath("radio-phone-answer.png") });

  // a smaller phone, and a phone on its side
  for (const [w, h] of [
    [360, 740],
    [844, 390],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await toRadio(page);
    await page.screenshot({ path: info.outputPath(`radio-${w}x${h}.png`) });
  }
});
