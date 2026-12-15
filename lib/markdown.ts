// Plain Markdown copies of the site for AI agents and crawlers (ticket 22):
// /llms.txt, /index.md and /work/<slug>.md. Every line comes from the content
// module, so the copies never drift from what the pages show. Only what the
// live site shows goes in: a post joins the writing list once its page is live.
import {
  CONTACT,
  EDUCATION,
  FLAGS,
  IMPACT,
  JOBS,
  LIVE_WRITING,
  PROFILE,
  PROJECTS,
  RECOMMENDATIONS,
  SKILLS,
  STATS,
  type Link,
  type Project,
} from "@/content";
import { detailsOf } from "@/content/projectPage";
import { RADIO_PAGE } from "@/content/radioPage";

const abs = (base: string, href: string) => (/^https?:|^mailto:/.test(href) ? href : `${base}${href}`);

const link = (base: string, l: Link) =>
  // Links into the home page (#recognition) point at its Markdown copy.
  `[${l.label}](${l.href.startsWith("#") ? `${base}/index.md` : abs(base, l.href)})${l.note ? `: ${l.note}` : ""}`;

const projectMd = (base: string, slug: string) => `${base}/work/${slug}.md`;

/** A post on this site links to its own Markdown copy; one elsewhere links out. */
const postMd = (base: string, href: string) => (href.startsWith("/") ? `${base}${href}.md` : href);

const join = (blocks: (string | false | undefined)[]) =>
  blocks.filter((b): b is string => !!b).join("\n\n") + "\n";

const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");

const contact = (base: string) =>
  join([
    "## Get in touch",
    CONTACT.reply,
    list([`Email: ${CONTACT.email}`, ...CONTACT.links.map((l) => link(base, l))]),
  ]).trimEnd();

export function homeMarkdown(base: string): string {
  return join([
    `# ${PROFILE.name}, ${PROFILE.tagline}`,
    `> ${PROFILE.lede}`,
    list([`Now: ${PROFILE.now}`, `Where: ${PROFILE.where}`, `Site: ${base}/`]),
    "## About",
    PROFILE.about,
    list(STATS.map((s) => `${s.value}: ${s.label}`)),
    "## Impact",
    list(IMPACT.map((g) => `${g.value} ${g.label} (${g.where})`)),
    "## Experience",
    JOBS.map((j) =>
      join([
        `### ${j.role}, ${j.org}`,
        `${j.dates} · ${j.place}`,
        list(j.points),
        j.proof?.length ? `Proof: ${j.proof.map((p) => link(base, p)).join(" · ")}` : undefined,
      ]).trimEnd(),
    ).join("\n\n"),
    "## Projects",
    list(PROJECTS.map((p) => `[${p.name}](${projectMd(base, p.slug)}): ${p.kind}. ${p.line}`)),
    LIVE_WRITING.length > 0 && "## Writing",
    LIVE_WRITING.length > 0 && list(LIVE_WRITING.map((w) => `[${w.title}](${postMd(base, w.href!)}) (${w.where}): ${w.summary}`)),
    "## Recognition",
    list(FLAGS.map((f) => `**${f.title}**: ${f.text}`)),
    "### Recommendations on LinkedIn",
    RECOMMENDATIONS.map((r) =>
      join([`**${r.name}**, ${r.date}. ${r.relation}; ${r.context}.`, `> ${r.text}`]).trimEnd(),
    ).join("\n\n"),
    "## Skills",
    list(SKILLS.map((s) => `${s.group}: ${s.items}`)),
    "## Education",
    `${EDUCATION.degree}, ${EDUCATION.school}`,
    contact(base),
  ]);
}

export function projectMarkdown(base: string, p: Project): string {
  const n = p.note;
  return join([
    `# ${p.name}`,
    `> ${p.line}`,
    list([
      `Kind: ${p.kind}`,
      `Status: ${p.status}`,
      p.href ? `Live at: [${p.host}](${p.href})` : `Live at: ${p.host}`,
      `Page: ${base}/work/${p.slug}`,
    ]),
    "## What was built",
    list(p.built),
    p.figures.length > 0 && "## In numbers",
    p.figures.length > 0 && list(p.figures.map((f) => `${f.value}: ${f.label}`)),
    n && "## Production note",
    n && `**Problem:** ${n.problem}`,
    n && n.decisions.length > 0 && `**Decisions:**\n\n${list(n.decisions)}`,
    n?.whatBroke && `**What broke:** ${n.whatBroke}`,
    n && `**The number:** ${n.number.value} ${n.number.label}`,
    n && `**My part:** ${n.mine}`,
    "## Details",
    list(detailsOf(p).map((d) => `${d.label}: ${d.value}`)),
    p.proof.length > 0 && "## Proof",
    p.proof.length > 0 && list(p.proof.map((l) => link(base, l))),
    `Back to the [home page](${base}/index.md) of ${PROFILE.name}.`,
  ]);
}

export function llmsTxt(base: string): string {
  return join([
    `# ${PROFILE.name}`,
    `> ${PROFILE.tagline} in ${PROFILE.where.split(" · ")[0]}. ${PROFILE.lede}`,
    "The site is an animated walk through a city in a storm. Every fact on it is also here as plain Markdown, so you can read it without running scripts.",
    "## Pages",
    list([
      `[Home](${base}/index.md): about, impact, experience, projects, recognition, skills, education and contact`,
      ...PROJECTS.map((p) => `[${p.name}](${projectMd(base, p.slug)}): ${p.line}`),
      `[${RADIO_PAGE.title}](${base}${RADIO_PAGE.path}.md): how the AI radio on the site answers, what it costs and what it keeps`,
    ]),
    "## Contact",
    list([`Email: ${CONTACT.email}`, ...CONTACT.links.map((l) => link(base, l))]),
  ]);
}

/** "How the radio works" as Markdown. */
export function radioMarkdown(base: string): string {
  const P = RADIO_PAGE;
  return join([
    `# ${P.title}`,
    `> ${P.lede}`,
    "## What happens when you ask",
    P.flow.map((f, i) => `${i + 1}. **${f.name}**: ${f.text}${"out" in f ? ` (${f.out})` : ""}`).join("\n"),
    P.fallback,
    "## The pieces",
    list(P.pieces.map((p) => `${p.dt}: ${p.dd}`)),
    "## What it won’t do",
    P.refusal,
    `> ${P.setLine}`,
    "## What it costs",
    list(P.cost.map((c) => `${c.n} ${c.text}`)),
    "## Privacy",
    P.privacy,
    `Ask it on the [home page](${base}/#console), or read the [home page](${base}/index.md) of ${PROFILE.name}.`,
  ]);
}

/** The Markdown copy for a site path, or null when there is none. */
export function markdownFor(base: string, path: string): string | null {
  if (path === "/" || path === "/index" || path === "/plain") return homeMarkdown(base);
  if (path === RADIO_PAGE.path) return radioMarkdown(base);
  const m = /^\/work\/([a-z0-9-]+)$/.exec(path);
  const p = m && PROJECTS.find((x) => x.slug === m[1]);
  return p ? projectMarkdown(base, p) : null;
}
