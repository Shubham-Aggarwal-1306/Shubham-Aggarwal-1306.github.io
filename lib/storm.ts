// The storm curtain's clock. Pure, so the timings can be tested.
//
// His words (Dec 15 2026): "strom animation should cover the screen width
// including the header and the main screen should come after that". With fix 1
// from the comparison ("All but fix 11"), the work is reachable in about two
// seconds. Shortened again on Dec 16 2026 from the Awwwards review ("Open it
// with all four"): a first visit holds 0.3 s and clears in 0.9 s, a return
// visit holds 0.1 s and clears in 0.6 s, and any scroll, swipe, key, tap or
// Skip intro clears it in 0.4 s from wherever it is.

export const STORM = {
  first: { hold: 0.3, pass: 0.9 },
  back: { hold: 0.1, pass: 0.6 },
  /** Reduced motion (lib/motion.ts): no curtain, the page is there at once. */
  still: { hold: 0, pass: 0.001 },
  skip: 0.4,
  /** The words start to come in this far through the pass. */
  clearAt: 0.65,
  /** If the scene never starts, the page opens anyway. */
  failsafeMs: 4000,
  /** Once the scene has started, the failsafe moves to this. */
  failsafeAfterStartMs: 5000,
  /** Remembered so the next visit gets the shorter storm. */
  visitedKey: "sa-visited",
} as const;

export type StormPhase = "cover" | "clear" | "done";

export const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export type Storm = {
  readonly go: number;
  readonly pass: number;
  /** Seconds since the storm started when the visitor asked to skip it. */
  skip(t: number): void;
  /** 1 while the storm covers the screen, rising to 2 once it has passed. */
  sweep(t: number): number;
  phase(t: number): StormPhase;
  /** How far the dark veil behind the words has faded in, 0 to 1. */
  veil(t: number): number;
};

export function createStorm(visited: boolean, reduced = false): Storm {
  const timing = reduced ? STORM.still : visited ? STORM.back : STORM.first;
  let go: number = timing.hold;
  let pass: number = timing.pass;
  let skipped = false;

  return {
    get go() {
      return go;
    },
    get pass() {
      return pass;
    },
    skip(t) {
      if (skipped) return;
      skipped = true;
      if (t >= go + pass) return;
      // keep the storm where it is and finish the rest in 0.4 s
      const f = t < go ? 0 : (t - go) / pass;
      go = t - f * STORM.skip;
      pass = STORM.skip;
    },
    sweep(t) {
      return t < go ? 1 : 1 + ease((t - go) / pass);
    },
    phase(t) {
      if (t >= go + pass) return "done";
      if (t >= go + pass * STORM.clearAt) return "clear";
      return "cover";
    },
    veil(t) {
      return ease((t - go - pass * 0.45) / (pass * 0.55));
    },
  };
}
