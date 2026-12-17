// The home page. Every word is server HTML, so search engines, AI crawlers
// and screen readers read the whole page from the first byte; HomeShell adds
// the storm, the city and the walk down on top (fix 6, his pick Dec 15 2026).
import Link from "next/link";
import Radio from "@/components/home/Radio";
import HomeShell from "@/components/home/HomeShell";
import SiteNav from "@/components/SiteNav";
import PlainView from "@/components/home/PlainView";
import Recommendations from "@/components/home/Recommendations";
import type { JumpItem } from "@/components/home/JumpTo";
import {
  CONTACT,
  EDUCATION,
  FLAGS,
  IMPACT,
  INDUSTRIES,
  JOBS,
  LIVE_WRITING,
  PROFILE,
  PROJECTS,
  homePoints,
  SKILLS,
  STATS,
  mailto,
} from "@/content";
import { projectHref } from "@/content/projectPage";

const ext = { target: "_blank", rel: "noopener" } as const;
const resume = CONTACT.links[0];

const JUMP: JumpItem[] = [
  { t: "About", k: "section", href: "#about" },
  { t: "Impact", k: "section", href: "#impact" },
  { t: "Experience", k: "section", href: "#experience" },
  { t: "Projects", k: "section", href: "#work" },
  { t: "Writing", k: "section", href: "#writing" },
  { t: "Recognition", k: "section", href: "#recognition" },
  { t: "Ask the radio", k: "section", href: "#console" },
  { t: "Skills", k: "section", href: "#skills" },
  { t: "Get in touch", k: "section", href: "#contact" },
  { t: "How the radio works", k: "page", href: "/how-the-radio-works" },
  { t: "Plain view", k: "page", href: "/plain" },
];

// Before any script loads, hold the page still under the storm, and open it
// anyway after 6 seconds if the scripts never arrive. Without scripts at all,
// the words show straight away.
const HOLD = `(function(){if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;var h=document.documentElement;h.classList.add("sa-lock");setTimeout(function(){h.classList.remove("sa-lock");var s=document.querySelector(".site.is-storm");if(s)s.classList.remove("is-storm")},6000)})();`;
const NO_SCRIPT = ".is-live.is-storm .nav,.is-live.is-storm .home{opacity:1!important;pointer-events:auto!important}.skipi{display:none}.typed .tc,.typed .cw{opacity:1!important;animation:none!important}";

/** "02" and "~/impact" above a section's heading. */
function Kicker({ n, path }: { n?: string; path: string }) {
  return (
    <p className="k">
      {n && <b>{n}</b>}
      {path}
    </p>
  );
}

/**
 * The name, typed in after the storm (his words Dec 15 2026: "we can also animate shubham aggarwal getting typed in").
 * Each letter is its own span, so the heading still reads as the plain name to search engines and screen readers.
 */
function Typed({ text, from }: { text: string; from: number }) {
  return (
    <>
      {Array.from(text).map((c, i) => (
        <span key={i} className="tc" style={{ "--i": from + i } as React.CSSProperties}>
          {c}
        </span>
      ))}
    </>
  );
}

export default function Home() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: HOLD }} />
      <noscript>
        <style>{NO_SCRIPT}</style>
      </noscript>
    <HomeShell nav={<SiteNav base="" jump />} plain={{ slow: <PlainView auto="slow" />, nogl: <PlainView auto="nogl" /> }} jump={JUMP}>
      <header id="top" className="ch hero" data-ch="0">
        <div className="shell">
          <div className="col">
            <h1 className="h-hero typed">
              <span className="ln">
                <Typed text="Shubham" from={0} />
              </span>{" "}
              <span className="ln">
                <Typed text="Aggarwal" from={7} />
                <span className="cw" aria-hidden="true">
                  <span className="sa-cursor is-live" />
                </span>
              </span>
            </h1>
            <p className="lede" style={{ color: "#f2f5f3" }}>
              {PROFILE.lede}
            </p>
            <div className="acts">
              <a className="sa-btn sa-btn-primary" href={resume.href} {...ext}>
                {resume.label}
              </a>
              <a className="sa-btn sa-btn-secondary" href={mailto()}>
                Email me
              </a>
              <a className="sa-btn sa-btn-secondary" href={CONTACT.links[2].href} {...ext}>
                GitHub
              </a>
              <Link className="sa-link skip" href="/plain">
                Skip the walk →
              </Link>
            </div>
          </div>
        </div>
        <div className="meta">
          <div className="shell">
            <span className="on">
              <span className="dot" />
              Now: {PROFILE.now}
            </span>
            <span>{PROFILE.where}</span>
            <span>Scroll to walk down to the sea ↓</span>
          </div>
        </div>
      </header>

      <section id="about" className="ch" data-ch="1">
        <div className="shell">
          <div className="col rv">
            <Kicker n="01" path="~/about" />
            <h2 className="h-ch">About</h2>
            <p className="lede">{PROFILE.about}</p>
            <div className="tags">
              {INDUSTRIES.map((i) => (
                <span key={i}>{i}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="impact" className="ch" data-ch="2">
        <div className="shell">
          <div className="col full">
            <Kicker n="02" path="~/impact" />
            <h2 className="h-ch">Impact</h2>
            <div className="figs rv">
              {STATS.map((s) => (
                <div key={s.label} className="fig">
                  <b>{s.value}</b>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
            <div className="gates rv">
              {IMPACT.map((g) => (
                <div key={g.where} className="gate">
                  <b>{g.value}</b>
                  <p>{g.label}</p>
                  <small>{g.where}</small>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="experience" className="ch" data-ch="3">
        <div className="shell">
          <div className="col wide">
            <Kicker n="03" path="~/changelog" />
            <h2 className="h-ch">Experience</h2>
            <div className="rows rp">
              {JOBS.map((j) => (
                <div key={j.org} className="row rv">
                  <span className={j.current ? "v now" : "v"}>v{j.version}</span>
                  <div>
                    <h3>{j.org}</h3>
                    <p className="r">
                      {j.role} · {j.place}
                    </p>
                    <ul>
                      {homePoints(j).map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                    {j.proof && j.proof.length > 0 && (
                      <ul className="jproof" aria-label={`Proof for ${j.org}, outside this site`}>
                        {j.proof.map((o) =>
                          o.href.startsWith("#") ? (
                            <li key={o.href}>
                              <a href={o.href}>{o.label} ↓</a>
                            </li>
                          ) : (
                            <li key={o.href}>
                              <a href={o.href} {...ext}>
                                {o.label} ↗
                              </a>
                            </li>
                          ),
                        )}
                      </ul>
                    )}
                  </div>
                  <span className="d">{j.dates}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="work" className="ch" data-ch="4">
        <div className="shell">
          <div className="col wide">
            <Kicker n="04" path="~/harbour" />
            <h2 className="h-ch">Projects</h2>
            <div className="rows rp">
              {PROJECTS.map((p, i) => {
                // each row opens the project's own page (his words Dec 15 2026: "The idea of one page for each project was right")
                return (
                  <Link key={p.slug} className="prow rv" href={projectHref(p.slug)}>
                    <span className="pi">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <span className="pn">{p.name} →</span>
                      <p className="pl">{p.line}</p>
                      {p.type === "design-and-code" && p.ai && (
                        <p className="pai">Retrieval over webnovel facts · Q&amp;A bot that caches common questions</p>
                      )}
                    </div>
                    <div className="pm">
                      <span>{p.kind}</span>
                      <span className={p.status === "In progress" ? "st is-wip" : "st"}>{p.status}</span>
                      <span>{p.host}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
            {LIVE_WRITING.length > 0 && (
              <div id="writing" className="writing">
                <p className="k">~/writing</p>
                <h3 className="h-sub">Writing</h3>
                <div className="rows rp">
                  {LIVE_WRITING.map((w) => (
                    <a key={w.title} className="wrow rv" href={w.href} {...(w.href?.startsWith("/") ? {} : ext)}>
                      <span className="w-t">{w.title}</span>
                      <span className="w-tag">{w.where}</span>
                      <p className="w-d">{w.summary}</p>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="recognition" className="ch" data-ch="5">
        <div className="shell">
          <div className="col wide">
            <Kicker n="05" path="~/flags" />
            <h2 className="h-ch">Recognition</h2>
            <div className="awards rp">
              {FLAGS.map((f) => (
                <div key={f.title} className="aw rv">
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </div>
              ))}
            </div>
            <Recommendations />
          </div>
        </div>
      </section>

      <section id="console" className="console" data-ch="6" data-console="">
        <div className="con-track">
          <div className="con-stage">
            <div className="shell con">
              <div className="intro">
                <Kicker n="06" path="~/radio-hut" />
                <h2 className="h-ch">Ask the console</h2>
                <p className="lede">
                  The camera moves in on the hut’s radio. Press a preset or type a question, or keep scrolling.
                </p>
                <Link className="sa-link howr" href="/how-the-radio-works">
                  How the radio works →
                </Link>
                <p className="radio-note">
                  Answers are written by Claude from this page. Questions are kept only in the answer log, never with who
                  asked.
                </p>
              </div>
              <div className="term-wrap">
                <Radio />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="skills" className="ch" data-ch="7">
        <div className="shell">
          <div className="col full">
            <Kicker n="07" path="~/stones" />
            <h2 className="h-ch">Skills</h2>
            <dl className="skills rp rv">
              {SKILLS.map((s) => (
                <div key={s.group}>
                  <dt>{s.group}</dt>
                  <dd>{s.items}</dd>
                </div>
              ))}
            </dl>
            <div className="edu rp rv">
              <p className="k" style={{ marginBottom: 12 }}>
                ~/education
              </p>
              <h3>{EDUCATION.degree}</h3>
              <p>{EDUCATION.school}</p>
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="ch" data-ch="8">
        <div className="shell">
          <div className="col rv">
            <Kicker n="08" path="~/pier" />
            <h2 className="h-ch">Get in touch</h2>
            <p className="lede">{CONTACT.reply}</p>
            <div className="acts">
              <a className="sa-btn sa-btn-primary" href={mailto()}>
                Email me
              </a>
              {CONTACT.links.map((l) => (
                <a key={l.href} className="sa-btn sa-btn-secondary" href={l.href} {...ext}>
                  {l.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="ch foot" data-ch="9">
        <div className="shell" style={{ width: "100%" }}>
          <div className="end rv">
            <Kicker n="09" path="~/open-sea" />
            <p className="end-line">{CONTACT.signOff}</p>
            <p className="end-sub">{CONTACT.reply}</p>
            <div className="acts" style={{ marginTop: 28 }}>
              <a className="sa-btn sa-btn-primary" href={mailto()}>
                Email me
              </a>
            </div>
            <div className="end-cols">
              <div>
                <p className="end-h">Now</p>
                <ul>
                  <li>{PROFILE.now}</li>
                  <li>{PROFILE.where}</li>
                </ul>
              </div>
              <div>
                <p className="end-h">Work</p>
                <ul>
                  {PROJECTS.map((p) => (
                    <li key={p.slug}>
                      <Link className="end-a" href={projectHref(p.slug)}>
                        {p.name}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link className="end-a" href="/how-the-radio-works">
                      How the radio works
                    </Link>
                  </li>
                  {LIVE_WRITING.length > 0 && (
                    <li>
                      <a className="end-a" href="#writing">
                        Writing
                      </a>
                    </li>
                  )}
                </ul>
              </div>
              <div>
                <p className="end-h">Elsewhere</p>
                <ul>
                  {CONTACT.links.map((l) => (
                    <li key={l.href}>
                      <a className="end-a" href={l.href} {...ext}>
                        {l.label}
                      </a>
                    </li>
                  ))}
                  <li>
                    <a className="end-a" href="#top">
                      Back to the rooftop ↑
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="foot-row">
            <span>{CONTACT.footer}</span>
            <span>{CONTACT.credit}</span>
            <Link className="sa-link" href="/plain">
              Plain view
            </Link>
            <a className="sa-link" href="/llms.txt">
              For AI agents: /llms.txt
            </a>
            <a className="sa-link" href="#top">
              Back to the rooftop ↑
            </a>
          </div>
        </div>
      </footer>
    </HomeShell>
    </>
  );
}
