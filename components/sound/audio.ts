// Every sound on the site, made in the browser with Web Audio from filtered
// noise and simple tones, so there are no audio files to license or load.
// Each place is a voice: a steady bed, and sometimes a short sound at random
// gaps. lib/sound.ts decides how loud each voice is.
import { nextGap } from "@/lib/sound";

type Ctx = AudioContext;
type Hit = (ctx: Ctx, out: AudioNode, at: number) => void;
type Recipe = {
  /** Builds the steady bed into out; returns what to stop. */
  bed(ctx: Ctx, out: AudioNode, noise: AudioBuffer): AudioScheduledSourceNode[];
  /** A short sound now and then, at a random gap in seconds. */
  every?: readonly [number, number];
  hit?: Hit;
};

type Voice = { gain: GainNode; target: number; next: number; srcs: AudioScheduledSourceNode[]; r: Recipe };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// ---- small building blocks ----

function noiseSrc(ctx: Ctx, buf: AudioBuffer) {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  s.start(ctx.currentTime, Math.random() * buf.duration);
  return s;
}

function filt(ctx: Ctx, type: BiquadFilterType, f: number, q = 0.7) {
  const n = ctx.createBiquadFilter();
  n.type = type;
  n.frequency.value = f;
  n.Q.value = q;
  return n;
}

function chain(...nodes: AudioNode[]) {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
  return nodes[nodes.length - 1];
}

/** A slow wobble on a value: base ± depth at hz. */
function lfo(ctx: Ctx, param: AudioParam, base: number, depth: number, hz: number) {
  param.value = base;
  const o = ctx.createOscillator();
  o.frequency.value = hz;
  const g = ctx.createGain();
  g.gain.value = depth;
  o.connect(g).connect(param);
  o.start();
  return o;
}

function tone(ctx: Ctx, type: OscillatorType, f: number) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = f;
  o.start();
  return o;
}

/** A noise bed through a filter, at a level, with an optional swell. */
function bedOf(type: BiquadFilterType, f: number, q: number, level: number, swell?: { hz: number; depth: number }, fwob?: { hz: number; depth: number }) {
  return (ctx: Ctx, out: AudioNode, noise: AudioBuffer) => {
    const s = noiseSrc(ctx, noise);
    const fl = filt(ctx, type, f, q);
    const g = ctx.createGain();
    const srcs: AudioScheduledSourceNode[] = [s];
    if (swell) srcs.push(lfo(ctx, g.gain, level, level * swell.depth, swell.hz));
    else g.gain.value = level;
    if (fwob) srcs.push(lfo(ctx, fl.frequency, f, f * fwob.depth, fwob.hz));
    chain(s, fl, g, out);
    return srcs;
  };
}

/** Several beds summed. */
function beds(...bs: Recipe["bed"][]): Recipe["bed"] {
  return (ctx, out, noise) => bs.flatMap((b) => b(ctx, out, noise));
}

/** A burst of filtered noise with a fast attack and a decay. */
function burst(ctx: Ctx, out: AudioNode, at: number, o: { type: BiquadFilterType; f: number; q?: number; level: number; dur: number; to?: number }) {
  const len = Math.max(0.02, o.dur + 0.05);
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const fl = filt(ctx, o.type, o.f, o.q ?? 1);
  if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, at + o.dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(o.level, at + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
  chain(s, fl, g, out);
  s.start(at);
  s.stop(at + len);
}

/** A tone with a fast attack and a decay, gliding from f to `to`. */
function ping(ctx: Ctx, out: AudioNode, at: number, o: { type?: OscillatorType; f: number; to?: number; level: number; dur: number; attack?: number }) {
  const osc = ctx.createOscillator();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.f, at);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + o.dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(o.level, at + (o.attack ?? 0.006));
  g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
  osc.connect(g).connect(out);
  osc.start(at);
  osc.stop(at + o.dur + 0.05);
}

const drip: Hit = (ctx, out, at) => ping(ctx, out, at, { f: rnd(700, 1000), to: rnd(1500, 2200), level: 0.25, dur: 0.09 });
const clicks = (n: number, gap: [number, number], o: Parameters<typeof burst>[3]): Hit => (ctx, out, at) => {
  let t = at;
  for (let i = 0; i < n; i++) {
    burst(ctx, out, t, { ...o, f: o.f * rnd(0.85, 1.15) });
    t += rnd(gap[0], gap[1]);
  }
};

// ---- the places ----

export const RECIPES = {
  // the storm screen: wind and pouring rain
  storm: {
    bed: beds(bedOf("lowpass", 900, 0.5, 0.7), bedOf("bandpass", 420, 0.8, 0.5, { hz: 0.13, depth: 0.5 }, { hz: 0.09, depth: 0.4 }), bedOf("highpass", 2500, 0.5, 0.35)),
  },
  // one thunder roll as it clears (played by name, not as a bed)
  thunder: {
    bed: () => [],
    hit: (ctx, out, at) => {
      burst(ctx, out, at, { type: "lowpass", f: 180, q: 0.7, level: 0.9, dur: 3.2, to: 60 });
      burst(ctx, out, at + 0.15, { type: "lowpass", f: 400, q: 0.5, level: 0.35, dur: 1.4, to: 90 });
    },
  },
  // the home page, shot by shot
  rain: { bed: beds(bedOf("highpass", 1600, 0.5, 0.6), bedOf("lowpass", 700, 0.5, 0.25)) },
  trickle: { bed: bedOf("bandpass", 2600, 2, 0.45, { hz: 0.4, depth: 0.4 }), every: [1.5, 4], hit: drip },
  rush: {
    bed: bedOf("lowpass", 900, 0.6, 0.8, { hz: 0.07, depth: 0.15 }),
    every: [6, 12],
    hit: (ctx, out, at) => {
      ping(ctx, out, at, { f: 95, to: 60, level: 0.5, dur: 0.6 });
      burst(ctx, out, at, { type: "lowpass", f: 350, level: 0.4, dur: 0.25 });
    },
  },
  flow: { bed: bedOf("lowpass", 420, 0.6, 0.9, { hz: 0.05, depth: 0.1 }) },
  lap: {
    bed: bedOf("lowpass", 650, 0.7, 0.7, { hz: 0.28, depth: 0.6 }),
    every: [4, 9],
    hit: (ctx, out, at) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(rnd(130, 170), at);
      o.frequency.linearRampToValueAtTime(rnd(180, 230), at + 0.45);
      const f = filt(ctx, "bandpass", 900, 4);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(0.08, at + 0.1);
      g.gain.linearRampToValueAtTime(0.0001, at + 0.5);
      chain(o, f, g, out);
      o.start(at);
      o.stop(at + 0.55);
    },
  },
  wind: {
    bed: bedOf("bandpass", 520, 0.8, 0.8, { hz: 0.11, depth: 0.5 }, { hz: 0.07, depth: 0.45 }),
    every: [2, 5],
    hit: clicks(3, [0.07, 0.11], { type: "bandpass", f: 320, q: 1.2, level: 0.35, dur: 0.08 }),
  },
  hut: { bed: bedOf("bandpass", 2800, 0.6, 0.35, { hz: 0.5, depth: 0.3 }) },
  waves: {
    bed: bedOf("lowpass", 800, 0.6, 0.8, { hz: 0.12, depth: 0.75 }),
    every: [3, 5],
    hit: (ctx, out, at) => ping(ctx, out, at, { f: 1400, level: 0.12, dur: 1.2 }),
  },
  pier: {
    bed: bedOf("lowpass", 520, 0.7, 0.6, { hz: 0.33, depth: 0.6 }),
    every: [3, 7],
    hit: (ctx, out, at) => burst(ctx, out, at, { type: "highpass", f: 900, level: 0.3, dur: 0.3, to: 2500 }),
  },
  surf: { bed: bedOf("lowpass", 700, 0.5, 0.95, { hz: 0.08, depth: 0.85 }) },
  // the radio's static, and the 404's
  static: {
    bed: beds(bedOf("bandpass", 3200, 0.5, 0.6, { hz: 3, depth: 0.25 }), bedOf("highpass", 6000, 0.5, 0.2)),
    every: [0.3, 1.4],
    hit: clicks(2, [0.02, 0.06], { type: "highpass", f: 3000, level: 0.2, dur: 0.012 }),
  },
  // the project pages
  "days-of-poker": {
    bed: bedOf("bandpass", 380, 1.1, 0.8, { hz: 0.2, depth: 0.3 }, { hz: 0.15, depth: 0.25 }),
    every: [2, 6],
    hit: (ctx, out, at) => {
      // chips, and sometimes a card riffle
      if (Math.random() < 0.25) clicks(18, [0.018, 0.03], { type: "bandpass", f: 3200, q: 1.5, level: 0.12, dur: 0.02 })(ctx, out, at);
      else clicks(Math.round(rnd(2, 4)), [0.05, 0.1], { type: "bandpass", f: 4200, q: 6, level: 0.4, dur: 0.03 })(ctx, out, at);
    },
  },
  finvault: {
    bed: (ctx, out, noise) => {
      const air = bedOf("lowpass", 1400, 0.5, 0.4)(ctx, out, noise);
      const hum = tone(ctx, "sine", 120);
      const g = ctx.createGain();
      g.gain.value = 0.05;
      hum.connect(g).connect(out);
      return [...air, hum];
    },
    every: [3, 7],
    hit: (ctx, out, at) => {
      if (Math.random() < 0.2) burst(ctx, out, at, { type: "bandpass", f: 1800, q: 0.8, level: 0.2, dur: 0.35 });
      else clicks(Math.round(rnd(5, 14)), [0.07, 0.14], { type: "bandpass", f: 2600, q: 3, level: 0.25, dur: 0.02 })(ctx, out, at);
    },
  },
  "x-ev": {
    bed: (ctx, out) => {
      const g = ctx.createGain();
      const s = [tone(ctx, "sine", 50), tone(ctx, "sine", 100), tone(ctx, "triangle", 150)];
      s.forEach((o) => o.connect(g));
      g.connect(out);
      return [...s, lfo(ctx, g.gain, 0.12, 0.06, 0.05)];
    },
    every: [12, 22],
    hit: (ctx, out, at) => {
      burst(ctx, out, at, { type: "bandpass", f: 2000, q: 2, level: 0.4, dur: 0.03 });
      ping(ctx, out, at + 0.1, { f: 300, to: 900, level: 0.12, dur: 1.5, attack: 0.3 });
    },
  },
  "the-washee": { bed: bedOf("highpass", 2200, 0.5, 0.8, { hz: 0.15, depth: 0.7 }), every: [1.5, 5], hit: drip },
  "ree-studio": {
    bed: bedOf("lowpass", 480, 0.8, 0.9, { hz: 1.7, depth: 0.35 }, { hz: 0.6, depth: 0.3 }),
    every: [4, 9],
    hit: (ctx, out, at) => {
      for (const [f, l] of [[880, 0.18], [1320, 0.1], [2210, 0.07], [3110, 0.04]] as const) ping(ctx, out, at, { type: "sine", f, level: l, dur: 1.4 });
      burst(ctx, out, at, { type: "highpass", f: 2000, level: 0.3, dur: 0.05 });
    },
  },
  "lore-of-toons": {
    bed: (ctx, out, noise) => {
      const wind = bedOf("bandpass", 1200, 0.9, 0.5, { hz: 0.1, depth: 0.5 }, { hz: 0.06, depth: 0.4 })(ctx, out, noise);
      const g = ctx.createGain();
      const pad = [tone(ctx, "sine", 220), tone(ctx, "sine", 277.2)];
      pad.forEach((o) => o.connect(g));
      g.connect(out);
      return [...wind, ...pad, lfo(ctx, g.gain, 0.035, 0.02, 0.07)];
    },
    every: [5, 11],
    hit: (ctx, out, at) => {
      if (Math.random() < 0.3) ping(ctx, out, at, { f: 1760, level: 0.08, dur: 2 });
      else burst(ctx, out, at, { type: "bandpass", f: 2500, q: 0.9, level: 0.2, dur: 0.4, to: 5000 });
    },
  },
} satisfies Record<string, Recipe>;

export type VoiceName = keyof typeof RECIPES;

/** The radio's short sounds. */
const RADIO: Record<"click" | "tune" | "beep", Hit> = {
  click: (ctx, out, at) => burst(ctx, out, at, { type: "bandpass", f: 2400, q: 2, level: 0.35, dur: 0.025 }),
  tune: (ctx, out, at) => {
    burst(ctx, out, at, { type: "bandpass", f: 400, q: 3, level: 0.25, dur: 0.5, to: 3000 });
    ping(ctx, out, at, { f: 1800, to: 900, level: 0.05, dur: 0.45 });
  },
  beep: (ctx, out, at) => {
    ping(ctx, out, at, { type: "square", f: 1000, level: 0.07, dur: 0.1 });
    ping(ctx, out, at + 0.16, { type: "square", f: 1000, level: 0.07, dur: 0.1 });
  },
};

export type Audio = {
  /** Sets each voice's level; a voice not named goes quiet. */
  mix(m: Record<string, number>): void;
  /** Plays the short sounds that are due. */
  tick(): void;
  /** A one-off: thunder, or a radio click, tune or beep. */
  play(name: "thunder" | keyof typeof RADIO): void;
  /** Fades everything in or out; out also lets the device rest. */
  open(on: boolean): void;
  dispose(): void;
};

const MASTER = 0.6;

export function createAudio(): Audio | null {
  const AC = typeof window !== "undefined" ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const voices = new Map<string, Voice>();
  let rest: ReturnType<typeof setTimeout> | undefined;

  const voice = (name: string) => {
    let v = voices.get(name);
    if (v) return v;
    const r = (RECIPES as Record<string, Recipe>)[name];
    if (!r) return null;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(master);
    v = { gain, target: 0, next: ctx.currentTime + (r.every ? nextGap(r.every, Math.random()) : 0), srcs: r.bed(ctx, gain, noise), r };
    voices.set(name, v);
    return v;
  };

  return {
    mix(m) {
      const t = ctx.currentTime;
      for (const [name, g] of Object.entries(m)) {
        if (g <= 0.001 && !voices.has(name)) continue;
        const v = voice(name);
        if (!v) continue;
        if (Math.abs(v.target - g) < 0.002) continue;
        v.target = g;
        v.gain.gain.setTargetAtTime(g, t, 0.25);
      }
      for (const [name, v] of voices) {
        if (name in m || v.target === 0) continue;
        v.target = 0;
        v.gain.gain.setTargetAtTime(0, t, 0.25);
      }
    },
    tick() {
      const t = ctx.currentTime;
      for (const v of voices.values()) {
        const r = v.r;
        if (!r.every || !r.hit || t < v.next) continue;
        v.next = t + nextGap(r.every, Math.random());
        if (v.target > 0.02) r.hit(ctx, v.gain, t + 0.02);
      }
    },
    play(name) {
      const t = ctx.currentTime + 0.01;
      if (name === "thunder") RECIPES.thunder.hit(ctx, master, t);
      else RADIO[name](ctx, master, t);
    },
    open(on) {
      clearTimeout(rest);
      if (on) {
        if (ctx.state !== "running") void ctx.resume();
        master.gain.setTargetAtTime(MASTER, ctx.currentTime, 0.3);
      } else {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
        rest = setTimeout(() => {
          if (ctx.state === "running") void ctx.suspend();
        }, 900);
      }
    },
    dispose() {
      clearTimeout(rest);
      for (const v of voices.values())
        v.srcs.forEach((s) => {
          try {
            s.stop();
          } catch {}
        });
      voices.clear();
      void ctx.close();
    },
  };
}
