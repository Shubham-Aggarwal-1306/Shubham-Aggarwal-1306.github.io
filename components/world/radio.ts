// The radio set on the hut wall: the console itself. Ported from the approved
// canvas (World board, Dec 15 2026). His words Dec 15 2026: "I want the radio
// to come in focus with the scroll and that three js component itself should
// be interactable"; "the main radio screen can be made a little more bigger".
//
// Two copies share one layout: a plain one in the city, drawn through the
// ASCII pass from afar, and a sharp one in its own scene, drawn on top once
// the camera is close, which takes clicks and shows the answers.
import * as THREE from "three";
import type { RadioBox } from "@/lib/radioFrame";
import { OFF_BAND, STATIONS, type RadioState } from "@/lib/radio";

/** A part of the radio under the pointer. */
export type Hit = { kind: "preset" | "dial" | "tune" | "vol" | "key" | "screen"; i?: number };

export type RadioFocus = { preset: number; input: boolean; key: boolean };

export type RadioKit = {
  /** The sharp copy's own scene, drawn over the ASCII. */
  ov: THREE.Scene;
  hits: THREE.Object3D[];
  /** The layout in use: its size in world units, and where its screen and transmit key sit. */
  size(): RadioBox;
  st: RadioState;
  focus: RadioFocus;
  hover: Hit | null;
  /** 0 to 1: how far the sharp copy has faded in. */
  fade: number;
  phone: boolean;
  set(s: RadioState): void;
  useLayout(name: "wide" | "tall"): void;
  pressed(h: Hit): void;
  tick(f: { t: number; radio: number }, cam: THREE.Camera, view: { w: number; dpr: number; phone: boolean }): void;
  dispose(): void;
};

type Layout = {
  W: number;
  H: number;
  top: [number, number, number];
  lamp: [number, number];
  dial: [number, number];
  grille: [number, number, number];
  knobs: [number, number][];
  klY: number;
  scr: [number, number, number, number];
  pw: number;
  ph: number;
  presets: [number, number][];
  key: [number, number, number, number];
  feet: number;
};

// two layouts: wide for landscape screens, an upright handset for phones
const LAY: Record<"wide" | "tall", Layout> = {
  wide: {
    W: 3.8,
    H: 2.6,
    top: [-0.14, 1.1, 3.2],
    lamp: [1.66, 1.1],
    dial: [0.76, 3.4],
    grille: [-1.33, 0.15, 0.36],
    knobs: [
      [-1.57, -0.45],
      [-1.09, -0.45],
    ],
    klY: -0.66,
    scr: [0.52, -0.14, 2.44, 1.3],
    pw: 0.36,
    ph: 0.2,
    presets: [0, 1, 2, 3, 4, 5].map((i) => [-1.62 + i * 0.42, -1.0] as [number, number]),
    key: [1.27, -1.0, 0.96, 0.2],
    feet: 1.4,
  },
  tall: {
    W: 2.3,
    H: 3.9,
    top: [-0.1, 1.76, 1.86],
    lamp: [0.98, 1.76],
    dial: [1.46, 2.0],
    grille: [0, 0.98, 0.27],
    knobs: [
      [-0.72, 1.0],
      [0.72, 1.0],
    ],
    klY: 0.72,
    scr: [0, -0.17, 2.04, 1.48],
    pw: 0.62,
    ph: 0.22,
    presets: [0, 1, 2, 3, 4, 5].map((i) => [-0.7 + (i % 3) * 0.7, i < 3 ? -1.1 : -1.39] as [number, number]),
    key: [0, -1.72, 2.04, 0.24],
    feet: 0.8,
  },
};

/** Where each station sits along the dial strip, 0 to 1; the last is off the band. */
export const DIAL_STOPS = [0.07, 0.24, 0.42, 0.58, 0.75, 0.92, 0.99];

type Part = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial | THREE.MeshStandardMaterial>;

type Copy = {
  g: THREE.Group;
  presets: { b: Part; lab: Part; z: number }[];
  hits: THREE.Object3D[];
  lamp: Part;
  needle: Part;
  knobs: THREE.Group[];
  kl: Part[];
  screen: Part;
  key: Part;
  top: Part;
  dial: Part;
  gr: Part;
  keyLab: Part;
};

// The answer states from the radio states board: live is green, the log grey, offline amber
const TAGS: Record<string, [string, string]> = {
  live: ["LIVE · WRITTEN JUST NOW", "#4ade80"],
  log: ["FROM THE LOG · ASKED BEFORE", "#8a9a90"],
  offline: ["OFFLINE · SAVED ANSWER", "#ffa733"],
};
/** A live answer types itself out at this many characters a second. */
const TYPE_CPS = 90;

const mk = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
const tex = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
};

export function createRadioKit(
  scene: THREE.Scene,
  std: (c: number, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial,
  basic: (c: number, o?: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial,
  RAD: THREE.Vector3,
  font: string,
  lightScale: number,
  lampScale: number,
): RadioKit {
  const FONT = font;
  const ov = new THREE.Scene();
  ov.add(new THREE.HemisphereLight(0xe8f2ea, 0x0a0f0c, 0.75 * lightScale));
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.9 * lightScale);
  keyLight.position.set(RAD.x - 4, RAD.y + 6, RAD.z + 9);
  ov.add(keyLight);
  const ovLamp = new THREE.PointLight(0xffa733, 0, 3.5, 2);
  ovLamp.position.set(RAD.x + 1.66, RAD.y + 1.1, RAD.z + 0.9);
  ov.add(ovLamp);
  const mats: THREE.Material[] = [];
  const own = <M extends THREE.Material>(m: M, op = 1): M => {
    m.transparent = true;
    (m as unknown as { fog: boolean }).fog = false;
    m.userData.op = op;
    mats.push(m);
    return m;
  };

  let L = LAY.wide;
  const build = (crisp: boolean): Copy => {
    const g = new THREE.Group();
    g.position.copy(RAD);
    const hits: THREE.Object3D[] = [];
    const M = (c: number, o?: THREE.MeshStandardMaterialParameters) =>
      crisp
        ? own(new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0.18, flatShading: true, ...o }))
        : std(c, o);
    const B = (c: number) => (crisp ? own(new THREE.MeshBasicMaterial({ color: c })) : basic(c));
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
      const o = new THREE.Mesh(geo, m) as unknown as Part;
      o.position.set(x, y, z);
      g.add(o);
      return o;
    };
    const bx = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) =>
      add(new THREE.BoxGeometry(w, h, d), m, x, y, z);
    const edge = (o: THREE.Mesh, col: number, op: number) => {
      if (!crisp) return;
      const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 20), own(new THREE.LineBasicMaterial({ color: col }), op));
      l.position.copy(o.position);
      l.rotation.copy(o.rotation);
      g.add(l);
    };
    const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number) =>
      add(new THREE.PlaneGeometry(w, h), m, x, y, z);
    const H2 = L.H / 2;
    // cabinet, face plate, feet
    const body = bx(L.W, L.H, 1.0, M(crisp ? 0x121814 : 0x5c5c5c), 0, 0, 0);
    edge(body, 0x22c55e, 0.55);
    bx(L.W - 0.18, L.H - 0.18, 0.04, M(crisp ? 0x18201b : 0x6e6e6e), 0, 0, 0.51);
    [-L.feet, L.feet].forEach((x) => {
      const f = bx(0.5, 0.16, 0.7, M(crisp ? 0x0d110e : 0x4a4a4a), x, -H2 - 0.08, 0);
      edge(f, 0x166534, 0.5);
    });
    // antenna, as in the ASCII drawing: two rods in a V
    [-1, 1].forEach((s) => {
      const r = add(new THREE.CylinderGeometry(0.022, 0.03, 1.0, 6), M(crisp ? 0x9aa39d : 0xb0b0b0), s * 0.49, H2 + 0.44, -0.15);
      r.rotation.z = -s * 0.5;
      add(new THREE.SphereGeometry(0.05, 8, 6), M(crisp ? 0xcfd8d2 : 0xc8c8c8), s * 0.73, H2 + 0.88, -0.15);
    });
    bx(0.5, 0.1, 0.3, M(crisp ? 0x2a332d : 0x7a7a7a), 0, H2 + 0.04, -0.15);
    // top bar with the name, and the on-air lamp
    const top = plane(L.top[2], 0.2, crisp ? B(0xffffff) : basic(0x8a8a8a), L.top[0], L.top[1], 0.535);
    const lamp = add(new THREE.SphereGeometry(0.06, 12, 8), B(0x5a3a10), L.lamp[0], L.lamp[1], 0.56);
    // the dial window, its station names, and the needle
    const DWl = L.dial[1];
    const dial = plane(DWl, 0.34, crisp ? B(0xffffff) : basic(0x9c9c9c), 0, L.dial[0], 0.535);
    dial.userData.kind = "dial";
    hits.push(dial);
    if (crisp) {
      const fr = bx(DWl + 0.06, 0.4, 0.02, M(0x0b110d), 0, L.dial[0], 0.515);
      edge(fr, 0x22c55e, 0.5);
    }
    const needle = bx(0.028, 0.17, 0.02, B(crisp ? 0xff5a4f : 0xffffff), -DWl / 2 + DWl * DIAL_STOPS[0], L.dial[0] - 0.07, 0.55);
    // the speaker grille and two knobs
    const gr = add(new THREE.CircleGeometry(L.grille[2], 40), crisp ? B(0xffffff) : basic(0x7a7a7a), L.grille[0], L.grille[1], 0.535);
    if (crisp) {
      const ring = add(new THREE.TorusGeometry(L.grille[2] + 0.02, 0.025, 6, 40), M(0x2a332d), L.grille[0], L.grille[1], 0.535);
      edge(ring, 0x166534, 0.35);
    }
    const knobs = L.knobs.map((kp, i) => {
      const k = new THREE.Group();
      k.position.set(kp[0], kp[1], 0.6);
      g.add(k);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.145, 0.14, 20), M(crisp ? 0x262f29 : 0x9a9a9a));
      c.rotation.x = Math.PI / 2;
      k.add(c);
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.1, 0.02), B(crisp ? 0x4ade80 : 0xffffff));
      mark.position.set(0, 0.06, 0.075);
      k.add(mark);
      c.userData.kind = i === 0 ? "vol" : "tune";
      hits.push(c);
      if (crisp) {
        const l = new THREE.LineSegments(new THREE.EdgesGeometry(c.geometry, 30), own(new THREE.LineBasicMaterial({ color: 0x22c55e }), 0.45));
        l.rotation.copy(c.rotation);
        k.add(l);
      }
      return k;
    });
    const kl = L.knobs.map((kp) => {
      const p = plane(0.5, 0.12, crisp ? B(0xffffff) : basic(0x6e6e6e), kp[0], L.klY, 0.535);
      p.visible = crisp;
      return p;
    });
    // the screen, in a bezel
    const S = L.scr;
    const bez = bx(S[2] + 0.1, S[3] + 0.1, 0.03, M(crisp ? 0x0a120d : 0x3c3c3c), S[0], S[1], 0.515);
    edge(bez, 0x22c55e, 0.7);
    const screen = plane(S[2], S[3], crisp ? B(0xffffff) : basic(0x2f8a52), S[0], S[1], 0.538);
    screen.userData.kind = "screen";
    hits.push(screen);
    // six presets and the transmit key
    const presets = L.presets.map((pp, i) => {
      const b = bx(L.pw, L.ph, 0.1, M(crisp ? 0x1d2a22 : 0xa0a0a0, crisp ? { emissive: 0x000000 } : undefined), pp[0], pp[1], 0.56);
      b.userData.kind = "preset";
      b.userData.i = i;
      hits.push(b);
      edge(b, 0x22c55e, 0.5);
      const lab = plane(L.pw - 0.02, L.ph - 0.02, crisp ? B(0xffffff) : basic(0xa0a0a0), pp[0], pp[1], 0.612);
      lab.visible = crisp;
      return { b, lab, z: 0.56 };
    });
    const K = L.key;
    const key = bx(
      K[2],
      K[3],
      0.1,
      M(crisp ? 0x4ade80 : 0xc8c8c8, crisp ? { emissive: 0x000000, roughness: 0.8, metalness: 0 } : undefined),
      K[0],
      K[1],
      0.56,
    );
    key.userData.kind = "key";
    hits.push(key);
    edge(key, 0x86efac, 0.6);
    const keyLab = plane(K[2] - 0.04, K[3] - 0.02, crisp ? B(0xffffff) : basic(0xc8c8c8), K[0], K[1], 0.612);
    keyLab.visible = crisp;
    return { g, presets, hits, lamp, needle, knobs, kl, screen, key, top, dial, gr, keyLab };
  };

  let coarse: Copy | null = null;
  let sharp: Copy | null = null;
  let layName = "";
  const free = (o: THREE.Object3D) =>
    o.traverse((n) => {
      const m = n as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as (THREE.Material & { map?: THREE.Texture | null }) | undefined;
      if (mat) {
        mat.map?.dispose();
        mat.dispose();
      }
    });

  // fixed labels, drawn for each layout
  const label = (w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const c = mk(w, h);
    draw(c.getContext("2d")!, w, h);
    return tex(c);
  };
  const fitW = (pw: number, ph: number, base: number): [number, number] => [base, Math.max(32, Math.round((base * ph) / pw))];
  const setMap = (p: Part, t: THREE.Texture) => {
    const m = p.material as THREE.MeshBasicMaterial;
    m.map?.dispose();
    m.map = t;
    m.needsUpdate = true;
  };
  let dialC: HTMLCanvasElement | null = null;
  const dress = (S: Copy) => {
    const tw = fitW(L.top[2], 0.2, 1024);
    setMap(
      S.top,
      label(tw[0], tw[1], (x, w, h) => {
        x.clearRect(0, 0, w, h);
        x.textBaseline = "middle";
        const fs = h * 0.5;
        x.font = `600 ${fs}px ${FONT}`;
        x.fillStyle = "#e6ffee";
        x.fillText("SA-06 · RADIO HUT", 6, h / 2);
        x.font = `500 ${fs * 0.78}px ${FONT}`;
        x.fillStyle = "#5f8c6e";
        x.textAlign = "right";
        x.fillText(L === LAY.wide ? "SIGNAL ▮▮▮▮▯   ON AIR" : "ON AIR", w - 6, h / 2);
      }),
    );
    setMap(
      S.gr,
      label(256, 256, (x, w, h) => {
        x.fillStyle = "#0d130f";
        x.fillRect(0, 0, w, h);
        for (let yy = 10; yy < h; yy += 15)
          for (let xx = 10 + ((yy / 15) % 2) * 7; xx < w; xx += 15) {
            const d = Math.hypot(xx - w / 2, yy - h / 2);
            if (d > w / 2 - 14) continue;
            x.fillStyle = d < w * 0.28 ? "#2e4a38" : "#22362a";
            x.beginPath();
            x.arc(xx, yy, 3.4, 0, Math.PI * 2);
            x.fill();
          }
      }),
    );
    ["VOL", "TUNE"].forEach((t, i) => {
      setMap(
        S.kl[i],
        label(256, 62, (x, w, h) => {
          x.clearRect(0, 0, w, h);
          x.textBaseline = "middle";
          x.textAlign = "center";
          x.font = `500 30px ${FONT}`;
          x.fillStyle = "#5f8c6e";
          x.fillText(t, w / 2, h / 2);
        }),
      );
    });
    const pw = fitW(L.pw - 0.02, L.ph - 0.02, 320);
    S.presets.forEach((p, i) => {
      setMap(
        p.lab,
        label(pw[0], pw[1], (x, w, h) => {
          x.clearRect(0, 0, w, h);
          x.textBaseline = "middle";
          x.textAlign = "center";
          const t = STATIONS[i].key.toUpperCase();
          let fs = h * 0.42;
          x.font = `600 ${fs}px ${FONT}`;
          while (x.measureText(t).width > w * 0.84) {
            fs *= 0.92;
            x.font = `600 ${fs}px ${FONT}`;
          }
          x.fillStyle = "#d9f7e3";
          x.fillText(t, w / 2, h / 2 + 2);
        }),
      );
    });
    const kw = fitW(L.key[2] - 0.04, L.key[3] - 0.02, 640);
    setMap(
      S.keyLab,
      label(kw[0], kw[1], (x, w, h) => {
        x.clearRect(0, 0, w, h);
        x.textBaseline = "middle";
        x.textAlign = "center";
        x.font = `700 ${h * 0.44}px ${FONT}`;
        x.fillStyle = "#06100a";
        x.fillText("TRANSMIT ›", w / 2, h / 2 + 2);
      }),
    );
    dialC = mk(1024, Math.round((1024 * 0.34) / L.dial[1]));
    setMap(S.dial, tex(dialC));
  };
  // the dial strip: redrawn when the station changes
  const drawDial = (cur: number) => {
    if (!dialC || !sharp) return;
    const x = dialC.getContext("2d")!;
    const w = dialC.width;
    const h = dialC.height;
    x.fillStyle = "#0b120d";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#2e4a38";
    for (let i = 0; i <= 60; i++) {
      const tx = 10 + ((w - 20) * i) / 60;
      x.fillRect(tx, h - (i % 5 ? 22 : 36), 2, i % 5 ? 14 : 28);
    }
    x.textBaseline = "top";
    x.textAlign = "center";
    const dfs = Math.min(h * 0.3, L === LAY.wide ? 32 : 33);
    STATIONS.forEach((s, i) => {
      x.font = `${i === cur ? "700" : "500"} ${dfs}px ${FONT}`;
      x.fillStyle = i === cur ? "#86efac" : "#5f8c6e";
      x.fillText(s.dial, w * DIAL_STOPS[i], h * 0.12);
    });
    (sharp.dial.material as THREE.MeshBasicMaterial).map!.needsUpdate = true;
  };

  // the screen: sized to how large it shows, so its words stay sharp
  const scr: { cv: HTMLCanvasElement | null; k: number; cssW: number } = { cv: null, k: 1, cssW: 0 };
  const sizeScreen = (cssW: number, dpr: number) => {
    if (!sharp) return false;
    const cw = Math.max(512, Math.min(2048, Math.round(cssW * dpr)));
    // the screen is first measured while the camera is still far off, so its
    // type scale follows the size it shows at now, even when the canvas itself
    // is kept (it is never under 512 pixels wide). Without this the words were
    // drawn for a tiny screen and came out three times too big on a phone.
    if (scr.cv && Math.abs(cw - scr.cv.width) / scr.cv.width < 0.12) {
      if (Math.abs(cssW - scr.cssW) / Math.max(1, scr.cssW) < 0.06) return false;
      scr.k = scr.cv.width / Math.max(1, cssW);
      scr.cssW = cssW;
      return true;
    }
    scr.cv = mk(cw, Math.round((cw * L.scr[3]) / L.scr[2]));
    scr.k = cw / Math.max(1, cssW);
    scr.cssW = cssW;
    setMap(sharp.screen, tex(scr.cv));
    return true;
  };
  const wrap = (x: CanvasRenderingContext2D, s: string, maxW: number) => {
    const out: string[] = [];
    s.split(/\n/).forEach((para) => {
      let line = "";
      // a word wider than the screen is broken across lines, never clipped
      const words: string[] = [];
      para.split(" ").forEach((wd) => {
        let rest = wd;
        while (rest.length > 1 && x.measureText(rest).width > maxW) {
          let n = rest.length - 1;
          while (n > 1 && x.measureText(rest.slice(0, n)).width > maxW) n--;
          words.push(rest.slice(0, n));
          rest = rest.slice(n);
        }
        words.push(rest);
      });
      words.forEach((wd) => {
        const t = line ? `${line} ${wd}` : wd;
        if (x.measureText(t).width > maxW && line) {
          out.push(line);
          line = wd;
        } else line = t;
      });
      out.push(line);
    });
    return out;
  };

  const st0: RadioState = { q: "", log: [], err: false, st: 0, tx: false, rx: false, v: -1 };
  // when each live answer first showed, so it can type itself out
  const born = new Map<number, number>();
  let typing = false;
  let t = 0;
  let dirty = true;
  let cur = -1;
  let blink = true;
  let nx = 0;
  let fk = "";
  let press: (Hit & { t: number }) | null = null;
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();

  const drawScreen = () => {
    if (!scr.cv || !sharp) return;
    const x = scr.cv.getContext("2d")!;
    const w = scr.cv.width;
    const h = scr.cv.height;
    const k = scr.k;
    const s = R.st;
    x.fillStyle = "#06100a";
    x.fillRect(0, 0, w, h);
    const glow = x.createRadialGradient(w / 2, h * 0.45, h * 0.05, w / 2, h / 2, w * 0.7);
    glow.addColorStop(0, "rgba(74,222,128,0.08)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = glow;
    x.fillRect(0, 0, w, h);
    const fs = Math.max(R.phone ? 12.5 : 11.5, Math.min(15, scr.cssW / 44)) * k;
    const lh = fs * 1.5;
    const pad = (R.phone ? 12 : scr.cssW < 500 ? 12 : 18) * k;
    x.textBaseline = "top";
    x.textAlign = "left";
    x.font = `500 ${fs * 0.72}px ${FONT}`;
    x.fillStyle = "#3f7a55";
    // the heading shortens rather than running off the screen
    const dots = ".".repeat(1 + (Math.floor(t * 3) % 3));
    const heads = s.rx ? [`RX · receiving ${dots}`, `RX ${dots}`] : ["RX · answers from this page only", "RX · from this page", "RX"];
    const head = heads.find((c) => x.measureText(c).width <= w - pad * 2) ?? "RX";
    if (s.rx) dirty = true;
    x.fillText(head, pad, pad * 0.75);
    // the TX line
    const txH = fs * 2.3;
    const txY = h - pad - txH;
    const txW = w - pad * 2;
    x.strokeStyle = s.err ? "#ffa733" : R.focus.input ? "#4ade80" : "#24432f";
    x.lineWidth = Math.max(1, 1.6 * k);
    const r = 6 * k;
    x.beginPath();
    x.moveTo(pad + r, txY);
    x.arcTo(pad + txW, txY, pad + txW, txY + txH, r);
    x.arcTo(pad + txW, txY + txH, pad, txY + txH, r);
    x.arcTo(pad, txY + txH, pad, txY, r);
    x.arcTo(pad, txY, pad + txW, txY, r);
    x.closePath();
    x.stroke();
    x.font = `600 ${fs}px ${FONT}`;
    x.fillStyle = "#4ade80";
    const ty = txY + (txH - fs) / 2;
    x.fillText("TX ›", pad + 10 * k, ty);
    const tx0 = pad + 10 * k + x.measureText("TX › ").width;
    x.font = `500 ${fs}px ${FONT}`;
    let shown = s.q || "";
    let col = "#e6ffee";
    if (s.rx) {
      shown = `receiving ${"▮▮▮▮".slice(0, 1 + (Math.floor(t * 8) % 4))}`;
      col = "#86efac";
      dirty = true;
    } else if (s.tx) {
      shown = `transmitting ${"▮▮▮▮".slice(0, 1 + (Math.floor(t * 8) % 4))}`;
      col = "#86efac";
      dirty = true;
    } else if (!shown) {
      shown = s.err
        ? "type a question first"
        : R.focus.input
          ? ""
          : R.phone
            ? "tap here to type, or press a preset"
            : "type a question, or press a preset";
      col = s.err ? "#ffa733" : "#4f7a5e";
    }
    const room = pad + txW - 10 * k - tx0;
    if (!s.q && !s.tx && shown) {
      for (const c of [shown, "type or press a preset", "type here"]) {
        shown = c;
        if (x.measureText(c).width <= room - fs) break;
      }
    }
    while (shown && x.measureText(shown).width > room - fs) shown = shown.slice(1);
    x.fillStyle = col;
    x.fillText(shown, tx0, ty);
    if (R.focus.input && blink && !s.tx) {
      const cx = tx0 + (s.q ? x.measureText(shown).width + 2 * k : 0);
      x.fillStyle = "#4ade80";
      x.fillRect(cx, ty - fs * 0.05, fs * 0.6, fs * 1.15);
    }
    // the log, newest at the bottom, oldest cut off at the top
    const maxW = w - pad * 2;
    const top = pad * 0.75 + fs * 1.6;
    const bottom = txY - fs * 0.7;
    type Row = { ln?: string; q?: boolean; tag?: [string, string]; gap?: boolean };
    const rows: Row[] = [];
    typing = false;
    s.log.forEach((m) => {
      x.font = `500 ${fs}px ${FONT}`;
      if (!m.q && m.src && TAGS[m.src]) rows.push({ tag: TAGS[m.src] });
      let txt = m.t;
      if (m.src === "live") {
        if (!born.has(m.n)) born.set(m.n, t);
        const k = Math.floor((t - (born.get(m.n) ?? t)) * TYPE_CPS);
        if (k < txt.length) {
          txt = txt.slice(0, k);
          typing = true;
        }
      }
      wrap(x, txt, maxW).forEach((ln) => rows.push({ ln, q: m.q }));
      if (!m.q) rows.push({ gap: true });
    });
    if (rows.length && rows[rows.length - 1].gap) rows.pop();
    let y = bottom;
    for (let i = rows.length - 1; i >= 0; i--) {
      const rw = rows[i];
      const hh = rw.gap ? lh * 0.45 : rw.tag ? lh * 0.8 : lh;
      if (y - hh < top) break;
      y -= hh;
      if (rw.gap) continue;
      if (rw.tag) {
        x.font = `600 ${fs * 0.76}px ${FONT}`;
        x.fillStyle = rw.tag[1];
        x.fillText(rw.tag[0], pad, y + (hh - fs * 0.76) / 2);
        continue;
      }
      x.font = `500 ${fs}px ${FONT}`;
      x.fillStyle = rw.q ? "#7fbf95" : "#e6ffee";
      x.fillText(rw.ln ?? "", pad, y + (lh - fs) / 2);
    }
    // static when the needle is off the band
    if (s.st === OFF_BAND && s.tx) {
      for (let i = 0; i < 900; i++) {
        x.fillStyle = `rgba(134,239,172,${Math.random() * 0.35})`;
        x.fillRect(Math.random() * w, Math.random() * h, 2 * k, 1.2 * k);
      }
    }
    if (typing) dirty = true;
    x.fillStyle = "rgba(0,0,0,0.22)";
    for (let yy = 0; yy < h; yy += 3 * k) x.fillRect(0, yy, w, Math.max(1, k * 0.9));
    (sharp.screen.material as THREE.MeshBasicMaterial).map!.needsUpdate = true;
  };

  const emissive = (p: Part, hex: number) => (p.material as THREE.MeshStandardMaterial).emissive.setHex(hex);
  const colour = (p: Part, hex: number) => p.material.color.setHex(hex);

  const R: RadioKit = {
    ov,
    hits: [],
    size: () => ({ W: L.W, H: L.H, scr: L.scr, key: L.key }),
    st: st0,
    focus: { preset: -1, input: false, key: false },
    hover: null,
    fade: 0,
    phone: false,
    set(s) {
      R.st = s;
      dirty = true;
    },
    // switch between the wide set and the upright handset, rebuilding both copies
    useLayout(name) {
      if (name === layName) return;
      layName = name;
      L = LAY[name];
      if (coarse) {
        scene.remove(coarse.g);
        free(coarse.g);
      }
      if (sharp) {
        ov.remove(sharp.g);
        free(sharp.g);
      }
      coarse = build(false);
      scene.add(coarse.g);
      mats.length = 0;
      sharp = build(true);
      ov.add(sharp.g);
      R.hits = sharp.hits;
      scr.cv = null;
      cur = -1;
      dirty = true;
      nx = -L.dial[1] / 2 + L.dial[1] * DIAL_STOPS[Math.min(OFF_BAND, R.st.st)];
      dress(sharp);
    },
    pressed(h) {
      press = { ...h, t };
    },
    tick(f, cam, view) {
      if (!coarse || !sharp) return;
      const dt = Math.min(0.1, Math.max(0, f.t - t));
      t = f.t;
      R.phone = view.phone;
      const a = Math.min(1, Math.max(0, f.radio || 0));
      R.fade = a;
      mats.forEach((m) => {
        m.opacity = (m.userData.op as number) * a;
        m.visible = a > 0.01;
      });
      // the needle swings to the station; off the band it shivers on static
      const st = R.st.st;
      const DWl = L.dial[1];
      const tgt = -DWl / 2 + DWl * DIAL_STOPS[Math.min(OFF_BAND, Math.max(0, st))] + (st === OFF_BAND ? Math.sin(t * 31) * 0.012 : 0);
      nx += (tgt - nx) * Math.min(1, dt * 5);
      coarse.needle.position.x = sharp.needle.position.x = nx;
      const tune = ((nx + DWl / 2) / DWl) * Math.PI * 1.6 - 0.8;
      coarse.knobs[1].rotation.z = sharp.knobs[1].rotation.z = -tune;
      if (st !== cur) {
        cur = st;
        drawDial(st);
      }
      // the lamp burns while it transmits
      const on = R.st.tx ? 0.75 + 0.25 * Math.sin(t * 18) : 0;
      colour(sharp.lamp, on ? 0xffa733 : 0x4a3214);
      colour(coarse.lamp, on ? 0xffa733 : 0x3a2a10);
      ovLamp.intensity = on * 1.6 * a * lampScale;
      // presets and the key light up on hover, keyboard focus and press
      const pr = press && t - press.t < 0.22 ? press : null;
      if (press && !pr) press = null;
      sharp.presets.forEach((p, i) => {
        const down = !!pr && (pr.kind === "preset" || pr.kind === "dial") && pr.i === i;
        const lit = (R.hover?.kind === "preset" && R.hover.i === i) || R.focus.preset === i;
        emissive(p.b, down ? 0x2fae63 : lit ? 0x1f6b3d : i === cur && cur < OFF_BAND ? 0x123d24 : 0x000000);
        const z = p.z - (down ? 0.035 : 0);
        p.b.position.z = z;
        p.lab.position.z = z + 0.052;
      });
      const kd = pr?.kind === "key";
      emissive(sharp.key, kd ? 0x4ade80 : R.hover?.kind === "key" || R.focus.key ? 0x2a6b42 : 0x0a2a16);
      sharp.key.position.z = 0.56 - (kd ? 0.035 : 0);
      sharp.keyLab.position.z = sharp.key.position.z + 0.052;
      if (pr?.kind === "vol") sharp.knobs[0].rotation.z = coarse.knobs[0].rotation.z = -0.6 * Math.sin((t - pr.t) * 14);
      // size the screen to how large it shows now, then redraw it when anything on it changed
      if (a > 0.01) {
        const S = L.scr;
        v1.set(RAD.x + S[0] - S[2] / 2, RAD.y + S[1], RAD.z + 0.538).project(cam);
        v2.set(RAD.x + S[0] + S[2] / 2, RAD.y + S[1], RAD.z + 0.538).project(cam);
        const css = (Math.abs(v2.x - v1.x) / 2) * view.w;
        if (sizeScreen(css, view.dpr || 1)) dirty = true;
        const bl = Math.floor(t * 1.9) % 2 === 0;
        if (bl !== blink) {
          blink = bl;
          if (R.focus.input) dirty = true;
        }
        const k = `${R.focus.input}:${R.phone}`;
        if (k !== fk) {
          fk = k;
          dirty = true;
        }
        if (dirty) {
          dirty = false;
          drawScreen();
        }
      }
    },
    dispose() {
      if (coarse) free(coarse.g);
      if (sharp) free(sharp.g);
    },
  };
  R.useLayout("wide");
  return R;
}
