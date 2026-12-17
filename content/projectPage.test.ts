import { describe, expect, it } from "vitest";
import { ALL_PROJECTS, PROJECTS } from "./index";
import { projectHref, projectPage } from "./projectPage";

describe("projectPage", () => {
  it("has a page for every project, each leading to the next and the last back to the first", () => {
    const seen = PROJECTS.map((p) => projectPage(p.slug)?.next.slug);
    expect(seen).toEqual([...PROJECTS.slice(1).map((p) => p.slug), PROJECTS[0].slug]);
  });

  it("numbers only the sections that show", () => {
    const dop = projectPage("days-of-poker")!;
    expect([dop.noteNo, dop.screenNo, dop.detailsNo]).toEqual(["02", "03", "04"]);
    const lot = projectPage("lore-of-toons", ALL_PROJECTS)!;
    expect([lot.noteNo, lot.screenNo, lot.detailsNo]).toEqual([null, null, "02"]);
  });

  it("puts the cursor on the last word of the name", () => {
    expect(projectPage("days-of-poker")).toMatchObject({ head: "Days of ", tail: "Poker" });
    expect(projectPage("finvault")).toMatchObject({ head: "", tail: "Finvault" });
  });

  it("gives client work its role, dates, team and stack", () => {
    expect(projectPage("x-ev")!.details.map((d) => d.label)).toEqual(["Role", "When", "Team", "Stack"]);
  });

  it("shows Lore of Toons as in progress with no dates, screenshot or link", () => {
    const lot = projectPage("lore-of-toons", ALL_PROJECTS)!;
    expect(lot.details.map((d) => d.label)).toEqual(["Role", "AI", "Status"]);
    expect(lot.details.at(-1)!.value).toBe("In progress");
    expect(lot.project.image).toBeUndefined();
    expect(lot.project.href).toBeUndefined();
  });

  it("never calls a design and code project a company of his", () => {
    for (const slug of ["ree-studio", "lore-of-toons"]) {
      const text = JSON.stringify(projectPage(slug, ALL_PROJECTS));
      expect(text).not.toMatch(/founder|owner|my company|my studio/i);
    }
  });

  it("is null for a page that is not there, or a project kept hidden", () => {
    expect(projectPage("tenderscope")).toBeNull();
    expect(projectPage("lore-of-toons")).toBeNull();
  });

  it("links under /work", () => {
    expect(projectHref("x-ev")).toBe("/work/x-ev");
  });
});
