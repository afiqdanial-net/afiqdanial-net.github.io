/* Shared building blocks: palette, seeded random, smooth keyframe tracks,
   geometry helpers, the painted equipment textures and the shared shaders. */

import * as THREE from "three";
import { GLYPHS, UNITS_PER_EM } from "../vendor/archivo/archivo-glyphs.js";

export const BG = 0x07080d;
export const ORANGE = new THREE.Color(0xff5a2a);
export const BLUE = new THREE.Color(0x3d6bff);
export const ICE = new THREE.Color(0xe6eeff);

// Uniforms shared by every material, so one write per frame reaches all of them.
export const U = {
  uTime: { value: 0 },
  uPacket: { value: new THREE.Vector3() },
  uHead: { value: 0 },
  uPulseA: { value: new THREE.Vector4(0, 0, 0, -1) },
  uPulseB: { value: new THREE.Vector4(0, 0, 0, -1) },
  uPulseAmp: { value: new THREE.Vector2() },
  uBoot: { value: 0 },
  uPx: { value: 900 },
  uFlow: { value: 0 },
};

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const easeOut = (k) => 1 - (1 - k) ** 3;
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Keyframes [t, ...values] joined by monotone cubic curves: smooth everywhere,
   and never past a keyframe, so held poses really hold. */
export class Track {
  constructor(keys) {
    this.k = keys;
    const n = keys.length;
    this.dim = keys[0].length - 1;
    this.m = keys.map(() => new Float64Array(this.dim));
    for (let c = 0; c < this.dim; c++) {
      const h = [], d = [];
      for (let i = 0; i < n - 1; i++) {
        h[i] = keys[i + 1][0] - keys[i][0];
        d[i] = (keys[i + 1][c + 1] - keys[i][c + 1]) / h[i];
      }
      for (let i = 1; i < n - 1; i++) {
        if (d[i - 1] * d[i] <= 0) continue;
        const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1];
        this.m[i][c] = (a + b) / (a / d[i - 1] + b / d[i]);
      }
    }
    this.out = new Float64Array(this.dim);
  }

  at(t) {
    const { k, m, out, dim } = this;
    const last = k.length - 1;
    if (t <= k[0][0] || t >= k[last][0]) {
      const e = t <= k[0][0] ? k[0] : k[last];
      for (let c = 0; c < dim; c++) out[c] = e[c + 1];
      return out;
    }
    let i = 0;
    while (t > k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0], x = (t - k[i][0]) / h, x2 = x * x, x3 = x2 * x;
    for (let c = 0; c < dim; c++) {
      out[c] = (2 * x3 - 3 * x2 + 1) * k[i][c + 1] + (x3 - 2 * x2 + x) * h * m[i][c]
        + (3 * x2 - 2 * x3) * k[i + 1][c + 1] + (x3 - x2) * h * m[i + 1][c];
    }
    return out;
  }
}

/* ---------- Painted equipment faces ---------- */

// Each face is a 19-inch panel; h is its height in rack units.
export const UNIT = 1.75 / 19;
const CELL_W = 1000;
const FACES = {};
let atlas = null;

function face(name, u, paint) { FACES[name] = { u, paint, leds: [] }; }

function drawPort(g, x, y, w, h) {
  g.fillStyle = "#6d727c"; g.fillRect(x, y, w, h);
  g.fillStyle = "#07080a"; g.fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle = "#3f3a30"; for (let i = 0; i < 5; i++) g.fillRect(x + 5 + i * (w - 10) / 5, y + 4, 1.6, h * 0.35);
}
function drawVent(g, x, y, w, h, s = 7) {
  g.fillStyle = "#050608";
  for (let j = 0; j * s * 0.87 < h - 3; j++) {
    for (let i = 0; i * s < w - s; i++) {
      g.beginPath(); g.arc(x + s / 2 + i * s + (j % 2) * s / 2, y + s / 2 + j * s * 0.87, s * 0.34, 0, 7); g.fill();
    }
  }
}
function drawDrive(g, x, y, w, h, vertical) {
  g.fillStyle = "#4a4e57"; g.fillRect(x, y, w, h);
  g.fillStyle = "#1a1c21"; g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
  if (vertical) {
    drawVent(g, x + 3, y + h * 0.2, w - 5, h * 0.56, 6);
    g.fillStyle = "#777d88"; g.fillRect(x + 4, y + h * 0.82, w - 8, h * 0.07);
    g.fillStyle = "#30333a"; g.fillRect(x + 4, y + 5, w - 8, h * 0.1);
  } else {
    drawVent(g, x + w * 0.1, y + 4, w * 0.62, h - 8, 7);
    g.fillStyle = "#777d88"; g.fillRect(x + w * 0.8, y + 5, w * 0.05, h - 10);
  }
}
function drawEars(g, w, h) {
  for (const x of [0, w - 26]) {
    g.fillStyle = "#3b3e46"; g.fillRect(x, 0, 26, h);
    g.fillStyle = "#0a0b0e";
    for (const y of [h * 0.22, h * 0.78]) { g.beginPath(); g.ellipse(x + 13, y, 6, 4, 0, 0, 7); g.fill(); }
  }
}

const O = "o", B = "b", W = "w";
face("switch", 1, (g, w, h, led) => {
  for (let b = 0; b < 4; b++) for (let i = 0; i < 6; i++) for (let r = 0; r < 2; r++) {
    const x = 96 + b * 178 + i * 27, y = 14 + r * 35;
    drawPort(g, x, y, 24, 30);
    led(x + 12, y + (r ? 33 : -3), i % 3 ? B : O);
  }
  for (let i = 0; i < 4; i++) { g.fillStyle = "#8b909b"; g.fillRect(828 + (i % 2) * 58, 16 + (i >> 1) * 34, 50, 26); g.fillStyle = "#08090b"; g.fillRect(832 + (i % 2) * 58, 20 + (i >> 1) * 34, 42, 18); led(884 + (i % 2) * 58 - 4, 13 + (i >> 1) * 34, W); }
  led(56, 30, O); led(56, 60, W);
});
face("optic", 1, (g, w, h, led) => {
  for (let i = 0; i < 24; i++) { const x = 90 + (i % 12) * 60, y = 16 + ((i / 12) | 0) * 34; g.fillStyle = "#8b909b"; g.fillRect(x, y, 52, 27); g.fillStyle = "#08090b"; g.fillRect(x + 4, y + 4, 44, 19); led(x + 26, y - 2, i % 4 ? B : W); }
  drawVent(g, 830, 12, 120, 70);
});
face("server1", 1, (g, w, h, led) => {
  for (let i = 0; i < 8; i++) { drawDrive(g, 60 + i * 72, 12, 68, 34); led(60 + i * 72 + 61, 28, i % 5 ? B : O); }
  drawVent(g, 60, 52, 576, 34, 8); drawVent(g, 690, 14, 180, 66, 8);
  led(908, 30, W); led(908, 60, B);
});
face("firewall", 1, (g, w, h, led) => {
  g.fillStyle = "#8e97a8"; g.fillRect(26, 0, w - 52, h);
  g.fillStyle = "#15171c"; g.fillRect(70, 16, 210, 62);
  for (let i = 0; i < 8; i++) { drawPort(g, 330 + i * 34, 34, 28, 30); led(344 + i * 34, 26, O); }
  drawVent(g, 660, 20, 260, 56, 9);
  led(305, 34, W); led(305, 58, O);
});
face("brush", 1, (g, w, h) => { g.fillStyle = "#0b0c0f"; g.fillRect(50, 26, w - 100, 44); g.fillStyle = "#24262c"; for (let x = 52; x < w - 52; x += 5) g.fillRect(x, 28, 2, 40); });
face("vent", 1, (g, w, h) => drawVent(g, 50, 14, w - 100, h - 28, 10));
face("server2", 2, (g, w, h, led) => {
  for (let i = 0; i < 24; i++) { drawDrive(g, 44 + i * 36, 12, 34, h - 24, true); led(61 + i * 36, h - 18, i % 7 ? B : O); }
  drawVent(g, 914, 20, 50, h - 90, 8); led(940, h - 40, W);
});
face("large", 2, (g, w, h, led) => {
  for (let i = 0; i < 12; i++) { const x = 40 + (i % 4) * 222, y = 8 + ((i / 4) | 0) * 58; drawDrive(g, x, y, 216, 54); led(x + 200, y + 28, i % 4 ? B : O); }
  led(946, 40, W); led(946, 80, B);
});
face("array", 4, (g, w, h, led) => {
  g.fillStyle = "#0e0f13"; g.fillRect(30, 10, w - 60, h - 20);
  for (let i = 0; i < 24; i++) { drawDrive(g, 40 + i * 38.4, 16, 36, h - 32, true); led(58 + i * 38.4, 32, i % 6 ? B : O); led(58 + i * 38.4, h - 26, W); }
});
face("nas", 3, (g, w, h, led) => {
  for (let i = 0; i < 16; i++) { const x = 44 + (i % 4) * 206, y = 10 + ((i / 4) | 0) * 66; drawDrive(g, x, y, 200, 61); led(x + 188, y + 30, B); }
  drawVent(g, 880, 20, 80, h - 60, 9); led(920, h - 24, O);
});

const PAD = 10;
function buildAtlas() {
  const size = 2048, c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, size, size);
  const y = [40, 40];
  for (const f of Object.values(FACES)) {
    const h = Math.round(CELL_W * UNIT * f.u), col = y[0] <= y[1] ? 0 : 1, x = 12 + col * 1024, top = y[col];
    g.save(); g.translate(x, top);
    g.fillStyle = "#24262d"; g.fillRect(-PAD, -PAD, CELL_W + PAD * 2, h + PAD * 2);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#3c4049"); grad.addColorStop(0.12, "#24262d"); grad.addColorStop(1, "#17181d");
    g.fillStyle = grad; g.fillRect(0, 0, CELL_W, h);
    drawEars(g, CELL_W, h);
    f.paint(g, CELL_W, h, (lx, ly, k) => f.leds.push([lx / CELL_W, 1 - ly / h, k]));
    g.restore();
    f.uv = [x / size, 1 - (top + h) / size, (x + CELL_W) / size, 1 - top / size];
    y[col] += h + PAD * 2 + 6;
  }
  atlas = new THREE.CanvasTexture(c);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 8;
  return atlas;
}
export const getAtlas = () => atlas || buildAtlas();
export const ledsOf = (name) => { getAtlas(); return FACES[name].leds; };
const WHITE_UV = [0.004, 0.996];

/* ---------- Geometry ---------- */

const _v = new THREE.Vector3(), _n = new THREE.Matrix3(), _m = new THREE.Matrix4(), _c = new THREE.Color();
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
export const mat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(s, s, s));

/* Collects many parts into one vertex-coloured geometry (one draw call). */
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.leds = []; this.m = null; }

  vert(x, y, z, nx, ny, nz, m, nm, col, u, v) {
    _v.set(x, y, z).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
    _v.set(nx, ny, nz).applyMatrix3(nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
    this.c.push(col.r, col.g, col.b); this.u.push(u, v);
  }

  // Box with chamfered edges, so every edge catches light. o.face paints the +z side.
  box(w, h, d, x, y, z, color, o = {}) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0);
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s);
    if (this.m) _m.premultiply(this.m);
    _n.getNormalMatrix(_m);
    const col = _c.set(color), X = w / 2, Y = h / 2, Z = d / 2;
    const b = Math.min(o.b ?? 0.008, X * 0.9, Y * 0.9, Z * 0.9);
    const uv = o.face ? (getAtlas(), FACES[o.face].uv) : null;
    const P = (sx, sy, sz, a) => [sx * (a === 0 ? X : X - b), sy * (a === 1 ? Y : Y - b), sz * (a === 2 ? Z : Z - b)];
    const poly = (pts, uvs) => {
      const [a, q, r] = pts;
      let nx = (q[1] - a[1]) * (r[2] - a[2]) - (q[2] - a[2]) * (r[1] - a[1]);
      let ny = (q[2] - a[2]) * (r[0] - a[0]) - (q[0] - a[0]) * (r[2] - a[2]);
      let nz = (q[0] - a[0]) * (r[1] - a[1]) - (q[1] - a[1]) * (r[0] - a[0]);
      const cx = pts.reduce((s, t) => s + t[0], 0), cy = pts.reduce((s, t) => s + t[1], 0), cz = pts.reduce((s, t) => s + t[2], 0);
      let order = pts.map((_, i) => i);
      if (nx * cx + ny * cy + nz * cz < 0) { order.reverse(); nx = -nx; ny = -ny; nz = -nz; }
      const t = order.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
      for (const i of t) {
        const k = order[i], pt = pts[k];
        this.vert(pt[0], pt[1], pt[2], nx, ny, nz, _m, _n, col, uvs ? uvs[k][0] : WHITE_UV[0], uvs ? uvs[k][1] : WHITE_UV[1]);
      }
    };
    for (const s of [-1, 1]) {
      poly([P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0)]);
      poly([P(-1, s, -1, 1), P(1, s, -1, 1), P(1, s, 1, 1), P(-1, s, 1, 1)]);
      poly([P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2)],
        uv && s === 1 ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : null);
      for (const r of [-1, 1]) {
        poly([P(-1, s, r, 1), P(1, s, r, 1), P(1, s, r, 2), P(-1, s, r, 2)]);
        poly([P(s, -1, r, 0), P(s, 1, r, 0), P(s, 1, r, 2), P(s, -1, r, 2)]);
        poly([P(s, r, -1, 0), P(s, r, 1, 0), P(s, r, 1, 1), P(s, r, -1, 1)]);
        for (const q of [-1, 1]) poly([P(s, r, q, 0), P(s, r, q, 1), P(s, r, q, 2)]);
      }
    }
    if (o.face && o.leds !== false) {
      for (const [lx, ly, k] of FACES[o.face].leds) {
        _v.set((lx - 0.5) * w, (ly - 0.5) * h, Z + 0.004).applyMatrix4(_m);
        this.leds.push([_v.x, _v.y, _v.z, k]);
      }
    }
    return this;
  }

  geo(g, m, color) {
    const src = g.index ? g.toNonIndexed() : g;
    const full = this.m ? new THREE.Matrix4().multiplyMatrices(this.m, m) : m;
    const nm = new THREE.Matrix3().getNormalMatrix(full), col = new THREE.Color(color);
    const p = src.attributes.position, n = src.attributes.normal;
    for (let i = 0; i < p.count; i++) this.vert(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), full, nm, col, ...WHITE_UV);
    return this;
  }

  cyl(r, h, x, y, z, color, o = {}) {
    return this.geo(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg || 20, 1, !!o.open), mat(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), color);
  }

  led(x, y, z, k) { _v.set(x, y, z); if (this.m) _v.applyMatrix4(this.m); this.leds.push([_v.x, _v.y, _v.z, k]); return this; }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    this.p = this.n = this.c = this.u = null;
    return g;
  }
}

// Tube along points; radius is a number or one number per point. uv.x is the length in metres (or ts[i] when given).
export function sweep(points, radius, radial = 6, ts = null, inside = false) {
  const n = points.length, pos = [], nor = [], uv = [], idx = [];
  const tan = v3(), prev = v3(), N = v3(), Bn = v3(), q = new THREE.Quaternion(), d = v3();
  let len = 0;
  for (let i = 0; i < n; i++) {
    tan.subVectors(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)]).normalize();
    if (i === 0) N.set(Math.abs(tan.y) > 0.9 ? 1 : 0, Math.abs(tan.y) > 0.9 ? 0 : 1, 0).cross(tan).normalize();
    else { N.applyQuaternion(q.setFromUnitVectors(prev, tan)); len += points[i].distanceTo(points[i - 1]); }
    prev.copy(tan); Bn.crossVectors(tan, N);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      d.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(Bn, Math.sin(a));
      const R = radius.length ? radius[i] : radius;
      pos.push(points[i].x + d.x * R, points[i].y + d.y * R, points[i].z + d.z * R);
      if (inside) d.negate();
      nor.push(d.x, d.y, d.z); uv.push(ts ? ts[i] : len, j / radial);
      if (i < n - 1 && j < radial) {
        const a0 = i * (radial + 1) + j, b0 = a0 + radial + 1;
        if (inside) idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
        else idx.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export const spline = (pts, n, tension = 0.5) =>
  new THREE.CatmullRomCurve3(pts.map((p) => v3(...p)), false, "catmullrom", tension).getPoints(n);

export function merge(geos) {
  const out = new THREE.BufferGeometry(), idx = [];
  let base = 0;
  for (const g of geos) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base); base += g.attributes.position.count; }
  for (const name of Object.keys(geos[0].attributes)) {
    const size = geos[0].attributes[name].itemSize, arr = new Float32Array(base * size);
    let o = 0;
    for (const g of geos) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  out.setIndex(idx);
  return out;
}

// Solid letters from the site's own typeface. Unknown characters are skipped.
export function letters(text, { size = 1, depth = 0.2, bevel = 0.012, curve = 7, track = -0.01 } = {}) {
  const k = size / UNITS_PER_EM, shapes = [];
  let x = 0;
  for (const ch of text) {
    const gl = GLYPHS[ch];
    if (!gl) continue;
    const path = new THREE.ShapePath();
    for (const [, cmd, args] of gl[1].matchAll(/([mlq])([^mlqz]*)/g)) {
      const a = args.trim().split(/\s+/).map((v, i) => v * k + (i % 2 ? 0 : x));
      if (cmd === "m") path.moveTo(a[0], a[1]);
      else if (cmd === "l") path.lineTo(a[0], a[1]);
      else path.quadraticCurveTo(a[0], a[1], a[2], a[3]);
    }
    if (gl[1]) shapes.push(...path.toShapes());
    x += gl[0] * k + track * size;
  }
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel * 0.5, bevelSegments: 2, curveSegments: curve });
  g.userData.width = x;
  return g;
}

/* ---------- Materials ---------- */

const PULSE_PARS = /* glsl */`
  uniform vec4 uPulseA, uPulseB; uniform vec2 uPulseAmp;
  float pulseRing(vec3 p) {
    float a = distance(p, uPulseA.xyz) - uPulseA.w, b = distance(p, uPulseB.xyz) - uPulseB.w;
    return uPulseAmp.x * (exp(-a * a * 9.0) + 0.35 * exp(-abs(a) * 1.6) * step(a, 0.0))
         + uPulseAmp.y * (exp(-b * b * 9.0) + 0.35 * exp(-abs(b) * 1.6) * step(b, 0.0));
  }`;
export const pulseUniforms = { uPulseA: U.uPulseA, uPulseB: U.uPulseB, uPulseAmp: U.uPulseAmp };
export { PULSE_PARS };

export const LAMP_GAP = 4;
export const LAMP_PARS = /* glsl */`
  uniform float uBoot;
  float lampOn(float z) { return smoothstep(0.0, 1.0, uBoot * 14.0 - (floor(z / ${LAMP_GAP}.0) + 8.0)); }`;

// Adds the click pulse to a standard material; { hall: true } adds the ceiling lamps too,
// computed in the shader so no real lights (and no shader rebuilds) are needed.
export function patch(material, { hall = false, extra = null } = {}) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, pulseUniforms, { uBoot: U.uBoot, uTime: U.uTime }, extra?.uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;" + (extra?.vpars || ""))
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 wpp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wpp = instanceMatrix * wpp;
        #endif
        vWP = (modelMatrix * wpp).xyz;` + (extra?.vmain || ""));
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP; uniform float uTime;" + PULSE_PARS + LAMP_PARS + (extra?.fpars || ""))
      .replace("#include <opaque_fragment>", `
        ${hall ? `{
          vec3 wn = inverseTransformDirection(normal, viewMatrix);
          for (int i = -1; i < 2; i++) {
            float lz = (floor(vWP.z / ${LAMP_GAP}.0) + 0.5 + float(i)) * ${LAMP_GAP}.0;
            vec3 l = vec3(0.0, 3.0, lz) - vWP; float d2 = dot(l, l); l /= sqrt(d2);
            outgoingLight += diffuseColor.rgb * vec3(0.82, 0.9, 1.0) * lampOn(lz) * (0.12 + max(dot(wn, l), 0.0)) * 4.6 / (1.2 + d2);
          }
        }` : ""}
        ${extra?.fmain || ""}
        outgoingLight += vec3(1.0, 0.24, 0.07) * pulseRing(vWP) * (0.1 + diffuseColor.rgb * 1.6);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => (hall ? "hall" : "std") + (extra?.key || "");
  return material;
}

const cache = {};
export function metal(kind = "std") {
  if (cache[kind]) return cache[kind];
  const o = { vertexColors: true, map: getAtlas(), roughness: 0.42, metalness: 0.55, envMapIntensity: 1 };
  if (kind === "gloss") Object.assign(o, { roughness: 0.22, metalness: 0.3 });
  return (cache[kind] = patch(new THREE.MeshStandardMaterial(o), { hall: kind === "hall" }));
}

const FOG_V = "\n#include <fog_pars_vertex>", FOG_F = "\n#include <fog_pars_fragment>";
const withFog = (u) => Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), u);

// Glass fibre with light running through it.
export function fibre(color, o = {}) {
  return new THREE.ShaderMaterial({
    fog: true,
    transparent: !!o.fade, depthWrite: !o.fade,
    uniforms: withFog({
      uTime: U.uTime, ...pulseUniforms,
      uColor: { value: new THREE.Color(color) }, uBase: { value: o.base ?? 0.35 }, uGain: { value: o.gain ?? 3 },
      uFreq: { value: o.freq ?? 0.25 }, uSpeed: { value: o.speed ?? 0.35 }, uSharp: { value: o.sharp ?? 14 },
      uReach: { value: o.reach ?? 1e4 }, uFade: { value: o.fade ?? 0 },
    }),
    vertexShader: `varying vec2 vU; varying vec3 vN, vV, vWP; ${FOG_V}
      void main() { vU = uv; vN = normalMatrix * normal; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vV = -mvPosition.xyz; vWP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * mvPosition; 
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vU; varying vec3 vN, vV, vWP; uniform vec3 uColor;
      uniform float uTime, uBase, uGain, uFreq, uSpeed, uSharp, uReach, uFade; ${PULSE_PARS} ${FOG_F}
      void main() {
        float nv = abs(dot(normalize(vN), normalize(vV)));
        float p = fract(vU.x * uFreq - uTime * uSpeed);
        float g = pow(p, uSharp) * smoothstep(1.0, 0.985, p);
        float on = smoothstep(uReach + 0.4, uReach - 0.4, vU.x);
        vec3 c = uColor * (uBase * (0.35 + 0.65 * nv) + g * uGain) * on;
        c += mix(uColor, vec3(1.0), 0.6) * g * uGain * 0.35 * nv * on + vec3(0.012, 0.016, 0.03);
        c += vec3(1.0, 0.3, 0.1) * pulseRing(vWP) * 1.5;
        gl_FragColor = vec4(c, uFade > 0.0 ? on * exp(-vU.x * uFade) : 1.0);
        #include <fog_fragment>
      }`,
  });
}

// Status lights: one draw call of points that never shrink below a pixel.
export function ledPoints(list, size = 0.02, gain = 2.2) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), ph = new Float32Array(n), r = rng(n + 7);
  const pal = { o: ORANGE, b: BLUE, w: ICE };
  list.forEach((l, i) => {
    pos.set([l[0], l[1], l[2]], i * 3);
    const c = pal[l[3]]; col.set([c.r, c.g, c.b], i * 3); ph[i] = r();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, vertexColors: true,
    uniforms: withFog({ uTime: U.uTime, uPx: U.uPx, uBoot: U.uBoot, ...pulseUniforms, uSize: { value: size }, uGain: { value: gain } }),
    vertexShader: `attribute float aPh; varying vec3 vC; varying vec3 vWP; uniform float uTime, uPx, uSize, uGain; ${PULSE_PARS} ${FOG_V}
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
        float s = uSize * uPx * projectionMatrix[1][1] * 0.5 / max(-mvPosition.z, 0.05);
        gl_PointSize = clamp(s, 1.6, 40.0);
        // Gentle: each light eases between dim and bright about once every two seconds or slower.
        float k = 0.5 + 0.5 * sin(uTime * (0.8 + aPh * 2.2) + aPh * 60.0);
        float b = mix(0.25, 1.0, smoothstep(0.15, 0.8, k));
        vC = color * uGain * b * min(1.0, s / 1.6 + 0.25) * (1.0 + 5.0 * pulseRing(wp));
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vC; ${FOG_F}
      void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.2, d);
        #ifdef USE_FOG
          a *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        #endif
        gl_FragColor = vec4(vC * a, a); }`,
  });
  return new THREE.Points(g, m);
}

// Soft round glow that always faces the camera.
let glowTex = null;
export function glow(color, size, gain = 1) {
  if (!glowTex) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.12, "rgba(255,255,255,.55)"); gr.addColorStop(0.4, "rgba(255,255,255,.1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(color).multiplyScalar(gain), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  s.scale.setScalar(size);
  return s;
}

/* A full equipment rack, front towards +z, standing on y = 0. Width 0.8, height 2.4. */
export const RACK = { w: 0.8, h: 2.4, d: 1, inner: 0.66 };
const FRAME = 0x2a2d35;
export function rack(kit, seed, { cables = true } = {}) {
  const r = rng(seed), { w, h, d, inner } = RACK, u = inner * UNIT;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) kit.box(0.06, h, 0.06, sx * (w / 2 - 0.03), h / 2, sz * (d / 2 - 0.03), FRAME, { b: 0.01 });
    kit.box(0.02, h - 0.12, d - 0.12, sx * (w / 2 - 0.02), h / 2, 0, 0x15171c);
  }
  kit.box(w, 0.07, d, 0, h - 0.035, 0, FRAME, { b: 0.012 }).box(w, 0.09, d, 0, 0.045, 0, FRAME, { b: 0.012 });
  kit.box(w - 0.08, h - 0.1, 0.02, 0, h / 2, -d / 2 + 0.05, 0x08090b);
  const pick = ["server2", "server2", "large", "server1", "server1", "vent", "array", "server2", "nas"];
  let y = h - 0.1;
  const put = (name) => {
    const uh = FACES[name].u * u, out = name === "vent" || name === "brush" ? 0 : r() * 0.03;
    kit.box(inner, uh - 0.004, name === "vent" || name === "brush" ? 0.03 : 0.75, 0, y - uh / 2, d / 2 - 0.05 - (name === "vent" || name === "brush" ? 0.015 : 0.375) + out, 0xffffff, { b: 0.003, face: name });
    if (FACES[name].u >= 2) for (const sx of [-1, 1]) kit.box(0.014, uh * 0.6, 0.035, sx * (inner / 2 - 0.012), y - uh / 2, d / 2 - 0.035 + out, 0x9aa1ae, { b: 0.004 });
    const top = y; y -= uh; return top;
  };
  getAtlas();
  const patchable = [];
  for (const name of seed % 3 === 0 ? ["switch", "brush", "switch", "brush", "optic", "vent"] : seed % 3 === 1 ? ["switch", "brush", "firewall", "vent"] : ["vent", "optic", "brush"]) {
    const top = put(name);
    if (name === "switch") patchable.push(top - u / 2);
  }
  while (y > 0.12 + 4 * u) put(pick[(r() * pick.length) | 0]);
  while (y > 0.1 + u) put(y > 0.1 + 2 * u && r() > 0.4 ? "large" : "vent");
  if (cables) {
    const cols = [0xff5a2a, 0x3d6bff, 0xcfd6e4, 0x3a3f4a, 0x3a3f4a];
    for (const py of patchable) {
      for (let i = 0; i < 9; i++) {
        const x = (-0.38 + (i * 0.075) + r() * 0.03) * inner / 0.66 * 0.8, side = i < 4 ? -1 : 1, z = d / 2 - 0.02;
        const pts = spline([[x, py, z], [x, py - 0.02, z + 0.07], [lerp(x, side * 0.36, 0.6), py - 0.1 - r() * 0.08, z + 0.09], [side * (0.35 + r() * 0.03), py - 0.3, z + 0.03], [side * 0.36, py - 0.75 - r() * 0.5, z + 0.02]], 12);
        kit.geo(sweep(pts, 0.007, 4), new THREE.Matrix4(), cols[(r() * cols.length) | 0]);
      }
    }
  }
  return kit;
}

export const mesh = (geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); return m; };
