// What a project page shows, worked out from the project's facts: the
// numbered sections that apply, the role and stack rows, and the next project.
// Empty parts are left out and the numbers follow what shows (design rule, Dec 15 2026).
import { PROJECTS } from "./index";
import type { Project } from "./types";

export type DetailRow = { label: string; value: string };

export type ProjectPage = {
  project: Project;
  /** The name split so the cursor sits on its last word. */
  head: string;
  tail: string;
  noteNo: string | null;
  screenNo: string | null;
  detailsNo: string;
  details: DetailRow[];
  next: Project;
};

const pad = (n: number) => String(n).padStart(2, "0");

export function detailsOf(p: Project): DetailRow[] {
  if (p.type === "engineering")
    return [
      { label: "Role", value: p.role },
      { label: "When", value: p.when },
      { label: "Team", value: p.team },
      { label: "Stack", value: p.stack },
    ];
  const rows: DetailRow[] = [{ label: "Role", value: p.role }];
  if (p.when) rows.push({ label: "When", value: p.when });
  if (p.stack) rows.push({ label: "Stack", value: p.stack });
  if (p.ai) rows.push({ label: "AI", value: p.ai });
  rows.push({ label: "Status", value: p.status });
  return rows;
}

export function projectPage(slug: string, all: Project[] = PROJECTS): ProjectPage | null {
  const i = all.findIndex((p) => p.slug === slug);
  if (i < 0) return null;
  const p = all[i];
  const words = p.name.split(" ");
  const tail = words.pop() ?? p.name;
  let n = 1;
  const noteNo = p.note ? pad(++n) : null;
  const screenNo = p.image ? pad(++n) : null;
  const detailsNo = pad(++n);
  return {
    project: p,
    head: words.length ? `${words.join(" ")} ` : "",
    tail,
    noteNo,
    screenNo,
    detailsNo,
    details: detailsOf(p),
    next: all[(i + 1) % all.length],
  };
}

export const projectHref = (slug: string) => `/work/${slug}`;
