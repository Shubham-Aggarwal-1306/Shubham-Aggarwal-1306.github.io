import { describe, expect, it } from "vitest";
import { MARK_COLS, MARK_ROWS, markCells, markSvg } from "./mark";

describe("the pixel S mark", () => {
  it("sits on an 8 by 5 cell grid", () => {
    expect([MARK_COLS, MARK_ROWS]).toEqual([8, 5]);
  });

  it("draws the S in ten cells and the cursor as a solid 3 by 5 block", () => {
    const cells = markCells();
    const s = cells.filter((c) => c.part === "s");
    const cursor = cells.filter((c) => c.part === "cursor");
    expect(s).toHaveLength(10);
    expect(cursor).toHaveLength(15);
    expect(cursor.every((c) => c.col >= 5)).toBe(true);
    expect(s.every((c) => c.col <= 3)).toBe(true);
  });

  it("keeps column 4 empty as the gap between S and cursor", () => {
    expect(markCells().some((c) => c.col === 4)).toBe(false);
  });

  it("matches the design system's 16px mark cell for cell", () => {
    const svg = markSvg({ cell: 2 });
    expect(svg).toContain('viewBox="0 0 16 10"');
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain('<rect x="2" y="0" width="2" height="2" fill="#4ade80"/>');
    expect(svg).toContain('<rect x="14" y="8" width="2" height="2" fill="#86efac"/>');
  });

  it("can sit on a filled ground for the favicon", () => {
    const svg = markSvg({ cell: 2, ground: "#0a0a0a", pad: 0 });
    expect(svg).toContain('<rect width="16" height="10" fill="#0a0a0a"/>');
  });

  it("never rounds a cell", () => {
    expect(markSvg({ cell: 4 })).not.toMatch(/\brx=|\bry=/);
  });
});

describe("the favicon", () => {
  it("is the mark on a Night square, 2px cells on a 16px grid", async () => {
    const { readFileSync } = await import("node:fs");
    const file = readFileSync(new URL("../public/favicon.svg", import.meta.url), "utf8").trim();
    expect(file).toBe(markSvg({ cell: 2, ground: "#0a0a0a", square: true }));
  });
});
