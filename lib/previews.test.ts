import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PROJECTS } from "@/content";

// Each project's preview JPEG has two WebP copies beside it (full and 720 px
// wide), which the project page offers first.
describe("preview images", () => {
  for (const p of PROJECTS) {
    const src = "image" in p && p.image ? p.image.src : null;
    if (!src) continue;
    it(`${p.slug} has its WebP copies`, () => {
      const base = join(process.cwd(), "public", src.replace(/\.jpg$/, ""));
      expect(existsSync(`${base}.webp`)).toBe(true);
      expect(existsSync(`${base}-720.webp`)).toBe(true);
    });
  }
});
