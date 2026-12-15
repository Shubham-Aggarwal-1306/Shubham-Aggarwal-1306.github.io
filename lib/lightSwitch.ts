// When to show the light version: the plain view, with a note, in place of
// the walk. Fix 5 from the comparison (his pick Dec 15 2026, "All but fix 11").
//
// No WebGL always switches to it, since there is no city to draw. Under about
// 30 frames a second in the first three seconds after the storm switches to
// it too, unless the visitor chose "Walk the city anyway", which this device
// remembers.

export const LIGHT = {
  minFps: 30,
  /** Seconds of frames timed after the storm. */
  sampleSeconds: 3,
  /** Frames are timed from this long after the storm has passed. */
  settleSeconds: 0.5,
  walkKey: "sa-walk",
} as const;

export type LowPowerReason = "nogl" | "slow";

export function shouldShowLight(why: LowPowerReason | null, walkChosen: boolean): boolean {
  if (!why) return false;
  if (why === "nogl") return true;
  return !walkChosen;
}

/** Times frames after the storm; returns "slow" once, when they ran slow. */
export function createFrameCheck() {
  let frames = 0;
  let seconds = 0;
  let told = false;
  return (dt: number, sinceStormDone: number): LowPowerReason | null => {
    if (told || sinceStormDone < LIGHT.settleSeconds) return null;
    frames++;
    seconds += dt;
    if (seconds < LIGHT.sampleSeconds) return null;
    told = true;
    return frames / seconds < LIGHT.minFps ? "slow" : null;
  };
}
