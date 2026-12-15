// The plain view: every fact on one quiet page, no scene and no motion. It
// is its own page at /plain ("Skip the walk"), and the home page shows it in
// place of the walk on a slow device or one without WebGL (fix 5).
import Link from "next/link";
import type { LowPowerReason } from "@/lib/lightSwitch";
import WalkButton from "./WalkButton";
import {
  CONTACT,
  EDUCATION,
  JOBS,
  LORE_OF_TOONS_PLAIN,
  PLAIN_STATS,
  PROFILE,
  PROJECTS,
  SKILLS,
  mailto,
  type Project,
} from "@/content";

/** The order the plain view lists projects in. */
const ORDER = ["days-of-poker", "lore-of-toons", "finvault", "x-ev", "the-washee", "ree-studio"];

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** "in a team of 4", "in a team of about 10, with 3 backend engineers I led" */
const inTeam = (team: string) => (/^team /i.test(team) ? `in a ${lower(team)}` : `in a team of ${lower(team)}`);

/** "Elixir, Go, Next.js, VerneMQ" → "Elixir, Go, Next.js and VerneMQ" */
const and = (list: string) => {
  const parts = list.split(", ");
  return parts.length < 2 ? list : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
};

export function plainLine(p: Project): string {
  if (p.slug === "lore-of-toons") return LORE_OF_TOONS_PLAIN;
  if (p.type !== "engineering") return p.line;
  const first = p.line.split(". ")[0].replace(/\.$/, "");
  return `${first}. ${p.role} ${inTeam(p.team)}, ${p.when}, on ${and(p.stack)}.`;
}

const ext = { target: "_blank", rel: "noopener" } as const;

/** auto: shown on the home page in place of the walk, for this reason. */
export default function PlainView({ auto }: { auto?: LowPowerReason }) {
  const projects = ORDER.map((slug) => PROJECTS.find((p) => p.slug === slug)).filter(
    (p): p is Project => !!p,
  );
  return (
    <div className="plain">
      <div className="shell">
        {auto === "slow" && (
          <div className="lightb" role="status">
            <span>Showing the light version on this device, so the page stays quick.</span>
            <WalkButton />
          </div>
        )}
        {auto === "nogl" && (
          <div className="lightb" role="status">
            <span>Showing the light version, since this browser can’t draw the city.</span>
          </div>
        )}
        {!auto && (
          <div className="sa-row" style={{ justifyContent: "space-between" }}>
            <Link className="sa-link sa-mono" href="/" style={{ fontSize: 14 }}>
              ← Back to the walk
            </Link>
            <span className="sa-label">plain view</span>
          </div>
        )}
        <div className="pl-sec">
          <h1 className="sa-h-xl">{PROFILE.name}</h1>
          <p className="lede" style={{ color: "#f2f5f3" }}>
            {PROFILE.lede}
          </p>
          <div className="sa-row" style={{ gap: 12 }}>
            <a className="sa-btn sa-btn-primary" href={mailto()}>
              Email me
            </a>
            {CONTACT.links.map((l) => (
              <a key={l.href} className="sa-btn sa-btn-secondary" href={l.href} {...ext}>
                {l.label}
              </a>
            ))}
            <span className="sa-small sa-muted">I reply within 3 hours.</span>
          </div>
        </div>
        <div className="grid4 pl-stats">
          {PLAIN_STATS.map((s) => (
            <div key={s.label} className="sa-col" style={{ gap: 2 }}>
              <span className="sa-figure">{s.value}</span>
              <span className="sa-small sa-muted">{s.label}</span>
            </div>
          ))}
        </div>
        <div className="two" style={{ alignItems: "start" }}>
          <div className="pl-sec">
            <h2 className="sa-label">projects</h2>
            <div className="pl-list">
              {projects.map((p) => (
                <div key={p.slug}>
                  <div className="sa-row" style={{ gap: 10 }}>
                    <b className="sa-mono pl-name">{p.name}</b>
                    <span className={p.status === "In progress" ? "sa-badge" : "sa-badge sa-badge-shipped"}>
                      {p.status}
                    </span>
                  </div>
                  <p className="sa-small sa-muted">{plainLine(p)}</p>
                  {p.href && (
                    <p className="pl-proof">
                      <a href={p.href} {...ext}>
                        {p.host} ↗
                      </a>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="pl-col">
            <div className="pl-block">
              <h2 className="sa-label">experience</h2>
              {JOBS.map((j) => (
                <div key={j.org} className="sa-row pl-job">
                  <span>
                    <b style={{ fontWeight: 600 }}>{j.org}</b> <span className="sa-muted">· {j.role}</span>
                  </span>
                  <span className="sa-label">{j.dates}</span>
                </div>
              ))}
            </div>
            <div className="pl-block">
              <h2 className="sa-label">skills</h2>
              <p className="sa-small sa-muted">{SKILLS.map((s) => s.items).join(" · ")}</p>
            </div>
            <div className="pl-block">
              <h2 className="sa-label">education</h2>
              <p className="sa-small sa-muted">
                {EDUCATION.degree}, {EDUCATION.school}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
