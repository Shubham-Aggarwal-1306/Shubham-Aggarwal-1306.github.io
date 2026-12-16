import { describe, expect, it } from "vitest";
import { ALL_PROJECTS, CONTACT, FLAGS, JOBS, LIVE_WRITING, PROJECTS, RECOMMENDATIONS } from "@/content";
import { homeMarkdown, llmsTxt, markdownFor, projectMarkdown, radioMarkdown } from "./markdown";
import { RADIO_PAGE } from "@/content/radioPage";

const BASE = "https://example.test";
const project = (slug: string) => {
  const p = ALL_PROJECTS.find((x) => x.slug === slug);
  if (!p) throw new Error(slug);
  return p;
};

describe("llmsTxt", () => {
  const txt = llmsTxt(BASE);

  it("opens with the name and a one-line summary, as llms.txt asks", () => {
    expect(txt.startsWith("# Shubham Aggarwal\n\n> AI Engineer in Delhi, India.")).toBe(true);
  });

  it("links the home copy and a Markdown copy of every project", () => {
    expect(txt).toContain(`[Home](${BASE}/index.md)`);
    for (const p of PROJECTS) expect(txt).toContain(`[${p.name}](${BASE}/work/${p.slug}.md)`);
    expect(txt).not.toContain("lore-of-toons");
  });

  it("gives the email and the profile links", () => {
    expect(txt).toContain(`Email: ${CONTACT.email}`);
    expect(txt).toContain("[LinkedIn](https://www.linkedin.com/in/shubhamaggarwaltech)");
    expect(txt).toContain(`[Résumé](${BASE}/Shubham_Aggarwal_Resume.pdf)`);
  });
});

describe("homeMarkdown", () => {
  const md = homeMarkdown(BASE);

  it("follows the home page's sections in order", () => {
    const order = ["## About", "## Impact", "## Experience", "## Projects", "## Writing", "## Recognition", "## Skills", "## Education", "## Get in touch"];
    const at = order.map((h) => md.indexOf(h));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("carries every job, project and flag from the content module", () => {
    for (const j of JOBS) expect(md).toContain(`### ${j.role}, ${j.org}`);
    for (const p of PROJECTS) expect(md).toContain(`[${p.name}](${BASE}/work/${p.slug}.md)`);
    for (const f of FLAGS) expect(md).toContain(f.text);
  });

  it("points in-page links at the home copy, not a bare anchor", () => {
    expect(md).not.toMatch(/\]\(#/);
    expect(md).toContain(`[LinkedIn recommendation under Recognition](${BASE}/index.md)`);
  });

  it("shows REE Studio and Lore of Toons as design and code, never a company he runs", () => {
    expect(md).not.toMatch(/founder|owner of|my company/i);
    expect(md).toContain("REE Studio](");
  });

  it("quotes each recommendation in full, word for word", () => {
    for (const r of RECOMMENDATIONS) {
      expect(md).toContain(`**${r.name}**, ${r.date}.`);
      expect(md).toContain(`> ${r.text}`);
    }
  });

  it("lists only writing with a live page", () => {
    for (const w of LIVE_WRITING) {
      const to = w.href!.startsWith("/") ? `${BASE}${w.href}.md` : w.href;
      expect(md).toContain(`[${w.title}](${to})`);
    }
  });
});

describe("radioMarkdown", () => {
  const md = radioMarkdown(BASE);
  it("has the page's sections, the set line and the privacy line", () => {
    expect(md.startsWith("# How the radio works\n\n> The radio in the hut")).toBe(true);
    for (const h of ["What happens when you ask", "The pieces", "What it won’t do", "What it costs", "Privacy"]) {
      expect(md).toContain(`## ${h}`);
    }
    expect(md).toContain(`> ${RADIO_PAGE.setLine}`);
    expect(md).toContain(RADIO_PAGE.privacy);
  });
  it("is served for the page's path and listed in llms.txt", () => {
    expect(markdownFor(BASE, "/how-the-radio-works")).toBe(md);
    expect(llmsTxt(BASE)).toContain(`(${BASE}/how-the-radio-works.md)`);
  });
  it("claims no workspace spend cap and shows no placeholder numbers", () => {
    expect(md).not.toMatch(/\$5|workspace|\[x/);
  });
});

describe("projectMarkdown", () => {
  it("gives a project's note, details and proof", () => {
    const md = projectMarkdown(BASE, project("x-ev"));
    expect(md.startsWith("# X-EV\n\n> Charge-point management platform")).toBe(true);
    expect(md).toContain("**What broke:** Webhook connections");
    expect(md).toContain("- Team: Team of 6");
    expect(md).toContain("[x-ev.io](https://www.x-ev.io): The live platform");
    expect(md).toContain(`Page: ${BASE}/work/x-ev`);
  });

  it("leaves out empty parts", () => {
    const md = projectMarkdown(BASE, project("lore-of-toons"));
    expect(md).not.toContain("## In numbers");
    expect(md).not.toContain("## Production note");
    expect(md).not.toContain("## Proof");
    expect(md).toContain("Live at: Not live yet");
  });

  it("drops a note's empty decisions and missing 'what broke'", () => {
    const md = projectMarkdown(BASE, project("the-washee"));
    expect(md).toContain("## Production note");
    expect(md).not.toContain("**Decisions:**");
    expect(md).not.toContain("**What broke:**");
  });
});

describe("markdownFor", () => {
  it("maps site paths to their copies", () => {
    expect(markdownFor(BASE, "/")).toBe(homeMarkdown(BASE));
    expect(markdownFor(BASE, "/plain")).toBe(homeMarkdown(BASE));
    expect(markdownFor(BASE, "/work/finvault")).toBe(projectMarkdown(BASE, project("finvault")));
    expect(markdownFor(BASE, "/work/nope")).toBeNull();
    expect(markdownFor(BASE, "/api/radio")).toBeNull();
  });
});
