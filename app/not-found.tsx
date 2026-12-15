// "Lost at sea": any address that isn't on the map (ticket 14). Next answers
// it with a 404 status. The scene is the city seen from the open sea.
import type { Metadata } from "next";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import LostScene from "@/components/lost/LostScene";
import LostPath from "@/components/lost/LostPath";
import SoundDirector from "@/components/sound/SoundDirector";

export const metadata: Metadata = {
  title: "Lost at sea",
  robots: { index: false, follow: true },
};

const TICKS = "|·····|·····|·····|·····|·····|·····|·····|·····|·····|·····|";

export default function NotFound() {
  return (
    <div className="site is-live">
      <SiteNav base="/" />
      <SoundDirector place="lost" />
      <main className="ch lost">
        <div className="bg">
          <LostScene />
          <div className="veil" />
        </div>
        <div className="shell">
          <div className="col wide">
            <p className="k">
              <b>404</b>~/lost-at-sea
            </p>
            <h1 className="h-hero">
              <span className="ln">
                Lost at sea
                <span className="sa-cursor is-live" />
              </span>
            </h1>
            <p className="lede">This page isn’t on the map. The walk starts back on the rooftop.</p>
            <div className="set">
              <div className="r-body">
                <div className="r-top">
                  <span>SA-06 · radio hut</span>
                  <span className="r-air">
                    <span className="r-led" />
                    signal lost
                  </span>
                </div>
                <div className="r-dial" aria-hidden="true">
                  <div className="r-ticks">{TICKS}</div>
                  <div className="r-needle" />
                </div>
                <div className="r-screen">
                  <p className="q">
                    › cd <LostPath />
                  </p>
                  <p className="a">cd: no such file or directory</p>
                </div>
              </div>
            </div>
            <div className="acts">
              <Link className="sa-btn sa-btn-primary" href="/">
                Back to the rooftop
              </Link>
              <Link className="sa-btn sa-btn-secondary" href="/#work">
                See the projects
              </Link>
              <Link className="sa-link skip" href="/plain">
                Skip the walk →
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
