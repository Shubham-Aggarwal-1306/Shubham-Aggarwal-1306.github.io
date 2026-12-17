"use client";
// The 404 scene: the city from out on the open sea, after the storm has
// passed, with a little rain. Shown behind "Lost at sea" (canvas Lost board).
import { useEffect, useRef } from "react";
import { createEngine, type Engine } from "@/components/world/engine";
import { calmTime, reducedMotion } from "@/lib/motion";

export default function LostWorld() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let alive = true;
    let raf = 0;
    let engine: Engine | null = null;
    const t0 = performance.now();
    const still = reducedMotion();

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const E = engine;
      if (!E || document.hidden) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      E.size(w, h, Math.min(window.devicePixelRatio || 1, w < 700 ? 1.25 : 2));
      E.frame({ t: calmTime((performance.now() - t0) / 1000, still), ch: 9, sweep: 1.8, rain: still ? 0 : 0.25, dim: 0, zoom: 0, radio: 0 });
    };
    const start = (font: string) => {
      if (!alive) return;
      try {
        engine = createEngine(el, font);
      } catch {
        // no WebGL: the words stand on the dark background
        el.parentElement?.classList.add("is-off");
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim() || "monospace";
    const font = `${family}, ui-monospace, Menlo, monospace`;
    const wait = new Promise((r) => setTimeout(r, 1200));
    Promise.race([Promise.all([document.fonts?.load(`500 40px ${family}`), document.fonts?.ready]), wait])
      .catch(() => {})
      .then(() => start(font));

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      engine?.dispose();
    };
  }, []);
  return (
    <div className="world" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
