import { describe, expect, it } from "vitest";
import { HOME_PLACES, LEVEL, START, audible, coverFrom, homeMix, lostMix, nextGap, pageMix, readOn, step, type SoundEvent } from "./sound";

const run = (...es: SoundEvent[]) => es.reduce(step, START);

describe("when sound may play", () => {
  it("starts off, and a click alone plays nothing", () => {
    expect(audible(START)).toBe(false);
    expect(audible(run({ type: "gesture" }))).toBe(false);
  });

  it("plays at once when the switch is turned on, since that is a click", () => {
    expect(audible(run({ type: "toggle" }))).toBe(true);
  });

  it("waits for a click, tap or key after a remembered on", () => {
    const s = run({ type: "load", on: true });
    expect(audible(s)).toBe(false);
    expect(audible(step(s, { type: "gesture" }))).toBe(true);
  });

  it("goes quiet when the tab is hidden and comes back when shown", () => {
    const s = run({ type: "toggle" }, { type: "hidden", hidden: true });
    expect(audible(s)).toBe(false);
    expect(audible(step(s, { type: "hidden", hidden: false }))).toBe(true);
  });

  it("turns off with the switch", () => {
    expect(audible(run({ type: "toggle" }, { type: "toggle" }))).toBe(false);
  });

  it("reads only a stored 1 as on", () => {
    expect(readOn("1")).toBe(true);
    expect(readOn(null)).toBe(false);
    expect(readOn("true")).toBe(false);
  });
});

describe("the home page's mix", () => {
  it("plays each place loudest at its own section", () => {
    HOME_PLACES.forEach((p, k) => {
      const m = homeMix({ c: k, zoom: 0, cover: 0 });
      expect(m[p]).toBeCloseTo(LEVEL[p]);
      for (const q of HOME_PLACES) if (q !== p) expect(m[q]).toBe(0);
    });
  });

  it("fades a place to nothing halfway to the next", () => {
    const m = homeMix({ c: 1.5, zoom: 0, cover: 0 });
    expect(m.trickle).toBe(0);
    expect(m.rush).toBe(0);
    const q = homeMix({ c: 1.25, zoom: 0, cover: 0 });
    expect(q.trickle).toBeCloseTo(LEVEL.trickle / 2);
    expect(q.rush).toBe(0);
  });

  it("is silent under the storm but for the storm", () => {
    const m = homeMix({ c: 0, zoom: 0, cover: 1 });
    expect(m.storm).toBe(LEVEL.storm);
    for (const p of HOME_PLACES) expect(m[p]).toBe(0);
    expect(m.static).toBe(0);
  });

  it("hands over to static as the camera flies into the radio", () => {
    const m = homeMix({ c: 6, zoom: 1, cover: 0 });
    for (const p of HOME_PLACES) expect(m[p]).toBe(0);
    expect(m.static).toBeCloseTo(LEVEL.static);
    expect(homeMix({ c: 6, zoom: 1, cover: 0, answering: true }).static).toBeGreaterThan(m.static);
  });

  it("keeps the river the softest place", () => {
    const others = HOME_PLACES.filter((p) => p !== "flow").map((p) => LEVEL[p]);
    expect(LEVEL.flow).toBeLessThan(Math.min(...others));
  });
});

describe("a project page's mix", () => {
  it("plays the storm first and the bed as it clears", () => {
    expect(pageMix({ cover: 1, reading: false })).toEqual({ storm: LEVEL.storm, bed: 0 });
    expect(pageMix({ cover: 0, reading: false }).bed).toBe(LEVEL.bed);
  });

  it("is quieter while the words are read, and under the home page's rain", () => {
    expect(pageMix({ cover: 0, reading: true }).bed).toBeLessThan(LEVEL.bed);
    expect(LEVEL.bed).toBeLessThan(LEVEL.rain);
  });

  it("keeps the 404 to static", () => {
    expect(Object.keys(lostMix())).toEqual(["static"]);
  });
});

describe("timing", () => {
  it("reads how much the storm covers from its sweep", () => {
    expect(coverFrom(1)).toBe(1);
    expect(coverFrom(1.5)).toBe(0.5);
    expect(coverFrom(2)).toBe(0);
  });

  it("picks the next short sound inside its range", () => {
    expect(nextGap([2, 6], 0)).toBe(2);
    expect(nextGap([2, 6], 1)).toBe(6);
    expect(nextGap([2, 6], 0.5)).toBe(4);
  });
});
