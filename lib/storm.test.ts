import { describe, expect, it } from "vitest";
import { createStorm, STORM } from "./storm";

const doneAt = (s: ReturnType<typeof createStorm>) => s.go + s.pass;

describe("storm curtain", () => {
  it("covers everything on the first frame", () => {
    const s = createStorm(false);
    expect(s.sweep(0)).toBe(1);
    expect(s.phase(0)).toBe("cover");
    expect(s.veil(0)).toBe(0);
  });

  it("holds 0.3 s and is clear by 1.2 s on a first visit", () => {
    const s = createStorm(false);
    expect(s.phase(0.29)).toBe("cover");
    expect(s.sweep(0.29)).toBe(1);
    expect(doneAt(s)).toBeCloseTo(1.2);
    expect(s.phase(1.2)).toBe("done");
    expect(s.sweep(1.2)).toBe(2);
  });

  it("is shorter on a return visit: 0.1 s then clear by 0.7 s", () => {
    const s = createStorm(true);
    expect(s.go).toBeCloseTo(0.1);
    expect(doneAt(s)).toBeCloseTo(0.7);
    expect(s.phase(0.7)).toBe("done");
  });

  it("lets the words in before the storm has fully gone", () => {
    const s = createStorm(false);
    const clear = s.go + s.pass * STORM.clearAt;
    expect(s.phase(clear - 0.01)).toBe("cover");
    expect(s.phase(clear)).toBe("clear");
    expect(clear).toBeLessThan(doneAt(s));
  });

  it("clears in 0.4 s when skipped while it holds", () => {
    const s = createStorm(false);
    s.skip(0.3);
    expect(s.sweep(0.3)).toBe(1);
    expect(doneAt(s)).toBeCloseTo(0.7);
    expect(s.phase(0.7)).toBe("done");
  });

  it("keeps its place when skipped mid-pass, so nothing jumps", () => {
    const s = createStorm(false);
    const before = s.sweep(0.8);
    s.skip(0.8);
    expect(s.sweep(0.8)).toBeCloseTo(before);
    expect(doneAt(s)).toBeLessThanOrEqual(0.8 + STORM.skip + 1e-9);
  });

  it("ignores a skip after it has passed, and a second skip", () => {
    const s = createStorm(false);
    s.skip(5);
    expect(doneAt(s)).toBeCloseTo(1.2);
    const t = createStorm(false);
    t.skip(0.1);
    const end = doneAt(t);
    t.skip(0.2);
    expect(doneAt(t)).toBe(end);
  });

  it("sweeps forward only", () => {
    const s = createStorm(false);
    let last = 0;
    for (let t = 0; t <= 2; t += 0.05) {
      const v = s.sweep(t);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
  });

  it("has a failsafe that opens the page if the scene never starts", () => {
    expect(STORM.failsafeMs).toBeGreaterThan(doneAt(createStorm(false)) * 1000);
    expect(STORM.failsafeAfterStartMs).toBeGreaterThanOrEqual(STORM.failsafeMs);
  });
});

describe("the storm under reduced motion", () => {
  it("is over at once, first visit or not", () => {
    for (const visited of [false, true]) {
      const s = createStorm(visited, true);
      expect(s.go).toBe(0);
      expect(s.go + s.pass).toBeLessThan(0.01);
      expect(s.phase(0.01)).toBe("done");
      expect(s.sweep(0.01)).toBe(2);
    }
  });
});
