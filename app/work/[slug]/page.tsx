// A page for each project: a walk around its own 3D art piece (his words
// Dec 15 2026: "The idea of one page for each project was right but I want
// you to use threejs art there too"). Every word is server HTML, built from
// the content module, so search engines and AI crawlers read it in full.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "@/components/page/PageShell";
import SiteNav from "@/components/SiteNav";
import { PAGE_SOUND } from "@/lib/sound";
import { CONTACT, PROFILE, PROJECTS } from "@/content";
import { projectHref, projectPage } from "@/content/projectPage";
import { isArtKey } from "@/components/world/art";
import { PERSON, SITE_URL } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const pg = projectPage((await params).slug);
  if (!pg) return {};
  const p = pg.project;
  const title = `${p.name}: ${p.type === "engineering" ? p.role : "design and code"} — ${PERSON.name}`;
  const url = projectHref(p.slug);
  const image = p.image
    ? { url: p.image.src, alt: p.image.alt }
    : { url: "/og.png", width: 1200, height: 630, alt: `${PERSON.name}, ${PERSON.title}` };
  return {
    title,
    description: p.line,
    alternates: { canonical: url, types: { "text/markdown": `${url}.md` } },
    openGraph: {
      type: "article",
      title,
      description: p.line,
      url,
      siteName: PERSON.name,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description: p.line, images: [image] },
  };
}

const ext = { target: "_blank", rel: "noopener" } as const;

// Before any script loads, hold the page still under the storm, and open it
// anyway after 6 seconds if the scripts never arrive.
/** The WebP copy of a preview JPEG, made beside it in public/previews. */
const webp = (src: string, size = "") => src.replace(/\.jpg$/, `${size}.webp`);

const HOLD = `(function(){if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;var h=document.documentElement;h.classList.add("sa-lock");setTimeout(function(){h.classList.remove("sa-lock");var s=document.querySelector(".site.is-storm");if(s)s.classList.remove("is-storm")},6000)})();`;
const NO_SCRIPT = ".is-live.is-storm .nav,.is-live.is-storm .home{opacity:1!important;pointer-events:auto!important}.skipi{display:none}";

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const pg = projectPage(slug);
  if (!pg || !isArtKey(slug)) notFound();
  const p = pg.project;
  const n = p.note;

  const ld = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: p.name,
    description: p.line,
    url: `${SITE_URL}${projectHref(p.slug)}`,
    creator: { "@type": "Person", name: PERSON.name, url: `${SITE_URL}/` },
    ...(p.image ? { image: `${SITE_URL}${p.image.src}` } : {}),
    ...(p.href ? { sameAs: p.href } : {}),
  };

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: HOLD }} />
      <noscript>
        <style>{NO_SCRIPT}</style>
      </noscript>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageShell art={slug} nav={<SiteNav base="/" sound={PAGE_SOUND[slug]} />}>
        <header className="ch pg-hero" data-shot="0">
          <div className="shell">
            <div className="col wide">
              <p className="crumb">
                <Link href="/#work">~/work</Link>
                <span>/</span>
                <b>{p.slug}</b>
              </p>
              <h1 className="h-hero">
                <span className="ln">
                  {pg.head}
                  <span className="nw">
                    {pg.tail}
                    <span className="sa-cursor is-live" />
                  </span>
                </span>
              </h1>
              <p className="lede" style={{ color: "#f2f5f3" }}>
                {p.line}
              </p>
              <div className="facts">
                <span className="on">{p.kind}</span>
                <span>{p.status}</span>
                <span>{p.host}</span>
              </div>
              <div className="acts">
                {p.href && (
                  <a className="sa-btn sa-btn-primary" href={p.href} {...ext}>
                    Visit {p.host} ↗
                  </a>
                )}
                <Link className="sa-btn sa-btn-secondary" href="/#work">
                  All projects
                </Link>
              </div>
            </div>
          </div>
          <div className="meta">
            <div className="shell">
              <span>Scroll to walk around the piece ↓</span>
            </div>
          </div>
        </header>

        <section id="built" className="ch pg-ch" data-shot="1">
          <div className="shell">
            <div className="col">
              <p className="k rv">
                <b>01</b>~/built
              </p>
              <h2 className="h-ch rv">What I built</h2>
              <ol className="steps rv">
                {p.built.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {n && (
          <section className="ch pg-ch" data-shot="1" data-dim="0.6">
            <div className="shell">
              <div className="col wide">
                <p className="k rv">
                  <b>{pg.noteNo}</b>~/notes
                </p>
                <h2 className="h-ch rv">Production note</h2>
                <dl className="note rv">
                  <div>
                    <dt>The problem</dt>
                    <dd>{n.problem}</dd>
                  </div>
                  {n.decisions.length > 0 && (
                    <div>
                      <dt>Decisions and trade-offs</dt>
                      <dd>
                        <ul>
                          {n.decisions.map((d) => (
                            <li key={d}>{d}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  )}
                  {n.whatBroke && (
                    <div>
                      <dt>What broke, and the fix</dt>
                      <dd>{n.whatBroke}</dd>
                    </div>
                  )}
                  <div>
                    <dt>One number</dt>
                    <dd>
                      <b className="big">{n.number.value}</b>
                      <span>{n.number.label}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>My part, and the team’s</dt>
                    <dd>{n.mine}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>
        )}

        {p.image && (
          <section className="ch pg-ch pg-screen" data-shot="2" data-dim="0.72">
            <div className="shell">
              <div className="col full">
                <p className="k rv">
                  <b>{pg.screenNo}</b>~/screen
                </p>
                <h2 className="h-ch rv">On screen</h2>
                <figure className="shot rv">
                  <div className="sa-frame-bar">
                    <span>{p.host}</span>
                    <span>{p.status}</span>
                  </div>
                  {/* WebP beside each JPEG (public/previews), a small one for phones */}
                  <picture>
                    <source
                      type="image/webp"
                      srcSet={`${webp(p.image.src, "-720")} 720w, ${webp(p.image.src)} 1400w`}
                      sizes="(max-width: 760px) 100vw, 1168px"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image.src} alt={p.image.alt} loading="lazy" decoding="async" />
                  </picture>
                </figure>
              </div>
            </div>
          </section>
        )}

        <section className="ch pg-ch" data-shot="3">
          <div className="shell">
            <div className="col">
              <p className="k rv">
                <b>{pg.detailsNo}</b>~/details
              </p>
              <h2 className="h-ch rv">Role and stack</h2>
              {p.figures.length > 0 && (
                <div className="figs pg-figs rv">
                  {p.figures.map((f) => (
                    <div key={f.label} className="fig">
                      <b>{f.value}</b>
                      <span>{f.label}</span>
                    </div>
                  ))}
                </div>
              )}
              <dl className="details rv">
                {pg.details.map((d) => (
                  <div key={d.label}>
                    <dt>{d.label}</dt>
                    <dd>{d.value}</dd>
                  </div>
                ))}
              </dl>
              {p.proof.length > 0 && (
                <>
                  <p className="proof-h rv">~/proof · outside this site</p>
                  <ul className="proof rv">
                    {p.proof.map((o) => (
                      <li key={o.href}>
                        <a href={o.href} {...ext}>
                          {o.label} ↗
                        </a>
                        {o.note && <small>{o.note}</small>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </section>

        <section className="ch pg-end" data-shot="0" data-dim="0.5">
          <div className="shell" style={{ width: "100%" }}>
            <Link className="next" href={projectHref(pg.next.slug)}>
              <div>
                <small>Next project</small>
                <b>{pg.next.name}</b>
              </div>
              <span className="arr">→</span>
            </Link>
            <div className="pg-foot">
              <span>© 2026 {PROFILE.name}</span>
              <span>{CONTACT.credit}</span>
              <Link className="sa-link" href="/">
                Back to the rooftop ↑
              </Link>
            </div>
          </div>
        </section>
      </PageShell>
    </>
  );
}
