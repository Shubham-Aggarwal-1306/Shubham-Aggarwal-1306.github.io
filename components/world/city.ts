// The city the visitor walks down: rooftops, gutters, sluice gates, river,
// harbour, flags, radio hut, stepping stones, pier and the open sea. Ported
// from the approved canvas (World board, Dec 15 2026). One fixed seed, so the
// city is the same on every visit.
import * as THREE from "three";
import { createRadioKit, type RadioKit } from "./radio";
import { radioShot, type Band } from "@/lib/radioFrame";

/** The part of the screen the radio is framed into, and whether the visitor is typing. */
export type RadioView = { band: Band; typing: boolean };
const FULL: RadioView = { band: { top: 0, bottom: 1 }, typing: false };

export type City = {
  scene: THREE.Scene;
  /** Index of the last camera shot. */
  last: number;
  flashing: number;
  exposure: number;
  flash(v: number): void;
  update(t: number): void;
  /** The radio set in the hut: the console. */
  radio: RadioKit;
  /** zoom 0 is the walk, 1 is square on the radio, framed into the view when one is given. */
  pose(cam: THREE.PerspectiveCamera, ch: number, zoom: number, view?: RadioView): void;
  dispose(): void;
};

const WARM = 0xffa733;
// The canvas used three's older lighting. Physical lights need these to look the same.
const LIGHT_SCALE = Math.PI;
const LAMP_SCALE = Math.PI * 5;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createCity(font: string): City {
  let seed = 1306;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const fog = new THREE.FogExp2(0x000000, 0.0135);
  scene.fog = fog;
  const std = (c: number, o?: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0, flatShading: true, ...o });
  const basic = (c: number, o?: THREE.MeshBasicMaterialParameters) =>
    new THREE.MeshBasicMaterial({ color: c, ...o });
  const box = (
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = scene,
  ) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    parent.add(b);
    return b;
  };
  const point = (color: number, intensity: number, distance: number, decay: number) =>
    new THREE.PointLight(color, intensity * LAMP_SCALE, distance, decay);

  // light: a cool neutral moon and a dim sky
  const hemi = new THREE.HemisphereLight(0xd8dcd9, 0x080808, 0.42 * LIGHT_SCALE);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xffffff, 1.0 * LIGHT_SCALE);
  moon.position.set(-45, 28, 60);
  scene.add(moon);

  // sky: stars and the moon ignore the fog
  const sg = new THREE.BufferGeometry();
  const sp: number[] = [];
  for (let i = 0; i < 700; i++) {
    const th = rnd() * Math.PI * 2;
    const ph = rnd() * 1.25;
    const r = 600;
    sp.push(Math.cos(th) * Math.sin(ph) * r, Math.cos(ph) * r * 0.6 + 30, Math.sin(th) * Math.sin(ph) * r - 250);
  }
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x6a6a6a, size: 2.5, sizeAttenuation: false, fog: false })));
  const moonBall = new THREE.Mesh(new THREE.SphereGeometry(18, 24, 16), basic(0xcfd3d0, { fog: false }));
  moonBall.position.set(150, 110, -520);
  scene.add(moonBall);

  // terrain: one carved sheet for the city, canal, river, harbour and coast
  const riverX = (z: number) => 9 * Math.sin((z + 112) / 28) * Math.min(1, Math.max(0, (-z - 112) / 20));
  const ground = (x: number, z: number) => {
    let carve = 0;
    if (z < -60 && z > -114) carve = Math.max(carve, 1 - smooth(4.2, 5.6, Math.abs(x)));
    if (z <= -110 && z > -232)
      carve = Math.max(carve, 1 - smooth(6.5 + (-z - 110) * 0.03, 8.5 + (-z - 110) * 0.03, Math.abs(x - riverX(z))));
    if (z <= -226 && z > -305) {
      const wdt = 10 + (-z - 226) * 0.9;
      carve = Math.max(carve, 1 - smooth(wdt - 2, wdt, Math.abs(x)));
    }
    if (z <= -300) carve = Math.max(carve, smooth(-300, -312, z));
    let hgt = 0.35 + (rnd() - 0.5) * 0.25;
    const rock = Math.hypot(x - 6, (z + 312) * 1.2);
    hgt = hgt * (1 - carve) + -3.2 * carve;
    if (rock < 11) hgt = Math.max(hgt, 1.1 - (rock / 11) * (rock / 11) * 4.2);
    return hgt;
  };
  const tg = new THREE.PlaneGeometry(260, 400, 130, 200);
  tg.rotateX(-Math.PI / 2);
  tg.translate(0, 0, -160);
  const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) tp.setY(i, ground(tp.getX(i), tp.getZ(i)));
  tg.computeVertexNormals();
  scene.add(new THREE.Mesh(tg, std(0x262626)));

  // water: one moving sheet, green-dominant so the ASCII pass draws it with ~ and -
  const waterT = { value: 0 };
  const wm = std(0x1f8a4c, { roughness: 0.55, emissive: 0x031a0d });
  wm.onBeforeCompile = (sh) => {
    sh.uniforms.uT = waterT;
    sh.vertexShader =
      "uniform float uT;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        [
          "vec3 transformed = vec3(position);",
          "float wv = sin(position.x * .19 + uT * 1.1) * .32 + sin(position.y * .23 - uT * .9) * .28 + sin((position.x + position.y) * .55 + uT * 1.8) * .12;",
          "transformed.z += wv;",
        ].join("\n"),
      );
  };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(700, 900, 175, 225), wm);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -1.5, -420);
  scene.add(water);

  // the city: rooftops, lit windows, water tanks, and the clock tower
  const bm = std(0x969696);
  const bgeo = new THREE.BoxGeometry(1, 1, 1);
  bgeo.translate(0, 0.5, 0);
  const blds: { x: number; z: number; w: number; d: number; h: number }[] = [];
  for (let gx = -8; gx <= 8; gx++)
    for (let gz = 0; gz < 8; gz++) {
      const x = gx * 7.6 + (rnd() - 0.5) * 1.6;
      const z = 6 - gz * 8 + (rnd() - 0.5) * 2;
      if (Math.abs(x) < 4.5 && z < -36) continue;
      if (Math.abs(x - 16) < 6 && Math.abs(z + 40) < 6) continue;
      const w = 4.6 + rnd() * 2;
      const d = 4.6 + rnd() * 2.2;
      const h = 9 + rnd() * rnd() * 30 + (Math.abs(gx) < 3 ? 0 : 4);
      blds.push({ x, z, w, d, h });
    }
  const bi = new THREE.InstancedMesh(bgeo, bm, blds.length);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const V = new THREE.Vector3();
  const S = new THREE.Vector3();
  blds.forEach((b, i) => {
    M.compose(V.set(b.x, 0, b.z), Q, S.set(b.w, b.h, b.d));
    bi.setMatrixAt(i, M);
  });
  scene.add(bi);
  const wins: [number, number, number, number][] = [];
  blds.forEach((b) => {
    const floors = Math.floor((b.h - 2) / 2.6);
    const colsN = Math.max(1, Math.floor(b.w / 1.6));
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < colsN; k++) {
        if (rnd() < 0.5) continue;
        wins.push([b.x - b.w / 2 + (k + 0.5) * (b.w / colsN), 2 + f * 2.6, b.z + b.d / 2 + 0.03, 0]);
        if (rnd() < 0.35) wins.push([b.x + b.w / 2 + 0.03, 2 + f * 2.6, b.z - b.d / 2 + (k + 0.5) * (b.d / colsN), 1]);
      }
  });
  const wi = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.0, 1.3), basic(0xffffff), wins.length);
  const wc = new THREE.Color();
  wins.forEach((p, i) => {
    Q.setFromAxisAngle(V.set(0, 1, 0), p[3] ? Math.PI / 2 : 0);
    M.compose(V.set(p[0], p[1], p[2]), Q, S.set(1, 1, 1));
    wi.setMatrixAt(i, M);
    wi.setColorAt(i, wc.setHex(WARM).multiplyScalar(0.45 + rnd() * 0.55));
  });
  Q.identity();
  scene.add(wi);
  const tankM = std(0x8a8a8a);
  blds.forEach((b) => {
    if (rnd() < 0.22) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 8), tankM);
      t.position.set(b.x + (rnd() - 0.5) * b.w * 0.4, b.h + 1.6, b.z + (rnd() - 0.5) * b.d * 0.4);
      scene.add(t);
      box(0.15, 0.8, 0.15, tankM, t.position.x, b.h + 0.4, t.position.z);
    }
  });
  // clock tower, its hands keep India time
  const tw = std(0xb0b0b0);
  box(6, 44, 6, tw, 16, 22, -40);
  box(7, 1.2, 7, tw, 16, 44.6, -40);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 7, 4), tw);
  roof.position.set(16, 48.7, -40);
  roof.rotation.y = Math.PI / 4;
  scene.add(roof);
  const face = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), basic(0xffd9a0));
  face.position.set(16, 38, -36.96);
  scene.add(face);
  const handM = basic(0x111111);
  const hHour = new THREE.Group();
  const hMin = new THREE.Group();
  hHour.position.set(16, 38, -36.9);
  hMin.position.set(16, 38, -36.88);
  const hh = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.4), handM);
  hh.position.y = 0.6;
  hHour.add(hh);
  const mh = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 2.1), handM);
  mh.position.y = 0.95;
  hMin.add(mh);
  scene.add(hHour, hMin);

  // canal and the three sluice gates (opened to 70%, 45% and 40%)
  const gateM = std(0xa0a0a0);
  const postM = std(0x7a7a7a);
  const gates: { slab: THREE.Mesh; level: number }[] = [];
  (
    [
      [-80, 0.7],
      [-92, 0.45],
      [-104, 0.4],
    ] as const
  ).forEach((g) => {
    box(1.1, 9, 1.1, postM, -5.8, 1.3, g[0]);
    box(1.1, 9, 1.1, postM, 5.8, 1.3, g[0]);
    box(12.8, 0.9, 1.3, postM, 0, 6.2, g[0]);
    const slab = box(10.2, 4.6, 0.6, gateM, 0, -1, g[0]);
    gates.push({ slab, level: g[1] });
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.16, 6, 12), postM);
    wheel.position.set(0, 7.6, g[0]);
    scene.add(wheel);
  });

  // river landings: one lamp for each version, the newest the brightest
  const lamps: { pl: THREE.PointLight; now: boolean }[] = [];
  const lamp = (x: number, z: number, y0: number, k: number, now: boolean) => {
    box(0.3, 5.2, 0.3, postM, x, y0 + 2.6, z);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), basic(0xffffff));
    head.position.set(x, y0 + 5.5, z);
    scene.add(head);
    head.material.color.setHex(WARM).multiplyScalar(k);
    const pl = point(WARM, now ? 2.2 : 1.3, 18, 1.4);
    pl.position.set(x, y0 + 5, z);
    scene.add(pl);
    lamps.push({ pl, now });
  };
  (
    [
      [-128, 1],
      [-156, -1],
      [-184, 1],
      [-212, -1],
    ] as const
  ).forEach((p, i) => {
    const z = p[0];
    lamp(riverX(z) + p[1] * (10 + (-z - 110) * 0.03), z, 0.3, 0.75 + i * 0.08, i === 3);
    box(3.2, 0.3, 2.2, postM, riverX(z) + p[1] * (7.6 + (-z - 110) * 0.03), 0.2, z);
  });

  // harbour: a boat for each project
  const boats: { g: THREE.Group; ph: number }[] = [];
  const hullM = std(0xbdbdbd);
  const sailM = std(0xe6e6e6, { side: THREE.DoubleSide });
  (
    [
      [-14, -248],
      [-3, -262],
      [10, -251],
      [-11, -279],
      [13, -276],
    ] as const
  ).forEach((b, i) => {
    const g = new THREE.Group();
    box(2.6, 1.2, 6.6, hullM, 0, 0, 0, g);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.2, 4), hullM);
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1, 1, 0.55);
    bow.position.set(0, 0, -4.3);
    g.add(bow);
    box(1.8, 1.3, 2.2, std(0x8f8f8f), 0, 1.2, 1.2, g);
    box(0.14, 7, 0.14, postM, 0, 3.6, -0.6, g);
    const sg2 = new THREE.BufferGeometry();
    sg2.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.9, -0.5, 0, 6.8, -0.5, 0, 0.9, -3.6], 3));
    sg2.computeVertexNormals();
    g.add(new THREE.Mesh(sg2, sailM));
    const lt = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), basic(WARM));
    lt.position.set(0, 7.2, -0.6);
    g.add(lt);
    g.position.set(b[0], -1.1, b[1]);
    g.rotation.y = (rnd() - 0.5) * 1.2;
    scene.add(g);
    boats.push({ g, ph: i * 1.7 });
  });
  // piers on posts
  const deckM = std(0x7a7a7a);
  (
    [
      [-24, -244, 18],
      [22, -262, 16],
    ] as const
  ).forEach((p) => {
    box(p[2], 0.35, 2.6, deckM, p[0] + (p[0] < 0 ? p[2] / 2 - 2 : -p[2] / 2 + 2), 0.5, p[1]);
  });

  // breakwater flags: one for each award
  const rockM = std(0x6e6e6e);
  for (let i = 0; i < 26; i++) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2 + rnd() * 0.9, 0), rockM);
    r.position.set(-26 + i * 2.1, -0.6 + rnd() * 0.5, -293 + (rnd() - 0.5) * 1.6);
    r.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    scene.add(r);
  }
  const flags: { f: THREE.Mesh; base: Float32Array; ph: number }[] = [];
  const flagM = std(0xe3e3e3, { side: THREE.DoubleSide });
  [-9, -3, 3, 9].forEach((x, i) => {
    box(0.18, 9, 0.18, postM, x, 4, -293);
    const fg = new THREE.PlaneGeometry(3.6, 2.2, 12, 6);
    fg.translate(1.8, 0, 0);
    const f = new THREE.Mesh(fg, flagM);
    f.position.set(x + 0.1, 7.3, -293);
    scene.add(f);
    flags.push({ f, base: Float32Array.from(fg.attributes.position.array), ph: i * 1.3 });
  });

  // the radio hut on its rock: radar, mast, and the radio set on its wall (the console)
  const hutM = std(0x949494);
  box(7, 4.6, 5.5, hutM, 6, 3.4, -312);
  box(7.9, 0.45, 6.3, std(0x7c7c7c), 6, 5.9, -312);
  box(1.4, 2.6, 0.1, basic(0x050505), 8.6, 2.4, -309.2);
  const RAD = new THREE.Vector3(4.6, 3.45, -308.75);
  const radio = createRadioKit(scene, std, basic, RAD, font, LIGHT_SCALE, LAMP_SCALE);
  const hutLight = point(0xdfe6e0, 0.9, 9, 1.5);
  hutLight.position.set(RAD.x, RAD.y, RAD.z + 2.2);
  scene.add(hutLight);
  box(0.25, 13, 0.25, postM, 9.2, 12, -313.5);
  box(2.6, 0.12, 0.12, postM, 9.2, 15, -313.5);
  box(1.8, 0.12, 0.12, postM, 9.2, 17, -313.5);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), basic(WARM));
  beacon.position.set(9.2, 18.7, -313.5);
  scene.add(beacon);
  const radar = new THREE.Group();
  radar.position.set(3.4, 6.4, -313);
  box(0.2, 0.9, 0.2, postM, 0, 0.45, 0, radar);
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4),
    std(0xd2d2d2, { side: THREE.DoubleSide }),
  );
  dish.rotation.x = Math.PI / 2.3;
  dish.position.y = 1.2;
  radar.add(dish);
  scene.add(radar);

  // stepping stones, the pier and its lamp
  const stoneM = std(0xa0a0a0);
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.55, 0.9, 7), stoneM);
    s.position.set(-1 + Math.sin(i * 0.9) * 2.4, -1.2, -322 - i * 3);
    s.rotation.y = rnd() * 3;
    scene.add(s);
  }
  box(3.2, 0.35, 24, deckM, -2, 0.45, -362);
  for (let i = 0; i < 9; i++) {
    box(0.35, 3.4, 0.35, postM, -3.4, -1.2, -351 - i * 3);
    box(0.35, 3.4, 0.35, postM, -0.6, -1.2, -351 - i * 3);
  }
  lamp(-0.9, -373.4, 0.6, 1, true);
  box(0.5, 0.6, 0.5, postM, -3.2, 0.9, -372);

  // the open sea: an island and a surfer
  const isl = new THREE.Mesh(new THREE.ConeGeometry(16, 8, 9), std(0x6a6a6a));
  isl.position.set(26, 1.5, -455);
  scene.add(isl);
  box(0.5, 6, 0.5, std(0x8a8a8a), 24, 7.5, -452);
  const surfer = new THREE.Group();
  box(0.55, 0.12, 2.4, std(0xffffff), 0, 0, 0, surfer);
  box(0.45, 1.2, 0.35, std(0xe6e6e6), 0, 0.75, 0, surfer);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), std(0xe6e6e6));
  head.position.y = 1.55;
  surfer.add(head);
  box(1.6, 0.14, 0.14, std(0xe6e6e6), 0, 1.0, 0, surfer);
  surfer.rotation.y = Math.PI / 2;
  scene.add(surfer);

  // camera stops, one for each chapter of the page
  const keys: [number[], number[]][] = [
    [[-6, 46, 70], [12, 32, -30]], //     0 rooftops (hero)
    [[-15, 10, -64], [0, 0, -96]], //     1 gutters and the canal (about)
    [[19, 8, -63], [0, 1, -92]], //       2 the sluice gates (impact)
    [[-13, 22, -116], [3, -1.5, -172]], // 3 river and its lamps (experience)
    [[-22, 8, -236], [2, 0, -266]], //    4 harbour boats (projects)
    [[1, 5.5, -276], [0, 6.5, -293]], //  5 breakwater flags (recognition)
    [[18, 8, -293], [6, 3.5, -311]], //   6 radio hut (console)
    [[-5, 7, -316], [1, -1.5, -340]], //  7 stepping stones (skills, education)
    [[-11, 5, -347], [1, 1.5, -372]], //  8 the pier (contact)
    [[0, 4.2, -376], [0, 3, -520]], //    9 open sea (footer)
  ];
  const posC = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3().fromArray(k[0])), false, "catmullrom", 0.3);
  const lookC = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3().fromArray(k[1])), false, "catmullrom", 0.3);
  const P = new THREE.Vector3();
  const L = new THREE.Vector3();
  const Z = new THREE.Vector3();
  const ZL = new THREE.Vector3();
  // straight on (his note Dec 15 2026: the whole radio in view, not tilted)
  const DIR = new THREE.Vector3(0, 0, 1);
  // the camera ends square on the radio, close enough that it fills the view
  // square on the radio, framed into the part of the screen that shows (lib/radioFrame.ts)
  const frameRadio = (cam: THREE.PerspectiveCamera, view: RadioView) => {
    const vt = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const s = radioShot({ vt, aspect: cam.aspect, box: radio.size(), band: view.band, typing: view.typing });
    ZL.set(RAD.x, RAD.y + s.y, RAD.z + 0.5);
    Z.copy(ZL).addScaledVector(DIR, s.d);
  };

  const city: City = {
    scene,
    last: keys.length - 1,
    radio,
    flashing: 0,
    exposure: 1,
    flash(v) {
      city.flashing = v;
      hemi.intensity = (0.42 + v * 1.4) * LIGHT_SCALE;
    },
    update(t) {
      waterT.value = t;
      const d = new Date();
      const ist = (d.getUTCHours() * 60 + d.getUTCMinutes() + 330) % 1440;
      hHour.rotation.z = -((ist % 720) / 720) * Math.PI * 2;
      hMin.rotation.z = -((ist % 60) / 60) * Math.PI * 2;
      gates.forEach((g, i) => {
        g.slab.position.y = -1 + g.level * 4.2 + Math.sin(t * 0.8 + i) * 0.05;
      });
      lamps.forEach((l) => {
        const k = l.now ? 0.85 + 0.15 * Math.sin(t * 2.2) : 1;
        l.pl.intensity = (l.now ? 2.2 : 1.3) * k * LAMP_SCALE;
      });
      boats.forEach((b) => {
        b.g.position.y = -1.15 + Math.sin(t * 1.1 + b.ph) * 0.22;
        b.g.rotation.z = Math.sin(t * 0.9 + b.ph) * 0.06;
        b.g.rotation.x = Math.sin(t * 0.7 + b.ph) * 0.04;
      });
      flags.forEach((fl) => {
        const pa = fl.f.geometry.attributes.position;
        const b = fl.base;
        for (let i = 0; i < pa.count; i++) {
          const x = b[i * 3];
          pa.setZ(i, Math.sin(x * 1.5 - t * 4.2 + fl.ph) * 0.32 * (x / 3.6) + Math.sin(b[i * 3 + 1] * 2 + t * 3) * 0.05 * (x / 3.6));
        }
        pa.needsUpdate = true;
        fl.f.geometry.computeVertexNormals();
      });
      radar.rotation.y = t * 0.9;
      beacon.visible = Math.sin(t * 3.1) > -0.2;
      const sx = -24 + ((t * 2.6) % 48);
      surfer.position.set(sx, -1.0 + Math.sin(sx * 0.19 + t * 1.1) * 0.32 + 0.2, -404);
      surfer.rotation.z = Math.sin(t * 1.3) * 0.08;
    },
    pose(cam, ch, zoom, view) {
      const n = keys.length - 1;
      const c = Math.min(n, Math.max(0, ch));
      const i = Math.min(n - 1, Math.floor(c));
      const f = c - i;
      const e = f * f * f * (f * (f * 6 - 15) + 10);
      const u = (i + e) / n;
      posC.getPoint(u, P);
      lookC.getPoint(u, L);
      if (zoom > 0) {
        const z = zoom * zoom * (3 - 2 * zoom);
        frameRadio(cam, view ?? FULL);
        P.lerp(Z, z);
        L.lerp(ZL, z);
      }
      fog.density = c < 1 ? 0.0055 + 0.008 * c : c > 8 ? 0.0135 - 0.004 * (c - 8) : 0.0135;
      city.exposure = 1 + 0.4 * Math.min(1, Math.max(0, (c - 1.4) / 1.4));
      cam.position.copy(P);
      cam.lookAt(L);
    },
    dispose() {
      radio.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
    },
  };
  return city;
}
