// The engine: the 3D city drawn to a small target, then an ASCII pass in the
// brand greens. Ported from the approved canvas (World board, Dec 15 2026).
import * as THREE from "three";
import { createCity, type City } from "./city";
import { DIAL_STOPS, type Hit, type RadioKit } from "./radio";

export type Frame = {
  t: number;
  /** Camera shot, 0 rooftops to 9 open sea. */
  ch: number;
  /** 1 while the storm covers the screen, 2 once it has passed. */
  sweep: number;
  rain: number;
  dim: number;
  /** 0 on the walk, 1 square on the radio. */
  zoom: number;
  /** 0 to 1: the sharp radio drawn over the ASCII. */
  radio: number;
};

export type Engine = {
  readonly last: number;
  size(w: number, h: number, dpr: number): void;
  frame(f: Frame): void;
  /** The radio set in the hut: the console. */
  readonly radio: RadioKit;
  /** Which part of the radio is under a point on the canvas (CSS pixels), or null. */
  pick(x: number, y: number): Hit | null;
  dispose(): void;
};

// The canvas was built on a release that took colours and light strengths as
// given. These keep the same look on this release of three.
THREE.ColorManagement.enabled = false;

// glyph atlas: main ramp, water ramp, rain
const GLYPHS = " .:-=+*#%@" + " .-~=" + "/";

const FRAG = `
uniform sampler2D tScene; uniform sampler2D tGlyph; uniform float uN;
uniform vec2 uRes; uniform vec2 uCell;
uniform float uTime; uniform float uSweep; uniform float uRain; uniform float uDim; uniform float uFlash; uniform float uExp;
varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.; float a = .5; for (int i = 0; i < 4; i++) { v += a * vn(p); p *= 2.03; a *= .5; } return v; }
const vec3 NIGHT = vec3(0.039, 0.039, 0.039); const vec3 STORM = vec3(0.082, 0.502, 0.239); const vec3 TIDE = vec3(0.133, 0.773, 0.369);
const vec3 PHOS = vec3(0.290, 0.871, 0.502); const vec3 GLINT = vec3(0.525, 0.937, 0.675); const vec3 FOAM = vec3(0.949, 0.961, 0.953);
void main(){
  vec2 px = vUv * uRes;
  vec2 grid = floor(uRes / uCell);
  vec2 cell = floor(px / uCell);
  if (cell.x >= grid.x || cell.y >= grid.y) { gl_FragColor = vec4(NIGHT, 1.); return; }
  vec3 c = texture2D(tScene, (cell + .5) / grid).rgb;
  float l = max(c.r, max(c.g, c.b));
  float warm = clamp((c.r - c.b) * 2.5, 0., 1.);
  float wet = clamp((c.g - max(c.r, c.b)) * 5., 0., 1.);
  l = clamp(pow(clamp((l - .02) * 1.32 * uExp, 0., 1.), 1. / mix(1., 1.25, uExp - 1.)), 0., 1.);
  // the ASCII storm: a band of cloud that sweeps right to left
  vec2 sc = cell / grid;
  float nx = sc.x + (fbm(vec2(cell.y * .07, uTime * .25)) - .5) * .35;
  float a0 = 1.25 - 1.45 * uSweep; float b0 = 2.6 - 1.35 * uSweep;
  float cover = smoothstep(a0, a0 + .06, nx) * (1. - smoothstep(b0 - .06, b0, nx));
  float cloud = fbm(cell * vec2(.045, .09) + vec2(uTime * .55, uTime * .05));
  float flash = uFlash * cover;
  float sl = clamp(cloud * 1.1 - .18 + flash * .6, 0., 1.);
  float ry = cell.y + uTime * 24. + h21(vec2(cell.x, 7.)) * 97.;
  float rk = floor(ry / 5.);
  float dens = mix(.97, .80, clamp(uRain + cover, 0., 1.));
  float drop = step(dens, h21(vec2(cell.x, rk))) * step(fract(ry / 5.), .45);
  float idx;
  vec3 col;
  float lum = mix(l, max(l * .25, sl), cover);
  if (drop > .5 && (cover > .5 || uRain > .01)) { idx = 15.; lum = max(lum, .55); col = GLINT; }
  else if (wet > .5 && cover < .5) { idx = 10. + floor(clamp(l * .95, 0., 1.) * 4. + .5); }
  else { idx = floor(lum * 9. + .5); }
  if (drop < .5 || !(cover > .5 || uRain > .01)) {
    col = mix(STORM, TIDE, smoothstep(0., .45, lum));
    col = mix(col, PHOS, smoothstep(.4, .75, lum));
    col = mix(col, GLINT, smoothstep(.8, 1., lum));
    col = mix(col, FOAM, warm * smoothstep(.15, .5, l) * (1. - cover));
  }
  // water reads as brighter green (his note, Dec 15)
  if (wet > .5 && cover < .5 && drop < .5) { col = mix(TIDE, PHOS, smoothstep(.15, .6, l)); lum = max(lum, .52); }
  vec2 ic = fract(px / uCell);
  float g = texture2D(tGlyph, vec2((idx + ic.x) / uN, ic.y)).r;
  float b = (.5 + .5 * lum) * mix(1., 1.18, clamp(uExp - 1., 0., 1.) * 2.) * (1. - uDim * .86);
  vec2 v = vUv - .5; float vig = 1. - smoothstep(.45, .85, length(v * vec2(1.1, 1.3)));
  gl_FragColor = vec4(mix(NIGHT, col, g * b * (.55 + .45 * vig)), 1.);
}`;

function glyphAtlas(font: string) {
  const gw = 48;
  const gh = 84;
  const atlas = document.createElement("canvas");
  atlas.width = gw * GLYPHS.length;
  atlas.height = gh;
  const a = atlas.getContext("2d");
  if (!a) throw new Error("no 2d context");
  a.fillStyle = "#000";
  a.fillRect(0, 0, atlas.width, atlas.height);
  a.fillStyle = "#fff";
  a.textAlign = "center";
  a.textBaseline = "middle";
  a.font = `500 ${Math.round(gh * 0.74)}px ${font}`;
  for (let i = 0; i < GLYPHS.length; i++) a.fillText(GLYPHS[i], i * gw + gw / 2, gh * 0.54);
  const tex = new THREE.CanvasTexture(atlas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

/** Throws when WebGL is not there; the caller shows the light version. */
export function createEngine(canvas: HTMLCanvasElement, font: string): Engine {
  // Ask for the context ourselves first: when it is missing, three would log
  // an error to the console before throwing, and a quiet light version is
  // what the visitor should get.
  const attrs: WebGLContextAttributes = { antialias: false, alpha: false, powerPreference: "high-performance" };
  const context = canvas.getContext("webgl2", attrs);
  if (!context) throw new Error("no webgl2");
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  const city: City = createCity(font);
  const camera = new THREE.PerspectiveCamera(45, 1.6, 0.1, 1400);
  const rt = new THREE.WebGLRenderTarget(64, 64, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
  });
  const glyphs = glyphAtlas(font);

  const U = {
    tScene: { value: rt.texture },
    tGlyph: { value: glyphs },
    uN: { value: GLYPHS.length },
    uRes: { value: new THREE.Vector2(1, 1) },
    uCell: { value: new THREE.Vector2(8, 14) },
    uTime: { value: 0 },
    uSweep: { value: 2 },
    uRain: { value: 0 },
    uDim: { value: 0 },
    uFlash: { value: 0 },
    uExp: { value: 1 },
  };
  const post = new THREE.ShaderMaterial({
    uniforms: U,
    depthTest: false,
    depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: FRAG,
  });
  const quadScene = new THREE.Scene();
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  quadScene.add(new THREE.Mesh(quadGeo, post));
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let W = 1;
  let H = 1;
  let DPR = 1;
  let phone = false;

  return {
    last: city.last,
    size(w, h, dpr) {
      if (w === W && h === H && dpr === DPR) return;
      W = w;
      H = h;
      DPR = dpr;
      phone = w < 700;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      // smaller letters on phones, so the city keeps its detail
      const cw = phone ? 7 : 8;
      const chh = phone ? 12 : 14;
      U.uRes.value.set(w * dpr, h * dpr);
      U.uCell.value.set(cw * dpr, chh * dpr);
      const cols = Math.floor(w / cw);
      const rows = Math.floor(h / chh);
      rt.setSize(Math.max(8, cols * 2), Math.max(8, rows * 2));
      camera.aspect = w / h;
      // keep the horizontal view the same on tall screens
      const fh = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(22.5)) * 1.6);
      camera.fov =
        camera.aspect < 1.6
          ? Math.min(78, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(fh / 2) / camera.aspect)))
          : 45;
      camera.updateProjectionMatrix();
    },
    radio: city.radio,
    frame(f) {
      city.update(f.t);
      if (f.zoom > 0 || f.radio > 0) city.radio.useLayout(camera.aspect < 0.9 ? "tall" : "wide");
      city.pose(camera, f.ch, f.zoom);
      // the subject sits right of the words on wide screens; centred on phones and once the radio is close
      const off = phone ? 0 : -0.17 * (1 - Math.min(1, f.zoom * 1.4));
      if (off !== 0) camera.setViewOffset(W, H, off * W, 0, W, H);
      else camera.clearViewOffset();
      city.flash(f.sweep > 0.2 && f.sweep < 1.8 ? (Math.sin(f.t * 7.3) > 0.97 ? 1 : 0) : 0);
      U.uTime.value = f.t;
      U.uSweep.value = f.sweep;
      U.uRain.value = f.rain;
      U.uDim.value = f.dim;
      U.uFlash.value = city.flashing;
      U.uExp.value = city.exposure;
      renderer.setRenderTarget(rt);
      renderer.render(city.scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCam);
      // the radio, drawn sharp over the ASCII once the camera is close
      const R = city.radio;
      camera.updateMatrixWorld();
      R.tick(f, camera, { w: W, dpr: DPR, phone });
      if (R.fade > 0.01) {
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(R.ov, camera);
        renderer.autoClear = true;
      }
    },
    pick(x, y) {
      const R = city.radio;
      if (R.fade < 0.5) return null;
      ray.setFromCamera(ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1), camera);
      const h = ray.intersectObjects(R.hits, false)[0];
      if (!h) return null;
      const k = h.object.userData.kind as Hit["kind"];
      if (k === "dial") {
        // the nearest station to where the dial strip was pressed
        const u = h.uv ? h.uv.x : 0.5;
        let best = 0;
        for (let i = 0; i < 6; i++) if (Math.abs(DIAL_STOPS[i] - u) < Math.abs(DIAL_STOPS[best] - u)) best = i;
        return { kind: "dial", i: best };
      }
      return { kind: k, i: h.object.userData.i as number | undefined };
    },
    dispose() {
      city.dispose();
      glyphs.dispose();
      rt.dispose();
      post.dispose();
      quadGeo.dispose();
      renderer.dispose();
    },
  };
}
