import { describe, expect, it } from "vitest";
import { ALL_PROJECTS, LORE_OF_TOONS_PLAIN } from "@/content";
import { plainLine } from "./PlainView";

const project = (slug: string) => {
  const p = ALL_PROJECTS.find((x) => x.slug === slug);
  if (!p) throw new Error(slug);
  return p;
};

describe("plainLine", () => {
  it("joins the line, role, team, dates and stack for client work", () => {
    expect(plainLine(project("finvault"))).toBe(
      "B2B platform digitalising financial documentation and approval workflows, with 20+ features across vendors, purchase orders, expenses and VAT returns. Frontend developer in a team of 4, Jan to Aug 2023, on FastAPI (Python), React.js, PostgreSQL and GCP.",
    );
  });

  it("reads a team that is not 'Team of n'", () => {
    expect(plainLine(project("days-of-poker"))).toContain(
      "Backend lead in a team of about 10, with 3 backend engineers I led, Dec 2024 to Sep 2026",
    );
  });

  it("uses the longer plain line for Lore of Toons and the plain line for design work", () => {
    expect(plainLine(project("lore-of-toons"))).toBe(LORE_OF_TOONS_PLAIN);
    expect(plainLine(project("ree-studio"))).toBe(project("ree-studio").line);
  });
});
