/* The hidden Cat6: six cats with patch cables for tails walk past the lens.
   Loaded only when someone finds it (see "Easter egg" in script.js). They live
   in camera space, so they turn up the same way in every scene. */

import * as THREE from "three";
import { ORANGE, BLUE, ICE, letters, sweep, spline, mesh, v3, clamp, lerp, smooth, easeOut } from "./kit.js";

const COUNT = 6, STOP = 3, GO = 6.8, END = 10;   // seconds: all in place, moving on, gone
const CATS = 0.6, WORD = 0.8, SHADE = 1;         // distances from the lens; the fibre tunnel is only 1.25 wide

// Lit by its own fixed studio light, because the scenes behind range from dark to bright.
const paint = (color, glow = 0) => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color(color) }, uGlow: { value: glow } },
  vertexShader: "varying vec3 vN, vV; void main() { vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vV = -p.xyz; gl_Position = projectionMatrix * p; }",
  fragmentShader: `uniform vec3 uC; uniform float uGlow; varying vec3 vN, vV;
    void main() {
      vec3 n = normalize(vN), v = normalize(vV);
      float key = max(dot(n, normalize(vec3(-0.45, 0.8, 0.55))), 0.0), rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
      float spec = pow(max(dot(n, normalize(normalize(vec3(-0.45, 0.8, 0.55)) + v)), 0.0), 40.0);
      gl_FragColor = vec4(uC * (0.13 + 0.8 * key + uGlow) + vec3(0.3, 0.42, 1.0) * rim * 0.35 + spec * 0.22, 1.0);
    }`,
});

function parts() {
  const S = (r) => new THREE.SphereGeometry(r, 24, 16);
  const tail = spline([[0, 0, 0], [-0.17, 0.05, 0], [-0.3, 0.24, 0], [-0.27, 0.48, 0], [-0.36, 0.68, 0], [-0.52, 0.72, 0]], 40);
  return {
    body: new THREE.CapsuleGeometry(0.2, 0.5, 8, 20).rotateZ(Math.PI / 2),
    chest: S(0.215), head: S(0.215).scale(0.95, 0.9, 1.06), muzzle: S(0.085).scale(1, 0.75, 1.25), nose: S(0.024),
    ear: new THREE.ConeGeometry(0.088, 0.17, 4), leg: new THREE.CapsuleGeometry(0.058, 0.3, 6, 12).translate(0, -0.17, 0), paw: S(0.075).scale(1.25, 0.65, 1).translate(0.025, -0.35, 0),
    eye: S(0.05), pupil: S(0.027).scale(0.6, 1.4, 0.8), collar: new THREE.TorusGeometry(0.165, 0.028, 8, 28).rotateY(Math.PI / 2),
    tail: sweep(tail, 0.036, 10), boot: new THREE.BoxGeometry(0.11, 0.085, 0.085), plug: new THREE.BoxGeometry(0.13, 0.1, 0.12), pin: new THREE.BoxGeometry(0.06, 0.012, 0.009),
  };
}

function makeCat(g, coat, cord, m) {
  const cat = new THREE.Group(), add = (to, geo, mat, x = 0, y = 0, z = 0) => { const o = mesh(geo, mat, x, y, z); to.add(o); return o; };
  add(cat, g.body, coat, 0, 0.53, 0); add(cat, g.chest, coat, 0.27, 0.55, 0);
  const legs = [[0.27, 0.11], [0.27, -0.11], [-0.27, 0.11], [-0.27, -0.11]].map(([x, z]) => {
    const l = new THREE.Group(); l.position.set(x, 0.4, z); add(l, g.leg, coat); add(l, g.paw, m.white); cat.add(l); return l;
  });
  add(cat, g.collar, cord, 0.38, 0.68, 0).rotation.z = 0.7;
  const head = new THREE.Group(); head.position.set(0.47, 0.83, 0); cat.add(head);
  add(head, g.head, coat); add(head, g.muzzle, m.white, 0.18, -0.055, 0); add(head, g.nose, m.nose, 0.262, -0.03, 0);
  const eyes = new THREE.Group(); head.add(eyes); eyes.position.y = 0.045;
  for (const s of [-1, 1]) {
    const ear = add(head, g.ear, coat, -0.01, 0.21, s * 0.125); ear.rotation.x = s * 0.24;
    add(eyes, g.eye, m.eye, 0.16, 0, s * 0.092); add(eyes, g.pupil, m.dark, 0.2, 0, s * 0.098);
  }
  // The tail is a patch cable, plug and all.
  const tail = new THREE.Group(); tail.position.set(-0.42, 0.6, 0); cat.add(tail);
  add(tail, g.tail, cord); add(tail, g.boot, cord, -0.55, 0.72, 0); add(tail, g.plug, m.clear, -0.66, 0.72, 0);
  for (let i = 0; i < 4; i++) add(tail, g.pin, m.gold, -0.685, 0.775, -0.036 + i * 0.024);
  return { cat, legs, head, eyes, tail };
}

export function createCats(camera) {
  const root = new THREE.Group(), g = parts(), white = new THREE.Color(0xf2f5ff);
  const m = { white: paint(white), nose: paint(0xff8a70), eye: paint(0xffc65c, 0.9), dark: paint(0x05060a), clear: paint(0xcfe0ff, 0.25), gold: paint(0xffb84a, 0.4) };
  const coats = [ORANGE, ICE, BLUE].map((c) => paint(c)), cords = [BLUE, ORANGE, ICE].map((c) => paint(c, 0.7));
  const cats = Array.from({ length: COUNT }, (_, i) => { const c = makeCat(g, coats[i % 3], cords[i % 3], m); root.add(c.cat); return c; });
  const wordGeo = letters("Cat6", { size: 1, depth: 0.2, bevel: 0.014, curve: 10 });
  const word = mesh(wordGeo, paint(white, 0.05));
  const shade = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x07080d, transparent: true, opacity: 0, fog: false, depthWrite: false }), 0, 0, -SHADE);
  shade.renderOrder = 50;   // over the haze and glows behind it
  root.add(word, shade);
  // Layer 1 keeps them out of the floor's mirror, which looks from below.
  root.traverse((o) => { o.layers.set(1); o.frustumCulled = false; });
  camera.layers.enable(1);
  root.visible = false;

  const at = v3();
  // Screen position (-1..1) to camera space, allowing for the shifted view of each scene.
  const place = (x, y, d) => { const e = camera.projectionMatrix.elements; return at.set((x + e[8]) / e[0] * d, (y + e[9]) / e[5] * d, -d); };
  let time = 0, ended = null;

  function finish() { root.visible = false; const f = ended; ended = null; f?.(); }

  return {
    root,
    play(done) { time = 0; ended = done; root.visible = true; },
    leave() { if (time < GO) time = GO; },
    stop: finish,
    get beat() { return time; },
    update(dt) {
      if (!root.visible) return;
      time += dt;
      if (time >= END) { finish(); return; }
      const e = camera.projectionMatrix.elements, halfW = 1 / e[0], halfH = 1 / e[5], tall = halfW < halfH * 0.95;
      const gap = tall ? 0.6 : 0.285, s = halfW * CATS * gap * 0.62;
      cats.forEach((c, i) => {
        const col = tall ? i % 3 : i, row = tall ? (i / 3) | 0 : 0, slot = (tall ? 0.58 : 0.74) - col * gap - row * 0.05;
        // Walk in, wait in line, walk on. Steps follow the distance covered, so paws do not slide.
        const go = lerp(-2.4, 0, 1 - (1 - clamp(time / STOP)) ** 1.6) + 2.6 * clamp((time - GO) / (END - GO)) ** 1.5;
        const walk = clamp((STOP - time) * 3) + clamp((time - GO) * 3), step = (go * halfW * CATS) / s * 5.2 + i * 1.3;
        const hopAt = clamp((time - 4.3 - i * 0.13) / 0.6), hop = Math.sin(hopAt * Math.PI);
        c.cat.position.copy(place(slot + go, (tall ? -0.62 : -0.74) + row * 0.27, CATS));
        c.cat.position.y += s * (hop * 0.5 + Math.abs(Math.sin(step)) * 0.03 * walk);
        c.cat.scale.setScalar(s);
        c.cat.rotation.set(0.1, -0.32, hop * 0.12);
        c.legs.forEach((l, k) => { l.rotation.z = Math.sin(step + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.55 * walk + hop * (k < 2 ? 0.7 : -0.7); });
        // Everyone looks at the visitor while they wait.
        const face = smooth(2.7 + i * 0.08, 3.2 + i * 0.08, time) * (1 - smooth(GO - 0.3, GO + 0.1, time));
        c.head.rotation.set(0, -1.1 * face, Math.sin(step * 2) * 0.05 * walk + 0.05);
        const blink = (time + i * 0.37) % 2.1;
        c.eyes.scale.y = blink < 0.14 ? 0.12 : 1;
        c.tail.rotation.set(Math.sin(time * 2.6 + i) * 0.28, 0, Math.sin(time * 1.9 + i * 0.8) * 0.12);
      });
      const up = easeOut(clamp((time - 2.5) / 0.8)) * (1 - smooth(GO - 0.4, GO + 0.3, time));
      const ws = Math.min((halfW * WORD * (tall ? 1.6 : 1.05)) / wordGeo.userData.width, halfH * WORD * 0.75);
      word.scale.setScalar(ws);
      word.position.copy(place(0, lerp(-1.9, tall ? 0.12 : -0.08, up), WORD));
      word.position.x -= (wordGeo.userData.width * ws) / 2;
      word.visible = up > 0.001;
      const dark = smooth(0, 0.8, time) * (1 - smooth(END - 1.2, END, time));
      shade.position.copy(place(0, 0, SHADE)); shade.scale.set(halfW * SHADE * 2.4, halfH * SHADE * 2.4, 1);
      shade.material.opacity = dark * lerp(0.6, 0.95, up);   // darkest while the word is up, so nothing shows through it
    },
  };
}
