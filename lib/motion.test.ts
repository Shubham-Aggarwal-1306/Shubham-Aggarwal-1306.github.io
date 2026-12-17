import { afterEach, describe, expect, it, vi } from "vitest";
import { CALM, calmTime, follow, reducedMotion, REDUCED_QUERY } from "./motion";

describe("reduced motion", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads the visitor's system setting", () => {
    const matchMedia = vi.fn((q: string) => ({ matches: q === REDUCED_QUERY }));
    vi.stubGlobal("window", { matchMedia });
    expect(reducedMotion()).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
  });

  it("is off when the setting is off, or there is no window", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    expect(reducedMotion()).toBe(false);
    vi.stubGlobal("window", undefined);
    expect(reducedMotion()).toBe(false);
  });

  it("slows the scenes' clock to a quarter, and leaves it alone otherwise", () => {
    expect(CALM).toBe(0.25);
    expect(calmTime(8, true)).toBe(2);
    expect(calmTime(8, false)).toBe(8);
  });

  it("jumps the camera instead of easing it", () => {
    expect(follow(2.4, 0.016, true)).toBe(1);
    expect(follow(2.4, 0.1, false)).toBeCloseTo(0.24);
    expect(follow(2.4, 1, false)).toBe(1);
  });
});
