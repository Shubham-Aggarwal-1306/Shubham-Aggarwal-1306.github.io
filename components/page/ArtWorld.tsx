"use client";

// A project page's own art piece behind its words: one fixed canvas, a short
// storm on load as on the home page, then the camera walks around the piece
// as the visitor scrolls, holding a shot while each section is read.
import { useEffect, useRef } from "react";
import { createStorm, STORM, type StormPhase } from "@/lib/storm";
import { calmTime, follow, reducedMotion } from "@/lib/motion";
import { coverFrom } from "@/lib/sound";
import { scene } from "@/components/sound/soundStore";
import { pageProgress, pageShot, type ShotSection } from "@/lib/pageShot";
import { createFrameCheck } from "@/lib/lightSwitch";
import { createArtEngine, type ArtEngine } from "@/components/world/engine";
import type { ArtKey } from "@/components/world/art";

export type StormControl = { skip(): void };

type Props = {
  art: ArtKey;
  onPhase(phase: StormPhase): void;
  /** No WebGL: the page opens at once over a plain dark background. */
  onNoGl(): void;
  control: { current: StormControl | null };
  /** The element that carries --veil. */
  root: { current: HTMLElement | null };
};

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

function sections(): ShotSection[] {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-shot]")).map((el) => {
    const r = el.getBoundingClientRect();
    return { shot: Number(el.dataset.shot) || 0, dim: Number(el.dataset.dim) || 0, top: r.top + window.scrollY, height: r.height };
  });
}

export default function ArtWorld({ art, onPhase, onNoGl, control, root }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ onPhase, onNoGl });
  cb.current = { onPhase, onNoGl };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let alive = true;
    let raf = 0;
    let engine: ArtEngine | null = null;

    const still = reducedMotion();
    const storm = createStorm(read(STORM.visitedKey) === "1", still);
    const told = new Set<StormPhase>();
    const tell = (ph: StormPhase) => {
      if (told.has(ph)) return;
      told.add(ph);
      if (ph === "clear") scene.clearing();
      if (ph === "done") {
        try {
          window.localStorage.setItem(STORM.visitedKey, "1");
        } catch {}
      }
      cb.current.onPhase(ph);
    };
    let t0 = 0;
    control.current = {
      skip() {
        if (t0) storm.skip((performance.now() - t0) / 1000);
      },
    };

    const frames = createFrameCheck();
    const start = (font: string) => {
      if (!alive) return;
      try {
        engine = createArtEngine(el, font, art);
      } catch {
        tell("done");
        cb.current.onNoGl();
        return;
      }
      const E = engine;
      const st = { s: 0, dim: 0, q: 0, w: 0, h: 0, slow: false, secs: [] as ShotSection[], tsec: 0, last: performance.now() };
      t0 = performance.now();
      const loop = (now: number) => {
        if (!alive) return;
        raf = requestAnimationFrame(loop);
        const dt = Math.min(0.1, (now - st.last) / 1000);
        st.last = now;
        if (document.hidden) return;
        const w = el.clientWidth;
        const h = el.clientHeight;
        // phones, tall screens and slow devices draw at fewer pixels (fix 5)
        const dpr = st.slow ? 1 : Math.min(window.devicePixelRatio || 1, w < 700 || w / h < 0.9 ? 1.25 : 2);
        if (w !== st.w || h !== st.h) {
          st.w = w;
          st.h = h;
          st.secs = sections();
        }
        if (w < 10 || h < 10) return;
        E.size(w, h, dpr);
        if (now - st.tsec > 800) {
          st.secs = sections();
          st.tsec = now;
        }
        const vh = window.innerHeight;
        const at = pageShot(st.secs, window.scrollY, vh);
        const q = pageProgress(window.scrollY, document.documentElement.scrollHeight, vh);
        st.q += (q - st.q) * follow(2, dt, still);
        st.s += (at.shot - st.s) * follow(2.4, dt, still);
        st.dim += (at.dim - st.dim) * follow(3, dt, still);

        const t = (now - t0) / 1000;
        const gone = storm.go + storm.pass;
        const ph = storm.phase(t);
        scene.cover = coverFrom(storm.sweep(t));
        if (ph !== "cover") tell("clear");
        if (ph === "done") tell("done");
        root.current?.style.setProperty("--veil", storm.veil(t).toFixed(3));
        // the piece keeps its full detail unless the first seconds ran slow
        if (ph === "done" && frames(dt, t - gone) === "slow") st.slow = true;
        E.frame({ t: calmTime(now / 1000, still), q: st.q, shot: st.s, sweep: storm.sweep(t), rain: t < gone && !still ? 0.4 : 0, dim: st.dim });
      };
      tell("cover");
      raf = requestAnimationFrame(loop);
    };

    // the letters are drawn in the site's mono face, so wait for it (briefly)
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim() || "monospace";
    const font = `${family}, ui-monospace, Menlo, monospace`;
    let begun = false;
    const go = () => {
      if (begun) return;
      begun = true;
      start(font);
    };
    const wait = setTimeout(go, 1200);
    Promise.all([document.fonts?.load(`500 40px ${family}`), document.fonts?.ready])
      .then(go, go)
      .finally(() => clearTimeout(wait));

    return () => {
      scene.cover = 0;
      alive = false;
      clearTimeout(wait);
      cancelAnimationFrame(raf);
      control.current = null;
      engine?.dispose();
    };
  }, [art, control, root]);

  return (
    <div className="world is-live" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
