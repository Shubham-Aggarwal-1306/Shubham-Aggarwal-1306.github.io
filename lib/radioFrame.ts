// Where the camera sits once it is square on the radio. On a phone the city's
// canvas is taller than what shows: the menu sits over its top, the browser's
// own bars over its bottom, and the keyboard over half of it while typing. So
// the radio is framed into the part of the canvas that shows, not the whole.
// His words Dec 15 2026: "Radio console is not mobile responsive".

/** The part of the canvas that shows, as fractions of its height from the top. */
export type Band = { top: number; bottom: number };

type Rect = [x: number, y: number, w: number, h: number];

export type RadioBox = {
  /** Width and height of the set, in world units. */
  W: number;
  H: number;
  /** The screen and the transmit key: centre x, centre y, width, height. */
  scr: Rect;
  key: Rect;
};

export type RadioShot = {
  /** Distance from the camera to the radio's face. */
  d: number;
  /** Height the camera looks at, from the middle of the set. */
  y: number;
};

// a margin round the set: the antenna tips above it, the feet below
const ABOVE = 0.95;
const BELOW = 0.2;
const SIDE = 0.08;

/**
 * Frames the whole set, antennas to feet, inside the band that shows. While
 * typing on a phone it frames only the screen down to the transmit key, so the
 * answer and the line being typed stay readable above the keyboard.
 */
export function radioShot(o: {
  /** tan of half the camera's vertical field of view */
  vt: number;
  /** canvas width over height */
  aspect: number;
  box: RadioBox;
  band: Band;
  typing: boolean;
}): RadioShot {
  const { vt, aspect, box, typing } = o;
  const tall = box.H > box.W;
  const crop = typing && tall;
  const top = crop ? box.scr[1] + box.scr[3] / 2 + SIDE : box.H / 2 + ABOVE;
  const bot = crop ? box.key[1] - box.key[3] / 2 - SIDE : -box.H / 2 - BELOW;
  const hw = crop ? Math.max(box.scr[2], box.key[2]) / 2 + SIDE : box.W / 2 + SIDE;
  const hh = (top - bot) / 2;
  const fit = tall ? 0.9 : 0.86;
  const b0 = clamp(o.band.top, 0, 0.8);
  const b1 = clamp(o.band.bottom, b0 + 0.2, 1);
  const shows = b1 - b0;
  const d = Math.max(hh / (vt * shows * fit), hw / (vt * aspect * fit));
  // the band's middle sits this far below the canvas's middle, as a fraction of its height
  const mid = (b0 + b1) / 2 - 0.5;
  return { d, y: (top + bot) / 2 + mid * 2 * vt * d };
}

/**
 * The band of the canvas that shows: under the menu, above the browser's bars
 * and the keyboard. Lengths are CSS pixels from the top of the layout viewport.
 */
export function visibleBand(o: {
  /** the canvas's top and height */
  canvasTop: number;
  canvasHeight: number;
  /** what the visitor sees: window.visualViewport's offsetTop and height, or 0 and innerHeight */
  viewTop: number;
  viewHeight: number;
  /** the bottom of the menu's buttons, or 0 when nothing covers the top */
  menuBottom: number;
}): Band {
  const h = Math.max(1, o.canvasHeight);
  const top = Math.max(o.viewTop, o.menuBottom) - o.canvasTop;
  const bottom = o.viewTop + o.viewHeight - o.canvasTop;
  return { top: clamp(top / h, 0, 1), bottom: clamp(bottom / h, 0, 1) };
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}
