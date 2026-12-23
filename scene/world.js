/* The 3D world: renderer, light, camera flight, packet, quality control.
   script.js tells it where the page is (t) and where the visitor clicks. */

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { BG, U, Kit, metal, ORANGE, BLUE, Track, clamp, lerp, smooth, sweep, glow, rng, v3, pulseUniforms, PULSE_PARS } from "./kit.js";
import { cameraKeys, packetKeys, lightKeys } from "./path.js";
import { createFloor } from "./floor.js";
import { buildHall } from "./hall.js";
import { buildNetwork, buildStorage } from "./network.js";
import { buildTickets } from "./tickets.js";
import { buildServers, buildRack } from "./servers.js";
import { buildClimb } from "./climb.js";
import { buildApps } from "./apps.js";
import { buildCampus } from "./campus.js";

const BUILDERS = [buildHall, buildNetwork, buildStorage, buildTickets, buildServers, buildRack, buildClimb, buildApps, buildCampus];
// When each scene is first needed, so a jump can build it on the spot.
const NEEDED = [[-1, 2.5], [1.2, 3.5], [2.5, 4.4], [3.4, 5.4], [4.5, 6.4], [5.5, 7.5], [6.5, 8.6], [7.4, 9.4], [8.6, 11]];

// Quality steps, best first. The frame timer moves down this list when it must.
const TIERS = [
  { dpr: 2, msaa: 4, mirror: 0.6, bloom: 1, dust: 1 },
  { dpr: 1.5, msaa: 4, mirror: 0.5, bloom: 1, dust: 1 },
  { dpr: 1, msaa: 4, mirror: 0.4, bloom: 0.75, dust: 0.7 },
  { dpr: 1, msaa: 2, mirror: 0.28, bloom: 0.5, dust: 0.5 },
  { dpr: 0.8, msaa: 0, mirror: 0, bloom: 0.5, dust: 0.3 },
  { dpr: 0.6, msaa: 0, mirror: 0, bloom: 0, dust: 0 },
];

// Last pass: tone curve that keeps the orange orange, vignette, fine grain, lens
// fringing at speed, and sRGB output.
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, uTime: U.uTime, uRush: { value: 0 }, uExposure: { value: 1 } },
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uRush, uExposure; varying vec2 vUv;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 d = vUv - 0.5; float r2 = dot(d, d);
      vec3 c;
      if (uRush > 0.01) {
        vec2 o = d * r2 * 0.05 * uRush;
        c = vec3(texture2D(tDiffuse, vUv - o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + o).b);
      } else c = texture2D(tDiffuse, vUv).rgb;
      c *= uExposure * (1.0 - 0.75 * r2);
      float m = max(max(c.r, c.g), max(c.b, 1e-4));
      float t = m < 0.5 ? m : 0.5 + 0.5 * (1.0 - exp(-(m - 0.5) * 1.4));
      c = mix(c * (t / m), vec3(t), smoothstep(1.6, 9.0, m) * 0.55);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      c += (h(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.014;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

// A studio of soft strip lights, used only for reflections on metal.
function studio(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry();
  const add = (color, power, x, y, z, w, h, d) => {
    const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }));
    m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x0b0e18, side: THREE.BackSide })));
  add(0xdfe8ff, 9, 0, 9, 0, 9, 0.2, 2.2); add(0xdfe8ff, 5, -2, 8, 7, 6, 0.2, 1);
  add(0xff5a2a, 9, -10, 1.5, 3, 0.2, 1.6, 9); add(0x3d6bff, 11, 10, 3, -2, 0.2, 4, 7);
  add(0x3d6bff, 5, 2, 1, -11, 9, 0.8, 0.2); add(0xdfe8ff, 2, 0, 3, 12, 5, 3, 0.2);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.03);
  pm.dispose(); box.dispose();
  return rt;
}

function cable() {
  const track = new Track(packetKeys), t0 = packetKeys[0][0], t1 = packetKeys[packetKeys.length - 1][0];
  const pts = [], ts = [], rad = [];
  for (let i = 0, n = 1500; i <= n; i++) {
    const t = lerp(t0, t1, i / n), a = track.at(t), q = v3(a[0], a[1], a[2]);
    if (pts.length && q.distanceToSquared(pts[pts.length - 1]) < 1e-5) continue;
    pts.push(q); ts.push(t); rad.push(a[3]);
  }
  const m = new THREE.ShaderMaterial({
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime, uHead: U.uHead, ...pulseUniforms },
    vertexShader: `varying vec2 vU; varying vec3 vN, vV, vWP;
      #include <fog_pars_vertex>
      void main() { vU = uv; vN = normalMatrix * normal; vWP = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vV = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vU; varying vec3 vN, vV, vWP; uniform float uTime, uHead; ${PULSE_PARS}
      #include <fog_pars_fragment>
      void main() {
        float nv = abs(dot(normalize(vN), normalize(vV))), d = uHead - vU.x;
        float trail = d > 0.0 ? 0.25 + 2.0 * exp(-d * 14.0) : 0.0;
        float p = fract(vU.x * 9.0 - uTime * 0.16), run = pow(p, 26.0) * 1.8;
        vec3 o = vec3(1.0, 0.17, 0.035);
        vec3 c = o * (0.2 + trail) * (0.12 + 0.88 * nv * nv) + mix(o, vec3(1.0, 0.8, 0.7), 0.4) * run;
        c += vec3(1.0, 0.7, 0.5) * exp(-abs(d) * 90.0) * 3.0 * nv;
        c += o * pulseRing(vWP) * 2.0;
        gl_FragColor = vec4(c, 1.0);
        #include <fog_fragment>
      }`,
  });
  const g = sweep(pts, rad, 7, ts), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return { mesh, track };
}

// Gates the cable threads between scenes, so every flight has something to fly past.
function gates(track) {
  const at = [];
  const run = (a, b, n) => { for (let i = 0; i < n; i++) at.push(lerp(a, b, i / (n - 1))); };
  run(2.67, 2.87, 6); run(3.6, 3.93, 9); run(4.62, 4.93, 9); run(5.63, 5.91, 8); run(6.68, 6.92, 7); run(7.69, 7.93, 8); run(8.66, 8.82, 6);
  const k = new Kit(), R = 1.05, n = 12;
  k.geo(new THREE.TorusGeometry(R, 0.05, 8, 48).rotateY(Math.PI / 2), new THREE.Matrix4(), 0x4a5160);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, big = i % 3 === 0; k.box(big ? 0.26 : 0.16, big ? 0.17 : 0.11, big ? 0.3 : 0.14, 0, Math.sin(a) * R, Math.cos(a) * R, big ? 0x7b8598 : 0x59627a, { rx: Math.PI / 2 - a, b: 0.02 }); }
  const im = new THREE.InstancedMesh(k.build(), metal(), at.length), lit = new THREE.InstancedMesh(new THREE.TorusGeometry(R - 0.09, 0.012, 5, 48).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial(), at.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = v3(1, 1, 1), d = v3(), p = v3(), c = new THREE.Color();
  at.forEach((t, i) => {
    const a = track.at(t); p.set(a[0], a[1], a[2]);
    const b = track.at(t + 0.004); d.set(b[0], b[1], b[2]).sub(p).normalize();
    m.compose(p, q.setFromUnitVectors(v3(1, 0, 0), d), one);
    im.setMatrixAt(i, m); lit.setMatrixAt(i, m); lit.setColorAt(i, c.copy(i % 3 ? BLUE : ORANGE).multiplyScalar(1.5));
  });
  im.frustumCulled = lit.frustumCulled = false;
  const g = new THREE.Group(); g.add(im, lit);
  return g;
}

function dust() {
  const n = 700, pos = new Float32Array(n * 3), r = rng(9);
  for (let i = 0; i < n * 3; i++) pos[i] = r() * 24;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.uTime, uPx: U.uPx, uPacket: U.uPacket, uDim: { value: 1 } },
    vertexShader: `uniform float uTime, uPx; uniform vec3 uPacket; varying vec3 vC;
      void main() {
        vec3 q = position + vec3(sin(uTime * 0.11 + position.y), uTime * 0.05, cos(uTime * 0.09 + position.x)) * 0.8;
        vec3 w = mod(q - cameraPosition, 24.0) - 12.0 + cameraPosition;
        vec4 mv = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mv;
        float s = 0.012 * uPx * projectionMatrix[1][1] * 0.5 / max(-mv.z, 0.2);
        gl_PointSize = clamp(s, 1.2, 6.0);
        float near = distance(w, uPacket);
        vC = (vec3(0.25, 0.34, 0.6) * 0.5 + vec3(1.0, 0.25, 0.06) * 2.0 * exp(-near * near * 0.35)) * smoothstep(12.0, 7.0, -mv.z) * smoothstep(0.3, 1.5, -mv.z);
      }`,
    fragmentShader: "uniform float uDim; varying vec3 vC; void main() { gl_FragColor = vec4(vC * smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)) * uDim, 1.0); }",
  }));
  p.frustumCulled = false;
  return { mesh: p, geometry: g, count: n };
}

export async function createWorld({ canvas, content, reduced }) {
  const phone = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false, failIfMajorPerformanceCaveat: !!content.strict });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // FinalShader does the conversion
  renderer.info.autoReset = false;
  renderer.setClearColor(BG, 1);

  const gl = renderer.getContext(), dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "");
  const weak = /intel|uhd|iris|mali|adreno|powervr|radeon\(tm\) graphics|vega \d\b/i.test(gpu);
  const software = /swiftshader|llvmpipe|basic render/i.test(gpu);
  const heavy = innerWidth * innerHeight * Math.min(devicePixelRatio || 1, 2) ** 2 > 4.5e6;
  let tier = software ? 5 : phone || weak ? 2 : heavy ? 1 : 0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.FogExp2(BG, 0.04);
  const env = studio(renderer);
  scene.environment = env.texture;

  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 420);
  const floor = createFloor();
  scene.add(floor.mesh);

  // The same few lights serve every scene, so shaders never need rebuilding.
  const key = new THREE.PointLight(0xe8eeff, 40, 0, 2), rim = new THREE.PointLight(BLUE, 40, 0, 2), spark = new THREE.PointLight(ORANGE, 12, 0, 2);
  scene.add(key, rim, spark);

  const line = cable();
  scene.add(line.mesh, gates(line.track));
  const packet = new THREE.Group();
  packet.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.2, 1.1), fog: false })), glow(0xff5a2a, 13, 0.7));
  scene.add(packet);
  const motes = dust();
  scene.add(motes.mesh);

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: TIERS[tier].msaa }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.5, 0.9);
  const final = new ShaderPass(FinalShader);
  final.uniforms.uTime = U.uTime;
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(final);

  let portrait = false, camTrack, W = 1, H = 1;
  const lights = new Track(lightKeys);

  function resize() {
    W = innerWidth; H = canvas.clientHeight || innerHeight;
    const q = TIERS[tier], dpr = Math.min(devicePixelRatio || 1, q.dpr, phone ? 1.5 : 2);
    portrait = W / H < 0.95;
    camTrack = new Track(cameraKeys(portrait));
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    if (composer.renderTarget1.samples !== q.msaa) {
      for (const rt of [composer.renderTarget1, composer.renderTarget2]) { rt.samples = q.msaa; rt.dispose(); }
    }
    composer.setPixelRatio(dpr);
    composer.setSize(W, H);
    bloom.enabled = q.bloom > 0;
    if (bloom.enabled) bloom.setSize(W * dpr * q.bloom, H * dpr * q.bloom);
    floor.setMirror(q.mirror > 0);
    if (q.mirror) floor.setSize(W * dpr * q.mirror, H * dpr * q.mirror);
    motes.geometry.setDrawRange(0, Math.floor(motes.count * q.dust));
    U.uPx.value = H * dpr;
    camera.aspect = W / H;
  }

  /* ---------- Scenes: built on demand, warmed up while the visitor reads ---------- */

  const parts = BUILDERS.map(() => null);
  function build(i) {
    if (parts[i]) return parts[i];
    const part = BUILDERS[i]({ content, low: phone || tier >= 3 });
    parts[i] = part;
    scene.add(part.group);
    return part;
  }
  const tiny = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType });
  async function warm(i) {
    if (parts[i]) return;
    const part = build(i);
    part.update(NEEDED[i][0] + 0.8, 0, state);
    const others = parts.filter((p) => p && p !== part).map((p) => [p, p.group.visible]);
    part.group.visible = true;
    await renderer.compileAsync(part.group, camera, scene);
    if (dead) return;
    // Draw it once into a tiny target so its buffers are on the GPU before it is seen.
    others.forEach(([p]) => { p.group.visible = false; });
    const culled = [];
    part.group.traverse((o) => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
    floor.mesh.visible = false;
    renderer.setRenderTarget(tiny); renderer.render(scene, camera); renderer.setRenderTarget(null);
    floor.mesh.visible = true;
    culled.forEach((o) => { o.frustumCulled = true; });
    others.forEach(([p, v]) => { p.group.visible = v; });
  }

  /* ---------- State ---------- */

  const state = { t: 0, phone, portrait: () => portrait, app: 0, appSpin: 0, reduced };
  let cats = null;   // the easter egg, once somebody finds it
  let target = 0, dead = false, running = false, last = 0, boot = 0, rush = 0, raf = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const pulses = [{ age: 9, speed: 7 }, { age: 9, speed: 7 }];
  const look = v3(), side = v3(), q3 = v3();

  function pose(t, dt) {
    const c = camTrack.at(t);
    camera.position.set(c[0], c[1], c[2]); look.set(c[3], c[4], c[5]);
    const fov = c[6], sx = c[7], sy = c[8];
    if (!state.reduced) {
      const k = 1 - Math.exp(-dt * 3.2);
      mouse.sx += (mouse.x - mouse.sx) * k; mouse.sy += (mouse.y - mouse.sy) * k;
      const inTunnel = smooth(1.1, 1.3, t) * (1 - smooth(1.75, 1.95, t));
      const reach = camera.position.distanceTo(look) * 0.05 * (1 - inTunnel * 0.8);
      const time = U.uTime.value;
      side.subVectors(look, camera.position).normalize().cross(camera.up).normalize();
      camera.position.addScaledVector(side, (mouse.sx + Math.sin(time * 0.23) * 0.22) * reach);
      camera.position.y += (-mouse.sy * 0.6 + Math.sin(time * 0.31) * 0.12) * reach;
      if (camera.position.y < 0.25) camera.position.y = 0.25;
    }
    camera.lookAt(look);
    camera.fov = fov;
    camera.setViewOffset(W, H, -sx * W, sy * H, W, H);
    camera.updateMatrixWorld();
  }

  function light(t) {
    const l = lights.at(t);
    scene.fog.density = l[0]; floor.uniforms.fogDensity.value = l[0]; floor.uniforms.fogColor.value.copy(scene.fog.color);
    scene.environmentIntensity = l[1];
    key.position.set(l[2], l[3], l[4]); key.intensity = l[5];
    rim.position.set(l[6], l[7], l[8]); rim.intensity = l[9];
    if (floor.mirror) floor.uniforms.uMirror.value = l[10];
    floor.uniforms.uTile.value = l[11];
    spark.intensity = l[12];
  }

  function step(dt) {
    const time = U.uTime.value;
    const t = state.t;
    pose(t, dt); light(t);
    U.uBoot.value = boot;
    // The packet breathes along the cable a little, even when the page is still.
    const head = clamp(t + (state.reduced ? 0 : 0.012 * Math.sin(time * 0.7)), -1, 10.12);
    const a = line.track.at(head);
    U.uHead.value = head; U.uPacket.value.set(a[0], a[1], a[2]);
    packet.position.copy(U.uPacket.value);
    const dist = q3.copy(packet.position).distanceTo(camera.position);
    packet.scale.setScalar(clamp(0.016 * Math.pow(dist, 0.85), 0.012, 1.2));
    const big = smooth(9.3, 9.9, t);
    spark.position.copy(packet.position); spark.position.y += 0.12 + big * 3;
    // In front of the letters the light stands off a little, so it glows on them instead of burning in.
    const near = 1 - smooth(0.3, 0.8, t);
    spark.position.z += near * 0.7;
    floor.mesh.position.set(camera.position.x, 0, camera.position.z);
    floor.mesh.visible = !(t > 1.3 && t < 1.8) && t < 7.7 || t > 8.7;
    floor.mesh.updateMatrixWorld();
    pulses.forEach((p, i) => {
      p.age += dt;
      const life = p.age < 2.4 ? Math.sin(Math.PI * Math.min(1, p.age / 2.4 * 0.5 + 0.5)) * Math.min(1, p.age * 8) : 0;
      (i ? U.uPulseB : U.uPulseA).value.w = p.age * p.speed;
      U.uPulseAmp.value.setComponent(i, life * 1.1);
    });
    for (let i = 0; i < parts.length; i++) {
      const [a0, b0] = NEEDED[i], on = t > a0 && t < b0;
      if (on && !parts[i]) build(i);
      if (!parts[i]) continue;
      parts[i].group.visible = on;
      if (on) parts[i].update(t, dt, state);
    }
    cats?.update(dt);
    final.uniforms.uRush.value = state.reduced ? 0 : rush;
    final.uniforms.uExposure.value = 1;
    renderer.info.reset();
    composer.render(dt);
  }

  /* ---------- Frame timing: step quality down when frames run long ---------- */

  const times = [];
  let settle = 0, tried = 0, locked = false;
  function measure(ms) {
    if (locked) return;
    if (settle > 0) { settle--; return; }
    if (ms > 250) return;
    times.push(ms);
    if (times.length < 60) return;
    const median = times.sort((x, y) => x - y)[30];
    times.length = 0;
    if (tried && median > tried * 0.9) {
      // Fewer pixels did not help, so the graphics chip is not what is slow: put them back.
      tier--; tried = 0; locked = true;
    } else if (median > 21 && tier < TIERS.length - (median > 34 ? 1 : 2)) {
      tier++; tried = median;
    } else { tried = 0; return; }
    resize(); settle = 20;
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const ms = last ? now - last : 16.7;
    last = now;
    measure(ms);
    const dt = Math.min(ms, 60) / 1000;
    U.uTime.value += dt;
    boot = Math.min(1, boot + dt / 1.5);
    const prev = state.t, want = target - prev;
    // Ease towards the scroll position, and never faster than the eye can follow.
    state.t += clamp(want * (1 - Math.exp(-dt * 6.5)), -1.5 * dt, 1.5 * dt);
    const speed = Math.abs(state.t - prev) / Math.max(dt, 0.001);
    const tube = smooth(1.15, 1.3, state.t) * (1 - smooth(1.8, 1.95, state.t));
    rush += (clamp(speed * 1.6) * (0.35 + tube) - rush) * (1 - Math.exp(-dt * 5));
    U.uFlow.value += dt * (0.12 + Math.min(1.4, speed * 2.2));
    step(dt);
  }

  function start() {
    if (running || dead || state.reduced || document.hidden) return;
    running = true; last = 0; settle = 5; raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function still() { if (!dead) { boot = 1; state.t = target; step(0); } }

  const onVis = () => (document.hidden ? stop() : state.reduced ? still() : start());
  document.addEventListener("visibilitychange", onVis);

  resize();
  await warm(0);
  await renderer.compileAsync(scene, camera);

  // Later scenes are prepared one at a time, between frames.
  (async () => {
    for (let i = 1; i < parts.length && !dead; i++) {
      await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1200 }) : setTimeout(r, 200)));
      if (dead) return;
      await warm(i); settle = Math.max(settle, 6);
      state.built = i;
    }
    state.ready = true;
  })();

  return {
    start, stop, still, resize, state, renderer, gpu,
    get tier() { return tier; },
    set tier(v) { tier = v; resize(); },
    setT(t) { target = t; },
    jump(t) { target = state.t = t; },
    pointer(x, y) { mouse.x = x; mouse.y = y; },
    async playCats(done) {
      if (!cats) {
        const { createCats } = await import("./cats.js");
        const made = createCats(camera);
        camera.add(made.root); scene.add(camera);
        made.root.visible = true;
        await renderer.compileAsync(made.root, camera, scene);
        made.root.visible = false;
        cats = made;
      }
      if (dead || state.reduced) { done(); return; }
      cats.play(done);
    },
    endCats(now) { if (now) cats?.stop(); else cats?.leave(); },
    setReduced(on) { state.reduced = on; if (on) { stop(); still(); } else { start(); } },
    pulse(x, y) {
      // Start the wave where the pointer meets the scene, about as deep as what the camera looks at.
      const p = new THREE.Vector3((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      let d = camera.position.distanceTo(look);
      if (p.y < -0.02) d = Math.min(d, -camera.position.y / p.y);
      const slot = pulses[0].age > pulses[1].age ? 0 : 1;
      const to = slot ? U.uPulseB.value : U.uPulseA.value, at = camera.position.clone().addScaledVector(p, d);
      to.set(at.x, at.y, at.z, 0);
      pulses[slot].age = 0; pulses[slot].speed = Math.max(4, d * 0.8);
    },
    dispose() {
      dead = true; stop();
      document.removeEventListener("visibilitychange", onVis);
      scene.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); } });
      floor.dispose(); env.dispose(); tiny.dispose(); composer.dispose(); bloom.dispose(); renderer.dispose();
    },
  };
}
