// Ties the scroll position to a camera shot in the city, and works out where a
// menu link should land. Pure, so both can be tested.
//
// Each home section names its shot with data-ch (0 rooftops to 9 open sea).
// The camera arrives as a section comes in, holds still while its words are
// read, and leaves only at its end (his words Dec 15 2026: "the content and
// scroll animation are not feeling to synced, the animation feels to fast for
// the content").

import { ease } from "./storm";

export type Section = {
  /** The camera shot, 0 to 9. */
  k: number;
  /** Top of the section in page pixels. */
  top: number;
  height: number;
};

/** The last camera shot: the open sea. */
export const LAST_SHOT = 9;

/** The camera shot for a scroll position, as a number between shots. */
export function cameraAt(sections: Section[], scrollY: number, vh: number): number {
  if (sections.length === 0) return 0;
  const S = [...sections].sort((a, b) => a.top - b.top);
  const y = scrollY + vh * 0.5;
  if (y < S[0].top) return clamp(S[0].k);
  for (let i = 0; i < S.length; i++) {
    const s = S[i];
    const last = i === S.length - 1;
    if (!(y >= s.top && y < s.top + s.height) && !(last && y >= s.top)) continue;
    // the camera moves only in the first and last part of a section
    const a = Math.min(s.height * 0.35, vh * 0.75);
    const into = y - s.top;
    const left = s.top + s.height - y;
    const pk = i > 0 ? S[i - 1].k : -1;
    const nk = !last ? S[i + 1].k : -1;
    let d = 0;
    if (into < a && pk !== s.k && i > 0) d = -0.5 * (1 - ease(into / a));
    else if (left < a && nk !== s.k && !last) d = 0.5 * (1 - ease(left / a));
    return clamp(s.k + d);
  }
  return clamp(S[S.length - 1].k);
}

const clamp = (c: number) => Math.max(0, Math.min(LAST_SHOT, c));

export type Landing = {
  /** The section's top and height, in page pixels. */
  top: number;
  height: number;
  /** The block of words inside it. */
  wordsTop: number;
  wordsHeight: number;
};

/** The header and a little air above the words. */
export const LAND_ABOVE = 110;

/**
 * Where to scroll so a section's words are fully shown: centred on screen, or
 * starting just under the menu when they are taller than the screen.
 * His words Dec 15 2026: "the menu items are not taking us to the exact
 * location of the section with the content".
 */
export function landingTop(s: Landing, vh: number): number {
  let y =
    s.wordsHeight > vh - 180
      ? s.wordsTop - LAND_ABOVE
      : s.wordsTop + s.wordsHeight / 2 - vh / 2;
  y = Math.max(s.top, Math.min(y, s.top + Math.max(0, s.height - vh)));
  return Math.max(0, Math.round(y));
}
