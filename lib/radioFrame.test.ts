import { describe, expect, it } from "vitest";
import { radioShot, visibleBand, type RadioBox } from "./radioFrame";

const TALL: RadioBox = { W: 2.3, H: 3.9, scr: [0, -0.17, 2.04, 1.48], key: [0, -1.72, 2.04, 0.24] };
const WIDE: RadioBox = { W: 3.8, H: 2.6, scr: [0.52, -0.14, 2.44, 1.3], key: [1.27, -1.0, 0.96, 0.2] };
const vt = Math.tan((60 * Math.PI) / 360);

/** Where a world height lands on the canvas, as a fraction from its top. */
const onCanvas = (worldY: number, shot: { d: number; y: number }) => 0.5 - (worldY - shot.y) / (2 * vt * shot.d);

describe("radioShot", () => {
  it("frames the whole set as before when all of the canvas shows", () => {
    const s = radioShot({ vt, aspect: 1.6, box: WIDE, band: { top: 0, bottom: 1 }, typing: false });
    const top = WIDE.H / 2 + 0.95;
    const bot = -WIDE.H / 2 - 0.2;
    expect(s.y).toBeCloseTo((top + bot) / 2);
    expect(s.d).toBeCloseTo(Math.max((top - bot) / 2 / (vt * 0.86), (WIDE.W / 2 + 0.08) / (vt * 1.6 * 0.86)));
  });

  it("keeps the set inside the part of a phone that shows, clear of the menu and the browser's bars", () => {
    const band = { top: 0.08, bottom: 0.79 };
    const s = radioShot({ vt, aspect: 390 / 844, box: TALL, band, typing: false });
    const antenna = onCanvas(TALL.H / 2 + 0.95, s);
    const feet = onCanvas(-TALL.H / 2 - 0.2, s);
    expect(antenna).toBeGreaterThanOrEqual(band.top - 1e-9);
    expect(feet).toBeLessThanOrEqual(band.bottom + 1e-9);
    // centred in that part
    expect((antenna + feet) / 2).toBeCloseTo((band.top + band.bottom) / 2);
  });

  it("frames the screen down to the transmit key above the keyboard while typing", () => {
    const band = { top: 0.06, bottom: 0.45 };
    const s = radioShot({ vt, aspect: 390 / 844, box: TALL, band, typing: true });
    const scrTop = onCanvas(TALL.scr[1] + TALL.scr[3] / 2, s);
    const keyBot = onCanvas(TALL.key[1] - TALL.key[3] / 2, s);
    expect(scrTop).toBeGreaterThanOrEqual(band.top);
    expect(keyBot).toBeLessThanOrEqual(band.bottom);
    // and the screen is not shrunk to a stamp: at least 60% of the canvas wide
    const scrWidth = TALL.scr[2] / (2 * vt * (390 / 844) * s.d);
    expect(scrWidth).toBeGreaterThan(0.6);
  });

  it("frames the whole set while typing on a wide screen", () => {
    const a = radioShot({ vt, aspect: 1.6, box: WIDE, band: { top: 0, bottom: 1 }, typing: true });
    const b = radioShot({ vt, aspect: 1.6, box: WIDE, band: { top: 0, bottom: 1 }, typing: false });
    expect(a).toEqual(b);
  });
});

describe("visibleBand", () => {
  it("starts under the menu and stops at the browser's bottom bar", () => {
    const b = visibleBand({ canvasTop: 0, canvasHeight: 844, viewTop: 0, viewHeight: 664, menuBottom: 60 });
    expect(b.top).toBeCloseTo(60 / 844);
    expect(b.bottom).toBeCloseTo(664 / 844);
  });

  it("follows the visible part when the keyboard pushes the view down", () => {
    const b = visibleBand({ canvasTop: 0, canvasHeight: 844, viewTop: 120, viewHeight: 330, menuBottom: 60 });
    expect(b.top).toBeCloseTo(120 / 844);
    expect(b.bottom).toBeCloseTo(450 / 844);
  });

  it("is the whole canvas on a desktop with nothing over it", () => {
    expect(visibleBand({ canvasTop: 0, canvasHeight: 900, viewTop: 0, viewHeight: 900, menuBottom: 0 })).toEqual({ top: 0, bottom: 1 });
  });
});
