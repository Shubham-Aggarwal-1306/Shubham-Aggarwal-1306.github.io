// Reduced motion: for visitors who have turned on "reduce motion" in their
// system settings. Everyone else keeps the full motion ("All but fix 11").
// Under it the storm curtain is skipped, the camera goes straight to where
// the scroll puts it, rain stops, and the scenes move at a quarter speed.

export const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/** The scenes' clock runs this much slower under reduced motion. */
export const CALM = 0.25;

/** True when the visitor's system asks for less motion. */
export function reducedMotion(): boolean {
  try {
    return typeof window !== "undefined" && !!window.matchMedia?.(REDUCED_QUERY).matches;
  } catch {
    return false;
  }
}

/** The scenes' clock: unchanged, or slowed to a calm drift. */
export const calmTime = (t: number, reduced: boolean) => (reduced ? t * CALM : t);

/** How far an eased follow moves this frame; under reduced motion it jumps the whole way. */
export const follow = (rate: number, dt: number, reduced: boolean) => (reduced ? 1 : Math.min(1, dt * rate));
