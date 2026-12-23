/* The route. Time t runs with the page: section number + progress inside it
   (0 hero, 1 dive, 2 network, 3 storage, 4 tickets, 5 servers, 6 rack,
   7 experience, 8 apps, 9 education, 10 contact). Within a section, 0 to 0.6
   is the held view and 0.6 to 1 the flight to the next one. */

import { tunnelPoint } from "./hall.js";

// Where each scene stands in the world.
export const AT = {
  net: [0, 0, -111], array: [26, 0, -122], tickets: [60, 0, -128], servers: [94, 0, -120],
  rack: [122, 0, -132], climb: [150, 0, -138], apps: [178, 15, -168], rings: [206, 17, -214], campus: [216, 0, -330],
};
// The three experience platforms, relative to climb.
export const PLATFORMS = [[0, 1.2, 0], [5.6, 4.8, -7], [0.4, 9, -14.5]];

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* Camera key: [t, position, look-at, fov, shiftX, shiftY]. shift moves the subject
   on screen as a share of the viewport (right, up), to leave room for the text. */
function pose(portrait) {
  const keys = [];
  const raw = (t, p, l, fov, sx = 0, sy = 0) => keys.push([t, ...p, ...l, fov, sx, sy]);
  // A view of a scene. On portrait screens the camera backs off and the subject sits above the text.
  const view = (t, at, p, l, fov, sx = 0.2, sy = 0, back = 1.42, up = 0.17) => {
    if (portrait) {
      const q = p.map((v, i) => l[i] + (v - l[i]) * back);
      raw(t, add(at, q), add(at, l), fov + 13, 0, up);
    } else raw(t, add(at, p), add(at, l), fov, sx, sy);
  };

  if (portrait) {
    raw(0, [0, 1.45, 11.6], [0, 1.15, 0], 50, 0, 0.2);
    raw(0.3, [0, 1.35, 9.6], [0, 1.15, 0], 50, 0, 0.12);
  } else {
    raw(0, [0, 1.35, 5.7], [0, 1.02, 0], 40, 0, 0.115);
    raw(0.3, [0, 1.25, 5.0], [0, 1.1, 0], 40, 0, 0.07);
  }
  raw(0.62, [0, 1.2, 1.2], [0, 1.25, -8], 56);
  raw(1.0, [0.5, 1.42, -13.5], [0, 1.3, -24], 52);
  raw(1.26, [0, 1.3, -26.2], [0, 1.3, -31], 66);
  for (let i = 0; i <= 8; i++) {
    const u = 0.02 + (i / 8) * 0.93, a = tunnelPoint(u), b = tunnelPoint(Math.min(1.06, u + 0.09));
    raw(1.32 + 0.5 * (i / 8), [a.x, a.y + 0.12, a.z], [b.x, b.y, b.z], 66 + 30 * Math.sin(Math.PI * Math.min(1, i / 7)));
  }

  view(2.0, AT.net, [-0.6, 2.7, 9.8], [0.95, 1.72, 0], 38, 0.2);
  view(2.6, AT.net, [2.6, 2.3, 9.4], [1.05, 1.72, 0], 38, 0.2);

  view(3.0, AT.array, [-2.6, 3.4, 9.2], [0, 1.75, 0], 38, 0.2);
  view(3.6, AT.array, [1.2, 2.7, 9.0], [0.1, 1.75, 0], 38, 0.2);

  view(3.98, AT.tickets, [-1.6, 1.5, 12.4], [0, 2.15, 0], 40, 0, 0.09, 1.95, 0.16);
  view(4.12, AT.tickets, [-0.8, 1.6, 12.0], [0, 2.15, 0], 40, 0, 0.09, 1.95, 0.16);
  view(4.32, AT.tickets, [-2.4, 2.3, 10.4], [0.5, 2.45, 0], 40, 0.2, 0, 1.7, 0.2);
  view(4.6, AT.tickets, [2.6, 2.3, 10.0], [0.5, 2.45, 0], 40, 0.2, 0, 1.7, 0.2);

  view(5.0, AT.servers, [-2.4, 4.8, 9.6], [-0.1, 1.95, 0], 38, 0.2);
  view(5.6, AT.servers, [0.4, 3.9, 8.3], [-0.05, 1.35, 0], 38, 0.2);

  view(6.0, AT.rack, [-2.6, 4.3, 6.2], [0, 3.9, 0], 38, 0.19, 0, 1.3);
  view(6.12, AT.rack, [-2.2, 4.2, 5.6], [0, 3.85, 0], 38, 0.19, 0, 1.3);
  view(6.24, AT.rack, [-1.2, 3.8, 5.4], [0, 3.35, 0], 38, 0.19, 0, 1.3);
  view(6.36, AT.rack, [0.4, 2.9, 5.6], [0, 2.45, 0], 38, 0.19, 0, 1.3);
  view(6.48, AT.rack, [1.8, 1.7, 5.8], [0, 1.2, 0], 38, 0.19, 0, 1.3);
  view(6.62, AT.rack, [2.4, 2.9, 9.4], [0, 2.3, 0], 38, 0.2, 0, 1.3);

  PLATFORMS.forEach((p, i) => {
    const at = add(AT.climb, p), t = 7.05 + i * 0.27;
    view(t, at, [-1.9 + i * 0.9, 2.7, 8.6], [0, 0.9, 0], 38, 0.2);
  });

  view(8.0, AT.apps, [0, 3.3, 10.6], [0, 1.0, 0], 38, 0.21, 0, 1.25, 0.2);
  view(8.6, AT.apps, [0, 3.5, 10.8], [0, 1.0, 0], 38, 0.21, 0, 1.25, 0.2);

  view(9.0, AT.rings, [-3.4, 1.0, 9], [1.4, 0.4, -6], 42, 0.17, 0, 1.1, 0.1);
  view(9.55, AT.rings, [0.2, 1.0, 1.5], [2, 0.3, -12], 42, 0.17, 0, 1.1, 0.1);

  view(9.8, AT.campus, [-8, 30, 60], [0, 2, -4], 40, 0.1, 0, 1.1, 0.1);
  view(10.0, AT.campus, [-14, 42, 68], [0, 1, -5], 40, 0.17, 0.02, 1.3, 0.16);
  view(10.6, AT.campus, [-20, 54, 86], [0, 1, -5], 40, 0.17, 0.02, 1.3, 0.16);
  return keys;
}
export const cameraKeys = (portrait) => pose(portrait);

/* The packet: [t, position, tube radius]. The cable is drawn through these same points. */
const p = (t, at, l, r = 0.026) => [t, ...add(at, l), r];
export const packetKeys = [
  p(-1, [0, 0, 0], [6.5, 0.05, 9]),
  p(-0.35, [0, 0, 0], [3.6, 0.05, 2.6]),
  p(-0.1, [0, 0, 0], [2.35, 0.1, 0.75]),
  p(0.06, [0, 0, 0], [1.35, 0.72, 0.52]),
  p(0.22, [0, 0, 0], [0.2, 1.02, 0.3]),
  p(0.4, [0, 0, 0], [-1.1, 1.05, -1.0]),
  p(0.62, [0, 0, 0], [0.5, 1.05, -7]),
  p(1.0, [0, 0, 0], [-0.3, 1.15, -21]),
  p(1.12, [0, 0, 0], [0, 1.22, -27]),
  ...Array.from({ length: 9 }, (_, i) => {
    const u = 0.02 + (i / 8) * 0.98, a = tunnelPoint(u);
    return [1.18 + 0.56 * (i / 8), a.x + 0.1, a.y - 0.42, a.z, 0.026];
  }),
  p(1.9, AT.net, [-4.4, 3.2, 7]),
  p(2.05, AT.net, [-1.5, 4.4, 1.8]),
  p(2.3, AT.net, [0.7, 3.75, -1.1]),
  p(2.55, AT.net, [2.4, 3.0, -3.2]),
  p(2.78, AT.net, [12, 1.5, -5]),
  p(2.95, AT.array, [-1.9, 0.6, 2.8]),
  p(3.1, AT.array, [-0.2, 0.35, 2.5]),
  p(3.35, AT.array, [1.4, 0.3, 2.1]),
  p(3.6, AT.array, [3.4, 0.4, 1.2]),
  p(3.8, AT.array, [21, 1.7, 0]),
  p(4.0, AT.tickets, [-7.4, 0.3, 3.6]),
  p(4.2, AT.tickets, [0, 0.16, 1.4]),
  p(4.6, AT.tickets, [7.6, 0.5, 1.2]),
  p(4.8, AT.tickets, [19, 1.8, 5]),
  p(5.0, AT.servers, [-4.4, 0.6, 3]),
  p(5.3, AT.servers, [-0.2, 0.3, 2.9]),
  p(5.6, AT.servers, [3.6, 0.9, 0.6]),
  p(5.8, AT.servers, [15, 1.8, -7]),
  p(5.96, AT.rack, [-1.2, 5.0, 0.6]),
  p(6.04, AT.rack, [0.4, 4.95, 0.9]),
  p(6.12, AT.rack, [1.06, 4.15, 1.35]),
  p(6.24, AT.rack, [1.12, 3.3, 1.35]),
  p(6.36, AT.rack, [1.06, 2.4, 1.35]),
  p(6.48, AT.rack, [1.12, 1.1, 1.35]),
  p(6.62, AT.rack, [1.6, 0.25, 1.9]),
  p(6.8, AT.rack, [13, 0.9, -1]),
  p(7.05, AT.climb, add(PLATFORMS[0], [1.1, 0.12, 1.3])),
  p(7.19, AT.climb, add(PLATFORMS[0], [4.6, 1.4, -2.4])),
  p(7.32, AT.climb, add(PLATFORMS[1], [0.6, 0.12, 1.4])),
  p(7.45, AT.climb, add(PLATFORMS[1], [-3.4, 1.8, -3.6])),
  p(7.59, AT.climb, add(PLATFORMS[2], [0.4, 0.12, 1.4])),
  p(7.78, AT.climb, add(PLATFORMS[2], [16, 4.8, -7])),
  p(8.0, AT.apps, [-3.9, 0.4, 2.2]),
  p(8.3, AT.apps, [0, 0.14, 4.0]),
  p(8.6, AT.apps, [4.4, 0.6, 2.4]),
  p(8.8, AT.apps, [15, 3, -20]),
  p(9.0, AT.rings, [-0.2, 0.0, 0], 0.03),
  p(9.3, AT.rings, [1.9, 0.2, -9], 0.04),
  p(9.55, AT.rings, [2.6, 0.2, -20], 0.07),
  p(9.75, AT.campus, [-4, 9, 40], 0.13),
  p(9.92, AT.campus, [-1, 0.8, 18], 0.16),
  p(10.05, AT.campus, [0, 0.6, 9], 0.16),
  p(10.12, AT.campus, [0, 0.8, 6.2], 0.16),
];

/* Light: [t, fog density, environment, key x y z, key power, rim x y z, rim power, mirror, tiles, packet light]. */
const L = (t, fog, env, at, key, kp, rim, rp, mirror = 1, tile = 1, spark = 6) => [t, fog, env, ...add(at, key), kp, ...add(at, rim), rp, mirror, tile, spark];
const O3 = [0, 0, 0];
export const lightKeys = [
  L(0, 0.042, 0.22, O3, [-2.2, 3.0, 7.4], 125, [1.2, 2.7, -2.6], 26, 1, 1, 2.6),
  L(0.3, 0.042, 0.22, O3, [-2.0, 3.0, 7.0], 115, [1.2, 2.7, -3], 26, 1, 1, 2.6),
  L(0.6, 0.042, 0.22, O3, [-0.6, 3.0, 1], 26, [1, 2.5, -9], 26, 1, 1, 8),
  L(1.0, 0.05, 0.22, O3, [-1, 2.6, -18], 20, [0.8, 2.4, -23], 20, 1, 1, 9),
  L(1.25, 0.05, 0.22, O3, [0, 2.4, -25], 12, [1, 2, -27], 14, 1, 1, 9),
  L(1.9, 0.034, 1.0, AT.net, [-1.5, 5.5, 6], 190, [4, 3.4, -4], 120),
  L(2.6, 0.034, 1.0, AT.net, [-1.5, 5.5, 6], 190, [4, 3.4, -4], 120),
  L(3.0, 0.034, 1.0, AT.array, [-2, 5.5, 6], 190, [4.4, 4.4, -4], 110),
  L(3.6, 0.034, 1.0, AT.array, [-1, 5.5, 6], 190, [4.4, 4.4, -4], 110),
  L(4.0, 0.03, 0.5, AT.tickets, [-2, 5.5, 8.5], 130, [7, 6, 4], 120),
  L(4.6, 0.03, 0.5, AT.tickets, [0, 5, 7], 130, [7, 6, 4], 110),
  L(5.0, 0.034, 1.15, AT.servers, [-2, 6.5, 5.5], 190, [4.6, 4.6, -4.5], 80),
  L(5.6, 0.034, 1.15, AT.servers, [-1, 6, 6], 190, [4.6, 4.6, -4.5], 80),
  L(6.0, 0.034, 0.45, AT.rack, [-2.4, 5.4, 5], 62, [3.4, 4.4, 2.4], 44, 1, 1, 2),
  L(6.6, 0.034, 0.6, AT.rack, [-2.4, 4, 5.6], 90, [3.4, 2, 3], 44, 1, 1, 3),
  L(7.05, 0.03, 1.0, add(AT.climb, PLATFORMS[0]), [-2, 4.4, 5], 150, [4, 3, -3], 80, 0.8, 0.6, 2),
  L(7.32, 0.03, 1.0, add(AT.climb, PLATFORMS[1]), [-2, 4.4, 5], 150, [4, 3, -3], 80, 0.4, 0, 2),
  L(7.59, 0.03, 1.0, add(AT.climb, PLATFORMS[2]), [-2, 4.4, 5], 130, [4, 3, -3], 80, 0, 0, 2),
  L(8.0, 0.03, 1.0, AT.apps, [-2.4, 5.4, 7.5], 190, [3.6, 5.5, -5], 90, 0, 0, 2),
  L(8.6, 0.03, 1.0, AT.apps, [-2.4, 5.4, 7.5], 190, [3.6, 5.5, -5], 90, 0, 0, 2),
  L(9.0, 0.013, 0.8, AT.rings, [-2, 5, 5], 160, [4, 3, -6], 150, 0, 0, 14),
  L(9.6, 0.008, 0.4, AT.campus, [-14, 26, 20], 1400, [22, 16, -14], 1500, 0.7, 0, 400),
  L(10.6, 0.0052, 0.35, AT.campus, [-14, 26, 20], 1700, [22, 16, -14], 1800, 0.7, 0, 400),
];
