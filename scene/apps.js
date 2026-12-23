/* Scene 9: a turntable with one small model per project. Scene 10: three calm
   rings of light the cable passes through. The turntable angle comes from the page. */

import * as THREE from "three";
import { AT } from "./path.js";
import { Kit, ORANGE, BLUE, ICE, metal, patch, fibre, sweep, spline, merge, mesh, mat, rng, v3, smooth, clamp, lerp, U } from "./kit.js";

const lit = (color, power = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });
const solid = (color, o = {}) => patch(new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.15, ...o }));

// A browser window with a watched keyword, and a refresh arrow turning in front of it.
function refreshWatch() {
  const g = new THREE.Group(), k = new Kit();
  k.box(2.5, 1.62, 0.09, 0, 1.12, -0.1, 0x272c38, { b: 0.035 }).box(2.42, 0.2, 0.03, 0, 1.81, -0.05, 0x59627a, { b: 0.012 }).box(1.5, 0.1, 0.02, 0.2, 1.81, -0.032, 0x232836, { b: 0.01 });
  for (let i = 0; i < 6; i++) k.box([1.7, 2.0, 1.4, 1.9, 1.1, 1.6][i], 0.075, 0.02, -1.1 + [1.7, 2.0, 1.4, 1.9, 1.1, 1.6][i] / 2, 1.55 - i * 0.2, -0.05, 0x4a5368, { b: 0.008 });
  for (const s of [-1, 1]) k.box(0.1, 0.32, 0.1, s * 0.8, 0.18, -0.14, 0x3c4250);
  g.add(mesh(k.build(), metal()));
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.SphereGeometry(0.035, 12, 8), lit([ORANGE, ICE, BLUE][i], 1.2), -1.12 + i * 0.12, 1.81, -0.03));
  g.add(mesh(new THREE.BoxGeometry(0.52, 0.12, 0.03), lit(ORANGE, 2.2), -0.32, 1.15, -0.03));
  const spin = new THREE.Group(), R = 0.6, m = solid(ICE, { emissive: ICE, emissiveIntensity: 0.25 });
  for (const s of [0, Math.PI]) {
    spin.add(mesh(new THREE.TorusGeometry(R, 0.055, 12, 40, Math.PI * 0.78).rotateZ(s), m));
    const a = s + Math.PI * 0.8;
    const cone = mesh(new THREE.ConeGeometry(0.15, 0.27, 20), m, Math.cos(a) * R, Math.sin(a) * R, 0); cone.rotation.z = a; spin.add(cone);
  }
  spin.position.set(0.72, 0.92, 0.42); g.add(spin);
  return { g, tick: (t) => { spin.rotation.z = t * 0.7; } };
}

// Four small worlds, and rings of sound between them.
function fourWorlds() {
  const g = new THREE.Group(), worlds = [];
  const cols = [[0xff5a2a, 0xffb199], [0x3d6bff, 0xa9bfff], [0xdfe6f5, 0x7f94c9], [0x1f3fae, 0xff8a5f]];
  cols.forEach(([sea, land], i) => {
    const R = 0.42, geo = new THREE.IcosahedronGeometry(R, 5), p = geo.attributes.position, c = new Float32Array(p.count * 3), v = v3(), A = new THREE.Color(sea), B = new THREE.Color(land);
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j).normalize();
      const n = Math.sin(v.x * 4 + i * 2) + Math.sin(v.y * 5 + i) + Math.sin(v.z * 4.6 + i * 3) + 0.5 * Math.sin(v.x * 11 + v.y * 9), up = n > 0.55;
      v.multiplyScalar(R * (up ? 1.06 + 0.02 * Math.sin(v.x * 30) : 1)); p.setXYZ(j, v.x, v.y, v.z); (up ? B : A).toArray(c, j * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals();
    const w = new THREE.Group();
    w.add(mesh(geo, solid(0xffffff, { vertexColors: true, roughness: 0.6, metalness: 0, flatShading: true })));
    if (i % 2) { const ring = mesh(new THREE.TorusGeometry(0.66, 0.018, 8, 60), lit(land, 0.7)); ring.rotation.set(1.25, 0.25, 0); w.add(ring); }
    g.add(w); worlds.push(w);
  });
  const waves = [0, 1, 2].map(() => { const m = mesh(new THREE.TorusGeometry(1, 0.01, 6, 80), new THREE.MeshBasicMaterial({ color: ICE, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 1.15, 0); g.add(m); return m; });
  return {
    g, tick(t) {
      worlds.forEach((w, i) => { const a = t * 0.16 + i * Math.PI / 2 + 0.6; w.position.set(Math.cos(a) * 1.08, 1.15 + Math.sin(a * 2 + i) * 0.1 + (i % 2 ? 0.34 : -0.3), Math.sin(a) * 0.62); w.rotation.y = t * 0.3 + i; });
      waves.forEach((m, i) => { const k = (t * 0.16 + i / 3) % 1; m.scale.setScalar(0.2 + k * 1.25); m.material.opacity = (1 - k) * 0.4; });
    },
  };
}

// A little train with fruit in its wagons.
function train() {
  const g = new THREE.Group(), k = new Kit(), wheels = [];
  for (const s of [-1, 1]) k.box(3.5, 0.05, 0.05, 0, 0.1, s * 0.24, 0x9aa3b4, { b: 0.01 });
  for (let i = 0; i < 13; i++) k.box(0.11, 0.05, 0.72, -1.65 + i * 0.275, 0.05, 0, 0x59493f, { b: 0.012 });
  const wheel = (x, r) => { for (const s of [-1, 1]) wheels.push([x, 0.125 + r, s * 0.29, r]); };
  // Engine, facing +x.
  k.box(1.1, 0.1, 0.56, 1.02, 0.4, 0, 0x23283a, { b: 0.02 }).cyl(0.235, 0.72, 1.18, 0.7, 0, 0xff5a2a, { rz: Math.PI / 2, seg: 28 }).cyl(0.245, 0.05, 1.5, 0.7, 0, 0xdfe6f5, { rz: Math.PI / 2, seg: 28 }).cyl(0.245, 0.04, 1.02, 0.7, 0, 0xdfe6f5, { rz: Math.PI / 2, seg: 28 });
  k.box(0.46, 0.66, 0.54, 0.66, 0.78, 0, 0xd8451c, { b: 0.03 }).box(0.6, 0.06, 0.66, 0.66, 1.14, 0, 0xdfe6f5, { b: 0.02 }).box(0.24, 0.24, 0.56, 0.66, 0.9, 0, 0x101526, { b: 0.01 });
  k.cyl(0.06, 0.3, 1.36, 1.02, 0, 0x23283a, { r2: 0.1, seg: 16 }).cyl(0.07, 0.12, 1.08, 0.97, 0, 0xdfe6f5, { seg: 16 }).geo(new THREE.ConeGeometry(0.28, 0.24, 4).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2), mat(1.66, 0.3, 0), 0xdfe6f5);
  wheel(0.62, 0.15); wheel(1.02, 0.15); wheel(1.38, 0.12);
  // Wagons.
  [[-0.18, 0x3d6bff], [-1.16, 0xdfe6f5]].forEach(([x, c], w) => {
    k.box(0.84, 0.08, 0.56, x, 0.38, 0, 0x23283a, { b: 0.015 });
    for (const s of [-1, 1]) k.box(0.84, 0.3, 0.04, x, 0.56, s * 0.26, c, { b: 0.012 }).box(0.04, 0.3, 0.52, x + s * 0.4, 0.56, 0, c, { b: 0.012 });
    k.box(0.22, 0.04, 0.06, x + 0.53, 0.38, 0, 0x9aa3b4);
    wheel(x - 0.24, 0.11); wheel(x + 0.24, 0.11);
    for (let i = 0; i < 6; i++) {
      const fx = x - 0.24 + (i % 3) * 0.24, fz = i < 3 ? -0.12 : 0.12, fc = w ? [0xff5a2a, 0xf0a58c, 0xd8451c][i % 3] : [0xf4d9cd, 0xff7a4d, 0x93b0ff][i % 3];
      k.geo(new THREE.SphereGeometry(0.13, 16, 12).scale(1, 0.92, 1), mat(fx, 0.72 + (i % 2) * 0.03, fz), fc).cyl(0.01, 0.07, fx, 0.86 + (i % 2) * 0.03, fz, 0x59493f, { seg: 6 });
    }
  });
  g.add(mesh(k.build(), patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.12 }))));
  const wk = new Kit(); wk.geo(new THREE.CylinderGeometry(1, 1, 0.35, 24).rotateX(Math.PI / 2), mat(), 0x2d3550).geo(new THREE.CylinderGeometry(0.72, 0.72, 0.38, 24).rotateX(Math.PI / 2), mat(), 0xdfe6f5);
  for (let i = 0; i < 4; i++) wk.box(1.5, 0.16, 0.4, 0, 0, 0, 0x2d3550, { rz: i * Math.PI / 4, b: 0.02 });
  const wm = new THREE.InstancedMesh(wk.build(), metal("gloss"), wheels.length); wm.frustumCulled = false; g.add(wm);
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: 0xc8d2ea, roughness: 1, transparent: true, opacity: 0.5, depthWrite: false }), 7); puffs.frustumCulled = false; g.add(puffs);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  g.scale.setScalar(0.86); g.position.y = 0.1;
  return {
    g, tick(t) {
      wheels.forEach(([x, y, z, r], i) => wm.setMatrixAt(i, m.compose(v3(x, y, z), q.setFromEuler(e.set(0, 0, -t * 0.35 / r)), v3(r, r, 0.16))));
      wm.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 7; i++) { const k = (t * 0.17 + i / 7) % 1; puffs.setMatrixAt(i, m.compose(v3(1.36 - k * 1.1, 1.24 + k * 0.85 + Math.sin(i * 3 + t) * 0.03, Math.sin(i * 7) * 0.08), q.identity(), v3(1, 1, 1).multiplyScalar(0.05 + Math.sin(k * Math.PI) * 0.17))); }
      puffs.instanceMatrix.needsUpdate = true;
    },
  };
}

// Candlesticks on a dark desk display. Decorative shapes, not data.
function candles() {
  const g = new THREE.Group(), k = new Kit(), r = rng(77), pts = [];
  k.box(3.1, 0.08, 1.3, 0, 0.1, 0, 0x272c38, { b: 0.03 });
  for (let i = 0; i < 5; i++) k.box(2.9, 0.008, 0.012, 0, 0.45 + i * 0.36, -0.5, 0x4a5368, { b: 0.002 });
  for (const s of [-1, 1]) k.box(0.03, 1.95, 0.03, s * 1.45, 1.08, -0.5, 0x4a5368);
  g.add(mesh(k.build(), metal()));
  const N = 15, up = [], down = []; let v = 0.7;
  for (let i = 0; i < N; i++) {
    const o = v; v = clamp(v + (r() - 0.4) * 0.95, 0.5, 1.85);
    const x = -1.3 + i * 0.186, lo = Math.min(o, v) - r() * 0.14 - 0.03, hi = Math.max(o, v) + r() * 0.14 + 0.03, list = v >= o ? up : down, c = v >= o ? 0x3d6bff : 0xff5a2a;
    (list.kit ??= new Kit()).box(0.135, Math.max(0.09, Math.abs(v - o)), 0.16, x, (o + v) / 2, -0.12, c, { b: 0.015 }).box(0.018, hi - lo, 0.018, x, (lo + hi) / 2, -0.12, c, { b: 0.004 });
    pts.push([x, v * 0.8 + 0.05, 0.28]);
  }
  for (const l of [up, down]) if (l.kit) g.add(mesh(l.kit.build(), patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }), { extra: { key: "candle", fmain: "outgoingLight += diffuseColor.rgb * 0.55;" } })));
  g.add(mesh(sweep(spline(pts, 90), 0.017, 8), fibre(ICE, { base: 0.8, gain: 2, freq: 0.4, speed: 0.25 })));
  return { g, tick() {} };
}

// This site: page layers floating apart, with the packet's cable running through them.
function layers() {
  const g = new THREE.Group(), sheets = [];
  const cols = [0x2a3145, 0x1c3da0, 0xb8431f];
  for (let i = 0; i < 3; i++) {
    const k = new Kit(), s = new THREE.Group();
    k.box(2.0, 0.05, 1.35, 0, 0, 0, cols[i], { b: 0.02 });
    if (i === 0) { k.box(1.8, 0.03, 0.1, 0, 0.035, -0.56, 0x7b8598); for (let j = 0; j < 5; j++) k.box([1.1, 0.8, 1.3, 1.2, 0.6][j], 0.03, 0.055, -0.9 + [1.1, 0.8, 1.3, 1.2, 0.6][j] / 2, 0.035, -0.34 + j * 0.14, 0x59627a, { b: 0.006 }); }
    if (i === 1) for (let j = 0; j < 6; j++) k.box(0.52, 0.035, 0.4, -0.62 + (j % 3) * 0.62, 0.035, -0.26 + ((j / 3) | 0) * 0.52, 0x6f8dff, { b: 0.012 });
    if (i === 2) { k.box(1.2, 0.05, 0.3, -0.25, 0.04, -0.3, 0xc98f7c, { b: 0.015 }).box(0.44, 0.05, 0.16, -0.63, 0.04, 0.16, 0xff8a5f, { b: 0.02 }).box(0.44, 0.05, 0.16, -0.1, 0.04, 0.16, 0xc98f7c, { b: 0.02 }); }
    s.add(mesh(k.build(), patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 }), { extra: { key: "sheet", fmain: "outgoingLight += diffuseColor.rgb * 0.22;" } })));
    g.add(s); sheets.push(s);
  }
  g.add(mesh(sweep(spline([[1.15, 0.05, 0.5], [0.8, 0.5, 0.2], [0.72, 1.1, 0.32], [0.76, 1.8, 0.2], [0.4, 2.3, -0.1]], 50), 0.026, 8), fibre(ORANGE, { base: 0.6, gain: 3, freq: 0.6, speed: 0.4 })));
  g.rotation.set(0.32, 0.5, 0); g.position.y = 0.12;
  return { g, tick(t) { sheets.forEach((s, i) => { s.position.y = 0.42 + i * 0.6 + Math.sin(t * 0.6 + i * 1.2) * 0.04; }); } };
}

export function buildApps({ content }) {
  const group = new THREE.Group(), table = new THREE.Group();
  table.position.set(...AT.apps);
  const makers = [refreshWatch, fourWorlds, train, candles, layers], N = Math.max(1, content.apps || makers.length), R = 3.35;
  const deck = new Kit();
  deck.geo(new THREE.CylinderGeometry(5.0, 4.7, 0.3, 72), mat(0, -0.17, 0), 0x1f232d).geo(new THREE.CylinderGeometry(4.55, 4.55, 0.03, 72), mat(0, 0, 0), 0x171a22);
  deck.geo(new THREE.CylinderGeometry(1.05, 1.15, 0.12, 48), mat(0, 0.07, 0), 0x343a47).geo(new THREE.CylinderGeometry(0.4, 0.12, 5, 24), mat(0, -2.8, 0), 0x262a34);
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; deck.m = mat(Math.cos(a) * 4.78, 0.0, Math.sin(a) * 4.78, 0, -a, 0); deck.box(i % 5 ? 0.1 : 0.22, 0.02, 0.022, 0, 0, 0, 0x7b8598, { b: 0.003 }); }
  deck.m = null;
  const spin = new THREE.Group(); spin.add(mesh(deck.build(), metal("gloss")));
  const circle = (r, y, n = 96) => { const a = []; for (let i = 0; i <= n; i++) a.push(v3(Math.cos(i / n * 6.28319) * r, y, Math.sin(i / n * 6.28319) * r)); return a; };
  table.add(mesh(sweep(circle(5.0, -0.06), 0.024, 6), fibre(ORANGE, { base: 0.6, gain: 2.4, freq: 3 / 31.4, speed: 0.12 })));
  spin.add(mesh(sweep(circle(1.1, 0.14, 48), 0.014, 6), fibre(BLUE, { base: 0.9, gain: 2, freq: 2 / 6.9, speed: 0.15 })));
  const items = [];
  for (let i = 0; i < N; i++) {
    const it = makers[i % makers.length](), hold = new THREE.Group(), a = (i / N) * Math.PI * 2;
    hold.position.set(Math.sin(a) * R, 0.02, Math.cos(a) * R);
    const pad = new Kit().geo(new THREE.CylinderGeometry(1.5, 1.6, 0.08, 48), mat(0, 0.04, 0), 0x2b303c);
    hold.add(mesh(pad.build(), metal("gloss")));
    const inner = new THREE.Group(); inner.add(it.g); inner.position.y = 0.08; hold.add(inner);
    spin.add(hold); items.push({ ...it, hold, inner, a });
  }
  table.add(spin);
  group.add(table);

  // Three rings on the way to the campus.
  const rings = new THREE.Group(); rings.position.set(...AT.rings);
  const mats = [];
  [[0.6, 0.3, -3, 2.1], [2.0, 0.4, -9, 2.5], [2.5, 0.3, -16, 3.0]].forEach(([x, y, z, r], i) => {
    const c = [BLUE, ICE, ORANGE][i], kit = new Kit();
    kit.geo(new THREE.TorusGeometry(r, 0.13, 14, 96), mat(x, y, z, 0, 0.12 - i * 0.05, 0), 0x343a47);
    for (let j = 0; j < 24; j++) { const a = j / 24 * Math.PI * 2; kit.box(0.09, 0.34, 0.34, x + Math.cos(a) * r, y + Math.sin(a) * r, z, 0x59627a, { rz: a - Math.PI / 2 * 0, b: 0.02 }); }
    rings.add(mesh(kit.build(), metal("gloss")));
    const m = fibre(c, { base: 1.1, gain: 2.5, freq: 2 / (6.283 * r), speed: 0.1, sharp: 8 }); mats.push(m);
    rings.add(mesh(sweep(circle(r - 0.17, 0).map((p) => v3(x + p.x, y + p.z, z)), 0.03, 6), m));
  });
  group.add(rings);

  return {
    group,
    update(t, dt, state) {
      table.visible = t < 9.0; rings.visible = t > 8.4 && t < 9.9;
      const time = U.uTime.value;
      spin.rotation.y = -state.appSpin;
      items.forEach((it) => {
        const front = Math.cos(it.a - state.appSpin), k = smooth(0.2, 0.98, front);
        it.hold.scale.setScalar(0.62 + 0.5 * k);
        // Keep every model facing the visitor as the table turns.
        it.hold.rotation.y = state.appSpin;
        it.inner.rotation.y = -0.28 + Math.sin(time * 0.35 + it.a) * 0.16;
        it.hold.visible = front > -0.75;
        if (it.hold.visible) it.tick(state.reduced ? 2.4 : time);
      });
    },
  };
}
