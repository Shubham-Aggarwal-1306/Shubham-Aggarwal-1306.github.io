// Shapes for every fact on the site. The facts themselves are in
// content/index.ts and match the approved canvas.

export type Link = { label: string; href: string; note?: string };

export type Figure = { value: string; label: string };

export type Impact = { value: string; label: string; where: string };

export type Job = {
  version: string;
  org: string;
  role: string;
  place: string;
  dates: string;
  current?: boolean;
  points: string[];
  proof?: Link[];
};

/** How a project was built and what it taught: the Production note. */
export type ProductionNote = {
  problem: string;
  decisions: string[];
  /** Left out where there is no real story to tell. */
  whatBroke?: string;
  number: Figure;
  mine: string;
};

type ProjectBase = {
  slug: string;
  name: string;
  kind: string;
  status: "Live" | "Shipped" | "In progress";
  /** Shown host name, or "Not live yet". */
  host: string;
  href?: string;
  line: string;
  built: string[];
  figures: Figure[];
  image?: { src: string; alt: string };
  note?: ProductionNote;
  proof: Link[];
  /** Kept in the facts but off every list and page until it has something to show. */
  hidden?: boolean;
};

/** Client and company work: role, dates, team and stack are required. */
export type EngineeringProject = ProjectBase & {
  type: "engineering";
  role: string;
  when: string;
  team: string;
  stack: string;
};

/** His own design and code projects, never shown as a company he runs. */
export type DesignAndCodeProject = ProjectBase & {
  type: "design-and-code";
  role: "Design and code";
  when?: string;
  stack?: string;
  ai?: string;
};

export type Project = EngineeringProject | DesignAndCodeProject;

export type Flag = { title: string; text: string };

export type Recommendation = {
  id: string;
  name: string;
  initials: string;
  date: string;
  relation: string;
  context: string;
  excerpt: string;
  text: string;
};

export type Post = { title: string; summary: string; where: string; href?: string };
