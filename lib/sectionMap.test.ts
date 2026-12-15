import { describe, expect, it } from "vitest";
import { cameraAt, consoleAt, consoleLanding, landingTop, LAND_ABOVE, type Section } from "./sectionMap";

const VH = 900;
// ten sections, each two screens tall, one per shot
const page: Section[] = Array.from({ length: 10 }, (_, k) => ({ k, top: k * 1800, height: 1800 }));
const mid = (k: number) => page[k].top + page[k].height / 2 - VH / 2;

describe("camera shots from the scroll", () => {
  it("starts on the rooftops", () => {
    expect(cameraAt(page, 0, VH)).toBe(0);
  });

  it("holds each shot still while its words are read", () => {
    for (let k = 0; k < 10; k++) {
      const s = page[k];
      // the middle third of every section is one still shot
      for (const f of [0.4, 0.5, 0.6]) {
        expect(cameraAt(page, s.top + s.height * f - VH / 2, VH)).toBe(k);
      }
    }
  });

  it("moves half way to the next shot by each boundary, from both sides", () => {
    const b = page[3].top + page[3].height; // boundary between 3 and 4
    expect(cameraAt(page, b - 1 - VH / 2, VH)).toBeCloseTo(3.5, 2);
    expect(cameraAt(page, b - VH / 2, VH)).toBeCloseTo(3.5, 2);
  });

  it("never goes backwards while scrolling down", () => {
    let last = -1;
    for (let y = 0; y < 18000; y += 37) {
      const c = cameraAt(page, y, VH);
      expect(c).toBeGreaterThanOrEqual(last - 1e-9);
      last = c;
    }
  });

  it("stays on the open sea past the end", () => {
    expect(cameraAt(page, 99999, VH)).toBe(9);
  });

  it("keeps the camera still between sections on the same shot", () => {
    const two: Section[] = [
      { k: 4, top: 0, height: 1000 },
      { k: 4, top: 1000, height: 1000 },
      { k: 5, top: 2000, height: 1000 },
    ];
    expect(cameraAt(two, 1000 - VH / 2, VH)).toBe(4);
  });

  it("skips a shot no section uses without stopping on it", () => {
    const gap: Section[] = [
      { k: 5, top: 0, height: 1800 },
      { k: 7, top: 1800, height: 1800 },
    ];
    expect(cameraAt(gap, 900 - VH / 2, VH)).toBe(5);
    expect(cameraAt(gap, 2700 - VH / 2, VH)).toBe(7);
  });

  it("copes with no sections", () => {
    expect(cameraAt([], 500, VH)).toBe(0);
  });

  it("is in step with mid-section scroll positions", () => {
    expect(cameraAt(page, mid(6), VH)).toBe(6);
  });
});

describe("menu links land on the words", () => {
  it("centres words that fit on screen", () => {
    const y = landingTop({ top: 1000, height: 1800, wordsTop: 1500, wordsHeight: 400 }, VH);
    expect(y + VH / 2).toBe(1500 + 200);
  });

  it("starts tall words just under the menu", () => {
    const y = landingTop({ top: 1000, height: 3000, wordsTop: 1300, wordsHeight: 1400 }, VH);
    expect(y).toBe(1300 - LAND_ABOVE);
  });

  it("never lands outside the section", () => {
    const a = landingTop({ top: 1000, height: 1000, wordsTop: 1010, wordsHeight: 1200 }, VH);
    expect(a).toBe(1000);
    const b = landingTop({ top: 1000, height: 1000, wordsTop: 1900, wordsHeight: 80 }, VH);
    expect(b).toBe(1000 + (1000 - VH));
  });

  it("never lands above the page", () => {
    expect(landingTop({ top: 0, height: 900, wordsTop: 20, wordsHeight: 100 }, VH)).toBe(0);
  });
});

describe("flying in to the radio", () => {
  // the hut's section is 3.4 screens tall; the radio stays in view while it scrolls past
  const hut = { k: 6, top: 10000, height: 3060 };
  const span = hut.height - VH;
  const at = (qq: number) => hut.top + qq * span;

  it("is not in charge outside its own section", () => {
    expect(consoleAt(hut, hut.top - VH, VH)).toBeNull();
    expect(consoleAt(hut, hut.top + hut.height, VH)).toBeNull();
  });

  it("arrives from the flags with no zoom", () => {
    const s = consoleAt(hut, hut.top - VH / 4, VH);
    expect(s?.zoom).toBe(0);
    expect(s?.c).toBeCloseTo(5.75);
  });

  it("has the whole radio in view by a third of the way in, and holds it", () => {
    for (const qq of [0.36, 0.5, 0.6, 0.8, 0.87]) {
      const s = consoleAt(hut, at(qq), VH)!;
      expect(s.zoom).toBe(1);
      expect(s.c).toBe(6);
      expect(s.con).toBe(1);
    }
  });

  it("fades the words out as the camera moves in", () => {
    expect(consoleAt(hut, at(0), VH)!.intro).toBe(1);
    expect(consoleAt(hut, at(0.3), VH)!.intro).toBe(0);
  });

  it("pulls back past the radar at the end, towards the stones", () => {
    const s = consoleAt(hut, at(1), VH)!;
    expect(s.zoom).toBe(0);
    expect(s.c).toBeCloseTo(6.5);
    expect(s.con).toBe(0);
  });

  it("lands inside the hut with the whole radio in view", () => {
    const y = consoleLanding(hut, VH);
    expect(consoleAt(hut, y, VH)!.zoom).toBe(1);
  });
});
