import { expect, test, type Page } from "@playwright/test";

// Sound (tickets 15 and 16): off by default, one switch in the menu on every
// page, remembered across pages and visits, and nothing starts until a click,
// tap or key press comes after it is on.

// counts the sound engines the page starts
const COUNT = () => {
  const w = window as unknown as { __sa_ac: number; AudioContext: typeof AudioContext };
  w.__sa_ac = 0;
  const AC = w.AudioContext;
  if (!AC) return;
  w.AudioContext = class extends AC {
    constructor(o?: AudioContextOptions) {
      super(o);
      w.__sa_ac++;
    }
  } as typeof AudioContext;
};
const started = (p: Page) => p.evaluate(() => (window as unknown as { __sa_ac: number }).__sa_ac);

const calm = async (p: Page) => {
  await p.route("**/_vercel/insights/**", (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await p.addInitScript(COUNT);
};
const afterStorm = (p: Page) => expect(p.locator(".site.is-storm")).toHaveCount(0, { timeout: 8000 });

test("the sound switch is off at first and remembers being turned on", async ({ page }) => {
  await calm(page);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await page.goto("/");
  await afterStorm(page);
  const sw = page.getByRole("button", { name: "Sound" });
  await expect(sw).toHaveAttribute("aria-pressed", "false");
  // a click on the page while sound is off starts nothing
  await page.mouse.click(5, 300);
  expect(await started(page)).toBe(0);

  await sw.click();
  await expect(sw).toHaveAttribute("aria-pressed", "true");
  expect(await started(page)).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem("sa-sound"))).toBe("1");

  // a new visit remembers it, and waits for a click before playing
  await page.reload();
  await afterStorm(page);
  await expect(page.getByRole("button", { name: "Sound" })).toHaveAttribute("aria-pressed", "true");
  expect(await started(page)).toBe(0);
  await page.mouse.click(5, 300);
  await expect.poll(() => started(page)).toBe(1);

  // the same switch on a project page, already on
  await page.goto("/work/x-ev");
  await afterStorm(page);
  const pg = page.getByRole("button", { name: "Sound" });
  await expect(pg).toHaveAttribute("aria-pressed", "true");
  await expect(pg).toHaveAttribute("title", /charger/);

  // and off again, remembered
  await pg.click();
  await expect(pg).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => localStorage.getItem("sa-sound"))).toBe("0");
  expect(errors).toEqual([]);
});

test("the 404 has the switch too", async ({ page }) => {
  await calm(page);
  await page.goto("/no-such-page");
  await expect(page.getByRole("button", { name: "Sound" })).toHaveAttribute("aria-pressed", "false");
});
