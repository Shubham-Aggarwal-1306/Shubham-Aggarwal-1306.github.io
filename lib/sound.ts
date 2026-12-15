// Sound: when it may play, and how loud each place is. Pure, so it can be
// tested without a browser; the Web Audio part is components/sound/audio.ts.
//
// His words (Dec 15 2026): "can you add radio sound when someone comes to the
// radio section", "and rain sound on hero and strom sound on the splash
// screen", "give each section a sound too", "Can you also add sound for each
// project based on the project". With fix 1 ("All but fix 11") it is off by
// default, with one switch in the menu and no question on the storm.

export const SOUND = {
  /** Remembered across pages and visits. */
  key: "sa-sound",
} as const;

/** The home page's places, in camera-shot order 0 to 9. */
export const HOME_PLACES = [
  "rain", // 0 rooftop (hero)
  "trickle", // 1 gutters (about)
  "rush", // 2 sluice gates (impact)
  "flow", // 3 river (experience)
  "lap", // 4 harbour (work)
  "wind", // 5 flags (recognition)
  "hut", // 6 radio hut
  "waves", // 7 breakwater (skills)
  "pier", // 8 pier lamp (contact)
  "surf", // 9 open sea (footer)
] as const;
export type HomePlace = (typeof HOME_PLACES)[number];

/** How loud each place is at its own section, before the master level. */
export const LEVEL: Record<HomePlace | "storm" | "static" | "bed", number> = {
  storm: 1,
  rain: 0.45,
  trickle: 0.34,
  rush: 0.38,
  // the softest, so the timeline reads calmly
  flow: 0.2,
  lap: 0.34,
  wind: 0.32,
  hut: 0.22,
  waves: 0.34,
  pier: 0.3,
  surf: 0.34,
  static: 0.3,
  // a project page's bed stays under the home page's rain
  bed: 0.3,
};

export type SoundState = {
  /** The visitor's choice, from the switch. */
  on: boolean;
  /** A click, tap or key press came after sound was turned on. */
  armed: boolean;
  /** The tab is in the background. */
  hidden: boolean;
};

export type SoundEvent =
  | { type: "load"; on: boolean }
  | { type: "toggle" }
  | { type: "gesture" }
  | { type: "hidden"; hidden: boolean };

export const START: SoundState = { on: false, armed: false, hidden: false };

export function step(s: SoundState, e: SoundEvent): SoundState {
  switch (e.type) {
    // a remembered "on" still waits for the visitor's first click, tap or key
    case "load":
      return { ...s, on: e.on, armed: false };
    // the switch is pressed with a click or a key, so turning it on starts sound at once
    case "toggle":
      return { ...s, on: !s.on, armed: !s.on };
    case "gesture":
      return s.on ? { ...s, armed: true } : s;
    case "hidden":
      return { ...s, hidden: e.hidden };
  }
}

export const audible = (s: SoundState) => s.on && s.armed && !s.hidden;

/** Reads the remembered choice; anything but "1" is off. */
export const readOn = (v: string | null) => v === "1";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export type HomeScene = {
  /** The camera shot, a number between 0 and 9. */
  c: number;
  /** How far the camera has flown into the radio, 0 to 1. */
  zoom: number;
  /** How much of the screen the storm covers, 0 to 1. */
  cover: number;
  /** An answer is coming in on the radio. */
  answering?: boolean;
};

export type Mix = Record<string, number>;

/**
 * Each place is loudest at its own section and fades to nothing halfway to
 * the next, so the scroll crossfades between neighbours. Everything is silent
 * while the storm covers the screen, and fades out as the camera flies into
 * the radio, where static takes over.
 */
export function homeMix({ c, zoom, cover, answering = false }: HomeScene): Mix {
  const under = 1 - clamp01(cover);
  const z = clamp01(zoom);
  const out: Mix = { storm: LEVEL.storm * clamp01(cover) };
  HOME_PLACES.forEach((p, k) => {
    out[p] = LEVEL[p] * clamp01(1 - 2 * Math.abs(c - k)) * under * (1 - z);
  });
  out.static = LEVEL.static * z * under * (answering ? 1.4 : 1);
  return out;
}

export type PageScene = {
  cover: number;
  /** The visitor has scrolled into the words. */
  reading: boolean;
};

/** A project page: the storm first, then the project's own bed as it clears. */
export function pageMix({ cover, reading }: PageScene): Mix {
  const cv = clamp01(cover);
  return { storm: LEVEL.storm * cv, bed: LEVEL.bed * (1 - cv) * (reading ? 0.7 : 1) };
}

/** The 404 keeps static only. */
export const lostMix = (): Mix => ({ static: LEVEL.static * 0.8 });

/** How much of the screen the storm covers, from its sweep (1 covering, 2 passed). */
export const coverFrom = (sweep: number) => clamp01(2 - sweep);

/** The wait before a place's next short sound, in seconds, from its range. */
export const nextGap = ([lo, hi]: readonly [number, number], r: number) => lo + (hi - lo) * clamp01(r);

/** Each project page's sound, named in the switch's tooltip. */
export const PAGE_SOUND: Record<string, string> = {
  "days-of-poker": "a card room, chips now and then",
  finvault: "a quiet office, typing now and then",
  "x-ev": "a charger's hum, a charge tone now and then",
  "the-washee": "water spray and drips",
  "ree-studio": "a forge fire, an anvil now and then",
  "lore-of-toons": "wind over the sky islands, a page turning now and then",
};
