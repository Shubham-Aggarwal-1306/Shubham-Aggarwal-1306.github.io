// One art piece per project page, drawn through the same ASCII pass as the
// city. Ported from the approved canvas (World board, art(), Dec 15 2026).
// His words: "each project showcase should have its own art" and "The idea of
// one page for each project was right but I want you to use threejs art there too".
import * as THREE from "three";

export const ART_KEYS = ["days-of-poker", "finvault", "x-ev", "the-washee", "ree-studio", "lore-of-toons"] as const;
export type ArtKey = (typeof ART_KEYS)[number];

export const isArtKey = (k: string): k is ArtKey => (ART_KEYS as readonly string[]).includes(k);

/** Camera shots for the project pages: [turn, distance, lift, look lift]. */
export const SHOTS: readonly (readonly [number, number, number, number])[] = [
  [0, 1, 0, 0],
  [0.95, 0.66, -0.4, -0.3],
  [-0.85, 1.2, 3.4, -0.6],
  [2.25, 0.8, 0.9, 0.2],
];

/** Blends the shot numbers between neighbours, as the camera moves between sections. */
export function shotAt(s: number) {
  const n = SHOTS.length - 1;
  const c = Math.max(0, Math.min(n, s || 0));
  const i = Math.min(n - 1, Math.floor(c));
  const f = c - i;
  const e = f * f * (3 - 2 * f);
  const A = SHOTS[i];
  const B = SHOTS[i + 1];
  return A.map((a, k) => a + (B[k] - a) * e) as [number, number, number, number];
}

export type Art = {
  scene: THREE.Scene;
  exposure: number;
  update(t: number): void;
  /** q: how far down the page, 0 to 1. s: the camera shot, blended. */
  pose(cam: THREE.PerspectiveCamera, q: number, s: number): void;
  dispose(): void;
};

const WARM = 0xffa733;
const WET = 0x1f8a4c;
// The canvas used three's older lighting; these keep the same look (as in city.ts).
const LIGHT_SCALE = Math.PI;
const LAMP_SCALE = Math.PI * 5;

export function createArt(key: ArtKey): Art {
  let seed = 4021 + key.length * 97;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.004);
  const std = (c: number, o?: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0, flatShading: true, ...o });
  const warm = std(WARM, { emissive: 0x7a4100 });
  const G = new THREE.Group();
  scene.add(G);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, p: THREE.Object3D = G) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    p.add(o);
    return o;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, p: THREE.Object3D = G) =>
    add(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const point = (c: number, i: number, d: number) => new THREE.PointLight(c, i * LAMP_SCALE, d, 1);

  scene.add(new THREE.HemisphereLight(0xd8dcd9, 0x080808, 0.32 * LIGHT_SCALE));
  const key1 = new THREE.DirectionalLight(0xffffff, 1.25 * LIGHT_SCALE);
  key1.position.set(-10, 14, 12);
  scene.add(key1);
  const rim = new THREE.DirectionalLight(0xffffff, 0.55 * LIGHT_SCALE);
  rim.position.set(12, 5, -10);
  scene.add(rim);
  // a turntable ring under every piece, so each sits on the same stage
  const ring = add(new THREE.TorusGeometry(10.5, 0.08, 4, 96), std(0x6a6a6a), 0, -3.4, 0, scene);
  ring.rotation.x = Math.PI / 2;
  const dots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), std(0x8a8a8a), 48);
  const M = new THREE.Matrix4();
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    M.makeTranslation(Math.cos(a) * 12, -3.4, Math.sin(a) * 12);
    dots.setMatrixAt(i, M);
  }
  scene.add(dots);
  const car = (p: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    p.add(g);
    const body = std(0xbdbdbd);
    const dark = std(0x4a4a4a);
    box(7, 1.3, 3.2, body, 0, 0, 0, g);
    box(3.8, 1.2, 2.8, std(0xa8a8a8), -0.3, 1.2, 0, g);
    box(3.5, 0.9, 2.9, dark, -0.3, 1.25, 0, g);
    for (const w of [[-2.4, 1.6], [2.4, 1.6], [-2.4, -1.6], [2.4, -1.6]]) {
      const c = add(new THREE.CylinderGeometry(0.75, 0.75, 0.5, 14), dark, w[0], -0.65, w[1], g);
      c.rotation.x = Math.PI / 2;
    }
    box(0.15, 0.35, 0.7, warm, 3.55, 0.1, 1.05, g);
    box(0.15, 0.35, 0.7, warm, 3.55, 0.1, -1.05, g);
    return g;
  };

  let cam = [0, 2.5, 22];
  let look = [0, 0.2, 0];
  let upd: (t: number) => void = () => {};
  let tilt = 0.35;

  if (key === "finvault") {
    // a vault door, its wheel turning, with documents flowing through it
    const door = add(new THREE.CylinderGeometry(5.6, 5.6, 1.1, 44), std(0x4e4e4e), 0, 0.6, 0);
    door.rotation.x = Math.PI / 2;
    add(new THREE.TorusGeometry(5.9, 0.45, 8, 56), std(0xb4b4b4), 0, 0.6, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const b = add(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 10), std(0xd0d0d0), Math.cos(a) * 4.8, 0.6 + Math.sin(a) * 4.8, 0.7);
      b.rotation.x = Math.PI / 2;
    }
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.6, 1.0);
    G.add(wheel);
    add(new THREE.TorusGeometry(2.1, 0.22, 8, 32), std(0xdcdcdc), 0, 0, 0, wheel);
    for (let i = 0; i < 3; i++) {
      const sp = box(4.2, 0.28, 0.28, std(0xc4c4c4), 0, 0, 0, wheel);
      sp.rotation.z = (i * Math.PI) / 3;
    }
    const hub = add(new THREE.CylinderGeometry(0.6, 0.6, 0.6, 16), warm, 0, 0, 0.1, wheel);
    hub.rotation.x = Math.PI / 2;
    box(0.9, 0.5, 0.2, warm, 3.2, -2.9, 0.65);
    const docs: { d: THREE.Mesh; ph: number; r: number }[] = [];
    for (let i = 0; i < 9; i++) docs.push({ d: box(2.0, 2.7, 0.06, std(0xe2e2e2), 0, 0, 0, scene), ph: i / 9, r: 7.6 + rnd() * 1.6 });
    upd = (t) => {
      wheel.rotation.z = t * 0.35;
      for (const o of docs) {
        const a = (t * 0.16 + o.ph) * Math.PI * 2;
        o.d.position.set(Math.cos(a) * o.r, 0.6 + Math.sin(a * 2) * 1.6 + Math.sin(a) * 2.2, Math.sin(a) * o.r * 0.55);
        o.d.rotation.set(0.2, -a + Math.PI / 2, Math.sin(a) * 0.3);
      }
    };
    cam = [0, 2.2, 17];
    look = [0, 0.4, 0];
    tilt = 0.55;
  } else if (key === "x-ev") {
    // a charger, its cable and a car, with charge running down the cable
    add(new THREE.CylinderGeometry(9.5, 9.5, 0.3, 48), std(0x3a3a3a), 0, -3.2, 0);
    box(2, 6.4, 1.4, std(0xa6a6a6), -5.6, 0.1, 0);
    box(1.5, 1.4, 0.1, warm, -5.6, 1.7, 0.75);
    const bolt = new THREE.Shape();
    bolt.moveTo(0.1, 0.9);
    bolt.lineTo(-0.35, 0);
    bolt.lineTo(0.02, 0);
    bolt.lineTo(-0.15, -0.9);
    bolt.lineTo(0.38, 0.12);
    bolt.lineTo(0.02, 0.12);
    bolt.lineTo(0.22, 0.9);
    add(new THREE.ExtrudeGeometry(bolt, { depth: 0.12, bevelEnabled: false }), warm, -5.6, -0.6, 0.72);
    const car1 = car(G, 2.6, -2.1, 0);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.7, 0.4, 0.6),
      new THREE.Vector3(-3.4, -2.6, 1.6),
      new THREE.Vector3(-0.8, -2.9, 2.2),
      new THREE.Vector3(-0.6, -1.9, 1.7),
    ]);
    add(new THREE.TubeGeometry(curve, 48, 0.16, 6, false), std(0x8a8a8a));
    const pulses: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) pulses.push(add(new THREE.SphereGeometry(0.28, 8, 6), warm));
    const glow = point(WARM, 1.2, 9);
    glow.position.set(-5.6, 1.7, 1.6);
    G.add(glow);
    upd = (t) => {
      pulses.forEach((p, i) => curve.getPoint((t * 0.32 + i / 5) % 1, p.position));
      glow.intensity = (1 + 0.3 * Math.sin(t * 2.4)) * LAMP_SCALE;
      car1.position.y = -2.1 + Math.sin(t * 1.2) * 0.03;
    };
    cam = [3, 4, 17];
    look = [0.3, -0.9, 0];
    tilt = 0.45;
  } else if (key === "the-washee") {
    // a car under a moving wash gantry, water falling, foam on the roof
    add(new THREE.CircleGeometry(9.5, 40), std(WET, { emissive: 0x041f10 }), 0, -3.15, 0).rotation.x = -Math.PI / 2;
    car(G, 0, -1.9, 0);
    const gan = new THREE.Group();
    G.add(gan);
    box(0.5, 7.5, 0.5, std(0x9a9a9a), 0, 0.6, 2.9, gan);
    box(0.5, 7.5, 0.5, std(0x9a9a9a), 0, 0.6, -2.9, gan);
    box(0.8, 0.6, 6.4, std(0xb0b0b0), 0, 4.2, 0, gan);
    const roller = add(new THREE.CylinderGeometry(0.75, 0.75, 5.0, 14), std(0x6f6f6f), 1.1, 0.6, 0, gan);
    roller.rotation.x = Math.PI / 2;
    const N = 160;
    const drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), std(0x22c55e, { emissive: 0x0b4a24 }), N);
    G.add(drops);
    const dd: { x: number; z: number; o: number; sp: number }[] = [];
    for (let i = 0; i < N; i++) dd.push({ x: (rnd() - 0.5) * 2.4, z: (rnd() - 0.5) * 5.6, o: rnd() * 7, sp: 5 + rnd() * 3 });
    const foam: { m: THREE.Mesh; x: number; z: number; ph: number }[] = [];
    for (let i = 0; i < 26; i++)
      foam.push({
        m: add(new THREE.SphereGeometry(0.22 + rnd() * 0.25, 7, 5), std(0xffe2b0, { emissive: 0x3a2a10 })),
        x: (rnd() - 0.5) * 5,
        z: (rnd() - 0.5) * 2.4,
        ph: rnd() * 6,
      });
    const V = new THREE.Vector3();
    const Q = new THREE.Quaternion();
    const S = new THREE.Vector3(1, 1, 1);
    upd = (t) => {
      const gx = Math.sin(t * 0.32) * 3.4;
      gan.position.x = gx;
      roller.rotation.y = t * 3;
      dd.forEach((d, i) => {
        const y = 3.9 - ((t * d.sp + d.o) % 7);
        M.compose(V.set(gx + d.x, y, d.z), Q, S);
        drops.setMatrixAt(i, M);
      });
      drops.instanceMatrix.needsUpdate = true;
      for (const f of foam) {
        const k = Math.max(0, 1 - Math.abs(f.x - gx) / 4);
        f.m.position.set(f.x, 0.6 + Math.sin(t * 1.4 + f.ph) * 0.12, f.z);
        f.m.scale.setScalar(0.4 + k * 0.9);
      }
    };
    cam = [0, 4.5, 16.5];
    look = [0, -0.6, 0];
    tilt = 0.4;
  } else if (key === "days-of-poker") {
    // a tournament table: cards dealt round the felt, chips stacking in the pot, the event clock ticking
    const felt = add(new THREE.CylinderGeometry(6.2, 6.2, 0.5, 48), std(WET, { emissive: 0x062b16 }), 0, -1.6, 0);
    felt.scale.set(1.45, 1, 0.9);
    const rail = add(new THREE.TorusGeometry(6.3, 0.5, 8, 64), std(0x5a5a5a), 0, -1.3, 0);
    rail.rotation.x = Math.PI / 2;
    rail.scale.set(1.45, 0.9, 1);
    box(1.4, 2.6, 1.4, std(0x3e3e3e), 0, -3.0, 0);
    const seats: [number, number][] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      seats.push([Math.cos(a) * 6.6, Math.sin(a) * 4.1]);
    }
    for (const s of seats) {
      const st = add(new THREE.CylinderGeometry(0.6, 0.6, 1.6, 10), std(0x777777), s[0] * 1.32, -2.4, s[1] * 1.32);
      st.rotation.y = 0.2;
    }
    const cards: { c: THREE.Mesh; s: [number, number]; k: number }[] = [];
    for (let i = 0; i < 16; i++) cards.push({ c: box(1.2, 0.08, 1.7, std(0xe6e6e6), 0, -1.2, 0), s: seats[i % 8], k: i });
    const board: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) board.push(box(1.2, 0.08, 1.7, std(0xf0f0f0), -2.8 + i * 1.4, -1.26, -0.3));
    const chip = (x: number, z: number, n: number, m: THREE.Material) => {
      const out: THREE.Mesh[] = [];
      for (let i = 0; i < n; i++) out.push(add(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 14), m, x, -1.25 + i * 0.21, z));
      return out;
    };
    const cA = std(0xd8d8d8);
    const cB = std(0x7a7a7a);
    seats.forEach((s, i) => chip(s[0] * 0.78, s[1] * 0.78, 3 + ((i * 3) % 5), i % 2 ? cA : cB));
    const pot = chip(0.4, 1.4, 14, warm);
    const clock = new THREE.Group();
    clock.position.set(0, 3.6, -5.2);
    G.add(clock);
    box(5.2, 2.6, 0.4, std(0x2e2e2e), 0, 0, 0, clock);
    box(4.6, 2.0, 0.1, warm, 0, 0, 0.22, clock);
    box(0.3, 3.2, 0.3, std(0x5a5a5a), 0, -2.9, 0, clock);
    const bars: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) bars.push(box(0.3, 1.2, 0.08, std(0x1a1a1a), -1.9 + i * 0.42, 0, 0.3, clock));
    const lamp = point(WARM, 1.1, 12);
    lamp.position.set(0, 2.8, -3.6);
    G.add(lamp);
    upd = (t) => {
      const cyc = (t * 0.22) % 1;
      for (const o of cards) {
        const st = (o.k / 16) * 0.55;
        const f = Math.max(0, Math.min(1, (cyc - st) / 0.09));
        const e = f * f * (3 - 2 * f);
        const r = o.k < 8 ? 0.52 : 0.6;
        o.c.position.set(o.s[0] * r * e, -1.2 + Math.sin(e * Math.PI) * 1.4 + (o.k < 8 ? 0 : 0.05), o.s[1] * r * e);
        o.c.rotation.y = e * (Math.atan2(o.s[0], o.s[1]) + (o.k < 8 ? 0.15 : -0.15)) + (1 - e) * t;
        o.c.visible = cyc < 0.96;
      }
      board.forEach((b, i) => (b.visible = cyc > 0.62 + i * 0.05 && cyc < 0.96));
      const n = Math.floor(4 + 10 * Math.min(1, cyc / 0.9));
      pot.forEach((p, i) => (p.visible = i < n));
      bars.forEach((b, i) => (b.visible = i >= Math.floor(cyc * 10)));
      lamp.intensity = (1 + 0.25 * Math.sin(t * 2.1)) * LAMP_SCALE;
    };
    G.scale.setScalar(0.7);
    cam = [0, 6.5, 15];
    look = [0, -0.4, 0];
    tilt = 0.3;
  } else if (key === "ree-studio") {
    // an anvil and a hammer that strikes, throwing sparks
    const iron = std(0x9e9e9e);
    box(3.2, 1.4, 2.4, iron, 0, -2.6, 0);
    box(1.6, 1.3, 1.5, iron, 0, -1.4, 0);
    box(6.2, 1.2, 2.5, std(0xb2b2b2), -0.3, -0.25, 0);
    const horn = add(new THREE.ConeGeometry(0.62, 2.8, 10), std(0xb2b2b2), 4.2, -0.25, 0);
    horn.rotation.z = -Math.PI / 2;
    // the bar shares the warm material, so the sparks glow with it on each strike (as on the canvas)
    box(3.2, 0.32, 0.55, warm, 0.2, 0.5, 0);
    const heat = point(WARM, 1.4, 10);
    heat.position.set(0.2, 1.6, 1.2);
    G.add(heat);
    const arm = new THREE.Group();
    arm.position.set(5.2, 0.9, 0);
    G.add(arm);
    box(5.6, 0.34, 0.34, std(0x8a8a8a), -2.6, 0, 0, arm);
    box(1.1, 2.0, 1.1, std(0xcfcfcf), -5.0, 0, 0, arm);
    const sparks: { m: THREE.Mesh; vx: number; vz: number; vy: number }[] = [];
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2;
      const u = 0.4 + rnd() * 0.9;
      sparks.push({ m: box(0.14, 0.14, 0.14, warm), vx: Math.cos(a) * 5 * u, vz: Math.sin(a) * 3 * u, vy: 4 + rnd() * 6 });
    }
    upd = (t) => {
      const ph = (t * 0.45) % 1;
      const ang = ph < 0.78 ? 1.15 * (1 - Math.pow(1 - ph / 0.78, 2)) : 1.15 * (1 - Math.pow((ph - 0.78) / 0.22, 2.2));
      arm.rotation.z = -ang;
      const s = ph < 0.6 ? ph / 0.45 : 9;
      for (const p of sparks) {
        p.m.visible = s < 1.1;
        p.m.position.set(0.2 + p.vx * s * 0.5, 0.9 + p.vy * s * 0.5 - 6 * s * s, p.vz * s * 0.5);
      }
      warm.emissive.setHex(ph < 0.2 ? 0xa65a00 : 0x7a4100);
      heat.intensity = (ph < 0.2 ? 2.4 : 1.2) * LAMP_SCALE;
    };
    cam = [-2, 3.5, 15];
    look = [1.2, -0.4, 0];
  } else {
    // lore-of-toons: an open book, pages turning, a small sky island and a lantern above it
    const cover = std(0x8a8a8a);
    const paper = std(0xd6d6d6);
    box(5.4, 0.25, 7.2, cover, -2.75, -2.4, 0).rotation.z = 0.08;
    box(5.4, 0.25, 7.2, cover, 2.75, -2.4, 0).rotation.z = -0.08;
    box(5.0, 0.5, 6.8, paper, -2.6, -2.0, 0).rotation.z = 0.08;
    box(5.0, 0.5, 6.8, paper, 2.6, -2.0, 0).rotation.z = -0.08;
    const pages: { pv: THREE.Group; ph: number }[] = [];
    for (let i = 0; i < 3; i++) {
      const pv = new THREE.Group();
      pv.position.set(0, -1.7, 0);
      G.add(pv);
      const pg = add(new THREE.PlaneGeometry(4.9, 6.6), std(0xeeeeee, { side: THREE.DoubleSide }), 2.45, 0, 0, pv);
      pg.rotation.x = -Math.PI / 2;
      pages.push({ pv, ph: i / 3 });
    }
    const isle = new THREE.Group();
    isle.position.set(0, 4.2, -0.6);
    G.add(isle);
    add(new THREE.ConeGeometry(2.6, 3.2, 7), std(0x7a7a7a), 0, -1.6, 0, isle).rotation.x = Math.PI;
    add(new THREE.CylinderGeometry(2.6, 2.6, 0.4, 7), std(0x5f5f5f), 0, 0.2, 0, isle);
    add(new THREE.ConeGeometry(0.7, 1.8, 6), std(0xa0a0a0), -0.9, 1.3, 0.4, isle);
    add(new THREE.ConeGeometry(0.5, 1.3, 6), std(0xa0a0a0), 0.6, 1.05, -0.6, isle);
    const lantern = add(new THREE.SphereGeometry(0.42, 10, 8), warm, 1.9, 2.6, 0.6, isle);
    lantern.add(point(WARM, 1.3, 9));
    const small = (
      [
        [-6.2, 2.6, -2, 1.0],
        [6.4, 3.4, -2.6, 0.8],
      ] as const
    ).map((p) => {
      const g = new THREE.Group();
      g.position.set(p[0], p[1], p[2]);
      g.scale.setScalar(p[3] * 0.5);
      G.add(g);
      add(new THREE.ConeGeometry(2.4, 2.8, 6), std(0x6a6a6a), 0, -1.4, 0, g).rotation.x = Math.PI;
      return { g, y: p[1] };
    });
    upd = (t) => {
      for (const p of pages) {
        const k = (t * 0.14 + p.ph) % 1;
        const f = k < 0.7 ? k / 0.7 : 1;
        p.pv.rotation.z = Math.PI * 0.92 * (f * f * (3 - 2 * f));
        p.pv.visible = k < 0.82;
      }
      isle.position.y = 4.2 + Math.sin(t * 0.7) * 0.35;
      lantern.position.y = 2.6 + Math.sin(t * 1.6) * 0.15;
      // the canvas nudged these each frame; here they bob by the clock, so a slow screen moves them the same
      small.forEach((s, i) => (s.g.position.y = s.y + Math.sin(t * 0.6 + i * 2) * 0.25));
    };
    cam = [0, 8.5, 15.5];
    look = [0, 0.4, 0];
  }

  let T0 = 0;
  return {
    scene,
    exposure: 1.05,
    update(t) {
      T0 = t;
      upd(t);
    },
    pose(c, q, s) {
      const L = shotAt(s);
      G.rotation.y = -tilt + Math.sin(T0 * 0.18) * 0.12 + (q - 0.5) * 0.9 + L[0];
      ring.rotation.z = T0 * 0.05;
      dots.rotation.y = -T0 * 0.04 + q * 0.6;
      const d = L[1];
      c.position.set(look[0] + (cam[0] - look[0]) * d, look[1] + (cam[1] - look[1]) * d + L[2], look[2] + (cam[2] - look[2]) * d);
      c.lookAt(look[0], look[1] + L[3], look[2]);
    },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
    },
  };
}
