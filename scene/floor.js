/* One glossy floor for the whole journey. It follows the camera and shows a
   softened mirror image, floor-tile seams, and the light of the packet. */

import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { U, PULSE_PARS, pulseUniforms } from "./kit.js";

export function createFloor() {
  const floor = new Reflector(new THREE.PlaneGeometry(400, 400), {
    textureWidth: 256, textureHeight: 256, multisample: 0, clipBias: 0.002,
    shader: {
      name: "Floor",
      uniforms: {
        color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
        uMirror: { value: 1 }, uTile: { value: 1 }, uBlur: { value: 1 },
        fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.05 },
      },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vWP; varying float vD;
        void main() { vR = textureMatrix * vec4(position, 1.0); vWP = (modelMatrix * vec4(position, 1.0)).xyz;
          vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 color, fogColor, uPacket; uniform float uMirror, uTile, uBlur, fogDensity;
        varying vec4 vR; varying vec3 vWP; varying float vD; ${PULSE_PARS}
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec2 uv = vR.xy / vR.w;
          vec3 view = normalize(cameraPosition - vWP);
          float fres = 0.22 + 0.78 * pow(1.0 - max(view.y, 0.0), 3.5);
          vec2 cell = floor(vWP.xz / 0.6), f = abs(fract(vWP.xz / 0.6) - 0.5) * 2.0;
          float aa = clamp(vD * 0.004, 0.006, 0.5);
          float seam = max(smoothstep(1.0 - 0.012 - aa, 1.0 - 0.006, f.x), smoothstep(1.0 - 0.012 - aa, 1.0 - 0.006, f.y)) * uTile * exp(-vD * 0.09);
          float tile = mix(1.0, 0.82 + 0.36 * h(cell), uTile * exp(-vD * 0.05));
          // Nine taps, stretched vertically, give the soft streaks of polished vinyl.
          vec3 r = vec3(0.0); float w = 0.0, j = (h(gl_FragCoord.xy) - 0.5) * 0.45;
          for (int i = 0; i < 9; i++) {
            float o = (float(i) - 4.0 + j) / 4.0, k = 1.0 - 0.75 * abs(o);
            vec3 s = texture2D(tDiffuse, uv + vec2(o * 0.0025 * sin(float(i) * 2.4), o * 0.021) * uBlur).rgb;
            r += s * min(1.0, 2.0 / max(max(s.r, s.g), max(s.b, 0.001))) * k; w += k;
          }
          r /= w;
          vec3 c = color * 0.011;
          c += r * fres * uMirror * tile * 0.8;
          float pd = distance(vWP, uPacket);
          c += vec3(1.0, 0.2, 0.05) * 0.16 * exp(-pd * pd * 0.5) * tile;
          c *= 1.0 - 0.55 * seam;
          c += vec3(1.0, 0.24, 0.07) * pulseRing(vWP) * (0.25 + 0.5 * seam);
          float fog = 1.0 - exp(-fogDensity * fogDensity * vD * vD);
          gl_FragColor = vec4(mix(c, fogColor, fog), 1.0);
        }`,
    },
    color: 0x9fb0d8,
  });
  const u = floor.material.uniforms;
  Object.assign(u, pulseUniforms, { uPacket: U.uPacket });
  floor.rotation.x = -Math.PI / 2;
  floor.frustumCulled = false;

  const draw = floor.onBeforeRender;
  let mirror = true;
  floor.onBeforeRender = function (...a) { if (mirror && u.uMirror.value > 0.01) draw.apply(this, a); };

  return {
    mesh: floor, uniforms: u,
    setMirror(on) { mirror = on; if (!on) u.uMirror.value = 0; },
    get mirror() { return mirror; },
    setSize(w, h) { floor.getRenderTarget().setSize(Math.max(2, w | 0), Math.max(2, h | 0)); },
    dispose() { floor.dispose(); floor.geometry.dispose(); },
  };
}
