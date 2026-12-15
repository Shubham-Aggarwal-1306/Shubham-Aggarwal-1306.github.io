"use client";

// The live city behind the home page: one fixed canvas, the storm curtain on
// load, then the walk down to the sea as the visitor scrolls. Loaded only in
// the browser (see components/home/Scene.tsx), so the words never wait on it.
import { useEffect, useRef } from "react";
import { createStorm, STORM, type StormPhase } from "@/lib/storm";
import { cameraAt, type Section } from "@/lib/sectionMap";
import { createFrameCheck, type LowPowerReason } from "@/lib/lightSwitch";
import { createEngine, type Engine } from "./engine";

export type StormControl = { skip(): void };

type Props = {
  /** Play the storm. Off when the visitor comes back from the light version. */
  intro: boolean;
  onPhase(phase: StormPhase): void;
  onLowPower(why: LowPowerReason): void;
  /** Filled in with a way to skip the storm. */
  control: { current: StormControl | null };
  /** The element that carries --veil, the fade of the dark band behind the words. */
  root: { current: HTMLElement | null };
};

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

/** Sections in page pixels, read from their data-ch shot numbers. */
function sections(): Section[] {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-ch]")).map((el) => {
    const r = el.getBoundingClientRect();
    return { k: Number(el.dataset.ch), top: r.top + window.scrollY, height: r.height };
  });
}

export default function World({ intro, onPhase, onLowPower, control, root }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // the callbacks can change between renders; the loop reads the latest
  const cb = useRef({ onPhase, onLowPower });
  cb.current = { onPhase, onLowPower };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let alive = true;
    let raf = 0;
    let engine: Engine | null = null;

    const storm = createStorm(read(STORM.visitedKey) === "1");
    const told = new Set<StormPhase>();
    const tell = (ph: StormPhase) => {
      if (told.has(ph)) return;
      told.add(ph);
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
    if (!intro) storm.skip(0);

    const frames = createFrameCheck();
    const start = (font: string) => {
      if (!alive) return;
      try {
        engine = createEngine(el, font);
      } catch {
        // no WebGL: the page opens at once, and shows the light version
        tell("done");
        cb.current.onLowPower("nogl");
        return;
      }
      const E = engine;
      const st = { c: 0, dim: 0, w: 0, h: 0, secs: [] as Section[], tsec: 0, last: performance.now() };
      t0 = performance.now();
      if (!intro) storm.skip(0);

      const loop = (now: number) => {
        if (!alive) return;
        raf = requestAnimationFrame(loop);
        const dt = Math.min(0.1, (now - st.last) / 1000);
        st.last = now;
        // nothing is drawn while the tab is hidden
        if (document.hidden) return;
        const w = el.clientWidth;
        const h = el.clientHeight;
        // phones and tall screens draw at most 1.25x pixel density (fix 5)
        const dpr = Math.min(window.devicePixelRatio || 1, w < 700 || w / h < 0.9 ? 1.25 : 2);
        if (w !== st.w || h !== st.h) {
          st.w = w;
          st.h = h;
          if (w > 10 && h > 10) E.size(w, h, dpr);
          st.secs = sections();
        }
        if (w < 10 || h < 10) return;
        if (now - st.tsec > 800) {
          st.secs = sections();
          st.tsec = now;
        }
        const c = Math.max(0, Math.min(E.last, cameraAt(st.secs, window.scrollY, window.innerHeight)));
        st.c += (c - st.c) * Math.min(1, dt * 2.4);

        const el2 = (now - t0) / 1000;
        const sweep = storm.sweep(el2);
        const gone = storm.go + storm.pass;
        // the storm leaves a drizzle over the rooftops that fades as the camera leaves them
        const top = Math.max(0, 1 - st.c * 1.4);
        const rain = el2 < gone ? 0.6 : 0.6 * top * Math.max(0, 1 - (el2 - gone) / 6) + 0.18 * top;
        const ph = storm.phase(el2);
        if (ph !== "cover") tell("clear");
        if (ph === "done") tell("done");
        root.current?.style.setProperty("--veil", storm.veil(el2).toFixed(3));
        if (ph === "done") {
          const low = frames(dt, el2 - gone);
          if (low) cb.current.onLowPower(low);
        }
        E.frame({ t: now / 1000, ch: st.c, sweep, rain, dim: st.dim });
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
      alive = false;
      clearTimeout(wait);
      cancelAnimationFrame(raf);
      control.current = null;
      engine?.dispose();
    };
  }, [intro, control, root]);

  return (
    <div className="world is-live" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}

