import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as content from "./index";
import { ALL_PROJECTS, CONTACT, JOBS, PROJECTS, RECOMMENDATIONS, homePoints, mailto } from "./index";

const everything = JSON.stringify(content);

/** Every string value in the module, for wording checks. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}
const words = strings(content);

describe("site facts", () => {
  it("keeps all six projects in harbour order", () => {
    expect(ALL_PROJECTS.map((p) => p.slug)).toEqual([
      "days-of-poker",
      "finvault",
      "x-ev",
      "the-washee",
      "ree-studio",
      "lore-of-toons",
    ]);
  });

  it("hides Lore of Toons until it has something to show", () => {
    // his pick, Dec 16 2026: "Open it with all four"
    expect(PROJECTS.map((p) => p.slug)).toEqual(["days-of-poker", "finvault", "x-ev", "the-washee", "ree-studio"]);
    expect(ALL_PROJECTS.find((p) => p.slug === "lore-of-toons")?.hidden).toBe(true);
  });

  it("shows at most two points per job on the home walk, keeping the first ones", () => {
    for (const j of JOBS) {
      expect(homePoints(j)).toEqual(j.points.slice(0, 2));
    }
    expect(JOBS[0].points).toHaveLength(3);
  });

  it("credits the design and code to him in the footer", () => {
    expect(CONTACT.credit).toBe("Design and code by Shubham Aggarwal");
  });

  it("gives every engineering project a role, dates, team and stack", () => {
    for (const p of ALL_PROJECTS.filter((p) => p.type === "engineering")) {
      for (const field of [p.role, p.when, p.team, p.stack]) {
        expect(field, p.name).toMatch(/\S/);
      }
    }
  });

  it("calls his own projects design and code, never a company he runs", () => {
    for (const p of ALL_PROJECTS.filter((p) => p.type === "design-and-code")) {
      expect(p.role).toBe("Design and code");
      expect("team" in p).toBe(false);
    }
    expect(everything).not.toMatch(/\b(founder|co-founder|owner of|CEO|my studio|my company)\b/i);
  });

  it("holds no placeholders", () => {
    for (const text of words) {
      expect(text).not.toMatch(/\[[^\]]*\]|TODO|TBD|lorem|placeholder/i);
    }
  });

  it("leaves out TenderScope and internal repo, hosting and mail details", () => {
    expect(everything).not.toMatch(/tenderscope/i);
    expect(everything).not.toMatch(/github\.io|vercel\.app|prj_|team_[A-Za-z0-9]|Shubham-Aggarwal-1306\.github|zoho|admin@|help@/i);
  });

  it("marks only the Daffodil role as current", () => {
    expect(JOBS.filter((j) => j.current).map((j) => j.org)).toEqual(["Daffodil Unthinkable"]);
  });

  it("points every link at https or a page on this site", () => {
    const hrefs = [...everything.matchAll(/"href":"([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThan(10);
    for (const href of hrefs) expect(href).toMatch(/^(https:\/\/|\/|#)/);
  });

  it("only names images that exist", () => {
    for (const p of ALL_PROJECTS) {
      if (!p.image) continue;
      expect(existsSync(new URL(`../public${p.image.src}`, import.meta.url)), p.image.src).toBe(true);
      expect(p.image.alt.length).toBeGreaterThan(40);
    }
  });

  it("only links to a project site where one is live", () => {
    for (const p of ALL_PROJECTS) {
      if (p.status === "In progress") expect(p.href).toBeUndefined();
      else expect(p.href).toMatch(/^https:\/\//);
    }
  });

  it("quotes each recommendation's excerpt from its full text", () => {
    for (const r of RECOMMENDATIONS) {
      for (const part of r.excerpt.split("…").map((s) => s.trim()).filter(Boolean)) {
        expect(r.text, r.name).toContain(part);
      }
    }
  });

  it("builds the mail link with the agreed subject", () => {
    expect(mailto()).toBe(`mailto:${CONTACT.email}?subject=Hello%20from%20shubham-aggarwal.tech`);
  });
});
