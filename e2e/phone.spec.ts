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

type Spot = { kind: string; i?: number; x: number; y: number };

/** Walks the screen in a grid and notes where each part of the 3D radio answers a press. */
async function parts(page: Page) {
  return page.evaluate(() => {
    const pick = (window as unknown as { __saPick?: (x: number, y: number) => { kind: string; i?: number } | null }).__saPick;
    if (!pick) return [] as Spot[];
    const seen = new Map<string, Spot>();
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let y = 2; y < h; y += 4)
      for (let x = 4; x < w; x += 8) {
        const hit = pick(x, y);
        if (!hit) continue;
        const k = `${hit.kind}${hit.i ?? ""}`;
        const s = seen.get(k);
        // keep the middle of each part: running sums, averaged below
        if (s) {
          s.x += x;
          s.y += y;
          (s as Spot & { n: number }).n++;
        } else seen.set(k, { ...hit, x, y, n: 1 } as Spot & { n: number });
      }
    return [...seen.values()].map((s) => {
      const n = (s as Spot & { n: number }).n;
      return { kind: s.kind, i: s.i, x: Math.round(s.x / n), y: Math.round(s.y / n) };
    });
  });
}

async function checkFits(page: Page, label: string) {
  const found = await parts(page);
  const vh = page.viewportSize()!.height;
  const menu = await page.evaluate(() => document.querySelector(".nav .shell")!.getBoundingClientRect().bottom);
  console.log(label, JSON.stringify({ vh, menu, found }));
  const kinds = found.map((f) => f.kind);
  expect(kinds).toContain("screen");
  expect(kinds).toContain("key");
  expect(found.filter((f) => f.kind === "preset")).toHaveLength(STATIONS.length);
  // every part is on screen and clear of the menu
  for (const f of found) {
    expect(f.y, `${f.kind} ${f.i ?? ""}`).toBeGreaterThan(menu);
    expect(f.y, `${f.kind} ${f.i ?? ""}`).toBeLessThan(vh);
  }
  return found;
}

test("the radio fits a phone and answers a tap", async ({ page }, info) => {
  // three screen sizes, each scanned point by point, on software WebGL
  test.setTimeout(75_000);
  await open(page);
  test.skip(await page.locator(".lightv").count() > 0, "this browser can't draw the city here");

  await toRadio(page);
  await page.screenshot({ path: info.outputPath("radio-phone.png") });
  const found = await checkFits(page, "phone");

  // a tap on a preset tunes the radio
  const preset = found.find((f) => f.kind === "preset" && f.i === 1)!;
  await page.touchscreen.tap(preset.x, preset.y);
  await expect(page.locator("[data-radio-screen]")).toContainText(STATIONS[1].answer);

  // a tap on the 3D screen opens the TX line without moving the page
  const scr = found.find((f) => f.kind === "screen")!;
  const y0 = await page.evaluate(() => window.scrollY);
  await page.touchscreen.tap(scr.x, scr.y);
  const input = page.getByRole("textbox", { name: "Ask the radio about my work" });
  await expect(input).toBeFocused();
  // the hidden line sits high on the screen, so a phone's keyboard has nothing to scroll to
  const box = await input.boundingBox();
  expect(box!.y).toBeLessThan(page.viewportSize()!.height * 0.4);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.scrollY)).toBe(y0);

  await page.keyboard.type("where did you study?");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-radio-screen]")).toContainText(STATIONS[4].answer);
  await page.waitForTimeout(800);
  await page.screenshot({ path: info.outputPath("radio-phone-answer.png") });
  await input.blur();

  // a smaller phone, and a phone on its side
  for (const [w, h] of [
    [360, 740],
    [844, 390],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await toRadio(page);
    await page.screenshot({ path: info.outputPath(`radio-${w}x${h}.png`) });
    await checkFits(page, `${w}x${h}`);
  }
});
