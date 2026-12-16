import { describe, expect, it } from "vitest";
import { LIVE_WRITING, RECOMMENDATIONS, WRITING } from "./index";

describe("recommendations", () => {
  it("cut every excerpt word for word from the full LinkedIn text", () => {
    for (const r of RECOMMENDATIONS) {
      const parts = r.excerpt.split("…").map((s) => s.trim()).filter(Boolean);
      expect(parts.length, r.id).toBeGreaterThan(0);
      for (const part of parts) expect(r.text, `${r.id}: ${part}`).toContain(part);
    }
  });

  it("run oldest first, like a chat", () => {
    expect(RECOMMENDATIONS.map((r) => r.id)).toEqual(["rec-fuad", "rec-krishan"]);
  });
});

describe("writing", () => {
  it("lists only posts with a page to open", () => {
    expect(LIVE_WRITING.every((p) => p.href)).toBe(true);
    // the radio's own page went live with the AI radio (step F), so it lists first
    expect(LIVE_WRITING[0]).toMatchObject({ title: "How the radio works", href: "/how-the-radio-works" });
    expect(LIVE_WRITING).toHaveLength(WRITING.filter((p) => p.href).length);
  });
});
