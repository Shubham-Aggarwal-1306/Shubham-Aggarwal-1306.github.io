"use client";

// The live city behind the home page: one fixed canvas, the storm curtain on
// load, then the walk down to the sea as the visitor scrolls. Loaded only in
// the browser (see components/home/Scene.tsx), so the words never wait on it.
import { useEffect, useRef } from "react";
import { createStorm, ease, STORM, type StormPhase } from "@/lib/storm";
import { cameraAt, consoleAt, type Section } from "@/lib/sectionMap";
import { radio } from "@/components/home/radioStore";
import { createFrameCheck, type LowPowerReason } from "@/lib/lightSwitch";
import { createEngine, type Engine } from "./engine";
import { visibleBand } from "@/lib/radioFrame";
import { coverFrom } from "@/lib/sound";
import { scene } from "@/components/sound/soundStore";
import { calmTime, follow, reducedMotion } from "@/lib/motion";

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

type Placed = Section & { el: HTMLElement; con: boolean };

/** Sections in page pixels, read from their data-ch shot numbers. */
function sections(): Placed[] {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-ch]")).map((el) => {
    const r = el.getBoundingClientRect();
    return { el, k: Number(el.dataset.ch), top: r.top + window.scrollY, height: r.height, con: el.hasAttribute("data-console") };
  });
}

// controls on the page itself keep their own clicks
const NOPE = 'a,button,input,select,textarea,label,summary,[role="button"],nav';

/** Puts the keyboard in the hidden radio's TX line, which the 3D screen shows. */
export function focusRadioInput() {
  const inp = document.querySelector<HTMLInputElement>("[data-radio-in]");
  if (!inp) return;
  try {
    inp.focus({ preventScroll: true });
  } catch {
    inp.focus();
  }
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
    let offRadio: (() => void) | undefined;
    let offPointer: (() => void) | undefined;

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
      const R = E.radio;
      const st = {
        c: 0,
        zoom: 0,
        dim: 0,
        w: 0,
        h: 0,
        secs: [] as Placed[],
        tsec: 0,
        last: performance.now(),
        hov: false,
        tap: 0,
        ts: null as { x: number; y: number; t: number } | null,
        // the part of the canvas that shows, eased so the browser's bars sliding in and out don't jolt the radio
        b0: 0,
        b1: 1,
        menu: 0,
        dpr: 0,
        crisp: false,
      };
      R.set(radio.get());
      // browser tests read what is under a point of the 3D set (e2e/phone.spec.ts)
      if (navigator.webdriver) (window as unknown as { __saPick?: Engine["pick"] }).__saPick = (x, y, slop) => E.pick(x, y, slop);
      offRadio = radio.subscribe((s) => R.set(s));

      // The radio takes clicks, taps and typing once the camera is close;
      // nothing else answers the pointer (his words Dec 15 2026: "Remove the drift").
      const cur = (on: boolean) => {
        if (on === st.hov) return;
        st.hov = on;
        document.documentElement.style.cursor = on ? "pointer" : "";
      };
      const rel = (x: number, y: number) => {
        const r = el.getBoundingClientRect();
        return [x - r.left, y - r.top] as const;
      };
      const onMove = (e: PointerEvent) => {
        if (st.zoom < 0.85 || e.pointerType === "touch" || (e.target as Element | null)?.closest?.(NOPE)) {
          R.hover = null;
          cur(false);
          return;
        }
        const [x, y] = rel(e.clientX, e.clientY);
        const hit = E.pick(x, y);
        R.hover = hit;
        cur(!!hit);
      };
      const act = (cx: number, cy: number, tg: EventTarget | null, slop = 0) => {
        if (st.zoom < 0.85 || (tg as Element | null)?.closest?.(NOPE)) return false;
        const [x, y] = rel(cx, cy);
        const hit = E.pick(x, y, slop);
        if (!hit) return false;
        R.pressed(hit);
        if ((hit.kind === "preset" || hit.kind === "dial") && hit.i !== undefined) radio.tune(hit.i);
        else if (hit.kind === "tune") radio.next();
        else if (hit.kind === "key") radio.send();
        else if (hit.kind === "screen") focusRadioInput();
        return true;
      };
      // mouse presses come as clicks; a tap is read from the touch itself, so the phone keyboard can open on it
      const onClick = (e: MouseEvent) => {
        if (performance.now() - st.tap < 700) return;
        act(e.clientX, e.clientY, e.target);
      };
      const onTs = (e: TouchEvent) => {
        const t = e.touches[0];
        st.ts = t ? { x: t.clientX, y: t.clientY, t: performance.now() } : null;
      };
      const onTe = (e: TouchEvent) => {
        const t = e.changedTouches[0];
        const s0 = st.ts;
        st.ts = null;
        if (!t || !s0 || Math.hypot(t.clientX - s0.x, t.clientY - s0.y) > 10 || performance.now() - s0.t > 600) return;
        st.tap = performance.now();
        // a tap the radio took: no mouse press follows it, which would take the keyboard away from the TX line
        if (act(t.clientX, t.clientY, e.target, 14) && e.cancelable) e.preventDefault();
      };
      // typing while the radio fills the screen goes into its TX line
      const onKey = (e: KeyboardEvent) => {
        if (st.zoom < 0.85 || e.ctrlKey || e.metaKey || e.altKey || !e.key || e.key.length !== 1 || e.key === " ") return;
        const a = document.activeElement;
        if (a && a !== document.body && a !== document.documentElement) return;
        focusRadioInput();
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("click", onClick);
      window.addEventListener("touchstart", onTs, { passive: true });
      window.addEventListener("touchend", onTe);
      window.addEventListener("keydown", onKey);
      offPointer = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("click", onClick);
        window.removeEventListener("touchstart", onTs);
        window.removeEventListener("touchend", onTe);
        window.removeEventListener("keydown", onKey);
        document.documentElement.style.cursor = "";
      };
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
        // phones and tall screens draw at most 1.25x pixel density (fix 5), but
        // sharp inside the radio hut, so the radio's lines and words stay clean
        if (st.zoom > 0.7) st.crisp = true;
        else if (st.zoom < 0.5) st.crisp = false;
        const dpr = Math.min(window.devicePixelRatio || 1, (w < 700 || w / h < 0.9) && !st.crisp ? 1.25 : 2);
        if (w !== st.w || h !== st.h || dpr !== st.dpr) {
          st.dpr = dpr;
          st.w = w;
          st.h = h;
          if (w > 10 && h > 10) E.size(w, h, dpr);
          st.secs = sections();
          // on a phone, upright or on its side, the menu's buttons sit over the top of the radio
          const m = document.querySelector<HTMLElement>(".nav .shell");
          st.menu = m && (w < 700 || h < 560 || w / h < 0.9) ? m.getBoundingClientRect().bottom + 8 : 0;
        }
        if (w < 10 || h < 10) return;
        if (now - st.tsec > 800) {
          st.secs = sections();
          st.tsec = now;
        }
        const vh = window.innerHeight;
        let c = cameraAt(st.secs, window.scrollY, vh);
        let zoom = 0;
        let dim = 0;
        // inside the hut the scroll flies the camera in to the radio and back out
        for (const s of st.secs) {
          if (!s.con) continue;
          const shot = consoleAt(s, window.scrollY, vh);
          s.el.style.setProperty("--con", (shot ? shot.con : 0).toFixed(3));
          s.el.style.setProperty("--intro", (shot ? shot.intro : 1).toFixed(3));
          if (shot) ({ c, zoom, dim } = shot);
        }
        c = Math.max(0, Math.min(E.last, c));
        // under reduced motion the camera goes straight to where the scroll puts it
        st.c += (c - st.c) * follow(2.4, dt, still);
        st.zoom += (zoom - st.zoom) * follow(3.2, dt, still);
        st.dim += (dim - st.dim) * follow(3.2, dt, still);
        // which of the hidden radio's controls has the keyboard: the 3D set lights it
        const ae = document.activeElement as HTMLElement | null;
        R.focus.preset = ae?.hasAttribute("data-preset") ? Number(ae.getAttribute("data-preset")) : -1;
        R.focus.input = !!ae?.hasAttribute("data-radio-in");
        R.focus.key = !!ae?.hasAttribute("data-radio-key");
        if (R.focus.input && zoom < 0.4 && st.zoom < 0.4) ae?.blur();
        // frame the radio into what shows: under the menu, above the browser's bars and the keyboard
        const vv = window.visualViewport;
        const band = visibleBand({
          canvasTop: el.getBoundingClientRect().top,
          canvasHeight: h,
          viewTop: vv ? vv.offsetTop : 0,
          viewHeight: vv ? vv.height : window.innerHeight,
          menuBottom: st.menu,
        });
        const kb = Math.min(1, dt * 6);
        st.b0 += (band.top - st.b0) * kb;
        st.b1 += (band.bottom - st.b1) * kb;
        // typing with the keyboard up: the screen and the TX line fill what is left
        const typing = R.focus.input && st.b1 - st.b0 < 0.55;
        if (st.zoom < 0.85 && st.hov) {
          R.hover = null;
          cur(false);
        }

        const el2 = (now - t0) / 1000;
        const sweep = storm.sweep(el2);
        scene.cover = coverFrom(sweep);
        scene.zoom = st.zoom;
        const gone = storm.go + storm.pass;
        // the storm leaves a drizzle over the rooftops that fades as the camera leaves them
        const top = Math.max(0, 1 - st.c * 1.4);
        const rain = el2 < gone ? 0.6 : 0.6 * top * Math.max(0, 1 - (el2 - gone) / 6) + 0.18 * top;
        const ph = storm.phase(el2);
        if (ph !== "cover") tell("clear");
        if (ph === "done") tell("done");
        // no veil over the radio once it is in view (his words Dec 15 2026: "the gradient bluring the radio is not good")
        const clear = 1 - ease((st.zoom - 0.45) / 0.35);
        root.current?.style.setProperty("--veil", (storm.veil(el2) * clear).toFixed(3));
        if (ph === "done") {
          const low = frames(dt, el2 - gone);
          if (low) cb.current.onLowPower(low);
        }
        E.frame({
          t: calmTime(now / 1000, still),
          ch: st.c,
          sweep,
          rain: still ? 0 : rain * (1 - st.zoom),
          dim: st.dim,
          zoom: st.zoom,
          radio: ease((st.zoom - 0.6) / 0.3),
          view: { band: { top: st.b0, bottom: st.b1 }, typing },
        });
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
      offRadio?.();
      offPointer?.();
      engine?.dispose();
      scene.cover = 0;
      scene.zoom = 0;
    };
  }, [intro, control, root]);

  return (
    <div className="world is-live" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}

