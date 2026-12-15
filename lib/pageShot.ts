// Ties the scroll position on a project page to a camera shot around its art
// piece, and how far the scene dims behind the words. Pure, so it can be tested.
//
// Each section names its shot with data-shot (0 wide, 1 close, 2 high, 3 low
// side) and its dim with data-dim. As on the home page, the camera holds still
// while a section is read and moves only as the next one comes in.
import { ease } from "./storm";

export type ShotSection = {
  shot: number;
  dim: number;
  /** Top of the section in page pixels. */
  top: number;
  height: number;
};

export function pageShot(sections: ShotSection[], scrollY: number, vh: number): { shot: number; dim: number } {
  if (sections.length === 0) return { shot: 0, dim: 0 };
  const S = [...sections].sort((a, b) => a.top - b.top);
  const y = scrollY + vh * 0.5;
  if (y < S[0].top) return { shot: S[0].shot, dim: S[0].dim };
  for (let i = 0; i < S.length; i++) {
    const c = S[i];
    const last = i === S.length - 1;
    if (!(y >= c.top && y < c.top + c.height) && !(last && y >= c.top)) continue;
    const a = Math.min(c.height * 0.35, vh * 0.7);
    const into = y - c.top;
    const p = i > 0 ? S[i - 1] : c;
    const e = into < a && i > 0 ? ease(into / a) : 1;
    return { shot: p.shot + (c.shot - p.shot) * e, dim: p.dim + (c.dim - p.dim) * e };
  }
  const l = S[S.length - 1];
  return { shot: l.shot, dim: l.dim };
}

/** How far down the page, 0 at the top to 1 at the bottom. */
export function pageProgress(scrollY: number, scrollHeight: number, vh: number): number {
  return Math.min(1, Math.max(0, scrollY / Math.max(1, scrollHeight - vh)));
}
