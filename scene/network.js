/* Scene 3: a Layer-3 switch splits one stream into Admin, User and Management
   lanes that pass a port-security gate. Scene 4: the storage array opens up,
   its volumes copy themselves, and fibre links them to the hosts. */

import * as THREE from "three";
import { AT } from "./path.js";
import { Kit, ORANGE, BLUE, ICE, metal, patch, letters, ledPoints, fibre, sweep, spline, merge, mesh, mat, v3, smooth, clamp, easeOut, lerp, U, UNIT } from "./kit.js";

const LANES = [["Admin", ORANGE], ["User", BLUE], ["Management", ICE]];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = v3(), _p = v3(), _t = v3();

// A real 1U or 2U box: painted front, ears, lid seam, side vents, rear ports.
export function chassis(k, w, u, d, faceName, o = {}) {
  const h = w * UNIT * u;
  k.box(w * 0.93, h * 0.96, d, 0, 0, -d / 2, 0x23262e, { b: 0.02 });
  k.box(w, h, 0.09, 0, 0, 0, 0xffffff, { b: 0.012, face: faceName, leds: o.leds });
  k.box(w * 0.9, 0.014, d * 0.72, 0, h * 0.49, -d * 0.58, 0x363b46, { b: 0.005 });
  k.box(w * 0.9, 0.014, d * 0.2, 0, h * 0.49, -d * 0.11, 0x2d313b, { b: 0.005 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) k.box(0.012, h * 0.55, 0.045, s * w * 0.466, 0, -d * 0.3 - i * d * 0.06, 0x0a0b0e, { b: 0.003 });
    k.box(0.03, h * 0.75, 0.13, s * w * 0.482, 0, 0.09, 0x8b93a3, { b: 0.012 });
  }
  return h;
}

export function buildNetwork() {
  const group = new THREE.Group();
  group.position.set(...AT.net);
  group.scale.setScalar(0.9);

  const W = 3.5, sw = new Kit();
  const sm = mat(0.85, 3.3, -0.9, 0.16, -0.16, 0);
  sw.m = sm;
  const h = chassis(sw, W, 1.25, 2.3, "switch");
  // Real sockets under the painted ones, where the three lanes leave.
  const outs = [-1.3, -0.97, -0.64].map((x) => {
    sw.box(0.2, 0.17, 0.07, x, -0.02, 0.07, 0x9aa2b1, { b: 0.015 });
    sw.box(0.15, 0.12, 0.02, x, -0.02, 0.1, 0x050608);
    sw.box(0.12, 0.1, 0.26, x, -0.02, 0.2, 0x30343e, { b: 0.02 });
    return v3(x, -0.02, 0.33).applyMatrix4(sm);
  });
  sw.m = null;
  // Stand.
  for (const [x, z] of [[-0.55, -2.0], [2.35, -1.5]]) sw.cyl(0.05, 3.1, x, 1.55, z, 0x2f333d, { seg: 12 }).cyl(0.24, 0.05, x, 0.03, z, 0x2f333d, { seg: 28 });
  group.add(mesh(sw.build(), metal()), ledPoints(sw.leds, 0.035, 2.6));

  // Lanes, gate and packets.
  const gate = new Kit(), GX = -0.15, tubes = [], curves = [];
  LANES.forEach(([name, color], i) => {
    const y = 2.36 - i * 0.86, z = 0.9 - i * 0.1, o = outs[i], loop = -1.0 - i * 0.24;
    const curve = new THREE.CatmullRomCurve3([
      o, v3(o.x, o.y - 0.12, o.z + 0.42), v3(loop - 0.1, lerp(o.y, y, 0.55), z + 0.12), v3(loop + 0.32, y + 0.05, z), v3(GX, y, z), v3(GX + 1.4, y, z), v3(GX + 4, y + 0.02, z - 0.5), v3(GX + 14, y + 0.2, z - 4),
    ], false, "catmullrom", 0.35);
    curves.push(curve);
    const g = sweep(curve.getPoints(90), 0.045, 10);
    tubes.push([g, fibre(color, { base: 0.6, gain: 2.2, freq: 0.3, speed: 0.4, sharp: 16 })]);
    group.add(mesh(g, tubes[i][1]));

    // Port-security gate: a collar with two jaws around each lane.
    gate.m = mat(GX, y, z);
    gate.box(0.16, 0.62, 0.09, 0, 0, 0.3, 0x3f4552, { b: 0.02 }).box(0.16, 0.62, 0.09, 0, 0, -0.3, 0x3f4552, { b: 0.02 });
    gate.box(0.16, 0.09, 0.69, 0, 0.29, 0, 0x3f4552, { b: 0.02 }).box(0.16, 0.09, 0.69, 0, -0.29, 0, 0x3f4552, { b: 0.02 });
    gate.geo(new THREE.TorusGeometry(0.17, 0.028, 10, 32).rotateY(Math.PI / 2), mat(), 0xaab3c4);
    for (const a of [0.79, 2.36, 3.93, 5.5]) gate.box(0.05, 0.03, 0.17, 0, Math.sin(a) * 0.255, Math.cos(a) * 0.255, 0x6b7484, { rx: -a + Math.PI / 2, b: 0.008 });
    for (let j = -1; j < 2; j++) gate.led(0.09, 0.29 + j * 0, 0.12 * j, ["o", "b", "w"][i]);
    gate.led(-0.02, 0.27, 0.36, ["o", "b", "w"][i]).led(-0.02, -0.27, 0.36, ["o", "b", "w"][i]);

    const lg = letters(name, { size: 0.42, depth: 0.05, bevel: 0.006, curve: 5 });
    const lm = mesh(lg, patch(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i === 1 ? 0.75 : 0.42, roughness: 0.4, metalness: 0.1 })), GX + 0.42, y + 0.13, z - 0.02);
    group.add(lm);
  });
  gate.m = null;
  gate.box(0.1, 2.8, 0.1, GX, 1.4, 0.36, 0x2f333d, { b: 0.02 }).box(0.1, 2.8, 0.1, GX, 1.4, 0.42 - 0.1, 0x2f333d, { b: 0.02 }).box(0.7, 0.05, 1.1, GX, 0.03, 0.6, 0x2f333d, { b: 0.02 });
  group.add(mesh(gate.build(), metal()), ledPoints(gate.leds, 0.05, 3));

  const PER = 16, boxes = new THREE.InstancedMesh(new Kit().box(0.17, 0.11, 0.11, 0, 0, 0, 0xffffff, { b: 0.02 }).build(),
    patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 0.0 }), {
      key: "self", extra: null,
    }), PER * 3);
  boxes.material = patch(new THREE.MeshStandardMaterial({ roughness: 0.35 }), { extra: { key: "self", fmain: "outgoingLight += diffuseColor.rgb * 1.5;" } });
  const tint = new THREE.Color();
  for (let i = 0; i < PER * 3; i++) boxes.setColorAt(i, tint.copy(LANES[(i / PER) | 0][1]));
  boxes.frustumCulled = false;
  group.add(boxes);
  const lens = curves.map((c) => c.getLength());

  return {
    group,
    update(t, dt, state) {
      // The lanes grow out of the switch as the camera arrives.
      const reach = smooth(1.86, 2.22, t) * 24;
      tubes.forEach(([, m], i) => { m.uniforms.uReach.value = reach - i * 0.8; });
      const time = U.uTime.value;
      for (let i = 0; i < PER * 3; i++) {
        const lane = (i / PER) | 0, L = lens[lane], u = (((i % PER) / PER + time * 0.045 + lane * 0.021) % 1), x = u * L;
        const vis = x < reach - lane * 0.8 - 0.3 ? smooth(0.25, 0.7, x) : 0;
        curves[lane].getPointAt(u, _p); curves[lane].getTangentAt(u, _t);
        _q.setFromUnitVectors(_s.set(1, 0, 0), _t);
        boxes.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(Math.max(vis, 0.0001))));
      }
      boxes.instanceMatrix.needsUpdate = true;
    },
  };
}

export function buildStorage() {
  const group = new THREE.Group();
  group.position.set(...AT.array);
  const W = 3.3, D = 2.1, H = W * UNIT * 4 * 0.92;

  // Array shell: an open front with 24 carrier bays.
  const body = new THREE.Group(), k = new Kit();
  k.box(W, 0.06, D, 0, H / 2, -D / 2, 0x2b2f39, { b: 0.02 }).box(W, 0.06, D, 0, -H / 2, -D / 2, 0x2b2f39, { b: 0.02 });
  for (const s of [-1, 1]) k.box(0.06, H, D, s * (W / 2 - 0.03), 0, -D / 2, 0x2b2f39, { b: 0.02 }).box(0.13, H + 0.06, 0.1, s * (W / 2 + 0.02), 0, 0.01, 0x7c8595, { b: 0.025 });
  k.box(W - 0.1, H - 0.05, 0.05, 0, 0, -0.95, 0x0b0c10);
  const N = 24, pitch = (W - 0.2) / N;
  for (let i = 0; i <= N; i++) k.box(0.012, H - 0.1, 0.9, -W / 2 + 0.1 + i * pitch, 0, -0.5, 0x171a20, { b: 0.002 });
  for (let i = 0; i < 10; i++) k.box(W * 0.07, 0.012, D * 0.5, -W * 0.4 + i * W * 0.089, H / 2 + 0.03, -D * 0.6, 0x14161b, { b: 0.004 });
  body.add(mesh(k.build(), metal()));
  body.position.set(-0.75, 0.98, 0.35); body.rotation.set(0.0, 0.36, 0);
  group.add(body);
  const foot = new Kit().box(W * 0.9, 0.34, D * 0.8, -0.95, 0.17, -0.55, 0x191c23, { ry: 0.36, b: 0.03 });
  group.add(mesh(foot.build(), metal()));

  // One carrier: metal sled, drive label, latch, light pipe.
  const ck = new Kit(), cw = pitch * 0.86, ch = H - 0.14;
  ck.box(cw, ch, 0.05, 0, 0, 0, 0x464d5b, { b: 0.012 }).box(cw * 0.62, ch * 0.1, 0.05, 0, -ch * 0.38, 0.03, 0xb4bccb, { b: 0.01 });
  for (let i = 0; i < 9; i++) ck.box(cw * 0.62, 0.02, 0.012, 0, ch * 0.32 - i * 0.055, 0.026, 0x08090b, { b: 0.002 });
  ck.box(cw * 0.7, ch * 0.9, 0.78, 0, 0, -0.42, 0x8d95a5, { b: 0.01 }).box(cw * 0.74, ch * 0.55, 0.42, 0, 0.02, -0.4, 0x22252d, { b: 0.006 });
  const sleds = new THREE.InstancedMesh(ck.build(), metal(), N);
  sleds.frustumCulled = false;
  body.add(sleds);
  const lightGeo = new THREE.BoxGeometry(cw * 0.5, 0.03, 0.01);
  const sledLights = new THREE.InstancedMesh(lightGeo, new THREE.MeshBasicMaterial(), N);
  sledLights.frustumCulled = false;
  body.add(sledLights);
  const tint = new THREE.Color();
  for (let i = 0; i < N; i++) sledLights.setColorAt(i, tint.copy(i % 4 === 1 ? ORANGE : BLUE).multiplyScalar(3));

  // Volumes: solid bright slabs. Snapshots: outlined copies that peel off behind each one.
  const VOL = 3, SNAP = 4;
  const slab = new Kit().box(0.86, 0.5, 0.12, 0, 0, 0, 0xffffff, { b: 0.03 }).build();
  const slabMat = patch(new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.2 }), { extra: { key: "vol", fmain: "outgoingLight += diffuseColor.rgb * (0.35 + 1.4 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0));" } });
  const vols = new THREE.InstancedMesh(slab, slabMat, VOL);
  [ORANGE, BLUE, ICE].forEach((c, i) => vols.setColorAt(i, tint.copy(c).multiplyScalar(i === 2 ? 0.75 : 1)));
  vols.frustumCulled = false;
  const fw = 0.86, fh = 0.5, e = 0.014, fr = new Kit();
  fr.box(fw, e, 0.1, 0, fh / 2, 0, 0xffffff, { b: 0.003 }).box(fw, e, 0.1, 0, -fh / 2, 0, 0xffffff, { b: 0.003 }).box(e, fh, 0.1, fw / 2, 0, 0, 0xffffff, { b: 0.003 }).box(e, fh, 0.1, -fw / 2, 0, 0, 0xffffff, { b: 0.003 });
  const frameMat = patch(new THREE.MeshStandardMaterial({ roughness: 0.4 }), { extra: { key: "snap", fmain: "outgoingLight += diffuseColor.rgb * 1.3;" } });
  const snaps = new THREE.InstancedMesh(fr.build(), frameMat, VOL * SNAP);
  const plate = new THREE.InstancedMesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), VOL * SNAP);
  for (let i = 0; i < VOL * SNAP; i++) {
    const c = [ORANGE, BLUE, ICE][(i / SNAP) | 0], f = 1 - (i % SNAP) * 0.2;
    snaps.setColorAt(i, tint.copy(c).multiplyScalar(f)); plate.setColorAt(i, tint);
  }
  snaps.frustumCulled = plate.frustumCulled = false;
  group.add(vols, snaps, plate);

  // Hosts on the right.
  const hk = new Kit(), hostAt = [];
  for (let i = 0; i < 3; i++) {
    hk.m = mat(2.15, 0.72 + i * 0.86, -0.75 - i * 0.12, 0, -0.42, 0);
    chassis(hk, 1.75, 2, 1.5, ["server2", "large", "server2"][i]);
    hostAt.push(v3(-0.62, 0, 0.1).applyMatrix4(hk.m));
  }
  hk.m = null;
  for (const [x, z] of [[1.5, -1.5], [2.95, -0.9]]) hk.box(0.07, 3, 0.07, x, 1.5, z, 0x2f333d, { b: 0.015 });
  hk.box(1.9, 0.06, 1.4, 2.25, 0.03, -1.15, 0x2f333d, { b: 0.02, ry: -0.42 });
  group.add(mesh(hk.build(), metal()), ledPoints(hk.leds, 0.022, 2.6));

  const volAt = [0, 1, 2].map((i) => v3(-1.55 + i * 0.98, 2.62 + (i === 1 ? 0.22 : 0), 0.1 - i * 0.05));
  const links = volAt.map((v, i) => {
    const h = hostAt[2 - i];
    const g = sweep(spline([[v.x + 0.1, v.y - 0.28, v.z], [v.x + 0.25, v.y - 0.62, v.z + 0.35], [lerp(v.x, h.x, 0.62), lerp(v.y, h.y, 0.75), v.z + 0.75], [h.x - 0.3, h.y, h.z + 0.35], [h.x, h.y, h.z]], 60), 0.028, 8);
    const m = fibre([ORANGE, BLUE, ICE][i], { base: 0.5, gain: 3, freq: 0.45, speed: 0.45 });
    group.add(mesh(g, m));
    return m;
  });
  // Threads from the array up to its volumes.
  const ups = volAt.map((v, i) => {
    const m = fibre([ORANGE, BLUE, ICE][i], { base: 0.3, gain: 2.5, freq: 0.6, speed: 0.5 });
    group.add(mesh(sweep(spline([[v.x + 0.15, 1.55, 0.2], [v.x - 0.05, 1.95, 0.4], [v.x, v.y - 0.26, v.z]], 24), 0.014, 6), m));
    return m;
  });

  return {
    group,
    update(t) {
      const time = U.uTime.value, open = smooth(2.82, 3.08, t), copy = smooth(2.98, 3.38, t);
      for (let i = 0; i < N; i++) {
        // A wave of carriers slides out and hovers; the rest stay seated.
        const w = Math.max(0, Math.sin((i / N) * Math.PI * 2.6 + 0.5 + smooth(3.0, 3.6, t) * 1.6));
        const out = easeOut(clamp(open * 1.6 - (i / N) * 0.6)) * (0.05 + w * 0.8) + Math.sin(time * 0.9 + i * 0.7) * 0.012 * w * open;
        const x = -W / 2 + 0.1 + (i + 0.5) * pitch;
        sleds.setMatrixAt(i, _m.makeTranslation(x, 0, out - 0.02));
        sledLights.setMatrixAt(i, _m.makeTranslation(x, ch * 0.42, out + 0.012));
      }
      sleds.instanceMatrix.needsUpdate = sledLights.instanceMatrix.needsUpdate = true;
      const rise = smooth(2.84, 3.0, t);
      volAt.forEach((v, i) => {
        const y = v.y + Math.sin(time * 0.6 + i * 1.7) * 0.025, s = Math.max(0.0001, rise);
        _q.setFromEuler(new THREE.Euler(0, 0.3, 0));
        vols.setMatrixAt(i, _m.compose(_p.set(v.x, lerp(1.6, y, rise), v.z), _q, _s.setScalar(s)));
        for (let j = 0; j < SNAP; j++) {
          const a = easeOut(clamp(copy * SNAP * 1.3 - j - i * 0.25)), d = (j + a) * 0.27;
          _p.set(v.x + Math.sin(0.3) * -d + d * 0.34, lerp(1.6, y, rise) + d * 0.36, v.z - d);
          _s.setScalar(Math.max(0.0001, a > 0.01 ? rise * (1 - j * 0.02) : 0));
          _m.compose(_p, _q, _s);
          snaps.setMatrixAt(i * SNAP + j, _m); plate.setMatrixAt(i * SNAP + j, _m);
        }
      });
      vols.instanceMatrix.needsUpdate = snaps.instanceMatrix.needsUpdate = plate.instanceMatrix.needsUpdate = true;
      ups.forEach((m) => { m.uniforms.uReach.value = rise * 2; });
      links.forEach((m, i) => { m.uniforms.uReach.value = smooth(2.95 + i * 0.05, 3.15 + i * 0.05, t) * 7; });
    },
  };
}
