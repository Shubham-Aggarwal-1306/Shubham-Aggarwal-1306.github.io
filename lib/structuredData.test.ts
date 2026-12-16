import { describe, expect, it } from "vitest";
import { siteLd } from "./structuredData";
import { SITE_URL } from "./site";

type Node = Record<string, unknown>;
const graph = siteLd()["@graph"] as Node[];
const person = graph.find((n) => n["@type"] === "Person")!;
const site = graph.find((n) => n["@type"] === "WebSite")!;

describe("site structured data", () => {
  it("links every public profile from the Person record", () => {
    expect(person.sameAs).toEqual([
      "https://github.com/Shubham-Aggarwal-1306",
      "https://www.linkedin.com/in/shubhamaggarwaltech",
      "https://medium.com/@aggarwalshubham026",
      "https://x.com/shubham34887472",
      "https://leetcode.com/u/aggarwalshubham026",
      "https://www.codechef.com/users/s_h_u_b_ham",
    ]);
  });

  it("describes the site as a WebSite owned by the Person", () => {
    expect(person["@id"]).toBe(`${SITE_URL}/#person`);
    expect(site).toMatchObject({
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: "Shubham Aggarwal",
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#person` },
    });
  });

  it("keeps the Person facts the page already gave", () => {
    expect(person).toMatchObject({
      name: "Shubham Aggarwal",
      jobTitle: "AI Engineer",
      url: `${SITE_URL}/`,
      worksFor: { name: "Daffodil Unthinkable Software Corporation" },
    });
  });
});
