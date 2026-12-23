/* Scene 6: two servers assemble from their parts. Scene 7: one rack whose
   four groups of equipment light up as their descriptions are read. */

import * as THREE from "three";
import { AT } from "./path.js";
import { Kit, ORANGE, BLUE, ICE, RACK, UNIT, metal, patch, ledPoints, fibre, sweep, spline, mesh, mat, rng, v3, smooth, clamp, lerp, easeOut, U, ledsOf } from "./kit.js";

// Each part is its own mesh with an offset it flies in from.
function server(faceName, seed) {
  const W = 2.7, H = W * UNIT * 2, D = 3.1, g = new THREE.Group(), parts = [], r = rng(seed);
  const part = (k, from, delay, spin = [0, 0, 0]) => {
    const m = mesh(k.build(), metal()); g.add(m);
    parts.push({ m, from: v3(...from), delay, spin });
    return m;
  };
  const tray = new Kit();
  tray.box(W, 0.03, D, 0, -H / 2, -D / 2, 0x747e90, { b: 0.01 });
  for (const s of [-1, 1]) tray.box(0.03, H, D, s * W / 2, 0, -D / 2, 0x747e90, { b: 0.01 });
  tray.box(W, H, 0.03, 0, 0, -D, 0x3a404d, { b: 0.01 });
  part(tray, [0, 0, 0], 0);

  const board = new Kit();
  board.box(W * 0.94, 0.02, D * 0.5, 0, -H / 2 + 0.05, -D * 0.72, 0x101a33, { b: 0.004 });
  for (let i = 0; i < 26; i++) board.box(0.05 + r() * 0.12, 0.03 + r() * 0.05, 0.05 + r() * 0.1, (r() - 0.5) * W * 0.85, -H / 2 + 0.08, -D * (0.52 + r() * 0.42), [0x1c1f27, 0x343a47, 0x9aa3b4][i % 3], { b: 0.004 });
  for (let i = 0; i < 9; i++) board.cyl(0.022, 0.06, -W * 0.42 + i * 0.07, -H / 2 + 0.09, -D * 0.93, 0x9aa3b4, { seg: 10 });
  part(board, [0, 1.0, 0], 0.08);

  for (const s of [-1, 1]) {
    const cpu = new Kit(), x = s * 0.5, z = -D * 0.68;
    cpu.box(0.42, 0.04, 0.46, x, -H / 2 + 0.09, z, 0xc27b4e, { b: 0.006 });
    for (let i = 0; i < 15; i++) cpu.box(0.011, H * 0.56, 0.44, x - 0.19 + i * 0.027, -H / 2 + 0.11 + H * 0.28, z, 0xc3cbd9, { b: 0.002 });
    for (const p of [-0.1, 0.1]) cpu.cyl(0.022, 0.42, x, -H / 2 + 0.11 + H * 0.4, z + p, 0xc27b4e, { seg: 10, rz: Math.PI / 2 });
    part(cpu, [s * 0.15, 1.75, 0], 0.2 + (s > 0 ? 0.05 : 0));
    const ram = new Kit();
    for (let i = 0; i < 6; i++) {
      const rx = s * (0.82 + i * 0.062);
      ram.box(0.014, H * 0.46, 0.62, rx, -H / 2 + 0.07 + H * 0.23, z, 0x15224a, { b: 0.003 }).box(0.022, H * 0.3, 0.56, rx, -H / 2 + 0.09 + H * 0.24, z, i % 2 ? 0x3a4256 : 0x2a3042, { b: 0.003 });
    }
    part(ram, [s * 0.5, 1.45, -0.1], 0.28 + (s > 0 ? 0.05 : 0));
  }
  const fans = [];
  for (let i = 0; i < 5; i++) {
    const f = new Kit(), R = H * 0.42;
    f.geo(new THREE.TorusGeometry(R, 0.018, 8, 28), mat(), 0x606a7c);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(0.045, 0.045, 0.14, a * R * 0.86, b * R * 0.86, 0, 0x272b35, { b: 0.008 });
    f.cyl(R * 0.36, 0.1, 0, 0, 0, 0x2f3440, { rx: Math.PI / 2, seg: 18 });
    for (let j = 0; j < 7; j++) { const a = (j / 7) * Math.PI * 2; f.box(R * 0.62, 0.012, 0.09, Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, 0, 0x7b8598, { rz: a, rx: 0.0, b: 0.004 }); }
    const m = mesh(f.build(), metal()); g.add(m); fans.push(m);
    parts.push({ m, home: v3((i - 2) * 0.5, 0, -D * 0.42), from: v3((i - 2) * 0.14, 1.15 + (i % 2) * 0.12, 0.1), delay: 0.36 + i * 0.02, spin: [0, 0, 0] });
  }
  for (const s of [-1, 1]) {
    const psu = new Kit();
    psu.box(0.36, H * 0.82, 0.86, s * 0.98, 0, -D + 0.45, 0x6b7587, { b: 0.012 }).cyl(H * 0.28, 0.02, s * 0.98, 0, -D + 0.01, 0x14171d, { rx: Math.PI / 2 });
    part(psu, [s * 0.2, 0.15, -1.15], 0.42 + (s > 0 ? 0.04 : 0));
  }
  const cols = faceName === "large" ? 4 : 8, rows = faceName === "large" ? 3 : 1;
  for (let i = 0; i < cols * rows; i++) {
    const dw = (W * 0.93) / cols, dh = (H * 0.92) / rows, x = -W * 0.465 + (i % cols + 0.5) * dw, y = -H * 0.46 + ((i / cols | 0) + 0.5) * dh;
    const d = new Kit();
    d.box(dw * 0.95, dh * 0.9, 0.05, x, y, 0.0, 0x3c4250, { b: 0.012 }).box(dw * 0.88, dh * 0.8, 0.78, x, y, -0.41, 0x8f98a9, { b: 0.012 });
    if (rows > 1) { d.box(dw * 0.08, dh * 0.7, 0.03, x + dw * 0.33, y, 0.03, 0xb7bfce, { b: 0.006 }); for (let j = 0; j < 4; j++) d.box(dw * 0.5, 0.012, 0.012, x - dw * 0.1, y - dh * 0.24 + j * dh * 0.16, 0.026, 0x0a0b0e, { b: 0.002 }); }
    else { d.box(dw * 0.7, dh * 0.07, 0.03, x, y - dh * 0.36, 0.03, 0xb7bfce, { b: 0.006 }); for (let j = 0; j < 7; j++) d.box(dw * 0.62, 0.012, 0.012, x, y - dh * 0.2 + j * dh * 0.08, 0.026, 0x0a0b0e, { b: 0.002 }); }
    const m = part(d, [0, 0, 0.75 + ((i * 7) % 5) * 0.22], 0.5 + (i / (cols * rows)) * 0.16);
    const p = ledPoints([[x + dw * (rows > 1 ? 0.42 : 0.3), y + dh * 0.32, 0.034, i % 4 === 1 ? "o" : "b"]], 0.05, 3);
    m.add(p);
  }
  const lid = new Kit();
  lid.box(W + 0.02, 0.03, D * 0.94, 0, H / 2 + 0.01, -D * 0.52, 0x8a94a6, { b: 0.012 }).box(0.34, 0.02, 0.2, 0, H / 2 + 0.035, -D * 0.35, 0x22262f, { b: 0.01 });
  for (let i = 0; i < 12; i++) lid.box(0.1, 0.012, 0.34, -0.9 + i * 0.164, H / 2 + 0.028, -D * 0.82, 0x1a1d24, { b: 0.004 });
  part(lid, [0, 2.45, -0.2], 0.72);
  return {
    group: g,
    assemble(k, time) {
      for (const p of parts) {
        const a = clamp((k - p.delay * 0.75) / 0.42), e = 1 - (a * a * (3 - 2 * a));
        p.m.position.copy(p.home || v3()).addScaledVector(p.from, e);
        p.m.position.y += Math.sin(time * 0.8 + p.delay * 20) * 0.02 * e;
      }
      fans.forEach((f, i) => { f.rotation.z = time * (1.2 + i * 0.1); });
    },
  };
}

export function buildServers() {
  const group = new THREE.Group();
  group.position.set(...AT.servers);
  const a = server("large", 4), b = server("array", 8);
  a.group.position.set(-0.75, 0.62, 1.7); a.group.rotation.y = 0.42;
  b.group.position.set(0.95, 1.95, -1.35); b.group.rotation.y = -0.3;
  const both = new THREE.Group(); both.position.x = 0.45; group.add(both); both.add(a.group, b.group);
  const k = new Kit();
  k.box(2.4, 0.28, 2.7, -1.3, 0.14, 0.3, 0x1b1e26, { ry: 0.42, b: 0.04 });
  for (const [x, z] of [[-0.2, -1.9], [2.2, -1.2], [0.4, -3.6], [2.9, -3.1]]) k.cyl(0.04, 1.66, x, 0.83, z, 0x343946, { seg: 10 }).cyl(0.17, 0.04, x, 0.02, z, 0x343946, { seg: 20 });
  both.add(mesh(k.build(), metal()));
  const f = fibre(BLUE, { base: 0.5, gain: 3, freq: 0.4, speed: 0.45 });
  group.add(mesh(sweep(spline([[-0.9, 0.1, 3.1], [1.2, 0.1, 3.0], [2.5, 0.35, 1.6], [2.4, 1.1, 0.4], [1.8, 1.75, 0.0], [1.2, 1.9, -1.0]], 70), 0.026, 8), f));
  return {
    group,
    update(t) {
      const time = U.uTime.value;
      a.assemble(smooth(4.93, 5.36, t), time);
      b.assemble(smooth(5.06, 5.54, t), time);
      f.uniforms.uReach.value = smooth(5.2, 5.5, t) * 9;
    },
  };
}

/* ---------- The rack: network, security, servers, storage from top to bottom ---------- */

export function buildRack() {
  const group = new THREE.Group(), S = 1.9;
  group.position.set(...AT.rack);
  const inner = RACK.inner, u = inner * UNIT, { w, h, d } = RACK;
  const frame = new Kit();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) frame.box(0.055, h, 0.055, sx * (w / 2 - 0.028), h / 2, sz * (d / 2 - 0.028), 0x3a3f4b, { b: 0.01 });
    for (let i = 0; i < 40; i++) frame.box(0.014, 0.018, 0.006, sx * (inner / 2 + 0.012), 0.16 + i * 0.054, d / 2 - 0.02, 0x0b0c10, { b: 0.002 });
    frame.box(0.02, 0.05, d - 0.1, sx * (w / 2 - 0.03), h * 0.33, 0, 0x3a3f4b).box(0.02, 0.05, d - 0.1, sx * (w / 2 - 0.03), h * 0.68, 0, 0x3a3f4b);
  }
  frame.box(w, 0.06, d, 0, h - 0.03, 0, 0x3a3f4b, { b: 0.012 }).box(w, 0.08, d, 0, 0.04, 0, 0x3a3f4b, { b: 0.012 });
  frame.box(w - 0.1, h - 0.1, 0.015, 0, h / 2, -d / 2 + 0.03, 0x0b0c10);
  const rackGroup = new THREE.Group();
  rackGroup.scale.setScalar(S);
  rackGroup.add(mesh(frame.build(), metal()));
  group.add(rackGroup);

  const zones = [
    { units: ["optic", "switch", "brush", "switch", "brush", "switch", "brush"], color: ORANGE, cables: true },
    { units: ["firewall", "firewall"], color: BLUE },
    { units: ["server2", "server2", "server1", "server1", "server2", "server2"], color: ICE },
    { units: ["array", "large", "nas", "large"], color: ORANGE },
  ];
  let y = h - 0.1;
  zones.forEach((z, zi) => {
    const k = new Kit(), r = rng(zi + 60);
    z.top = y;
    z.units.forEach((name) => {
      const n = { switch: 1, optic: 1, brush: 1, firewall: 1, server1: 1, server2: 2, large: 2, array: 4, nas: 3 }[name], uh = u * n, flat = name === "brush";
      k.box(inner, uh - 0.004, flat ? 0.04 : 0.72, 0, y - uh / 2, d / 2 - 0.03 - (flat ? 0.02 : 0.36), 0xffffff, { b: 0.004, face: name });
      if (!flat) for (const sx of [-1, 1]) k.box(0.012, uh * 0.6, 0.03, sx * (inner / 2 - 0.014), y - uh / 2, d / 2 - 0.016, 0xaab3c4, { b: 0.004 });
      if (name === "server2") for (let i = 0; i < 24; i++) k.box(0.021, uh * 0.08, 0.012, -inner / 2 + (61 + i * 36) / 1000 * inner, y - uh * 0.85, d / 2 - 0.026, 0xaab3c4, { b: 0.003 });
      if (name === "array") for (let i = 0; i < 24; i++) k.box(0.02, uh * 0.86, 0.02, -inner / 2 + (58 + i * 38.4) / 1000 * inner, y - uh / 2, d / 2 - 0.036, 0x31363f, { b: 0.004 });
      if (z.cables && name === "switch") {
        for (let i = 0; i < 14; i++) {
          const b = (i * 3.4) | 0, x = ((96 + (b % 4) * 178 + (i % 6) * 27 + 12) / 1000 - 0.5) * inner, zz = d / 2 - 0.02, side = x < 0 ? -1 : 1, py = y - uh / 2 - (i % 2 ? 0.01 : -0.01);
          k.box(0.011, 0.012, 0.03, x, py, zz + 0.012, 0xd7deea, { b: 0.002 });
          k.geo(sweep(spline([[x, py, zz + 0.02], [x, py - 0.012, zz + 0.07], [lerp(x, side * inner * 0.52, 0.6), py - 0.045 - r() * 0.02, zz + 0.085], [side * (inner / 2 + 0.03), py - 0.07, zz + 0.03], [side * (inner / 2 + 0.035), py - 0.42 - r() * 0.2, zz + 0.0]], 18), 0.0052, 6), new THREE.Matrix4(), [0xff5a2a, 0x3d6bff, 0xdfe6f3][(r() * 3) | 0]);
        }
      }
      y -= uh;
    });
    z.bottom = y;
    y -= u * 0.5;
    z.fx = { uOn: { value: 0 }, uTint: { value: z.color.clone() } };
    const m = patch(metal().clone(), { extra: {
      key: "zone", uniforms: z.fx, fpars: "uniform float uOn; uniform vec3 uTint;",
      // Lit group: lifted overall, with its edges picked out in its own colour.
      fmain: `outgoingLight *= 0.3 + 1.05 * uOn;
        outgoingLight += diffuseColor.rgb * 0.24 * uOn + uTint * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0) * uOn * 0.5;`,
    } });
    z.g = new THREE.Group();
    z.leds = ledPoints(k.leds, 0.016, 3);
    z.g.add(mesh(k.build(), m), z.leds);
    // Bracket of light down both sides of the group.
    z.bar = new THREE.MeshBasicMaterial({ color: 0x000000 });
    for (const s of [-1, 1]) z.g.add(mesh(new THREE.BoxGeometry(0.008, z.top - z.bottom, 0.008), z.bar, s * (w / 2 - 0.004), (z.top + z.bottom) / 2, d / 2 + 0.012));
    rackGroup.add(z.g);
  });

  // Neighbouring racks, dark, for depth.
  const side = new Kit();
  for (const s of [-1, 1]) {
    side.box(w, h, d, s * (w + 0.12), h / 2, -0.35, 0x14161c, { b: 0.02 }).box(w * 0.86, h * 0.92, 0.02, s * (w + 0.12), h / 2, 0.16, 0x1d2028, { b: 0.01 });
    for (let i = 0; i < 44; i++) side.box(w * 0.78, 0.012, 0.012, s * (w + 0.12), 0.18 + i * 0.047, 0.175, 0x0a0b0f, { b: 0.002 });
  }
  rackGroup.add(mesh(side.build(), metal()));

  return {
    group, zones,
    update(t) {
      const at = [6.12, 6.24, 6.36, 6.48];
      const all = smooth(6.55, 6.64, t);
      zones.forEach((z, i) => {
        const on = Math.max(i === 0 ? smooth(5.8, 6.05, t) * (1 - smooth(6.16, 6.2, t)) : smooth(at[i] - 0.08, at[i] - 0.04, t) * (1 - (i === 3 ? 0 : smooth(at[i] + 0.04, at[i] + 0.08, t))), all * 0.85);
        z.fx.uOn.value = on;
        z.g.position.z = on * (1 - all) * 0.1;
        z.leds.material.uniforms.uGain.value = 0.7 + on * 3;
        z.bar.color.copy(z.color).multiplyScalar(0.02 + on * 2.4);
      });
    },
  };
}
