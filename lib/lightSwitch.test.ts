import { describe, expect, it } from "vitest";
import { createFrameCheck, LIGHT, shouldShowLight } from "./lightSwitch";

describe("light version switch", () => {
  it("stays on the walk when nothing is wrong", () => {
    expect(shouldShowLight(null, false)).toBe(false);
  });

  it("switches without WebGL or on a slow device", () => {
    expect(shouldShowLight("nogl", false)).toBe(true);
    expect(shouldShowLight("slow", false)).toBe(true);
  });

  it("keeps the walk on a slow device when the visitor chose to walk the city anyway", () => {
    expect(shouldShowLight("slow", true)).toBe(false);
  });

  it("always shows the light version without WebGL, since there is no city to draw", () => {
    expect(shouldShowLight("nogl", true)).toBe(true);
  });
});

describe("frame check", () => {
  const run = (fps: number) => {
    const check = createFrameCheck();
    const dt = 1 / fps;
    let out: string | null = null;
    for (let t = 0; t < 6; t += dt) {
      const r = check(dt, t);
      if (r) out = r;
    }
    return out;
  };

  it("calls 20 frames a second slow", () => {
    expect(run(20)).toBe("slow");
  });

  it("leaves 60 frames a second alone", () => {
    expect(run(60)).toBeNull();
  });

  it("waits for the storm to settle before timing", () => {
    const check = createFrameCheck();
    for (let i = 0; i < 400; i++) expect(check(0.1, LIGHT.settleSeconds - 0.01)).toBeNull();
  });

  it("tells only once", () => {
    const check = createFrameCheck();
    const seen: unknown[] = [];
    for (let i = 0; i < 200; i++) seen.push(check(0.1, 1));
    expect(seen.filter(Boolean)).toEqual(["slow"]);
  });
});
