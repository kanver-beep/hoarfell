'use strict';
// Procedural bodies: keyed poses, two-bone IK so both feet always sit on the slope, and cloth.

const PF = ['hx', 'hy', 'tl', 'hd', 'ax', 'ay', 'wa', 'bx', 'by', 'f1', 'l1', 'f2', 'l2'];
// hx,hy hip offset · tl torso lean · hd head · ax,ay weapon hand (from shoulder) · wa weapon angle · bx,by off hand · f1,l1 / f2,l2 foot position and lift
const STANCE = { hx: 0, hy: .8, tl: .12, hd: 0, ax: 10, ay: 10, wa: -.62, bx: 5, by: 12, f1: 10, l1: 0, f2: -9, l2: 0 };
const REST = { hx: 0, hy: 0, tl: .02, hd: 0, ax: 1, ay: 21, wa: 2.45, bx: 3, by: 21, f1: 5, l1: 0, f2: -5, l2: 0 };

function keyPose(out, from, keys, t) {
  let pt = 0, pp = from;
  for (const k of keys) {
    if (t <= k[0]) { const e = EASE[k[2] || 'io'](clamp((t - pt) / (k[0] - pt || 1e-3))); for (const q of PF) out[q] = lerp(pp[q] ?? STANCE[q], k[1][q] ?? STANCE[q], e); return; }
    pt = k[0]; pp = k[1];
  }
  for (const q of PF) out[q] = pp[q] ?? STANCE[q];
}
const nearAngle = (a, ref) => a + Math.round((ref - a) / TAU) * TAU;

function ik(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-3; const m = (l1 + l2) * .998;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; bx = ax + dx; by = ay + dy; }
  const a = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * bend, ux = dx / d, uy = dy / d;
  return [ax + ux * a - uy * h, ay + uy * a + ux * h, bx, by];
}

// Verlet cloth strand in world space. It is pushed by wind and by its owner's movement.
class Chain {
  constructor(n, len) { this.n = n; this.len = len; this.p = new Float32Array(n * 2); this.q = new Float32Array(n * 2); this.set = false; }
  reset(x, y, f) { for (let i = 0; i < this.n; i++) { this.p[i * 2] = this.q[i * 2] = x - f * i * this.len * .7; this.p[i * 2 + 1] = this.q[i * 2 + 1] = y + i * this.len * .6; } this.set = true; }
  step(x, y, f, dt, wx, wy, g = 420, drag = 6, flut = 1) {
    const p = this.p, q = this.q; if (!this.set || Math.hypot(p[0] - x, p[1] - y) > 400) this.reset(x, y, f); if (dt <= 0) return;
    p[0] = x; p[1] = y; const t = G.t;
    for (let i = 1; i < this.n; i++) {
      const k = i * 2; let vx = (p[k] - q[k]) / dt, vy = (p[k + 1] - q[k + 1]) / dt; const rel = Math.min(1, Math.hypot(wx - vx, wy - vy) / 260);
      vx += (wx - vx) * drag * dt; vy += (wy + Math.sin(t * 9.5 - i * .85 + x * .01) * 210 * rel * flut + Math.sin(t * 4.1 - i * .5) * 70 * flut - vy) * drag * dt + g * dt;
      q[k] = p[k]; q[k + 1] = p[k + 1]; p[k] += clamp(vx, -1600, 1600) * dt; p[k + 1] += clamp(vy, -1600, 1600) * dt;
    }
    for (let it = 0; it < 5; it++) for (let i = 1; i < this.n; i++) {
      const a = (i - 1) * 2, b = i * 2, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], d = Math.hypot(dx, dy) || 1e-3, e = (d - this.len) / d * (i === 1 ? 1 : .5);
      if (i > 1) { p[a] += dx * e; p[a + 1] += dy * e; } p[b] -= dx * e; p[b + 1] -= dy * e;
    }
    for (let i = 1; i < this.n; i++) { const y0 = T.h(p[i * 2]) + 1; if (p[i * 2 + 1] > y0) p[i * 2 + 1] = y0; }
  }
}

const GRAV = 1750;
class Actor {
  constructor(o) {
    Object.assign(this, { x: 0, vx: 0, vy: 0, gs: 0, ground: true, f: 1, S: 1, hp: 1, maxHp: 1, post: 0, maxPost: 50, postT: 9, st: 'move', t: 0, ph: rnd(TAU), flash: 0, dead: false, rot: 0, py: 0, flat: false, sliding: false, w: 11, tall: 62, hem: 0, hemV: 0, trail: [], air: 0, al: 1, B: { hip: 29, tor: 18, neck: 11.5, leg: 15.6, arm: 12.4 }, blade: 42, two: 0 }, o);
    this.cur = { ...STANCE }; this.from = { ...STANCE }; this.tp = { ...STANCE }; this.j = {}; this.y = o.y ?? T.h(this.x); this.stepS = 0;
  }
  go(st) { this.st = st; this.t = 0; }
  get mid() { return this.y - this.tall * .55; }

  // Movement. On the ground, speed runs along the slope; leaving a lip at speed launches.
  move(dt) {
    this.wasAir = false; if (dt <= 0) return;
    if (this.ground) {
      const s = T.slope(this.x), c = 1 / Math.hypot(1, s), dx = this.gs * c * dt; let nx = clamp(this.x + dx, T.X0 + 640, T.X1 - 900); const gy = T.h(nx);
      this.vx = this.gs * c; this.vy = this.gs * c * s;
      if (gy < this.y - 14 - Math.abs(dx) * 1.6) { this.gs = 0; return; }
      const la = .11, px = this.x + this.vx * la, py = this.y + this.vy * la + .5 * GRAV * la * la, gapy = T.h(px) - py;
      if ((this.sliding && this.vx * this.vx > 90000 && gapy > 7) || gy - this.y > 16 + Math.abs(dx) * 2) { this.ground = false; this.air = 0; this.x = nx; this.y += this.vy * dt; this.onLeave?.(); return; }
      this.x = nx; this.y = gy; this.air = 0;
    } else {
      this.air += dt; this.vy += GRAV * dt * (this.gScale || 1); let nx = clamp(this.x + this.vx * dt, T.X0 + 640, T.X1 - 900);
      if (T.h(nx) < this.y - 26 && T.h(this.x) > this.y) { this.vx = 0; nx = this.x; }
      this.x = nx; this.y += this.vy * dt; const gy = T.h(nx);
      if (this.y >= gy && this.vy > -200) {
        const s = T.slope(nx), c = 1 / Math.hypot(1, s), imp = Math.max(0, (this.vy - this.vx * s) * c);
        this.gs = this.sliding ? (this.vx + this.vy * s) * c : this.vx; this.ground = true; this.y = gy; this.wasAir = true; this.onLand?.(imp);
      }
    }
  }
  loco(armed, dt) {
    const p = this.tp, sp = Math.abs(this.gs) / this.S, rn = clamp(sp / 235), dir = sign(this.gs * this.f), st = lerp(7, 18, rn);
    Object.assign(p, armed ? STANCE : REST);
    if (sp > 14) {
      const o = Math.sin(this.ph); this.ph += this.gs * this.f * dt / this.S * TAU / (4.1 * st); const s = Math.sin(this.ph), k = Math.cos(this.ph);
      if (o * s < 0 && this.ground) this.onStep?.();
      p.f1 = k * st; p.l1 = Math.max(0, -s) * lerp(4, 12, rn); p.f2 = -k * st; p.l2 = Math.max(0, s) * lerp(4, 12, rn);
      p.hy = 1.5 + rn * 2.5 + Math.abs(k) * 2.4 * rn; p.tl = (.05 + .32 * rn) * (dir > 0 ? 1 : -.4); p.hd = -.12 * rn;
      if (!armed || rn > .62) { p.ax = -7 - k * 6 * rn; p.ay = 15 - Math.abs(k) * 2; p.wa = 2.8 + k * .16; p.bx = k * 11 * rn + 2; p.by = 16 - 4 * rn; }
    } else { const b = Math.sin(G.t * 2.1 + this.x); p.hy += b * .7; p.ay += b * .7; p.by += b * .8; p.hd = b * .02; }
  }
  blend(k, dt) {
    const c = this.cur, p = this.tp; c.wa = nearAngle(c.wa, p.wa);
    for (const q of PF) c[q] = damp(c[q], p[q], q[0] === 'f' || q[0] === 'l' ? k * 1.8 : k, dt);
  }
  pose(p, k, dt) { Object.assign(this.tp, STANCE, p); this.blend(k, dt); }

  solve() {
    const c = this.cur, S = this.S, f = this.f, j = this.j, B = this.B, free = !this.ground || this.flat;
    const gl = free ? () => 0 : lx => clamp((T.h(this.x + f * lx * S) - this.y) / S, -14, 14);
    const g1 = gl(c.f1), g2 = gl(c.f2), low = Math.max(0, g1, g2), rc = Math.cos(this.rot), rs = Math.sin(this.rot), py = this.py;
    const W = (x, y) => { const q = y - py; return [this.x + f * S * (x * rc - q * rs), this.y + S * (py + x * rs + q * rc)]; };
    const hx = c.hx, hy = -(B.hip - c.hy) + low * .6, ln = c.tl - (free ? 0 : clamp(T.slope(this.x) * f, -.8, .8) * .16);
    const sx = hx + Math.sin(ln) * B.tor, sy = hy - Math.cos(ln) * B.tor, ka = Math.cos(ln * .4), sa = Math.sin(ln * .4); let th = c.wa + ln * .3;
    const firm = this.ground && !this.rot, hand = (x, y, ox, b) => { // hands stay above the slope, so uphill blows land on it
      const tx = sx + x * ka - y * sa; let ty = sy + x * sa + y * ka; if (firm) { const w = W(tx, ty); ty -= Math.max(0, w[1] - T.h(w[0]) + 9 + 3 * S) / S; } const q = ik(sx + ox, sy + 2, tx, ty, B.arm, B.arm, b); return [W(q[0], q[1]), W(q[2], q[3]), q[2], q[3]]; };
    const m = hand(c.ax, c.ay, 1, 1);
    if (firm) for (let i = 0; i < 30; i++) { // a blade bites into the snow, it does not pass through it
      const q = W(m[2] + Math.cos(th) * this.blade, m[3] + Math.sin(th) * this.blade); if (q[1] < T.h(q[0]) + (this.dig ?? 5)) break; th += Math.cos(th) > 0 ? -.05 : .05;
    }
    const o = this.two ? (() => { const q = ik(sx - 1, sy + 2, m[2] + Math.cos(th) * this.two, m[3] + Math.sin(th) * this.two, B.arm, B.arm, 1); return [W(q[0], q[1]), W(q[2], q[3])]; })() : hand(c.bx, c.by, -1, 1);
    const L1 = ik(hx + 1.5, hy, c.f1, g1 - c.l1 - 3, B.leg, B.leg, -1), L2 = ik(hx - 1.5, hy, c.f2, g2 - c.l2 - 3, B.leg, B.leg, -1);
    j.hip = W(hx, hy); j.sh = W(sx, sy); j.e1 = m[0]; j.h1 = m[1]; j.e2 = o[0]; j.h2 = o[1]; j.k1 = W(L1[0], L1[1]); j.a1 = W(L1[2], L1[3]); j.k2 = W(L2[0], L2[1]); j.a2 = W(L2[2], L2[3]);
    const hl = ln * .75, na = B.neck; j.head = W(sx + Math.sin(hl + c.hd * .4) * na + 1, sy - Math.cos(hl + c.hd * .4) * na); j.ha = this.rot + ln * .35 + c.hd;
    const t2 = W(m[2] + Math.cos(th) * 10, m[3] + Math.sin(th) * 10), d = Math.hypot(t2[0] - j.h1[0], t2[1] - j.h1[1]) || 1; j.wd = [(t2[0] - j.h1[0]) / d, (t2[1] - j.h1[1]) / d];
    j.tip = [j.h1[0] + j.wd[0] * this.blade * S, j.h1[1] + j.wd[1] * this.blade * S];
    const ul = Math.hypot(j.sh[0] - j.hip[0], j.sh[1] - j.hip[1]) || 1; j.u = [(j.sh[0] - j.hip[0]) / ul, (j.sh[1] - j.hip[1]) / ul]; j.n = [-j.u[1] * f, j.u[0] * f];
    j.fa = free ? this.rot * f : Math.atan(T.slope(this.x));
  }
  F(al, fw) { const j = this.j, S = this.S; return [j.hip[0] + (j.u[0] * al + j.n[0] * fw) * S, j.hip[1] + (j.u[1] * al + j.n[1] * fw) * S]; }
  HF(x, y) { const j = this.j, S = this.S, c = Math.cos(j.ha), s = Math.sin(j.ha); return [j.head[0] + this.f * S * (x * c - y * s), j.head[1] + S * (x * s + y * c)]; }
  swing(dt) { // coat hem follows acceleration
    if (dt <= 0) return; const v = clamp(this.vx * this.f / 420, -1.1, 1.1), up = this.ground ? 0 : clamp(this.vy / 900, -.4, .8);
    this.hemV += ((v + up * .4 - this.hem) * 120 - this.hemV * 13) * dt; this.hem += this.hemV * dt;
  }
  mark() { const j = this.j; this.trail.push([j.h1[0] + j.wd[0] * this.blade * this.S * .30, j.h1[1] + j.wd[1] * this.blade * this.S * .30, j.tip[0], j.tip[1], G.t]); }

  render(g, lx, ly, rim) {
    g.al = this.al; g.tx = lx; g.ty = ly; g.tint = [rim[0], rim[1], rim[2], 1, 1]; this.draw(g); g.tint = null; g.tx = g.ty = 0;
    if (this.flash > 0) g.tint = [.86, .90, .98, 1, 1]; this.draw(g); g.tint = null; g.al = 1;
  }
}

// ---------------------------------------------------------------- drawing helpers
const flat = (...p) => { const o = []; for (const q of p) o.push(q[0], q[1]); return o; };
function leg(g, a, k, ft, c, cb, w = 1) {
  const j = a.j, S = a.S * w, e = [Math.cos(j.fa) * a.f, Math.sin(j.fa) * a.f];
  g.limb(j.hip[0], j.hip[1], k[0], k[1], 4.7 * S, 3.5 * S, c); g.limb(k[0], k[1], ft[0], ft[1], 3.5 * S, 2.8 * S, shade(c, .9));
  g.limb(lerp(k[0], ft[0], .55), lerp(k[1], ft[1], .55), ft[0], ft[1], 3.6 * S, 3.3 * S, cb); g.limb(ft[0] - e[0] * 1.2 * S, ft[1] - e[1] * 1.2 * S + .4 * S, ft[0] + e[0] * 5.6 * S, ft[1] + e[1] * 5.6 * S + .8 * S, 3 * S, 2.1 * S, cb);
}
function arm(g, a, e, h, c, ch, w = 1) { const s = a.j.sh, S = a.S * w; g.limb(s[0], s[1] + 2 * a.S, e[0], e[1], 4 * S, 3.3 * S, c); g.limb(e[0], e[1], h[0], h[1], 3.4 * S, 2.7 * S, c); g.disc(h[0], h[1], 2.6 * S, ch); }
function coat(g, a, c, cd, w = 1, len = 13) {
  const j = a.j, S = a.S, h = a.hem, f = a.f, hem = (fw, l) => { const q = a.F(-l, fw - h * l * .5); return [q[0], q[1] - Math.abs(h) * l * .18 * S]; };
  const ka = f * (j.k1[0] - j.k2[0]) > 0 ? j.k1 : j.k2, kb = ka === j.k1 ? j.k2 : j.k1;
  const hf = hem(9 * w, len), hb = hem(-9 * w, len), F1 = [lerp(hf[0], ka[0] + f * 4 * S, .5), lerp(hf[1], ka[1] + 2 * S, .4)], B1 = [lerp(hb[0], kb[0] - f * 4 * S, .35), lerp(hb[1], kb[1], .25)];
  const m = hem(0, len + 1.5);
  g.blob(flat(a.F(20, -4 * w), a.F(21, 2 * w), a.F(16, 6.6 * w), a.F(7, 6 * w), a.F(0, 7 * w), F1, m, B1, a.F(0, -7.4 * w), a.F(8, -6.4 * w), a.F(16, -6.8 * w)), c, 3);
  g.blob(flat(a.F(19, -4 * w), a.F(14, -1 * w), a.F(4, -1.6 * w), [lerp(m[0], B1[0], .2), lerp(m[1], B1[1], .2)], B1, a.F(0, -7 * w), a.F(9, -6 * w)), cd, 3);
}
function blade(g, a, len, w, c, cg) {
  const j = a.j, S = a.S, d = j.wd, n = [-d[1], d[0]], at = (l, o) => [j.h1[0] + d[0] * l * S + n[0] * o * S, j.h1[1] + d[1] * l * S + n[1] * o * S];
  const p = (l, o) => { const q = at(l, o); return q; }, A = p(5, w), B = p(5, -w), C1 = p(len * .84, w * .82), D1 = p(len * .84, -w * .82), T1 = p(len, 0), M0 = p(5, 0), M1 = p(len * .86, 0);
  g.quad(...A, ...C1, ...M1, ...M0, c); g.quad(...M0, ...M1, ...D1, ...B, shade(c, .72)); g.tri(...C1, ...T1, ...M1, c); g.tri(...M1, ...T1, ...D1, shade(c, .72));
  const g0 = p(4.6, 5), g1 = p(4.6, -5), h0 = p(-5, 0), h1 = p(4, 0); g.limb(...g0, ...g1, 1.3 * S, 1.3 * S, cg); g.limb(...h0, ...h1, 1.3 * S, 1.4 * S, shade(cg, .5)); g.disc(...h0, 1.9 * S, cg);
}
const cloth = (g, ch, w0, w1, c, S, rag = 0) => g.ribbon(ch.p, (t, i) => (lerp(w0, w1, t) + (rag ? (i % 2 ? rag : -rag * .3) * t : 0)) * S, (t, dx, dy) => shade(c, .80 + .32 * clamp(.5 + dy * .5 - dx * .25)));

// ---------------------------------------------------------------- hero
const HC = { coat: hex('#333c68'), coatD: hex('#252b4e'), hood: hex('#3b4676'), hoodD: hex('#2a3158'), trim: hex('#eadfd0'), pants: hex('#2b2644'), boot: hex('#4a3340'), skin: hex('#f3c9a8'), ink: hex('#1a1730'), scarf: hex('#ff5a47', .5), steel: hex('#e6f0ff', .5), gold: hex('#d8a552', .1), shield: hex('#8d4450'), wood: hex('#5b3340') };
function shieldAt(g, x, y, ax, ay, bx, by) { g.oval(x, y, ax * 1.12, ay * 1.12, bx * 1.12, by * 1.12, HC.gold); g.oval(x, y, ax, ay, bx, by, HC.shield); g.oval(x, y, ax * .62, ay * .62, bx * .62, by * .62, HC.wood); g.oval(x, y, ax * .26, ay * .26, bx * .26, by * .26, HC.gold); }
function drawHero(g) {
  const a = this, j = a.j, S = a.S, f = a.f, F = (x, y) => a.F(x, y), H = (x, y) => a.HF(x, y);
  cloth(g, a.scarf2, 3.2, 2.1, shade(HC.scarf, .82), S); cloth(g, a.scarf, 3.9, 2.8, HC.scarf, S);
  if (a.shieldAt === 'back') { const c = F(10, -8.5); shieldAt(g, ...c, j.u[0] * 11.5 * S, j.u[1] * 11.5 * S, j.n[0] * 3.6 * S, j.n[1] * 3.6 * S); }
  if (a.shieldAt === 'feet') { const e = [Math.cos(j.fa), Math.sin(j.fa)]; shieldAt(g, a.x + e[1] * 1, a.y - 1.5, e[0] * 17 * S, e[1] * 17 * S, -e[1] * 4.2 * S, e[0] * 4.2 * S); }
  if (a.shieldAt !== 'hand') arm(g, a, j.e2, j.h2, HC.coatD, HC.skin);
  leg(g, a, j.k2, j.a2, shade(HC.pants, .8), shade(HC.boot, .8)); leg(g, a, j.k1, j.a1, HC.pants, HC.boot);
  coat(g, a, HC.coat, HC.coatD);
  g.line(...F(1.5, 7), ...F(1.5, -7.2), 1.3 * S, HC.gold); g.line(...F(18, -5), ...F(3, 6.4), 1 * S, HC.boot);
  // head, face, hood
  g.blob(flat(H(-3, 7), H(4, 7), H(7.4, 3), H(7.6, -2), H(4, -6), H(-3, -5)), HC.skin, 3);
  if (a.dead || a.st === 'hurt') g.line(...H(4, .6), ...H(6.8, .6), .5 * S, HC.ink); else g.oval(...H(5.4, .4), .85 * S, 0, 0, (a.blink ? .25 : 1.5) * S, HC.ink, 8);
  const tip = a.hoodTip || (a.hoodTip = [0, 0]); g.blob(flat(H(4.6, -8.8), H(-1.5, -10.6), H(-8, -8 - a.hem * 1.5), H(-14.5, -3.6 - a.hem * 4), H(-8.6, 2), H(-6.4, 8.6), H(-1, 9.6), H(1.6, 5.5), H(1.4, -1), H(4.2, -5), H(7.6, -5.6)), HC.hood, 4);
  g.blob(flat(H(-4, -8), H(-13.6, -3.6 - a.hem * 4), H(-8, 2), H(-6, 8), H(-3.5, 6), H(-4.4, 0)), HC.hoodD, 3); g.ribbon(flat(H(7.8, -5.7), H(4.4, -4.9), H(1.8, -1), H(1.8, 4), H(3.2, 7.4)), () => .75 * S, () => HC.trim);
  g.limb(...F(20.5, -5.6), ...F(20.6, 4.6), 3.3 * S, 3.4 * S, HC.scarf); g.limb(...F(22.6, -4), ...F(22.4, 5), 1.9 * S, 2 * S, shade(HC.scarf, 1.12));
  if (a.shieldAt === 'hand') { arm(g, a, j.e2, j.h2, HC.coatD, HC.skin); shieldAt(g, j.h2[0] + j.n[0] * 2.4 * S, j.h2[1] + j.n[1] * 2.4 * S, j.u[0] * 13 * S, j.u[1] * 13 * S, j.n[0] * 5 * S, j.n[1] * 5 * S); }
  if (a.cup) { const h = j.h2; g.quad(h[0] - 2.6, h[1] - 6, h[0] + 2.6, h[1] - 6, h[0] + 2, h[1], h[0] - 2, h[1], HC.gold); }
  if (!a.unarmed) blade(g, a, a.blade, 1.9, a.edge > 0 ? hex('#ffd9a0', 1) : HC.steel, HC.gold);
  arm(g, a, j.e1, j.h1, shade(HC.coat, 1.14), HC.skin);
}

// ---------------------------------------------------------------- the rimebound
const EC = { cloak: hex('#33435e'), dark: hex('#202b41'), fur: hex('#93a1b8'), furD: hex('#65738e'), pants: hex('#232c42'), boot: hex('#171e30'), skin: hex('#a9c4d8'), ice: hex('#aeeeff', .6), iceD: hex('#5fb6dc', .45), eye: hex('#b6f7ff', 1), metal: hex('#a9bbd2', .12), metalD: hex('#5f7190'), wood: hex('#3c2f3c'), cape: hex('#3a4562'), violet: hex('#5a3a63'), bone: hex('#cfc8c2') };
function crystals(g, x, y, S, a0, n, l, spread = 1.5) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) - .5 : 0, a = a0 + t * spread, L = l * S * (1 - Math.abs(t) * .9) * (.8 + hash1(i + n) * .4), c = Math.cos(a), s = Math.sin(a), w = 2 * S * (L / (l * S)); g.tri(x - s * w, y + c * w, x + c * L, y + s * L, x, y, EC.ice); g.tri(x, y, x + c * L, y + s * L, x + s * w, y - c * w, EC.iceD); } }
function collar(g, a, c, cd, w, n = 9) { for (let i = 0; i < n; i++) { const t = i / (n - 1), p = a.F(20.5 - Math.abs(t - .5) * 5, (t - .5) * 17 * w), q = a.F(11 - Math.abs(t - .5) * 7 + (i % 2) * 3, (t - .5) * 23 * w), S = a.S; g.tri(p[0] - 4 * S * w, p[1] - S, p[0] + 4 * S * w, p[1] - S, ...q, i % 2 ? c : cd); } g.limb(...a.F(20.5, -7 * w), ...a.F(20.5, 7 * w), 4 * a.S, 4 * a.S, c); }
function axe(g, a) {
  const j = a.j, S = a.S, d = j.wd, k = a.f, n = [-d[1] * k, d[0] * k], q = (l, o) => [j.h1[0] + (d[0] * l + n[0] * o) * S, j.h1[1] + (d[1] * l + n[1] * o) * S];
  g.limb(...q(-9, 0), ...q(37, 0), 1.5 * S, 1.4 * S, EC.wood); g.blob(flat(q(28, 0), q(24, 9), q(29, 13), q(38, 12), q(41, 6), q(36, 0)), EC.metal, 3); g.blob(flat(q(27, 9.5), q(29, 13.4), q(37.5, 12.4), q(39.5, 8), q(33, 9.4)), EC.ice, 3); g.tri(...q(29, 0), ...q(36, 0), ...q(32, -7), EC.metalD);
}
function drawRaider(g) {
  const a = this, j = a.j, S = a.S, F = (x, y) => a.F(x, y), H = (x, y) => a.HF(x, y), cap = a.kind === 'captain', w = cap ? 1.22 : 1.14;
  cloth(g, a.cape, 7.5, cap ? 11 : 9, cap ? EC.violet : EC.cape, S, 3);
  arm(g, a, j.e2, j.h2, EC.dark, EC.skin, 1.12); leg(g, a, j.k2, j.a2, shade(EC.pants, .8), EC.boot, 1.15); leg(g, a, j.k1, j.a1, EC.pants, shade(EC.boot, 1.2), 1.15);
  coat(g, a, EC.cloak, EC.dark, w, 14); g.line(...F(2, 8 * w), ...F(2, -8 * w), 1.8 * S, EC.wood); g.disc(...F(2, 5), 2.2 * S, EC.metal);
  const b = F(18, -9 * w); crystals(g, ...b, S, Math.atan2(-j.n[1] + j.u[1], -j.n[0] + j.u[0]), cap ? 6 : 4, cap ? 17 : 12); collar(g, a, EC.fur, EC.furD, w);
  // helm
  g.blob(flat(H(-6, 5), H(0, 8.5), H(6, 6), H(7.6, 0), H(5.5, -6), H(-1, -8.6), H(-7, -5)), EC.dark, 3); g.blob(flat(H(-7.6, 1), H(-7, -6), H(-1, -10.4), H(6, -7), H(8.4, -1.4), H(2, -2.6)), EC.metalD, 3); g.tri(...H(5.6, -3), ...H(9, -2), ...H(7.4, 5.5), EC.metalD);
  g.blob(flat(H(1, 4), H(7.6, 4), H(6, 11), H(2.4, 14 + (cap ? 3 : 0)), H(-1, 8)), EC.skin, 3); g.line(...H(2, -6), ...H(6.6, -4.6), .7 * S, EC.metal);
  for (const s of cap ? [0, 1] : [0]) { const k = 1 - s * .25; g.ribbon(flat(H(-2 + s * 5, -7), H(-6 + s * 6, -13 * k), H(-4 + s * 6, -19 * k), H(2 + s * 6, -23 * k)), t => lerp(2.5, .3, t) * S, t => mixc(EC.bone, EC.furD, t * .5)); }
  if (!a.dead) g.oval(...H(4.8, .3), 1.9 * S, .4 * S * a.f, 0, .95 * S, a.angry ? hex('#ffb0a0', 1) : EC.eye, 8);
  if (cap) { blade(g, a, a.blade, 3.6, EC.metal, EC.metalD); const p = j.h1, d = j.wd; for (let i = 0; i < 3; i++) { const l = (18 + i * 12) * S; crystals(g, p[0] + d[0] * l, p[1] + d[1] * l, S, Math.atan2(d[1], d[0]) + (i % 2 ? 1 : -1) * .9, 1, 9); } arm(g, a, j.e2, j.h2, EC.dark, EC.skin, 1.12); } else axe(g, a);
  arm(g, a, j.e1, j.h1, shade(EC.cloak, 1.15), EC.skin, 1.15);
}
function drawArcher(g) {
  const a = this, j = a.j, S = a.S, F = (x, y) => a.F(x, y), H = (x, y) => a.HF(x, y);
  cloth(g, a.cape, 5.5, 7, EC.cape, S, 2); const qv = F(14, -8), qe = F(28, -12); g.limb(...F(4, -6), ...qv, 3 * S, 3.4 * S, EC.wood); for (let i = 0; i < 3; i++) g.line(...qv, qe[0] + i * 2 * S, qe[1] + i * S, .6 * S, EC.bone);
  leg(g, a, j.k2, j.a2, shade(EC.pants, .8), EC.boot, .95); leg(g, a, j.k1, j.a1, EC.pants, shade(EC.boot, 1.2), .95); coat(g, a, shade(EC.cloak, .92), EC.dark, .96, 11); g.line(...F(18, -5), ...F(3, 6), 1.1 * S, EC.wood); collar(g, a, EC.furD, shade(EC.furD, .8), .8, 7);
  g.blob(flat(H(-3, 7), H(5, 7), H(7, 2), H(5, -6), H(-3, -5)), hex('#141b2b'), 3); g.blob(flat(H(5, -8.6), H(-2, -10.4), H(-9, -7), H(-13, -1), H(-7, 4), H(-5, 9), H(0, 9), H(1, 2), H(3.6, -4.4), H(8, -5)), EC.cape, 3); if (!a.dead) g.oval(...H(4.8, .3), 1.6 * S, 0, 0, .9 * S, a.angry ? hex('#ffb0a0', 1) : EC.eye, 8); crystals(g, ...F(19, -6), S, Math.atan2(-j.n[1] + j.u[1], -j.n[0] + j.u[0]), 3, 9);
  arm(g, a, j.e1, j.h1, EC.dark, EC.skin); // drawing hand
  const h = j.h2, d = a.aim || [a.f, 0], n = [-d[1], d[0]], pl = a.pull || 0, tp = (s) => [h[0] + n[0] * 19 * s * S - d[0] * (5 + pl * 4) * S, h[1] + n[1] * 19 * s * S - d[1] * (5 + pl * 4) * S], t0 = tp(-1), t1 = tp(1), st = pl > .05 ? j.h1 : [(t0[0] + t1[0]) / 2, (t0[1] + t1[1]) / 2];
  g.ribbon(flat(t0, [h[0] + n[0] * -10 * S + d[0] * 1.5 * S, h[1] + n[1] * -10 * S + d[1] * 1.5 * S], [h[0] + d[0] * 3 * S, h[1] + d[1] * 3 * S], [h[0] + n[0] * 10 * S + d[0] * 1.5 * S, h[1] + n[1] * 10 * S + d[1] * 1.5 * S], t1), t => (1.7 - Math.abs(t - .5) * 2) * S, () => EC.bone);
  g.line(...t0, ...st, .35 * S, EC.fur); g.line(...t1, ...st, .35 * S, EC.fur); if (pl > .05) { g.line(...st, h[0] + d[0] * 9 * S, h[1] + d[1] * 9 * S, .8 * S, EC.bone); crystals(g, h[0] + d[0] * 8 * S, h[1] + d[1] * 8 * S, S, Math.atan2(d[1], d[0]), 1, 9); }
  arm(g, a, j.e2, j.h2, shade(EC.cloak, 1.1), EC.skin);
}
// The Tollkeeper
const BC = { hide: hex('#2b3350'), hideD: hex('#1b2138'), fur: hex('#7f8ba8'), furD: hex('#525e7d'), bone: hex('#d8d3cf'), boneD: hex('#9a93a0'), iron: hex('#66748f'), ironD: hex('#3d4762') };
function antler(g, a, s) {
  const S = a.S, H = (x, y) => a.HF(x, y), b = (x, y, an, l, w, d) => { const x1 = x + Math.cos(an) * l, y1 = y + Math.sin(an) * l, p = H(x, y), q = H(x1, y1); g.limb(...p, ...q, w * S, w * .7 * S, s ? BC.bone : BC.boneD); if (d) { b(x1, y1, an + .34 * (s ? 1 : -1), l * .82, w * .7, d - 1); b(lerp(x, x1, .7), lerp(y, y1, .7), an - .75 * (s ? 1 : -1), l * .62, w * .6, d > 2 ? 1 : 0); } };
  b(s ? 1 : -3, -7, s ? -1.25 : -2.05, 9, 1.5, 3);
}
function drawBoss(g) {
  const a = this, j = a.j, S = a.S, F = (x, y) => a.F(x, y), H = (x, y) => a.HF(x, y), hot = a.phase > 1 ? hex('#ff9a7a', 1) : EC.eye;
  cloth(g, a.cape, 9, 13, shade(BC.hide, 1.15), S, 4); arm(g, a, j.e2, j.h2, BC.hideD, BC.iron, 1.4); leg(g, a, j.k2, j.a2, BC.hideD, shade(BC.ironD, .7), 1.4); leg(g, a, j.k1, j.a1, BC.hide, BC.ironD, 1.4);
  coat(g, a, BC.hide, BC.hideD, 1.5, 12); for (let i = 0; i < 4; i++) { const w = -7 + i * 4.8; g.quad(...F(3, w), ...F(3, w + 4), ...F(-9, w + 3.4 - a.hem * 3), ...F(-9, w + .6 - a.hem * 3), i % 2 ? BC.iron : BC.ironD); } g.line(...F(3, 10.5), ...F(3, -10.5), 1.6 * S, HC.gold);
  const c = F(12, 5); g.oval(...c, 2.6 * S, 0, 0, 3.2 * S, BC.ironD); g.oval(...c, 1.5 * S, 0, 0, 2 * S, hot, 10);
  crystals(g, ...F(18, -11), S, Math.atan2(-j.n[1] + j.u[1], -j.n[0] + j.u[0]), 7, 21, 1.9); collar(g, a, BC.fur, BC.furD, 1.55, 13); antler(g, a, 0);
  g.blob(flat(H(-6, 4), H(-1, 8), H(5, 7), H(8, 1), H(5, -7), H(-2, -8.6), H(-7, -4)), BC.hideD, 3); g.blob(flat(H(-2, -8), H(5, -7), H(9, -1), H(12.5, 6), H(9.6, 9.4), H(5, 6), H(1, 1)), BC.bone, 3); g.tri(...H(7, 7), ...H(9.6, 8), ...H(8.4, 11.5), BC.boneD); g.blob(flat(H(2.4, -2.4), H(6, -2.6), H(6.6, .8), H(3.4, 1)), BC.hideD, 3);
  if (!a.dead) g.oval(...H(4.6, -.8), 1.5 * S, 0, 0, 1 * S, hot, 8); for (let i = 0; i < 4; i++) g.tri(...H(-3 + i * 2.2, 7), ...H(-.6 + i * 2.2, 7.4), ...H(-1.6 + i * 2, 14 + (i % 2) * 5), BC.furD); antler(g, a, 1);
  // maul
  const d = j.wd, n = [-d[1], d[0]], q = (l, o) => [j.h1[0] + (d[0] * l + n[0] * o) * S, j.h1[1] + (d[1] * l + n[1] * o) * S]; g.limb(...q(-12, 0), ...q(46, 0), 1.7 * S, 1.6 * S, EC.wood); g.quad(...q(38, -10), ...q(52, -10), ...q(52, 10), ...q(38, 10), BC.iron, BC.iron, BC.ironD, BC.ironD); g.quad(...q(39.5, -12.5), ...q(50.5, -12.5), ...q(52, -9), ...q(38, -9), BC.ironD); g.quad(...q(38, 9), ...q(52, 9), ...q(50.5, 12.5), ...q(39.5, 12.5), BC.iron); g.line(...q(45, -9), ...q(45, 9), 1 * S, hot); crystals(g, ...q(51, 0), S, Math.atan2(d[1], d[0]), 5, 11, 2.2);
  arm(g, a, j.e2, j.h2, BC.hideD, BC.iron, 1.35); arm(g, a, j.e1, j.h1, shade(BC.hide, 1.2), BC.iron, 1.45); g.limb(lerp(j.e1[0], j.h1[0], .3), lerp(j.e1[1], j.h1[1], .3), lerp(j.e1[0], j.h1[0], .8), lerp(j.e1[1], j.h1[1], .8), 5 * S, 4.4 * S, BC.iron);
}
function drawHermit(g) {
  const a = this, S = a.S, F = (x, y) => a.F(x, y), H = (x, y) => a.HF(x, y), c = hex('#6d4a52'), d = hex('#4b3340'), j = a.j;
  leg(g, a, j.k2, j.a2, d, HC.boot); leg(g, a, j.k1, j.a1, d, HC.boot); coat(g, a, c, d, 1.25, 10); g.blob(flat(F(21, -7), F(22, 4), F(12, 9), F(3, 6), F(0, -8), F(10, -11)), hex('#93695c'), 3);
  g.blob(flat(H(-4, 7), H(4, 7), H(7.4, 3), H(7.6, -2), H(3, -7), H(-4, -6)), HC.skin, 3); g.blob(flat(H(0, 3), H(7.4, 3), H(8, 9), H(4, 16), H(0, 10)), hex('#e9e4ee'), 3); g.oval(...H(5.4, 0), 1.3 * S, 0, 0, .4 * S, HC.ink, 8);
  g.blob(flat(H(7.5, -4.6), H(4, -11), H(-4, -12), H(-8, -5), H(-7, 3), H(-4, 0), H(-2, -4)), hex('#b9874f'), 3); g.disc(...H(-2, -13), 3 * S, C.snow); arm(g, a, j.e2, j.h2, d, HC.skin); arm(g, a, j.e1, j.h1, c, HC.skin); g.quad(j.h1[0] - 3, j.h1[1] - 7, j.h1[0] + 3, j.h1[1] - 7, j.h1[0] + 2.4, j.h1[1], j.h1[0] - 2.4, j.h1[1], hex('#d9cfc4'));
}

// ---------------------------------------------------------------- wolf body: two hips on the slope, four IK legs
const WC = { fur: hex('#55678a'), furD: hex('#33415f'), furL: hex('#a9b8d0'), dark: hex('#1d2740') };
class WolfBody extends Actor {
  constructor(o) { super({ w: 20, tall: 34, S: 1.12, ...o }); this.k = { cr: 0, st: 0, hd: 0, jaw: 0, up: 0 }; this.lift = 0; this.tail = new Chain(6, 5.6); }
  solve() {
    const S = this.S, f = this.f, k = this.k, j = this.j, fr = !this.ground, X1 = this.x + f * 15 * S, X2 = this.x - f * 16 * S, a = fr ? clamp(Math.atan2(this.vy, Math.abs(this.vx) + 60), -.7, .8) : 0;
    const run = clamp(Math.abs(this.gs) / 260), p = this.ph, y1 = fr ? this.y + Math.sin(a) * 15 * S : clamp(T.h(X1), this.y - 26, this.y + 26), y2 = fr ? this.y - Math.sin(a) * 16 * S : clamp(T.h(X2), this.y - 26, this.y + 26);
    const b1 = Math.sin(p) * 3.4 * run, b2 = Math.sin(p + 2) * 3.4 * run, cr = k.cr * 9;
    j.sh = [X1 + f * (k.st * 5 - k.cr * 5) * S, y1 - (25 - cr * 1.05 + b1 + k.up * 8) * S]; j.hip = [X2 - f * (k.st * 3 + k.cr * 3) * S, y2 - (25 - cr * .4 + b2) * S];
    const foot = (X, ph, h, yy, st) => { if (fr) return [X + f * st * S, yy - 5 * S + (st > 0 ? -4 : 2) * S]; const s = Math.sin(ph), c = Math.cos(ph), wx = X + f * c * lerp(4, 17, run) * S * (run > .04 ? 1 : 0), l = Math.max(0, -s) * lerp(0, 9, run); return [wx, T.h(wx) - l * S]; };
    j.f = [foot(X1 + (3 + 3 * (1 - run)) * f, p + 2.6, 0, y1, 16), foot(X1 - (3 + 4 * (1 - run)) * f, p + 3.3, 0, y1, 11), foot(X2 + (3 + 4 * (1 - run)) * f, p + .2, 1, y2, -13), foot(X2 - (3 + 5 * (1 - run)) * f, p + .9, 1, y2, -18)];
    const L = Math.hypot(j.sh[0] - j.hip[0], j.sh[1] - j.hip[1]) || 1; j.u = [(j.sh[0] - j.hip[0]) / L, (j.sh[1] - j.hip[1]) / L]; j.n = [j.u[1] * f, -j.u[0] * f]; j.L = L / S;
    const na = -.55 + k.hd + a * .5; j.head = [j.sh[0] + f * Math.cos(na) * 17 * S, j.sh[1] + Math.sin(na) * 17 * S]; j.ha = .18 + k.hd * .7 + a * .6; j.h1 = j.tip = j.head; j.wd = [f, 0]; j.fa = 0;
  }
  F(al, up) { const j = this.j, S = this.S; return [j.hip[0] + (j.u[0] * al + j.n[0] * up) * S, j.hip[1] + (j.u[1] * al + j.n[1] * up) * S]; }
  draw(g) {
    const a = this, j = a.j, S = a.S, f = a.f, k = a.k, L = j.L, W = (x, y) => a.F(x, y), H = (x, y) => a.HF(x, y);
    const lg = (r, ft, c, hind) => { const q = ik(r[0], r[1], ft[0], ft[1] - 2 * S, 13 * S, 14 * S, (hind ? -1 : 1) * f), e = hind ? [lerp(q[0], q[2], .55) - f * 3 * S, lerp(q[1], q[3], .5)] : [lerp(q[0], q[2], .5), lerp(q[1], q[3], .5)]; g.limb(r[0], r[1], q[0], q[1], (hind ? 6.8 : 5.6) * S, 3.3 * S, c); g.limb(q[0], q[1], e[0], e[1], 3.2 * S, 2.2 * S, c); g.limb(e[0], e[1], q[2], q[3], 2.2 * S, 1.9 * S, c); g.limb(q[2], q[3], q[2] + f * 3.4 * S, q[3] + .6 * S, 1.9 * S, 1.5 * S, WC.dark); };
    lg(W(L - 1, -3), j.f[1], WC.furD); lg(W(1, -2), j.f[3], WC.furD, 1);
    g.ribbon(a.tail.p, t => (2 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 4.4) * S, t => mixc(WC.furD, WC.furL, t * .8));
    g.limb(...W(L - 3, 3), ...j.head, 8.6 * S, 6 * S, WC.fur);
    g.blob(flat(W(-8, 0), W(-5, 7), W(5, 8.4), W(L * .5, 8), W(L - 4, 10), W(L + 5, 6), W(L + 6, -4), W(L - 2, -10), W(L * .55, -5.4), W(4, -6.5), W(-6, -6)), WC.fur, 3);
    g.blob(flat(W(L + 5, 3), W(L + 6, -5), W(L - 2, -10), W(L * .55, -5.6), W(L * .6, -2.6), W(L - 3, -3)), WC.furL, 3);
    for (let i = 0; i < 13; i++) { const t = i / 12, x = lerp(-3, L + 9, t), q = W(x + 5, 5.5 + t * 3.4), r = W(x - 3, 5 + t * 3), e = W(x - 5.5, 9.6 + t * 4.6 + (i % 3) + (k.cr + k.jaw) * 2.4); g.tri(...q, ...r, ...e, i % 2 ? WC.furD : WC.fur); }
    crystals(g, ...W(L - 2, 9), S, Math.atan2(j.n[1] - j.u[1] * .5, j.n[0] - j.u[0] * .5), 4, 10);
    const jw = k.jaw * .55, J = (x, y) => H(3 + (x - 3) * Math.cos(jw) - (y - 3) * Math.sin(jw), 3 + (x - 3) * Math.sin(jw) + (y - 3) * Math.cos(jw)); g.blob(flat(J(1, 2), J(8, 3), J(14, 3.4), J(13, 5.6), J(5, 7), J(-1, 5)), WC.furD, 3); if (k.jaw > .1) for (let i = 0; i < 3; i++) g.tri(...H(8 + i * 2.6, 2.2), ...H(10 + i * 2.6, 2.2), ...H(9 + i * 2.6, 5.4), C.snow);
    g.tri(...H(-5, -4), ...H(1, -6), ...H(-5.4, -14), WC.furD); g.blob(flat(H(-8, -3), H(-3, -7), H(3, -6.4), H(8, -2.6), H(16, -.6), H(16.6, 2), H(9, 3.6), H(1, 6), H(-7, 5)), WC.fur, 3); g.blob(flat(H(3, 1), H(9, 0), H(16, 1), H(9, 3.8), H(1, 6)), WC.furL, 3); g.disc(...H(16.4, -.2), 1.4 * S, WC.dark); g.tri(...H(-3, -5), ...H(2.4, -6), ...H(-1.6, -14.6), WC.fur);
    if (!a.dead) g.oval(...H(4.6, -2.4), 1.6 * S, .3 * S * f, 0, .9 * S, a.angry ? hex('#ffb0a0', 1) : EC.eye, 8);
    lg(W(L, -2), j.f[0], WC.fur); lg(W(2, -1), j.f[2], WC.fur, 1);
  }
}
