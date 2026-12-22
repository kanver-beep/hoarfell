'use strict';
// Small maths and colour helpers shared by every file.
const TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, v) => clamp((v - a) / (b - a));
const smooth = (a, b, v) => { const t = inv(a, b, v); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const sign = v => v < 0 ? -1 : 1;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

// Seeded generator: the mountains must look the same on every run.
function rng(seed) {
  let s = seed >>> 0;
  return (a, b) => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    const v = ((t ^ t >>> 14) >>> 0) / 4294967296;
    return a === undefined ? v : b === undefined ? v * a : a + v * (b - a);
  };
}
const hash1 = n => { n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); };
const noise1 = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash1(i), hash1(i + 1), u) * 2 - 1; };

// Colour = [r, g, b, alpha, light]. light: 0 lit by the scene, 1 glows by itself, 2 additive.
const hex = (h, e = 0, a = 1) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255, a, e];
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3] ?? 1, b[3] ?? 1, t), a[4] || 0];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k, c[3] ?? 1, c[4] || 0];
const fade = (c, a, e = c[4] || 0) => [c[0], c[1], c[2], a, e];

const EASE = {
  lin: t => t,
  io: t => t * t * (3 - 2 * t),
  out: t => 1 - (1 - t) ** 3,
  in: t => t * t * t,
  snap: t => t < .5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
