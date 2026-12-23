/* Scene 11: the whole campus at night, seen from above. Light runs from the
   main building to every other one, and windows come on as it arrives. */

import * as THREE from "three";
import { AT } from "./path.js";
import { Kit, ORANGE, BLUE, ICE, U, metal, patch, fibre, glow, sweep, spline, merge, mesh, mat, rng, v3, smooth, lerp } from "./kit.js";

const CELL = 13, SPAN = 5;

const WALL = 0x39404f, ROOF = 0x262b36, UNITC = 0x565f70;
function roofBits(k, w, d, y, r, n = 4) {
  for (const s of [-1, 1]) k.box(w, 0.22, 0.12, 0, y + 0.1, s * (d / 2 - 0.06), WALL, { b: 0.02 }).box(0.12, 0.22, d, s * (w / 2 - 0.06), y + 0.1, 0, WALL, { b: 0.02 });
  for (let i = 0; i < n; i++) k.box(0.5 + r() * 0.7, 0.3 + r() * 0.3, 0.5 + r() * 0.6, (r() - 0.5) * w * 0.6, y + 0.2, (r() - 0.5) * d * 0.6, UNITC, { b: 0.04 });
}
// Building types, all one unit = one metre at this scale, base at y = 0.
const TYPES = [
  (k, r) => { k.box(7.4, 3.2, 5.4, 0, 1.6, 0, WALL, { b: 0.05 }); roofBits(k, 7.4, 5.4, 3.2, r, 5); k.box(2.2, 4.4, 2.2, -2.2, 2.2, -1.2, WALL, { b: 0.05 }); },
  (k, r) => { k.box(8, 1.8, 6.4, 0, 0.9, 0, WALL, { b: 0.05 }); k.box(4.2, 8.4, 3.8, 0.8, 4.2, -0.4, WALL, { b: 0.05 }); roofBits(k, 8, 6.4, 1.8, r, 3); k.m = mat(0.8, 0, -0.4); roofBits(k, 4.2, 3.8, 8.4, r, 3); k.m = null; k.cyl(0.03, 2, 1.6, 9.4, -0.8, UNITC, { seg: 6 }); },
  (k, r) => { k.box(3, 5, 7.6, -2.3, 2.5, 0, WALL, { b: 0.05 }).box(5.4, 3.4, 2.8, 1.6, 1.7, -2.3, WALL, { b: 0.05 }); k.m = mat(-2.3, 0, 0); roofBits(k, 3, 7.6, 5, r, 4); k.m = mat(1.6, 0, -2.3); roofBits(k, 5.4, 2.8, 3.4, r, 3); k.m = null; },
  (k, r) => { k.box(2.6, 4.2, 7.2, -2.7, 2.1, 0, WALL, { b: 0.05 }).box(2.6, 4.2, 7.2, 2.7, 2.1, 0, WALL, { b: 0.05 }).box(3.4, 3.2, 2.2, 0, 1.6, 0, WALL, { b: 0.05 }); for (const s of [-1, 1]) { k.m = mat(s * 2.7, 0, 0); roofBits(k, 2.6, 7.2, 4.2, r, 3); } k.m = null; },
  (k, r) => { k.box(6, 6.4, 4.2, 0, 3.2, 0, WALL, { b: 0.05 }).box(4.4, 2, 3.2, 0, 7.4, 0, WALL, { b: 0.05 }); k.m = mat(); roofBits(k, 4.4, 3.2, 8.4, r, 3); k.m = null; },
];

function windowMaterial(scale) {
  const reach = { value: 0 };
  const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25 }), { extra: {
    key: "windows", uniforms: { uWin: reach, uC: { value: v3(...AT.campus) } },
    fpars: `uniform float uWin; uniform vec3 uC; float hw(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }`,
    fmain: `{
      vec3 wn = inverseTransformDirection(normal, viewMatrix), p = vWP - uC;
      if (abs(wn.y) < 0.3) {
        float side = abs(wn.x) > abs(wn.z) ? 1.0 : 0.0;
        vec2 g = vec2(side > 0.5 ? p.z : p.x, p.y) * vec2(1.55, 1.45) + vec2(0.0, 0.1), c = floor(g), f = fract(g);
        vec2 b = floor((p.xz + ${(CELL / 2).toFixed(1)}) / ${CELL}.0);
        float seed = hw(c + b * 17.0 + side * 5.0), on = step(0.46, seed);
        float inside = smoothstep(0.16, 0.22, f.x) * smoothstep(0.84, 0.78, f.x) * smoothstep(0.22, 0.28, f.y) * smoothstep(0.8, 0.74, f.y) * step(0.5, c.y + 0.5);
        float blur = clamp(max(fwidth(g.x), fwidth(g.y)) * 1.1 - 0.35, 0.0, 1.0);
        float v = mix(inside * on, 0.17, blur);
        float d = length(p.xz), wake = smoothstep(uWin + 6.0, uWin - 6.0, d + seed * 8.0);
        vec3 tint = mix(vec3(1.0, 0.62, 0.42), vec3(0.62, 0.76, 1.0), step(0.55, hw(b + 3.3) * 0.6 + hw(c.yy + b) * 0.4));
        outgoingLight += tint * v * (0.12 + 0.95 * wake) * (0.55 + 0.45 * hw(c * 1.7 + b));
      }
    }`,
  } });
  m.userData.reach = reach;
  return m;
}

export function buildCampus({ low }) {
  const group = new THREE.Group();
  group.position.set(...AT.campus);
  const r = rng(31), wm = windowMaterial(), spots = [];
  for (let i = -SPAN; i <= SPAN; i++) for (let j = -SPAN - 1; j <= SPAN; j++) {
    if (Math.abs(i) <= 1 && j >= -1 && j <= 1) continue;               // main building and its forecourt
    const d = Math.hypot(i, j);
    if (d > SPAN + 1.2 || r() < 0.08) continue;
    spots.push({ x: i * CELL + (r() - 0.5) * 1.4, z: j * CELL + (r() - 0.5) * 1.4, i, j, d, type: (r() * TYPES.length) | 0, turn: (r() * 4) | 0, s: 0.92 + r() * 0.2, tall: 0.75 + r() * r() * 1.1 });
  }
  TYPES.forEach((make, ty) => {
    const k = new Kit(), at = spots.filter((s) => s.type === ty);
    if (!at.length) return;
    make(k, rng(ty + 3));
    const im = new THREE.InstancedMesh(k.build(), wm, at.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    at.forEach((s, n) => im.setMatrixAt(n, m.compose(v3(s.x, 0, s.z), q.setFromAxisAngle(v3(0, 1, 0), s.turn * Math.PI / 2), v3(s.s, s.tall, s.s))));
    im.frustumCulled = false;
    group.add(im);
  });

  // Main building: podium, two towers, link bridge, entrance canopy, roof pad.
  const main = new Kit(), rr = rng(12);
  main.box(24, 3, 13, 0, 1.5, -5, WALL, { b: 0.08 }).box(8, 15, 7, -6.4, 7.5, -6.4, WALL, { b: 0.08 }).box(7, 11, 7, 6.6, 5.5, -6.4, WALL, { b: 0.08 }).box(6.4, 1.6, 2.6, 0.2, 7.6, -6.4, WALL, { b: 0.06 });
  main.m = mat(0, 0, -5); roofBits(main, 24, 13, 3, rr, 7); main.m = mat(-6.4, 0, -6.4); roofBits(main, 8, 7, 15, rr, 1); main.m = mat(6.6, 0, -6.4); roofBits(main, 7, 7, 11, rr, 5); main.m = null;
  main.box(6.4, 0.3, 4.2, 0, 2.5, 3.2, UNITC, { b: 0.06 }); for (const x of [-2.8, 2.8]) main.cyl(0.14, 2.4, x, 1.2, 4.9, UNITC, { seg: 12 });
  main.cyl(2.9, 0.24, -6.4, 15.5, -6.4, ROOF, { seg: 40 });
  group.add(mesh(main.build(), wm));
  const signs = [];
  const box = (w, h, d, x, y, z) => signs.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  signs.push(new THREE.TorusGeometry(2.45, 0.09, 6, 48).rotateX(Math.PI / 2).translate(-6.4, 15.66, -6.4));
  box(0.34, 0.06, 2.0, -7.1, 15.66, -6.4); box(0.34, 0.06, 2.0, -5.7, 15.66, -6.4); box(1.2, 0.06, 0.34, -6.4, 15.66, -6.4);
  box(0.8, 2.6, 0.2, -6.4, 11.6, -2.82); box(2.6, 0.8, 0.22, -6.4, 11.6, -2.82);
  group.add(mesh(merge(signs), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.85, 2.2) })));

  // Ground: road strips with kerbs, a little lighter than the night around them.
  const roads = new Kit(), half = (SPAN + 0.5) * CELL;
  for (let i = -SPAN - 1; i <= SPAN; i++) {
    const c = (i + 0.5) * CELL;
    roads.box(2.4, 0.05, half * 2 + CELL, c, 0.02, -CELL / 2, 0x171a22, { b: 0.01 }).box(half * 2, 0.05, 2.4, 0, 0.025, c, 0x171a22, { b: 0.01 });
  }
  group.add(mesh(roads.build(), metal()));

  // One lit route per building, along the streets, from the main entrance.
  const sets = [[], [], []];
  spots.forEach((s, n) => {
    const lane = (r() - 0.5) * 1.5, sx = Math.sign(s.x) || 1, street = (Math.floor(s.j) + (s.z > 0 ? -0.5 : 0.5)) * CELL + lane, ave = (s.i - 0.5 * sx) * CELL + lane;
    const start = 0.5 * CELL + 1.2 + lane * 0.4, y = 0.16 + (n % 7) * 0.012;
    let pts;
    if (Math.abs(s.i) < 1) pts = [[lane * 0.4, y, 5], [lane * 0.4, y, start], [CELL * 1.5 * (n % 2 ? 1 : -1), y, start], [CELL * 1.5 * (n % 2 ? 1 : -1), y, street], [s.x, y, street], [s.x, y, lerp(street, s.z, 0.6)]];
    else pts = [[lane * 0.4, y, 5], [lane * 0.4, y, start], [ave, y, start], [ave, y, s.z], [lerp(ave, s.x, 0.6), y, s.z]];
    // Rounded corners.
    const out = [v3(...pts[0])];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = v3(...pts[i - 1]), b = v3(...pts[i]), c = v3(...pts[i + 1]), ra = Math.min(1.1, a.distanceTo(b) * 0.45), rc = Math.min(1.1, c.distanceTo(b) * 0.45);
      const p = b.clone().lerp(a, ra / Math.max(0.01, a.distanceTo(b))), q = b.clone().lerp(c, rc / Math.max(0.01, c.distanceTo(b)));
      for (let e = 0; e <= 5; e++) { const u = e / 5; out.push(p.clone().multiplyScalar((1 - u) ** 2).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(q, u * u)); }
    }
    out.push(v3(...pts[pts.length - 1]));
    sets[n % 5 === 0 ? 2 : n % 2].push(sweep(out.filter((p, i) => !i || p.distanceTo(out[i - 1]) > 0.02), 0.085, 4));
  });
  const nets = sets.map((g, i) => {
    const m = fibre([ORANGE, BLUE, ICE][i], { base: [1.3, 1.5, 0.7][i], gain: 5, freq: 0.045, speed: 0.2, sharp: 26 });
    group.add(mesh(merge(g), m));
    return m;
  });
  // Links through the air to the far side.
  const arcs = [[], []];
  spots.filter((s) => s.d > 2.4 && s.j < 3).forEach((s, n) => {
    if (n % (low ? 5 : 3)) return;
    const h = 7 + s.d * 2.4, from = n % 2 ? [6.6, 11.4, -6.4] : [-6.4, 15.7, -6.4], top = [3.2, 8.6, 5.2, 4.4, 8.5][s.type] * s.tall;
    arcs[(n / 3 | 0) % 2].push(sweep(spline([from, [lerp(from[0], s.x, 0.3), from[1] + h * 0.72, lerp(from[2], s.z, 0.3)], [lerp(from[0], s.x, 0.7), top + h * 0.72, lerp(from[2], s.z, 0.7)], [s.x, top, s.z]], 44), 0.045, 5));
  });
  const airs = arcs.map((g, i) => { const m = fibre([ORANGE, BLUE][i], { base: 0.4, gain: 5, freq: 0.03, speed: 0.17, sharp: 30 }); group.add(mesh(merge(g), m)); return m; });

  // Street lamps, and the town beyond as far-off points.
  const pos = [], col = [], size = [];
  for (let i = -SPAN - 1; i <= SPAN; i++) for (let j = -SPAN * 3; j <= SPAN * 3; j++) for (const flip of [0, 1]) {
    const a = (i + 0.5) * CELL + 1.35, b = j * CELL / 3; pos.push(flip ? b : a, 0.75, flip ? a : b); col.push(1, 0.5, 0.26); size.push(0.3);
  }
  for (let i = 0; i < (low ? 700 : 1600); i++) {
    const a = r() * Math.PI * 2, d = 92 + r() ** 0.7 * 210; pos.push(Math.cos(a) * d, 0.5 + r() * 2.5, Math.sin(a) * d);
    const c = r(); if (c < 0.5) col.push(0.85, 0.42, 0.22); else if (c < 0.8) col.push(0.5, 0.6, 0.95); else col.push(0.2, 0.32, 1); size.push(0.5 + r() * 0.5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("aS", new THREE.Float32BufferAttribute(size, 1));
  const lamps = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { uPx: U.uPx },
    vertexShader: `attribute float aS; uniform float uPx; varying vec3 vC; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      float s = aS * uPx * projectionMatrix[1][1] * 0.5 / -mv.z; gl_PointSize = clamp(s, 1.5, 12.0); vC = color * min(1.0, s / 1.5) * exp(mv.z * 0.0045) * 0.9; }`,
    fragmentShader: "varying vec3 vC; void main() { gl_FragColor = vec4(vC * smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)), 1.0); }",
  }));
  lamps.frustumCulled = false; group.add(lamps);

  // Arrival: a soft beacon over the entrance, and rings that spread over the ground.
  const beacon = glow(0xff5a2a, 16, 0.5); beacon.position.set(0, 2.2, 6.2); group.add(beacon);
  const rings = [0, 1].map(() => { const m = mesh(new THREE.RingGeometry(0.965, 1, 128).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 0, 0.3, 6.2); group.add(m); return m; });

  return {
    group,
    update(t, dt, state) {
      const k = smooth(9.7, 10.08, t), reach = k * 170, time = U.uTime.value;
      nets.forEach((m) => { m.uniforms.uReach.value = reach; });
      airs.forEach((m) => { m.uniforms.uReach.value = smooth(9.85, 10.15, t) * 130; });
      wm.userData.reach.value = 6 + k * 95;
      beacon.material.opacity = smooth(9.7, 10, t);
      rings.forEach((m, i) => { const u = state.reduced ? 0.3 + i * 0.3 : (time * 0.11 + i / 2) % 1; m.scale.setScalar(3 + u * 46); m.material.opacity = (1 - u) * 0.4 * k; });
    },
  };
}
