import { describe, expect, it } from "vitest";
import { pageProgress, pageShot } from "./pageShot";

const S = [
  { shot: 0, dim: 0, top: 0, height: 900 },
  { shot: 1, dim: 0, top: 900, height: 900 },
  { shot: 1, dim: 0.6, top: 1800, height: 900 },
  { shot: 3, dim: 0, top: 2700, height: 900 },
];

describe("pageShot", () => {
  it("is the wide shot at the top of the page", () => {
    expect(pageShot(S, 0, 900)).toEqual({ shot: 0, dim: 0 });
  });
  it("holds a section's shot while it is read", () => {
    // the middle of the screen sits well inside the second section
    expect(pageShot(S, 900 + 400 - 450 + 300, 900).shot).toBe(1);
  });
  it("moves between shots only as the next section comes in", () => {
    const r = pageShot(S, 2700 + 100 - 450, 900);
    expect(r.shot).toBeGreaterThan(1);
    expect(r.shot).toBeLessThan(3);
  });
  it("dims the scene behind the production note", () => {
    expect(pageShot(S, 1800 + 600 - 450, 900).dim).toBeCloseTo(0.6);
  });
  it("keeps the last shot past the end", () => {
    expect(pageShot(S, 99999, 900)).toEqual({ shot: 3, dim: 0 });
  });
  it("is wide and clear with no sections", () => {
    expect(pageShot([], 0, 900)).toEqual({ shot: 0, dim: 0 });
  });
});

describe("pageProgress", () => {
  it("runs from 0 to 1 down the page", () => {
    expect(pageProgress(0, 3600, 900)).toBe(0);
    expect(pageProgress(2700, 3600, 900)).toBe(1);
    expect(pageProgress(1350, 3600, 900)).toBe(0.5);
  });
});
