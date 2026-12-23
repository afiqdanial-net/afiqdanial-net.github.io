/* Scene 5: 220 tickets arrive as a storm, snap into a wall of 22 by 10, and
   each card turns over from "Open" to "In Progress". */

import * as THREE from "three";
import { AT } from "./path.js";
import { Kit, ORANGE, BLUE, metal, patch, letters, mesh, rng, v3, clamp, smooth, easeOut, lerp } from "./kit.js";

const COLS = 22, ROWS = 10, COUNT = COLS * ROWS;   // exactly 220

// Card art: left half is the open side, right half the picked-up side. Lines stand in for text.
function cardTexture() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 320;
  const g = c.getContext("2d");
  const side = (x, accent, label, wide) => {
    g.save(); g.translate(x, 0);
    g.fillStyle = accent; g.fillRect(0, 0, 512, 320);
    g.fillStyle = "rgba(255,255,255,.96)"; g.font = "800 62px Archivo, Arial, sans-serif"; g.textBaseline = "middle";
    g.fillText(label, 36, 74);
    g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(36, 146, wide, 20); g.fillRect(36, 190, wide * 0.72, 20);
    g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(36, 250, 120, 18);
    g.restore();
  };
  side(0, "#d8401a", "Open", 400);
  side(512, "#2448d8", "In Progress", 360);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildTickets({ content }) {
  const group = new THREE.Group();
  group.position.set(...AT.tickets);
  const w = 0.54, h = 0.35, px = 0.6, py = 0.41, y0 = 0.46;

  const k = new Kit().box(w, h, 0.045, 0, 0, 0, 0xffffff, { b: 0.012 });
  const geo = k.build(), uv = geo.attributes.uv, pos = geo.attributes.position, nor = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const u = pos.getX(i) / w + 0.5, v = pos.getY(i) / h + 0.5, back = nor.getZ(i) < -0.2;
    // The back is mapped so it reads upright after turning over the horizontal axis.
    if (back) uv.setXY(i, 0.5 + u * 0.5, 1 - v); else uv.setXY(i, u * 0.5, v);
  }
  const cards = new THREE.InstancedMesh(geo, patch(new THREE.MeshStandardMaterial({ map: cardTexture(), roughness: 0.45, metalness: 0.05 }), { extra: { key: "card", fmain: "outgoingLight += diffuseColor.rgb * 0.34;" } }), COUNT);
  cards.frustumCulled = false;
  group.add(cards);

  // Rail behind the wall.
  const fr = new Kit(), WW = COLS * px, HH = ROWS * py;
  for (let r = 0; r <= ROWS; r++) fr.box(WW + 0.3, 0.018, 0.04, 0, y0 + (r - 0.5) * py, -0.1, 0x2b303b, { b: 0.004 });
  for (let c = 0; c <= COLS; c += 2) fr.box(0.02, HH + 0.1, 0.03, (c / COLS - 0.5) * WW, y0 + HH / 2 - py / 2, -0.13, 0x20242d, { b: 0.004 });
  for (const s of [-1, 1]) fr.box(0.14, HH + 0.7, 0.2, s * (WW / 2 + 0.24), (HH + 0.7) / 2, -0.1, 0x333845, { b: 0.03 });
  group.add(mesh(fr.build(), metal()));

  // The figure, standing in front of the wall.
  const fig = letters(content.figure || "220+", { size: 1, depth: 0.22, bevel: 0.016, curve: 10 });
  const size = Math.min(2.7, 7.6 / fig.userData.width);
  const big = mesh(fig, patch(new THREE.MeshStandardMaterial({ color: 0xf1f4fb, roughness: 0.32, metalness: 0.08, emissive: 0xbfcdf0, emissiveIntensity: 0.12 })));
  big.scale.setScalar(size);
  big.position.set(-fig.userData.width * size / 2, 0.03, 2.9);
  group.add(big);

  const r = rng(220), seeds = [];
  for (let i = 0; i < COUNT; i++) {
    const c = i % COLS, row = (i / COLS) | 0, a = r() * Math.PI * 2, R = 4 + r() * 7;
    seeds.push({
      home: v3((c - (COLS - 1) / 2) * px, y0 + (ROWS - 1 - row) * py, 0),
      from: v3(Math.cos(a) * R * 1.2, 2.4 + Math.sin(a) * R * 0.55 + r() * 1.5, 1 + r() * 8 - 4), spin: v3(r() * 9 - 4.5, r() * 9 - 4.5, r() * 6 - 3),
      order: r() * 0.55, ph: r() * 6.28, flip: (c / COLS) * 0.72 + (row / ROWS) * 0.2 + r() * 0.08,
    });
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = v3(), one = v3(1, 1, 1);

  return {
    group,
    update(t, dt, state) {
      const inn = smooth(3.62, 4.06, t) * 0.999, time = performance.now() / 1000 * (state.reduced ? 0 : 1);
      const flip = clamp((t - 4.2) / 0.34) * 1.25;
      seeds.forEach((s, i) => {
        const k = easeOut(clamp((inn - s.order) / 0.45)), loose = 1 - k;
        p.copy(s.from);
        const ang = time * 0.12 * loose + loose * 1.4;
        const x = p.x * Math.cos(ang) - p.z * Math.sin(ang), z = p.x * Math.sin(ang) + p.z * Math.cos(ang);
        p.set(x, p.y + Math.sin(time * 0.7 + s.ph) * 0.3, z).lerp(s.home, k);
        const f = clamp((flip - s.flip) / 0.22), turn = f * f * (3 - 2 * f);
        p.z += Math.sin(turn * Math.PI) * 0.34;
        e.set(s.spin.x * loose + turn * Math.PI, s.spin.y * loose, s.spin.z * loose);
        cards.setMatrixAt(i, m.compose(p, q.setFromEuler(e), one));
      });
      cards.instanceMatrix.needsUpdate = true;
      big.position.y = lerp(0.03, -2.6, smooth(4.09, 4.21, t));
      big.visible = t < 4.22;
    },
  };
}
