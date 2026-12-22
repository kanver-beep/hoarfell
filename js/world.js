'use strict';
// The ground, the light and everything that does not move.

// ---------------------------------------------------------------- terrain
// The path is a hand-placed spline. Every actor, shadow, shockwave and footprint reads its height and slope from here.
const T = (() => {
  const pts = [
    [-1500, -1500], [-1150, -900], [-900, -470], [-660, -170], [-420, -46], [-200, -4], [0, 0], [260, 8], [520, 2], [800, 40], [1100, 180], [1450, 398], [1800, 600], [2060, 690], [2260, 676],
    [2440, 760], [2720, 846], [3000, 826], [3300, 752], [3600, 688], [3860, 684], [4120, 770], [4400, 900], [4700, 978], [4950, 988], [5200, 928],
    [5450, 820], [5700, 752], [5960, 752], [6200, 826], [6500, 1010], [6900, 1300], [7300, 1590], [7560, 1740], [7760, 1800], [7940, 1782], [8240, 1856], [8460, 1884],
    [8750, 1850], [9050, 1776], [9300, 1752], [9560, 1672], [9800, 1560], [10060, 1488], [10300, 1460], [10600, 1462], [10860, 1510], [11120, 1610],
    [11400, 1684], [11650, 1662], [11900, 1556], [12200, 1404], [12500, 1296], [12760, 1272], [13000, 1330], [13260, 1364], [13500, 1290], [13800, 1112], [14100, 934], [14400, 796],
    [14640, 728], [14850, 746], [15120, 836], [15400, 902], [15700, 904], [16000, 838], [16250, 742], [16480, 664], [16720, 630], [16980, 628], [17240, 560], [17520, 330], [17860, -160], [18300, -900]
  ];
  const X0 = -1500, X1 = 18300, ST = 4, N = (X1 - X0) / ST + 1;
  const chasm = { a: 7960, b: 8210 };
  const base = new Float32Array(N), hh = new Float32Array(N), sl = new Float32Array(N), cut = new Float32Array(N), tr = new Float32Array(N);
  const m = pts.map((p, i) => {
    if (!i || i === pts.length - 1) return 0;
    const a = pts[i - 1], b = pts[i + 1], d0 = (p[1] - a[1]) / (p[0] - a[0]), d1 = (b[1] - p[1]) / (b[0] - p[0]), w0 = p[0] - a[0], w1 = b[0] - p[0];
    return (d0 * w1 + d1 * w0) / (w0 + w1);
  });
  m[0] = (pts[1][1] - pts[0][1]) / (pts[1][0] - pts[0][0]); m[pts.length - 1] = (pts.at(-1)[1] - pts.at(-2)[1]) / (pts.at(-1)[0] - pts.at(-2)[0]);
  for (let i = 0, k = 0; i < N; i++) {
    const x = X0 + i * ST; while (k < pts.length - 2 && x > pts[k + 1][0]) k++;
    const [xa, ya] = pts[k], [xb, yb] = pts[k + 1], w = xb - xa, t = (x - xa) / w, t2 = t * t, t3 = t2 * t;
    base[i] = (2 * t3 - 3 * t2 + 1) * ya + (t3 - 2 * t2 + t) * w * m[k] + (-2 * t3 + 3 * t2) * yb + (t3 - t2) * w * m[k + 1] + noise1(x / 170) * 5 + noise1(x / 61 + 40) * 1.3;
    const e = Math.min(x - chasm.a, chasm.b - x); cut[i] = e > 0 ? 1000 * Math.min(1, e / 34) ** .7 : 0;
    hh[i] = base[i] + cut[i];
  }
  let sum = 0; const pre = [0]; for (let i = 0; i < N; i++) pre.push(sum += base[i]);
  for (let i = 0; i < N; i++) {
    sl[i] = (base[Math.min(N - 1, i + 2)] - base[Math.max(0, i - 2)]) / ((Math.min(N - 1, i + 2) - Math.max(0, i - 2)) * ST);
    const a = Math.max(0, i - 340), b = Math.min(N, i + 341); tr[i] = (pre[b] - pre[a]) / (b - a);
  }
  const at = arr => x => { const f = clamp((x - X0) / ST, 0, N - 1.001), i = f | 0; return lerp(arr[i], arr[i + 1], f - i); };
  const h = at(hh), slope = at(sl), flat = at(base), trend = at(tr), gap = at(cut);
  // A second snow ridge behind the path gives the trail its depth.
  const back = x => { const n = noise1(x / 360 + 9.1) * .5 + .5; return flat(x) + 22 - 118 * n * n - 14 * noise1(x / 120 + 3) + gap(x) + (x > chasm.a - 130 && x < chasm.b + 130 ? 260 * smooth(130, 0, Math.max(chasm.a - x, x - chasm.b)) : 0); };
  const strip = (f, step, lift, depth) => {
    const o = [], n = Math.floor((X1 - X0) / step);
    for (let i = 0; i <= n; i++) { const x = X0 + i * step, y = f(x) - lift, s = slope(x); o.push(x, y, 0, s, x, y + depth, depth, s); }
    return new Float32Array(o);
  };
  return { X0, X1, h, slope, flat, trend, back, chasm, strip, inGap: x => x > chasm.a - 4 && x < chasm.b + 4 };
})();

// ---------------------------------------------------------------- light through the journey
const Pal = (() => {
  const c = h => hex(h).slice(0, 3);
  const mk = o => ({ ...o, ...Object.fromEntries(['top', 'mid', 'low', 'hor', 'hazeSun', 'sunC', 'moonC', 'lit', 'snow', 'deep', 'key'].map(k => [k, c(o[k])])) });
  const dusk = mk({ top: '#2b2a5e', mid: '#76488a', low: '#d8747f', hor: '#eaa196', hazeSun: '#ffc79c', sunC: '#ffe2a6', moonC: '#ffe9dc', lit: '#f0c6c6', snow: '#b08cba', deep: '#453a72', key: '#ffc58c',
    amb: [.74, .60, .74], keyD: [.62, -.78], sun: [.655, .505, .062, 1], moon: [.80, .83, .02, .0], stars: .4, aur: 0, cloud: .5, glow: .8, hz: .40, rayI: .24, ray: [.655, .505] });
  const teal = mk({ top: '#0e2a44', mid: '#1d566c', low: '#46939a', hor: '#9bd0c6', hazeSun: '#d9f5e6', sunC: '#e4fff3', moonC: '#e9fff6', lit: '#c6e4e4', snow: '#76a9b4', deep: '#1c4460', key: '#d4fff0',
    amb: [.50, .68, .74], keyD: [.35, -.93], sun: [.60, .70, .058, .62], moon: [.80, .83, .02, .0], stars: .12, aur: 0, cloud: .4, glow: .6, hz: .40, rayI: .22, ray: [.60, .70] });
  const twi = mk({ top: '#171f4e', mid: '#3d428c', low: '#9a72b0', hor: '#d3a2bb', hazeSun: '#f3c9c4', sunC: '#ffe6d8', moonC: '#ffe9dc', lit: '#dcc8dc', snow: '#8f86bc', deep: '#332f68', key: '#f7cdd2',
    amb: [.62, .58, .76], keyD: [.5, -.86], sun: [.63, .56, .060, .8], moon: [.80, .83, .02, .0], stars: .5, aur: 0, cloud: .5, glow: .7, hz: .40, rayI: .22, ray: [.63, .56] });
  const night = mk({ top: '#090d2b', mid: '#1a2358', low: '#43458a', hor: '#7a78ba', hazeSun: '#a9aee6', sunC: '#a9b4ff', moonC: '#eef1ff', lit: '#c4cff8', snow: '#6675b6', deep: '#1d2358', key: '#d5deff',
    amb: [.46, .50, .78], keyD: [-.5, -.86], sun: [.33, .78, .04, .0], moon: [.33, .79, .05, 1], stars: 1, aur: .62, cloud: .25, glow: .55, hz: .40, rayI: .15, ray: [.33, .79] });
  const dawn = mk({ top: '#3f5ca6', mid: '#a688c4', low: '#ffae9a', hor: '#ffdcb4', hazeSun: '#fff0c4', sunC: '#fff0bc', moonC: '#ffffff', lit: '#fbe3da', snow: '#d6b3ca', deep: '#7a68a6', key: '#ffdda6',
    amb: [.92, .80, .84], keyD: [.6, -.8], sun: [.63, .505, .066, .9], moon: [.33, .79, .05, 0], stars: 0, aur: 0, cloud: .65, glow: .8, hz: .40, rayI: .22, ray: [.63, .50] });
  const storm = mk({ top: '#0a1030', mid: '#1f2a58', low: '#4d5a92', hor: '#8f9ac8', hazeSun: '#b4c0ea', sunC: '#a9b4ff', moonC: '#eef1ff', lit: '#ccd6f6', snow: '#7583bc', deep: '#232a5e', key: '#dfe6ff',
    amb: [.46, .50, .74], keyD: [-.5, -.86], sun: [.33, .78, .04, 0], moon: [.33, .79, .05, .5], stars: .15, aur: .25, cloud: .8, glow: .7, hz: .40, rayI: .10, ray: [.33, .79] });
  const mix = (a, b, t) => {
    if (t <= 0) return a; if (t >= 1) return b; const o = {};
    for (const k in a) o[k] = typeof a[k] === 'number' ? lerp(a[k], b[k], t) : a[k].map((v, i) => lerp(v, b[k][i], t));
    return o;
  };
  const stops = [[3500, dusk], [5700, twi], [7900, teal], [9900, teal], [12000, night]];
  const along = x => {
    if (x <= stops[0][0]) return dusk;
    for (let i = 1; i < stops.length; i++) if (x < stops[i][0]) return mix(stops[i - 1][1], stops[i][1], smooth(stops[i - 1][0], stops[i][0], x));
    return night;
  };
  return { at: (x, stormy, day) => mix(mix(along(x), storm, stormy), dawn, day) };
})();

// ---------------------------------------------------------------- scenery
const C = {
  rock: hex('#4b5270'), rockD: hex('#343a56'), snow: hex('#f2f5ff'), snowD: hex('#aab4d8'), pine: hex('#27354a'), pineD: hex('#1a2438'), trunk: hex('#2c2436'), wood: hex('#4a3444'), woodD: hex('#33253a'),
  stone: hex('#5d6282'), stoneD: hex('#40455f'), win: hex('#ffc670', 1), flags: ['#e8604c', '#f3dcb8', '#4f9c9a', '#e2a84a', '#6f78b8'].map(h => hex(h, .12)), rope: hex('#2a2338'), grass: hex('#6b5a66'), grassD: hex('#443a52')
};

const Sc = (() => {
  // ---- things
  function pine(g, r, x, y, h, lit = 1, wind = 1, c = C.pine) {
    const tiers = h > 150 ? 7 : h > 80 ? 6 : 5, w = h * r(.2, .27), ln = r(-.02, .02) * h;
    g.sway(y, h, h * .022 * wind);
    g.quad(x - h * .018, y + 14, x + h * .018, y + 14, x + h * .012, y - h * .2, x - h * .012, y - h * .2, C.trunk);
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers, cx = x + ln * t, yb = y - h * (.10 + .80 * t), yt = Math.max(y - h, yb - h * lerp(.34, .20, t)), k = (1 - t * .86);
      const hl = w * k * r(.86, 1.12), hr = w * k * r(.86, 1.12), dl = h * r(.0, .035), dr = h * r(.0, .035);
      const a = mixc(shade(c, .78), shade(c, 1.12), t);
      g.tri(cx, yt, cx - hl, yb + dl, cx, yb - h * .012, shade(a, lit > 0 ? .80 : 1.12)); g.tri(cx, yt, cx, yb - h * .012, cx + hr, yb + dr, shade(a, lit > 0 ? 1.12 : .80));
      g.tri(cx - hl * .52, yb - h * .03, cx - hl * .30, yb + h * .032, cx, yb - h * .03, shade(a, .84)); g.tri(cx + hr * .52, yb - h * .03, cx + hr * .28, yb + h * .032, cx, yb - h * .03, a);
      // snow lies on the upper edge of each tier
      const sL = mixc(C.snowD, C.snow, lit > 0 ? .1 : .9), sR = mixc(C.snowD, C.snow, lit > 0 ? .9 : .1), th = h * .030;
      g.quad(cx, yt - 1, cx - hl, yb + dl, cx - hl * .62, yb + dl - th * 1.1, cx - hl * .1, yt + th * 1.5, sL); g.quad(cx, yt - 1, cx + hr, yb + dr, cx + hr * .60, yb + dr - th * 1.2, cx + hr * .12, yt + th * 1.7, sR);
    }
    g.sway(0, 1, 0);
  }
  function bare(g, r, x, y, h, c = C.trunk) {
    g.sway(y, h, h * .02);
    const br = (x0, y0, a, l, w, d) => {
      const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; g.limb(x0, y0, x1, y1, w, w * .62, c);
      if (w > .8) g.line(x0, y0 - w * .8, x1, y1 - w * .5, w * .32, C.snowD);
      if (d) { const n = r() > .4 ? 3 : 2; for (let i = 0; i < n; i++) { const t = r(.45, 1); br(lerp(x0, x1, t), lerp(y0, y1, t), a + r(.35, .85) * (i % 2 ? 1 : -1), l * r(.5, .74), w * .58, d - 1); } }
    };
    br(x, y + 6, -Math.PI / 2 + r(-.16, .16), h * .42, h * .026, 4); g.sway(0, 1, 0);
  }
  function rock(g, r, x, y, w, h, c = C.rock) {
    const n = 6, p = [];
    for (let i = 0; i <= n; i++) { const a = Math.PI * (1 + i / n); p.push([x + Math.cos(a) * w * r(.82, 1.08), y + Math.sin(a) * h * r(.75, 1.1)]); }
    const mx = x + r(-.2, .2) * w, my = y - h * .35;
    for (let i = 0; i < n; i++) g.tri(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], mx, my, shade(c, .72 + i / n * .5));
    g.quad(p[0][0], p[0][1], mx, my, p[n][0], p[n][1], x, y + h * .5, shade(c, .62), shade(c, .8), shade(c, .8), shade(c, .5));
    for (let i = 1; i < n - 1; i++) g.quad(p[i][0], p[i][1] - 1, p[i + 1][0], p[i + 1][1] - 1, lerp(p[i + 1][0], mx, .24), lerp(p[i + 1][1], my, .3), lerp(p[i][0], mx, .30), lerp(p[i][1], my, .34), i < 3 ? C.snowD : C.snow);
  }
  function tuft(g, r, x, y, h) {
    const n = 4 + r(4) | 0;
    for (let i = 0; i < n; i++) {
      const a = r(-.55, .55), l = h * r(.6, 1.1), bx = x + r(-4, 4), mx = bx + Math.sin(a) * l * .5, my = y - l * .6, tx = bx + Math.sin(a * 1.7) * l, ty = y - l * .96, c = r() > .5 ? C.grass : C.grassD;
      g.v(bx - .8, y + 3, c, 0); g.v(bx + .8, y + 3, c, 0); g.v(mx, my, c, .8); g.v(mx - .5, my, c, .8); g.v(mx + .5, my, c, .8); g.v(tx, ty, c, 2.4);
    }
  }
  function rope(g, x0, y0, x1, y1, sag, n, flags = true) {
    const at = t => [lerp(x0, x1, t), lerp(y0, y1, t) + sag * 4 * t * (1 - t)];
    for (let i = 0; i < 24; i++) { const a = at(i / 24), b = at((i + 1) / 24); g.line(a[0], a[1], b[0], b[1], .9, C.rope); }
    if (flags) for (let i = 0; i < n; i++) {
      const [x, y] = at((i + .5) / n), c = C.flags[i % 5], w = 5.2, h = 14, d = shade(c, .72);
      g.v(x - w, y, c, 0); g.v(x + w, y, c, 0); g.v(x + w, y + h, d, 3.2); g.v(x - w, y, c, 0); g.v(x + w, y + h, d, 3.2); g.v(x - w, y + h * .92, d, 3.2);
    }
  }
  function arches(g, x, y, n, w, h, skip = [], c = C.stone, cd = C.stoneD) {
    const pw = w * .17, rad = (w - pw) / 2, dk = w * .16;
    for (let i = 0; i <= n; i++) {
      const cx = x + i * w;
      if (!(skip.includes(i) && skip.includes(i - 1))) {
        g.quad(cx - pw / 2, y, cx + pw / 2, y, cx + pw * .62, y + h, cx - pw * .62, y + h, c, c, cd, cd); g.quad(cx + pw * .14, y, cx + pw / 2, y, cx + pw * .62, y + h, cx + pw * .2, y + h, shade(c, 1.2), shade(c, 1.2), cd, cd);
        g.rect(cx - pw * .72, y + dk + rad * .92, pw * 1.44, w * .045, shade(c, 1.1)); g.rect(cx - pw * .66, y - 5, pw * 1.32, 5, C.snow);
      }
      if (i < n && !skip.includes(i)) {
        const m = cx + w / 2, cy = y + dk + rad;
        for (let k = 0; k < 12; k++) {
          const a = Math.PI * (1 + k / 12), b = Math.PI * (1 + (k + 1) / 12), ax = m + Math.cos(a) * rad, bx = m + Math.cos(b) * rad;
          g.quad(ax, y, bx, y, bx, cy + Math.sin(b) * rad, ax, cy + Math.sin(a) * rad, c, c, shade(c, .84), shade(c, .84));
        }
        g.rect(cx, y - 4, w, 5, C.snow); g.rect(cx, y + dk * .5, w, 2, cd);
      } else if (i < n) { // a broken stub on each side
        g.tri(cx + pw / 2, y, cx + w * .34, y + 2, cx + pw / 2, y + dk * 1.9, shade(c, .92)); g.tri(cx + w - pw / 2, y, cx + w * .74, y + 4, cx + w - pw / 2, y + dk * 1.5, shade(c, .92));
      }
    }
  }
  function spire(g, x, y, w, h, c = C.stone, lit = true) {
    const d = shade(c, .74);
    g.quad(x - w / 2, y - h * .62, x + w / 2, y - h * .62, x + w * .56, y + 30, x - w * .56, y + 30, d); g.quad(x + w * .06, y - h * .62, x + w / 2, y - h * .62, x + w * .56, y + 30, x + w * .08, y + 30, c);
    g.rect(x - w * .62, y - h * .64, w * 1.24, h * .035, c); g.tri(x - w * .56, y - h * .64, x + w * .56, y - h * .64, x, y - h, d); g.tri(x + w * .04, y - h * .64, x + w * .56, y - h * .64, x, y - h, c);
    g.line(x, y - h * .98, x, y - h * 1.08, .8, d); g.quad(x - w * .3, y - h * .75, x, y - h, x + w * .06, y - h * .9, x - w * .1, y - h * .74, C.snowD);
    if (lit) for (const k of [.52, .40]) { g.rect(x - w * .1, y - h * k, w * .2, h * .06, C.win); g.disc(x, y - h * k, w * .1, C.win); }
  }
  function cabin(g, x, y, s) {
    g.at(x, y, s); const w = 62, h = 34;
    g.quad(-w / 2, -h, w / 2, -h, w / 2, 30, -w / 2, 30, C.wood, C.wood, C.woodD, C.woodD);
    for (let i = 1; i < 6; i++) g.rect(-w / 2, -h + i * 7, w, 1.1, C.woodD);
    g.tri(-w / 2 - 4, -h, w / 2 + 4, -h, 0, -h - 34, C.woodD); g.rect(-16, -20, 13, 26, C.woodD); g.rect(8, -22, 13, 12, C.win); g.rect(14, -22, 1.4, 12, C.woodD); g.rect(8, -16.6, 13, 1.4, C.woodD); g.disc(0, -h - 9, 4, C.win);
    g.quad(-w / 2 - 12, -h + 6, 0, -h - 40, 0, -h - 29, -w / 2 - 9, -h + 10, C.snowD); g.quad(0, -h - 40, w / 2 + 12, -h + 6, w / 2 + 9, -h + 10, 0, -h - 29, C.snow); g.rect(15, -h - 38, 8, 20, C.stoneD); g.rect(13.5, -h - 41, 11, 4, C.snow);
    g.at();
  }
  function pole(g, x, y, h) { g.limb(x, y + 10, x + 1, y - h, 2.2, 1.6, C.woodD); g.disc(x + 1, y - h - 1, 3, C.snow, 2); }
  // Unlit lantern shrine; the flame is drawn live.
  function shrine(g, x, y, s) {
    g.at(x, y, s);
    g.quad(-17, 8, 17, 8, 13, -8, -13, -8, C.stoneD); g.rect(-14, -11, 28, 4, C.snow); g.quad(-7, -10, 7, -10, 5, -52, -5, -52, C.stoneD); g.quad(1, -10, 7, -10, 5, -52, 1, -52, C.stone);
    g.quad(-13, -52, 13, -52, 10, -57, -10, -57, C.stone); g.rect(-9, -78, 2.4, 21, C.stoneD); g.rect(6.6, -78, 2.4, 21, C.stoneD); g.quad(-15, -78, 15, -78, 5, -91, -5, -91, C.stoneD); g.quad(1, -78, 15, -78, 5, -91, 0, -91, C.stone);
    g.quad(-16, -78, -4, -93, 4, -93, 9, -86, C.snow); g.disc(0, -95, 2.6, C.stone); g.at();
  }
  function peak(g, r, x, top, w, base, o) {
    const n = 10, L = []; w *= 1.34; let lx = x, rx = x, mx = x;
    for (let i = 0; i <= n; i++) {
      const y = top + (base - top) * (i / n) ** 1.08; L.push([lx, mx, rx, y]);
      const steep = lerp(.55, 1.2, i / n); lx -= w / n * r(.15, 1.75) * steep; rx += w / n * r(.15, 1.75) * steep; mx = clamp(mx + w * r(-.13, .17) * .7, lx + 4, rx - 4);
    }
    for (let i = 0; i < n; i++) {
      const [l, m, q, y] = L[i], [l2, m2, q2, y2] = L[i + 1], s = clamp(1.35 - i / n * 1.9), a = mixc(o.rock, C.snow, s * .9), b = mixc(shade(o.rock, .72), C.snowD, s * .75);
      g.quad(l, y, m, y, m2, y2, l2, y2, b); g.quad(m, y, q, y, q2, y2, m2, y2, a);
      if (i > 0 && i < n - 1) { // broken facets
        const t = r(.3, .8); g.tri(m, y, lerp(m, l, t), y, lerp(m2, l2, r(.2, .7)), y2, mixc(b, a, r(.15, .45)));
        const u = r(.3, .8); g.tri(m, y, lerp(m, q, u), y, lerp(m2, q2, r(.1, .6)), y2, mixc(a, b, r(.2, .55)));
        if (r() > .35) { const e = lerp(m, l, r(.3, .9)); g.tri(e, y, e + w * .03, y, e - w * r(.02, .06), y2, mixc(b, C.snow, .5)); }
      }
    }
  }

  const span = p => [T.X0 * p - 1500, T.X1 * p + 1500];
  const hill = (g, x0, x1, f, c, c2, st = 14) => { for (let x = x0; x < x1; x += st) { const a = f(x), b = f(x + st); g.quad(x, a, x + st, b, x + st, b + 90, x, a + 90, c, c, c2, c2); g.quad(x, a + 90, x + st, b + 90, x + st, 1500, x, 1500, c2); } };
  const layers = [], beacons = [];
  function build() {
    const add = (p, seed, fog, wind, fn) => { const g = new Geo(20000), r = rng(seed), [a, b] = span(p); fn(g, r, a, b, p); layers.push({ m: R.bake(g), p, fog, wind }); };
    const range = (rows) => (g, r, a, b) => { for (const q of rows) for (let x = a + r(q.gap[0]); x < b; x += r(q.gap[0], q.gap[1])) { const s = r(); peak(g, r, x, lerp(q.top[0], q.top[1], s), lerp(q.w[0], q.w[1], s * .7 + r(.3)), 300, { rock: C.rock }); } };
    add(.03, 11, [.68, -60, 130, 1], 0, range([{ gap: [210, 420], top: [-150, -292], w: [230, 420] }, { gap: [180, 360], top: [-90, -200], w: [190, 330] }]));
    add(.065, 23, [.56, -40, 120, 1], 0, range([{ gap: [230, 520], top: [-90, -215], w: [180, 330] }, { gap: [180, 330], top: [-40, -110], w: [170, 260] }]));
    // cliffs with towers
    add(.12, 37, [.46, -20, 130, 1], 0, (g, r, a, b) => {
      for (let x = a; x < b; x += r(230, 470)) {
        const t = r(-125, -45), w = r(150, 260); peak(g, r, x, t, w, 280, { rock: C.rock });
        if (r() > .52) { const k = r(.55, .95), bx = x + r(-8, 8); spire(g, bx, t + 26, 13 * k, 74 * k); if (r() > .4) spire(g, bx + 15 * k, t + 34, 9 * k, 46 * k); spire(g, bx - 13 * k, t + 38, 8 * k, 38 * k, C.stone, false); }
        if (r() > .4) beacons.push({ l: 2, x, y: t - 3 });
      }
    });
    add(.2, 41, [.40, -10, 150, 1], .5, (g, r, a, b) => {
      const f = x => 34 + 52 * noise1(x / 260 + 4) + 16 * noise1(x / 74);
      for (let x = a + 260; x < b; x += r(900, 1500)) { const n = 6 + r(4) | 0, w = r(52, 66), y = f(x + n * w / 2) - r(96, 128); arches(g, x, y, n, w, 260, [2 + r(n - 3) | 0]); if (r() > .3) arches(g, x + w, y - w * .92, n - 3, w * .8, w * .92, []); }
      hill(g, a, b, f, C.snowD, mixc(C.snowD, C.rock, .6)); for (let x = a; x < b; x += r(9, 46)) if (noise1(x / 190 + 2) > -.25) pine(g, r, x, f(x) + 5, r(20, 46), 1, .6);
    });
    add(.34, 53, [.27, 20, 230, 1], .7, (g, r, a, b) => {
      const f = x => 78 + 62 * noise1(x / 330 + 8) + 18 * noise1(x / 90);
      hill(g, a, b, f, mixc(C.snow, C.snowD, .6), C.rock); for (let x = a; x < b; x += r(12, 60)) if (noise1(x / 240 + 6) > -.3) pine(g, r, x, f(x) + 6, r(42, 96), 1, .8);
      for (let x = a + 500; x < b; x += r(1100, 2000)) cabin(g, x, f(x) + 2, r(.55, .7));
    });
    add(.58, 67, [.15, 60, 330, .95], 1, (g, r, a, b) => {
      const f = x => 150 + 74 * noise1(x / 420 + 1) + 20 * noise1(x / 120);
      hill(g, a, b, f, C.snowD, C.rockD); for (let x = a; x < b; x += r(26, 120)) if (noise1(x / 300 + 1.5) > -.2) r() > .12 ? pine(g, r, x, f(x) + 8, r(90, 215)) : bare(g, r, x, f(x), r(80, 150));
    });
  }

  // ---- things on the path itself (parallax 1)
  const casters = [], tufts = [];
  let far, near, front, path, ridge;
  const FIRE = 300, LANT = [5830, 10440, 16800];
  const open = x => (x > 60 && x < 560) || (x > 14760 && x < 16420);
  function props() {
    const r = rng(907), gf = new Geo(60000), gn = new Geo(60000), gq = new Geo(30000);
    const bare0 = x => T.inGap(x - 70) || T.inGap(x + 70) || T.inGap(x);
    for (let x = T.X0 + 200; x < T.X1 - 200; x += r(24, 110)) { if (bare0(x) || T.back(x) > T.flat(x) + 6) continue; if (noise1(x / 420) > -.35) pine(gf, r, x, T.back(x) + 10, r(96, 236)); else if (r() > .6) bare(gf, r, x, T.back(x) + 4, r(90, 150)); }
    for (let x = T.X0 + 260; x < T.X1 - 300; x += r(70, 270)) {
      if (bare0(x) || LANT.some(l => Math.abs(l - x) < 120) || Math.abs(x - FIRE - 40) < 110 || Math.abs(x - 10230) < 90) continue;
      const y = T.h(x), d = noise1(x / 500 + 5); if (open(x) && r() > .45) continue;
      if (d > .06) { const n = r() > .6 ? 2 : 1; for (let i = 0; i < n; i++) { const h = r(130, 300), px = x + i * r(26, 48); pine(gn, r, px, T.h(px) + 4, h); casters.push({ x: px, w: h * .16, h }); } }
      else if (r() > .5) { const h = r(120, 190); bare(gn, r, x, y, h); casters.push({ x, w: 5, h }); } else { const w = r(20, 46); rock(gn, r, x, y + 5, w, w * r(.6, 1)); casters.push({ x, w: w * .8, h: w }); }
    }
    for (let x = T.X0 + 200; x < T.X1 - 200; x += r(16, 90)) if (!bare0(x)) tuft(gq, r, x, T.h(x) + r(4, 16), r(9, 21));
    for (let x = T.X0 + 200; x < T.X1 - 200; x += r(60, 240)) { // the slope below the path
      if (bare0(x)) continue; const o = r(120, 420), y = T.h(x) + o, k = r();
      if (k > .66) { const ph = Math.min(o - 60, r(60, 190)); gq.tri(x - ph * .03, y + 4, x + ph * .05, y + 6, x - ph * .75, y + ph * .42, hex('#2a2348', 0, .5), hex('#2a2348', 0, .5), hex('#2a2348', 0, 0)); pine(gq, r, x, y, ph, 1, 1, C.pineD); } else if (k > .4) rock(gq, r, x, y, r(14, 40), r(12, 30), C.rockD); else tuft(gq, r, x, y, r(14, 26));
    }
    // landmarks
    const Y = T.h;
    gn.quad(120, Y(120) + 8, 172, Y(120) - 46, 180, Y(120) - 46, 232, Y(232) + 8, C.woodD); gn.quad(176, Y(120) - 46, 180, Y(120) - 46, 232, Y(232) + 8, 184, Y(200) + 8, C.wood); gn.tri(172, Y(120) - 48, 180, Y(120) - 48, 214, Y(120) - 8, C.snow); gn.tri(172, Y(120) - 48, 180, Y(120) - 48, 142, Y(120) - 14, C.snowD);
    gn.tri(163, Y(120) + 6, 176, Y(120) - 28, 190, Y(120) + 6, hex('#1a1426'));
    const post = (x, t = 1) => { gn.limb(x, Y(x) + 8, x + 2, Y(x) - 52, 2.6, 2, C.woodD); gn.quad(x - 18, Y(x) - 50, x + 20, Y(x) - 50, x + 28, Y(x) - 43, x + 20, Y(x) - 36, C.wood); gn.rect(x - 18, Y(x) - 53, 38, 3.4, C.snow); };
    post(930); post(6090); post(14560);
    arches(gn, 8640, Y(8900) - 300, 6, 150, 520, [2, 5]); arches(gf, 11960, Y(12300) - 250, 5, 130, 460, [3]);
    cabin(gn, 10230, Y(10230) + 2, 1.55); casters.push({ x: 10230, w: 46, h: 110 });
    for (const [a, h] of [[12560, 92], [12640, 126], [12730, 108], [12810, 70]]) { gn.quad(a - 11, Y(a) + 10, a - 8, Y(a) - h, a + 9, Y(a) - h - 9, a + 13, Y(a) + 10, C.stoneD, C.stone, C.stone, C.stoneD); gn.quad(a - 9, Y(a) - h - 1, a + 10, Y(a) - h - 11, a + 10, Y(a) - h - 5, a - 9, Y(a) - h + 5, C.snow); gn.line(a, Y(a) - h * .7, a + 2, Y(a) - h * .35, 1.1, hex('#8fe4ff', .8)); casters.push({ x: a, w: 10, h }); }
    // gate of the pass
    const gx = 14640, gy = Y(gx); for (const s of [-1, 1]) { gn.quad(gx + s * 74 - 15, gy + 30, gx + s * 74 - 12, gy - 180, gx + s * 74 + 12, gy - 180, gx + s * 74 + 15, gy + 30, C.stoneD, C.stone, C.stone, C.stoneD); gn.rect(gx + s * 74 - 18, gy - 190, 36, 11, C.stone); }
    gn.quad(gx - 108, gy - 206, gx + 108, gy - 206, gx + 98, gy - 190, gx - 98, gy - 190, C.stone); gn.quad(gx - 112, gy - 212, gx + 112, gy - 212, gx + 108, gy - 205, gx - 108, gy - 205, C.snow); gn.rect(gx - 62, gy - 168, 124, 8, C.stoneD);
    for (const x of LANT) shrine(gn, x, Y(x) + 2, x === LANT[2] ? 1.9 : 1.25);
    const line = (a, b, h, sag, n) => { pole(gn, a, Y(a), h); pole(gn, b, Y(b), h); rope(gn, a, Y(a) - h + 4, b, Y(b) - h + 4, sag, n); };
    line(5640, 5790, 118, 16, 8); line(5870, 6050, 118, 18, 9); line(7905, 8290, 150, 46, 20); line(10470, 10700, 124, 22, 12); line(16560, 16745, 150, 20, 9); line(16855, 17040, 150, 20, 9); line(420, 640, 112, 22, 11);
    far = R.bake(gf); near = R.bake(gn); front = R.bake(gq);
    path = R.bakeStrip(T.strip(T.h, 4, 7, 1500)); ridge = R.bakeStrip(T.strip(T.back, 12, 0, 1500));
  }
  return {
    init() { build(); props(); }, layers, beacons, casters, FIRE, LANT, rock, get far() { return far; }, get near() { return near; }, get front() { return front; }, get path() { return path; }, get ridge() { return ridge; }
  };
})();
