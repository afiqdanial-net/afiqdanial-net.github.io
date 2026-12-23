/* Scene 1 and 2: the data hall with the name standing in it, the switch wall
   at the end of the aisle, and the fibre tunnel behind its middle port. */

import * as THREE from "three";
import {
  Kit, U, ORANGE, BLUE, ICE, RACK, rack, metal, patch, letters, ledPoints, fibre, sweep, spline, merge, mesh, mat,
  rng, v3, smooth, LAMP_GAP, LAMP_PARS, pulseUniforms, PULSE_PARS,
} from "./kit.js";

const AISLE = 2.55;            // half the width between the rack fronts
const Z_FAR = -28;             // the switch wall
export const PORT = v3(0, 1.3, Z_FAR);

// Centre line of the tunnel, u from 0 (port) to 1 (the campus network).
export function tunnelPoint(u) {
  const s = Math.sin(Math.PI * u);
  return v3(3.2 * Math.sin(Math.PI * 2 * u) * s, 1.3 + 0.5 * u + 2.4 * s * s, Z_FAR - 66 * u);
}

function racks(low) {
  const group = new THREE.Group(), pitch = RACK.w + 0.02, per = Math.floor((13 - Z_FAR) / pitch);
  const leds = [], r = rng(5), m4 = new THREE.Matrix4(), v = v3();
  const variants = [0, 1, 2].map((s) => { const k = rack(new Kit(), s + 3); return { kit: k, geo: k.build(), at: [] }; });
  for (const side of [-1, 1]) {
    for (let i = 0; i < per; i++) {
      const x = side * (AISLE + RACK.d / 2);
      variants[(r() * 3) | 0].at.push(mat(x, 0, 12.6 - i * pitch, 0, -side * Math.PI / 2, 0));
    }
  }
  for (const { kit, geo, at } of variants) {
    const im = new THREE.InstancedMesh(geo, metal("hall"), at.length);
    at.forEach((m, i) => {
      im.setMatrixAt(i, m);
      kit.leds.forEach((l, j) => { if (low && j % 2) return; v.set(l[0], l[1], l[2]).applyMatrix4(m4.copy(m)); leds.push([v.x, v.y, v.z, l[3]]); });
    });
    im.frustumCulled = false;
    group.add(im);
  }
  const pts = ledPoints(leds, 0.013, 1.7);
  pts.frustumCulled = false;
  group.add(pts);
  return group;
}

function overhead() {
  const group = new THREE.Group(), k = new Kit(), len = 13 - Z_FAR, mid = (13 + Z_FAR) / 2;
  // Ladder trays above both rows, and bridges across the aisle.
  for (const sx of [-1, 1]) {
    const x = sx * (AISLE + 0.25);
    for (const o of [-0.22, 0.22]) k.box(0.025, 0.09, len, x + o, 2.95, mid, 0x3a3e48);
    for (let z = 12.5; z > Z_FAR; z -= 0.4) k.box(0.44, 0.02, 0.03, x, 2.93, z, 0x3a3e48, { b: 0.004 });
    for (let z = 11; z > Z_FAR; z -= 4) k.cyl(0.012, 1.6, x + sx * 0.3, 3.7, z, 0x2a2d35, { seg: 6 });
    const r = rng(20 + sx);
    for (let i = 0; i < 6; i++) {
      const pts = [];
      for (let z = 13; z >= Z_FAR; z -= 1.6) pts.push([x - 0.16 + i * 0.062 + (r() - 0.5) * 0.03, 2.965 + r() * 0.03, z]);
      k.geo(sweep(spline(pts, 60), 0.022, 5), new THREE.Matrix4(), [0x17191f, 0x23262e, 0x17191f][i % 3]);
    }
  }
  for (const z of [-3, -11, -19]) {
    for (const o of [-0.2, 0.2]) k.box(AISLE * 2, 0.08, 0.025, 0, 3.12, z + o, 0x3a3e48);
    for (let x = -AISLE; x <= AISLE; x += 0.4) k.box(0.03, 0.02, 0.4, x, 3.1, z, 0x3a3e48, { b: 0.004 });
  }
  // Lamp housings.
  for (let z = 10; z > Z_FAR; z -= LAMP_GAP) k.box(1.9, 0.07, 0.2, 0, 3.52, z, 0x30343d);
  group.add(mesh(k.build(), metal("hall")));

  // Lamps: each row switches on as uBoot passes it.
  const strips = [];
  for (let z = 10; z > Z_FAR; z -= LAMP_GAP) strips.push(new THREE.BoxGeometry(1.8, 0.02, 0.12).translate(0, 3.475, z));
  group.add(mesh(merge(strips), new THREE.ShaderMaterial({
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uBoot: U.uBoot },
    vertexShader: `varying float vZ;
      #include <fog_pars_vertex>
      void main() { vZ = position.z; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying float vZ; ${LAMP_PARS}
      #include <fog_pars_fragment>
      void main() { gl_FragColor = vec4(vec3(0.75, 0.86, 1.0) * (0.03 + 1.9 * lampOn(vZ)), 1.0);
      #include <fog_fragment>
      }`,
  })));

  // Light running along the trays.
  for (const [c, sx, o, sp] of [[ORANGE, -1, 0.02, 0.5], [BLUE, -1, 0.12, 0.35], [BLUE, 1, -0.02, 0.45], [ICE, 1, -0.12, 0.3]]) {
    const pts = [];
    for (let z = 13; z >= Z_FAR; z -= 1.5) pts.push([sx * (AISLE + 0.25) + o, 3.0 + 0.012 * Math.sin(z), z]);
    group.add(mesh(sweep(spline(pts, 50), 0.016, 5), fibre(c, { base: 0.25, gain: 4, freq: 0.12, speed: sp, sharp: 18 })));
  }
  return group;
}

// The far wall: one very large switch. The camera flies into its middle port.
function switchWall() {
  const k = new Kit(), z = Z_FAR, W = AISLE * 2 + 0.2, pw = 0.62, ph = 0.5, gx = 0.98, gy = 0.82;
  const cols = 5, rows = 3, y0 = PORT.y - gy;
  const D = 0.5, dark = 0x1c1f26, trim = 0x6b7280;
  // Panel built as bars around the port openings.
  const x0 = -gx * 2;
  for (let c = 0; c <= cols; c++) {
    const l = c === 0 ? -W / 2 : x0 + (c - 1) * gx + pw / 2, r = c === cols ? W / 2 : x0 + c * gx - pw / 2;
    k.box(r - l, 3.4, D, (l + r) / 2, 1.7, z - D / 2, dark, { b: 0.015 });
  }
  for (let c = 0; c < cols; c++) {
    const x = x0 + c * gx;
    let y = 0;
    for (let r = 0; r <= rows; r++) {
      const top = r === rows ? 3.4 : y0 + r * gy - ph / 2;
      k.box(pw, top - y, D, x, (top + y) / 2, z - D / 2 - 0.001, dark, { b: 0.015 });
      y = r < rows ? y0 + r * gy + ph / 2 : y;
    }
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * gy, hole = c === 2 && r === 1;
      for (const s of [-1, 1]) {
        k.box(0.035, ph + 0.07, 0.05, x + s * (pw / 2 + 0.01), y, z + 0.02, trim, { b: 0.008 });
        k.box(pw + 0.05, 0.035, 0.05, x, y + s * (ph / 2 + 0.01), z + 0.02, trim, { b: 0.008 });
      }
      if (!hole) {
        k.box(pw, ph, 0.02, x, y, z - 0.4, 0x050608);
        for (let i = 0; i < 8; i++) k.box(0.022, 0.012, 0.3, x - 0.2 + i * 0.057, y + ph / 2 - 0.05, z - 0.22, 0xb08a52, { b: 0.002 });
      }
      for (let i = 0; i < 3; i++) k.led(x - 0.22 + i * 0.04, y + ph / 2 + 0.085, z + 0.012, (c + r + i) % 3 ? "b" : "o");
    }
  }
  const group = new THREE.Group();
  group.add(mesh(k.build(), metal("hall")), ledPoints(k.leds, 0.035, 3));
  return group;
}

function tunnel() {
  const pts = [], N = 220;
  for (let i = 0; i <= N; i++) pts.push(tunnelPoint(i / N));
  const wall = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uTime: U.uTime, uFlow: U.uFlow, ...pulseUniforms },
    vertexShader: `varying vec2 vU; varying float vD; varying vec3 vWP;
      void main() { vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; vWP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vU; varying float vD; varying vec3 vWP; uniform float uTime, uFlow; ${PULSE_PARS}
      float h(float n) { return fract(sin(n * 91.345) * 47453.5453); }
      vec3 lane(float n, float seed, float width) {
        float a = vU.y * n, id = floor(a) + seed, x = abs(fract(a) - 0.5) * 2.0, r = h(id), r2 = h(id + 7.7);
        float s = fract(vU.x * (0.035 + r * 0.05) - uFlow * (0.3 + r2 * 0.7) + r * 9.0);
        float streak = smoothstep(0.55 + r2 * 0.25, 1.0, s) * smoothstep(1.0, 0.985, s);
        float line = smoothstep(width, 0.0, x);
        vec3 c = r < 0.42 ? vec3(1.0, 0.13, 0.03) : r < 0.86 ? vec3(0.06, 0.16, 1.0) : vec3(0.7, 0.82, 1.0);
        return c * line * (streak * 2.6 + 0.035) * step(0.28, r2);
      }
      void main() {
        vec3 c = lane(34.0, 0.0, 0.42) + lane(76.0, 50.0, 0.5) * 0.6;
        float rib = smoothstep(0.016, 0.006, abs(fract(vU.x / 4.0) - 0.5));
        c += vec3(0.05, 0.08, 0.2) * rib;
        c += vec3(0.006, 0.007, 0.013);
        c *= smoothstep(0.15, 2.2, vD) * exp(-vD * 0.022);
        c += vec3(1.0, 0.3, 0.1) * pulseRing(vWP) * 0.5;
        // The far end glows, so there is always somewhere to go.
        c += vec3(0.5, 0.66, 1.0) * smoothstep(60.0, 72.0, vU.x) * 0.10;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const group = new THREE.Group();
  group.add(mesh(sweep(pts, 1.25, 72), wall));
  const k = new Kit();
  const end = tunnelPoint(1), dir = tunnelPoint(1).sub(tunnelPoint(0.985));
  const m = new THREE.Matrix4().compose(end, new THREE.Quaternion().setFromUnitVectors(v3(0, 0, -1), dir.normalize()), v3(1, 1, 1));
  k.geo(new THREE.TorusGeometry(1.32, 0.09, 10, 64), m, 0x3a3e48);
  k.geo(new THREE.CylinderGeometry(1.36, 1.36, 0.6, 48, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.3), m, 0x23262e);
  group.add(mesh(k.build(), metal()));
  return group;
}

export function buildHall({ content, low }) {
  const group = new THREE.Group(), hall = new THREE.Group();
  hall.add(racks(low), overhead(), switchWall());

  // The name, as solid letters standing in the aisle.
  const mat3d = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.0, emissive: 0xdfe7ff, emissiveIntensity: 0.16 }), {});
  const words = content.name.trim().split(/\s+/).filter(Boolean).slice(0, 3);
  const raw = words.map((w) => letters(w, { size: 1, depth: 0.2, bevel: 0.014 }));
  const size = Math.min(1.3, 4.62 / Math.max(...raw.map((g) => g.userData.width)));
  const lines = raw.map((g, i) => {
    const m = mesh(g, mat3d), up = words.length - 1 - i;
    m.scale.setScalar(size);
    m.userData.y = 0.05 + up * size * 0.83;
    m.position.set(-2.31, m.userData.y, -0.12 - up * 0.42);
    hall.add(m);
    return m;
  });
  const tube = tunnel();
  group.add(hall, tube);

  return {
    group, range: [-1, 2.45],
    update(t) {
      hall.visible = t < 1.42;
      tube.visible = t > 1.0;
      // The words part and the packet, then the camera, goes between them.
      const k = smooth(0.24, 0.62, t);
      lines.forEach((m, i) => { m.position.y = m.userData.y + (i === lines.length - 1 ? -1.5 : 1.7) * k; m.visible = k < 1; });
    },
  };
}
