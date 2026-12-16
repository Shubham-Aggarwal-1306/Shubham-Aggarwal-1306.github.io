// "How the radio works": what happens when someone asks the radio in the hut,
// what it runs on, what it refuses, what it costs and what it keeps. A quiet
// static page, like the plain view; every word comes from content/radioPage.ts.
import type { Metadata } from "next";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import { RADIO_PAGE as P } from "@/content/radioPage";
import { PERSON, SITE_URL } from "@/lib/site";

const TITLE = `${P.title} — ${PERSON.name}`;

export const metadata: Metadata = {
  title: TITLE,
  description: P.lede,
  alternates: { canonical: P.path, types: { "text/markdown": `${P.path}.md` } },
  openGraph: {
    type: "article",
    siteName: PERSON.name,
    title: TITLE,
    description: P.lede,
    url: P.path,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: TITLE }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: P.lede, images: ["/og.png"] },
};

function Kicker({ n, path }: { n: string; path: string }) {
  return (
    <p className="k">
      <b>{n}</b>
      {path}
    </p>
  );
}

export default function RadioWorks() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: P.title,
    description: P.lede,
    url: `${SITE_URL}${P.path}`,
    author: { "@type": "Person", name: PERSON.name, url: `${SITE_URL}/` },
  };
  return (
    <div className="site is-live">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteNav base="/" />
      <main className="rw" data-radio-works="">
        <div className="shell">
          <p className="k">
            <b>~/logbook</b>writing
          </p>
          <h1 className="rw-h">{P.title}</h1>
          <p className="lede rw-lede">{P.lede}</p>
          <p className="rw-meta">{P.read}</p>

          <section className="rw-sec" aria-labelledby="rw-path">
            <Kicker n="01" path="~/path" />
            <h2 id="rw-path">What happens when you ask</h2>
            <ol className="rw-flow">
              {P.flow.map((f) => (
                <li key={f.step}>
                  <small>{f.step}</small>
                  <b>{f.name}</b>
                  <span>{f.text}</span>
                  {"out" in f && <em className={"off" in f ? "off" : undefined}>{f.out}</em>}
                </li>
              ))}
            </ol>
            <p className="rw-p">{P.fallback}</p>
          </section>

          <section className="rw-sec" aria-labelledby="rw-setup">
            <Kicker n="02" path="~/setup" />
            <h2 id="rw-setup">The pieces</h2>
            <dl className="rw-facts">
              {P.pieces.map((p) => (
                <div key={p.dt}>
                  <dt>{p.dt}</dt>
                  <dd>{p.dd}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rw-sec" aria-labelledby="rw-refusals">
            <Kicker n="03" path="~/refusals" />
            <h2 id="rw-refusals">What it won’t do</h2>
            <p className="rw-p">{P.refusal}</p>
            <blockquote className="rw-quote">{P.setLine}</blockquote>
          </section>

          <section className="rw-sec" aria-labelledby="rw-cost">
            <Kicker n="04" path="~/cost" />
            <h2 id="rw-cost">What it costs</h2>
            <div className="rw-nums">
              {P.cost.map((c) => (
                <div key={c.n}>
                  <b>{c.n}</b>
                  <span>{c.text}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rw-sec" aria-labelledby="rw-privacy">
            <Kicker n="05" path="~/privacy" />
            <h2 id="rw-privacy">Privacy</h2>
            <p className="rw-p">{P.privacy}</p>
            <p className="rw-acts">
              <a className="sa-btn sa-btn-primary" href="/#console">
                Ask the radio
              </a>
              <Link className="sa-link" href="/#writing">
                Back to Writing
              </Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
