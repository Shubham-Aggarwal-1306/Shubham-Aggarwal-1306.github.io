// One sound switch for every page, and what the scenes tell the sound: how
// much the storm covers, how far the camera has flown into the radio, and the
// thunder as the storm leaves. Listeners are told at once, inside the click
// or key press, so the browser lets the sound start.
import { SOUND, START, readOn, step, type SoundEvent, type SoundState } from "@/lib/sound";

type Fn = (s: SoundState) => void;

let state: SoundState = START;
let loaded = false;
const fns = new Set<Fn>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  let v: string | null = null;
  try {
    v = window.localStorage.getItem(SOUND.key);
  } catch {}
  state = step(state, { type: "load", on: readOn(v) });
}

export const sound = {
  get(): SoundState {
    load();
    return state;
  },
  server(): SoundState {
    return START;
  },
  subscribe(fn: Fn) {
    load();
    fns.add(fn);
    return () => {
      fns.delete(fn);
    };
  },
  send(e: SoundEvent) {
    load();
    const next = step(state, e);
    if (next === state) return;
    const was = state.on;
    state = next;
    if (state.on !== was) {
      try {
        window.localStorage.setItem(SOUND.key, state.on ? "1" : "0");
      } catch {}
    }
    fns.forEach((f) => f(state));
  },
};

/** What the moving scene tells the sound, written every frame. */
export const scene = {
  cover: 0,
  zoom: 0,
  thunder: new Set<() => void>(),
  clearing() {
    scene.thunder.forEach((f) => f());
  },
};
