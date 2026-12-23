/* Scene 8: three platforms, one per job, each higher than the last. Desk phone
   and helpdesk screen; desktop, printer and tools; then the rack itself. */

import * as THREE from "three";
import { AT, PLATFORMS } from "./path.js";
import { Kit, ORANGE, BLUE, ICE, metal, rack, ledPoints, fibre, sweep, spline, merge, mesh, mat, v3, smooth, U, RACK } from "./kit.js";

const GREY = 0x3c4250, DARK = 0x1d2028, PALE = 0xb4bccb;

function screen(k, glows, x, y, z, ry, w, h, color, rows) {
  k.m = mat(x, y, z, 0, ry, 0);
  k.box(w, h, 0.05, 0, h / 2 + 0.28, 0, DARK, { b: 0.015 }).box(0.09, 0.32, 0.05, 0, 0.18, -0.04, GREY, { b: 0.01 }).box(0.42, 0.025, 0.26, 0, 0.012, -0.02, GREY, { b: 0.01 });
  const add = (gw, gh, gx, gy, c, p) => glows.push([new THREE.PlaneGeometry(gw, gh).applyMatrix4(mat(gx, gy, c === 0x0b1530 ? 0.028 : 0.036).premultiply(k.m)), new THREE.Color(c).multiplyScalar(p)]);
  add(w - 0.05, h - 0.05, 0, h / 2 + 0.28, 0x0b1530, 1);
  for (let i = 0; i < rows; i++) {
    const yy = 0.28 + h - 0.12 - i * ((h - 0.14) / rows), lw = (w - 0.2) * (0.5 + 0.35 * Math.abs(Math.sin(i * 2.3)));
    add(0.035, 0.035, -w / 2 + 0.09, yy, i % 3 ? BLUE : ORANGE, 1.6);
    add(lw, 0.022, -w / 2 + 0.14 + lw / 2, yy, color, 0.55);
  }
  k.m = null;
}
function desk(k, w, d) {
  k.box(w, 0.07, d, 0, 0.92, 0, 0x4a5160, { b: 0.02 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.06, 0.9, 0.06, x * (w / 2 - 0.09), 0.46, z * (d / 2 - 0.09), GREY, { b: 0.01 });
}
function keyboard(k, x, y, z) {
  k.box(0.62, 0.03, 0.22, x, y + 0.015, z, DARK, { b: 0.01 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) k.box(0.036, 0.018, 0.036, x - 0.27 + c * 0.045, y + 0.038, z - 0.075 + r * 0.048, 0x59627a, { b: 0.005 });
}

export function buildClimb({ low }) {
  const group = new THREE.Group();
  group.position.set(...AT.climb);
  const k = new Kit(), glows = [], leds = [], rims = [];

  PLATFORMS.forEach(([x, y, z], i) => {
    const base = mat(x, y, z), R = 2.7;
    // Octagonal deck with a lit rim, on a column that runs down into the dark.
    k.geo(new THREE.CylinderGeometry(R, R - 0.18, 0.22, 8, 1).rotateY(Math.PI / 8).translate(0, -0.11, 0), base, 0x343a47);
    k.geo(new THREE.CylinderGeometry(R - 0.16, R - 0.16, 0.03, 8, 1).rotateY(Math.PI / 8).translate(0, 0.012, 0), base, 0x232731);
    k.geo(new THREE.CylinderGeometry(R * 0.55, R * 0.2, 0.9, 8, 1).rotateY(Math.PI / 8).translate(0, -0.66, 0), base, 0x20242d);
    k.geo(new THREE.CylinderGeometry(0.34, 0.34, 14, 16).translate(0, -8, 0), base, 0x262a34);
    for (let j = 0; j < 9; j++) k.geo(new THREE.TorusGeometry(0.37, 0.03, 6, 24).rotateX(Math.PI / 2).translate(0, -1.6 - j * 1.2, 0), base, 0x4a5160);
    for (let j = 0; j < 8; j++) {
      const a = (j + 0.5) / 8 * Math.PI * 2 + Math.PI / 8 - Math.PI / 8;
      k.m = base; k.box(0.05, 0.02, 1.5, Math.cos(a) * 1.4, 0.03, Math.sin(a) * 1.4, 0x2d323e, { ry: -a + Math.PI / 2, b: 0.004 }); k.m = null;
    }
    const ring = []; for (let j = 0; j <= 8; j++) { const a = (j / 8) * Math.PI * 2 + Math.PI / 8; ring.push(v3(x + Math.cos(a) * (R + 0.02), y - 0.05, z + Math.sin(a) * (R + 0.02))); }
    const m = fibre([BLUE, ICE, ORANGE][i], { base: 0.9, gain: 2.4, freq: 1 / 8.2, speed: 0.12, sharp: 10 });
    group.add(mesh(sweep(ring, 0.022, 6), m)); rims.push(m);
  });

  // First job: phone and remote support.
  const stations = [];
  const put = (i, x, z, ry, fn) => {
    const sub = new Kit(), g = [], M = mat(PLATFORMS[i][0] + x, PLATFORMS[i][1] + 0.03, PLATFORMS[i][2] + z, 0, ry, 0);
    fn(sub, g);
    for (const l of sub.leds) { const q = v3(l[0], l[1], l[2]).applyMatrix4(M); leds.push([q.x, q.y, q.z, l[3]]); }
    for (const [geo, c] of g) glows.push([geo.applyMatrix4(M), c]);
    const m = mesh(sub.build(), metal()); m.applyMatrix4(M); group.add(m); stations.push(m);
  };
  put(0, 0, -0.4, 0.12, (s, g) => {
    desk(s, 2.7, 1.15);
    screen(s, g, -0.55, 0.955, -0.2, 0.12, 1.15, 0.68, 0x9db4ff, 8);
    screen(s, g, 0.68, 0.955, -0.18, -0.22, 1.0, 0.62, 0xffc2ad, 6);
    keyboard(s, -0.45, 0.955, 0.3);
    // Desk phone.
    s.m = mat(0.85, 0.955, 0.28, 0, -0.25, 0);
    s.box(0.42, 0.06, 0.34, 0, 0.04, 0, DARK, { rx: 0.18, b: 0.02 });
    for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) s.box(0.034, 0.02, 0.028, 0.03 + a * 0.05, 0.088 - b * 0.008, -0.06 + b * 0.044, PALE, { rx: 0.18, b: 0.005 });
    s.geo(sweep(spline([[-0.12, 0.1, -0.15], [-0.13, 0.155, -0.08], [-0.13, 0.15, 0.06], [-0.12, 0.09, 0.14]], 16), 0.027, 8), mat(), 0x59627a);
    s.cyl(0.045, 0.05, -0.12, 0.1, -0.14, 0x59627a, { seg: 14 }).cyl(0.045, 0.05, -0.12, 0.09, 0.13, 0x59627a, { seg: 14 });
    s.led(0.12, 0.115, -0.13, "o");
    s.m = null;
    // Headset on a stand.
    s.cyl(0.13, 0.02, -1.12, 0.965, 0.18, GREY).cyl(0.014, 0.42, -1.12, 1.17, 0.18, GREY, { seg: 8 });
    s.geo(new THREE.TorusGeometry(0.14, 0.016, 8, 24, Math.PI), mat(-1.12, 1.27, 0.18, 0, 0.5, 0), PALE);
    for (const o of [-1, 1]) s.geo(new THREE.CylinderGeometry(0.066, 0.066, 0.045, 18).rotateZ(Math.PI / 2), mat(-1.12 + o * 0.123, 1.26, 0.18 - o * 0.067, 0, 0.5, 0), 0x59627a);
  });
  put(0, -0.35, 1.1, 2.9, (s) => { // chair
    s.box(0.62, 0.09, 0.6, 0, 0.55, 0, 0x2b3140, { b: 0.035 }).box(0.58, 0.68, 0.08, 0, 1.02, -0.29, 0x2b3140, { b: 0.035, rx: -0.12 }).cyl(0.03, 0.42, 0, 0.32, 0, GREY, { seg: 10 });
    for (let j = 0; j < 5; j++) { const a = j / 5 * Math.PI * 2; s.box(0.34, 0.035, 0.05, Math.cos(a) * 0.17, 0.09, Math.sin(a) * 0.17, GREY, { ry: -a, b: 0.01 }); s.cyl(0.04, 0.04, Math.cos(a) * 0.34, 0.04, Math.sin(a) * 0.34, DARK, { seg: 10, rx: Math.PI / 2 }); }
  });

  // Second job: hands on hardware.
  put(1, -0.35, -0.3, 0.1, (s, g) => {
    desk(s, 2.5, 1.2);
    screen(s, g, -0.35, 0.955, -0.24, 0.1, 1.2, 0.7, 0xb9c8ff, 7);
    keyboard(s, -0.3, 0.955, 0.3);
    s.m = mat(0.82, 0.955, -0.05, 0, -0.3, 0); // open desktop
    s.box(0.36, 0.86, 0.03, 0, 0.43, -0.36, 0x59627a, { b: 0.01 }).box(0.03, 0.86, 0.75, 0.17, 0.43, 0, 0x59627a, { b: 0.01 }).box(0.36, 0.03, 0.75, 0, 0.015, 0, 0x59627a, { b: 0.01 }).box(0.36, 0.03, 0.75, 0, 0.845, 0, 0x59627a, { b: 0.01 });
    s.box(0.02, 0.66, 0.56, 0.14, 0.46, -0.03, 0x16254f, { b: 0.004 }).box(0.24, 0.16, 0.34, 0.03, 0.12, -0.14, 0x7b8598, { b: 0.01 }).box(0.1, 0.06, 0.44, 0.08, 0.36, 0, 0xb4bccb, { b: 0.008 });
    for (let i = 0; i < 9; i++) s.box(0.12, 0.16, 0.008, 0.07, 0.62, -0.13 + i * 0.022, PALE, { b: 0.002 });
    for (let i = 0; i < 4; i++) s.box(0.07, 0.24, 0.012, 0.1, 0.6, 0.12 + i * 0.03, i % 2 ? 0xff5a2a : 0x3d6bff, { b: 0.002 });
    s.led(0.0, 0.8, 0.38, "b"); s.m = null;
  });
  put(1, 1.6, 0.35, -0.75, (s, g) => { // printer on a stand
    s.box(0.9, 0.62, 0.72, 0, 0.33, 0, DARK, { b: 0.03 }).box(0.92, 0.36, 0.74, 0, 0.84, 0, 0x6b7587, { b: 0.05 }).box(0.84, 0.1, 0.62, 0, 1.08, -0.03, 0x9aa3b4, { b: 0.03 }).box(0.66, 0.05, 0.05, 0, 0.8, 0.37, 0x0a0b0e);
    s.box(0.52, 0.012, 0.42, 0, 0.77, 0.52, 0xf1f4fb, { rx: 0.12, b: 0.003 }).box(0.8, 0.2, 0.03, 0, 0.46, 0.37, 0x343946, { b: 0.01 }).box(0.8, 0.2, 0.03, 0, 0.2, 0.37, 0x343946, { b: 0.01 });
    s.led(0.34, 0.95, 0.385, "o").led(0.27, 0.95, 0.385, "b");
  });

  // Current job: the rack, a wireless access point on its mast, and the storage beside it.
  for (const [x, ry, sd] of [[-0.5, 0.18, 3], [0.42, -0.06, 4]]) put(2, x, -0.75, ry, (s) => { s.m = mat(0, 0, 0, 0, 0, 0, 0.98); rack(s, sd); s.m = null; });
  put(2, 1.55, 0.1, -0.35, (s) => {
    s.cyl(0.26, 0.04, 0, 0.02, 0, GREY).cyl(0.03, 1.75, 0, 0.9, 0, GREY, { seg: 10 });
    s.geo(new THREE.CylinderGeometry(0.33, 0.29, 0.075, 40).rotateX(Math.PI / 2 - 0.2), mat(0, 1.85, 0.08), 0x8f98a9);
    s.geo(new THREE.TorusGeometry(0.17, 0.007, 6, 40), mat(0, 1.862, 0.123, -0.2), 0x9aa3b4).led(0, 1.88, 0.15, "b");
  });

  group.add(mesh(k.build(), metal()));
  const pts = ledPoints(leds, 0.03, 2.8); group.add(pts);
  // All screen pixels in one mesh.
  const gg = new THREE.BufferGeometry(), pos = [], col = [];
  for (const [g, c] of glows) { const s = g.toNonIndexed(), p = s.attributes.position; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(c.r, c.g, c.b); } }
  gg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  group.add(mesh(gg, new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));

  // Radio waves from the access point.
  const waves = [0, 1, 2].map(() => {
    const m = mesh(new THREE.TorusGeometry(1, 0.012, 6, 60, Math.PI * 0.9).rotateZ(Math.PI * 0.05), new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(PLATFORMS[2][0] + 1.55, PLATFORMS[2][1] + 1.95, PLATFORMS[2][2] + 0.2); group.add(m); return m;
  });

  return {
    group,
    update(t, dt, state) {
      const at = [7.05, 7.32, 7.59], time = U.uTime.value;
      rims.forEach((m, i) => { m.uniforms.uBase.value = 0.25 + 1.1 * smooth(at[i] - 0.2, at[i] - 0.05, t); });
      waves.forEach((m, i) => { const k = state.reduced ? (i + 1) / 4 : (time * 0.22 + i / 3) % 1; m.scale.setScalar(0.35 + k * 1.2); m.material.opacity = (1 - k) * Math.min(1, k * 5) * 0.8 * smooth(7.45, 7.6, t); });
    },
  };
}
