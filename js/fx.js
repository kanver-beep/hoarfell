'use strict';
// Snow, sparks, light, tracks. Everything short-lived.
const Fx = (() => {
  const ps = [], rings = [], texts = [], tracks = [], glints = []; let drift = 0, dropY = 0;
  const WHITE = [.93, .96, 1], ICE = [.68, .93, 1], GOLD = [1, .78, .42], CORAL = [1, .42, .32];
  const add = o => { if (ps.length < 1300) ps.push({ vx: 0, vy: 0, g: 0, d: 1.5, r: 4, r1: 0, a: 1, life: .6, t: 0, c: WHITE, k: 0, rot: rnd(TAU), vr: rnd(-9, 9), ...o }); };
  const api = {
    WHITE, ICE, GOLD, CORAL, texts, add,
    puff(x, y, n, o = {}) { const { vx = 0, vy = -60, sp = 90, r = 9, a = .5, life = .7 } = o; for (let i = 0; i < n; i++) add({ x: x + rnd(-6, 6), y: y - rnd(4), vx: vx + rnd(-sp, sp), vy: vy + rnd(-sp, sp * .3), g: 170, d: 2.6, r: rnd(.4, 1) * r, r1: r * 1.9, a: a * rnd(.5, 1), life: life * rnd(.6, 1.3) }); },
    spray(x, y, n, vx, vy, sp = 80) { for (let i = 0; i < n; i++) add({ x, y, vx: vx + rnd(-sp, sp), vy: vy + rnd(-sp, sp), g: 900, d: .6, r: rnd(1, 2.6), r1: .6, a: .95, life: rnd(.35, .8) }); },
    sparks(x, y, dir, n, c = GOLD, sp = 620) { for (let i = 0; i < n; i++) { const a = dir + rnd(-.9, .9), v = rnd(.25, 1) * sp; add({ k: 2, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 900, d: 1.6, r: rnd(.7, 1.5), c, life: rnd(.16, .5) }); } },
    shards(x, y, n, vx, vy, sp = 260, s = 1) { for (let i = 0; i < n; i++) add({ k: 1, x: x + rnd(-10, 10) * s, y: y + rnd(-16, 16) * s, vx: vx + rnd(-sp, sp), vy: vy + rnd(-sp, sp * .4), g: 1300, d: .5, r: rnd(2, 6.5) * s, c: pick([ICE, [.45, .72, .88], [.25, .33, .48], WHITE]), life: rnd(.6, 1.5) }); },
    mote(x, y, v) { add({ k: 3, x, y, vx: rnd(-150, 150), vy: rnd(-260, -60), d: 1.4, r: 4.5, c: GOLD, life: 6, v }); },
    ring(x, y, r, c = WHITE, life = .4, w = 10, sq = 1, a = .8) { rings.push({ x, y, r, c, life, w, sq, a, t: 0 }); },
    glint(a, red) { glints.push({ a, red, t: 0 }); },
    text(x, y, s, c = '#fff', size = 17, life = .9) { texts.push({ x: x + rnd(-6, 6), y, s, c, size, life, t: 0 }); },
    track(x, w, a) { tracks.push({ x, y: T.h(x), w, a, s: T.slope(x) }); if (tracks.length > 420) tracks.splice(0, 60); },
    clear() { ps.length = rings.length = glints.length = texts.length = 0; },

    step(dt, wind) {
      drift += wind * dt; dropY += dt;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i]; p.t += dt; if (p.t >= p.life) { ps[i] = ps[ps.length - 1]; ps.pop(); continue; }
        if (p.k === 3 && p.t > .45) { const h = G.hero, dx = h.x - p.x, dy = h.mid - p.y, d = Math.hypot(dx, dy) || 1, sp = 300 + p.t * 700; p.vx = damp(p.vx, dx / d * sp, 9, dt); p.vy = damp(p.vy, dy / d * sp, 9, dt); if (d < 22) { G.gain(p.v); p.t = 99; } }
        const k = Math.exp(-p.d * dt); p.vx = p.k === 0 ? (p.vx - wind * .6) * k + wind * .6 : p.vx * k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.k === 1 || p.k === 2) { const y = T.h(p.x) - 1; if (p.y > y) { p.y = y; p.vy *= -.35; p.vx *= .55; p.vr *= .4; } }
      }
      for (const l of [rings, texts, glints]) for (let i = l.length - 1; i >= 0; i--) { l[i].t += dt; if (l[i].t > (l[i].life || .32)) l.splice(i, 1); }
    },
    drawTracks(g, x0, x1) { const c = G.pal.deep; for (const t of tracks) if (t.x > x0 && t.x < x1) { const w = t.w, s = t.s * w; g.quad(t.x - w, t.y - s - 1.6, t.x + w, t.y + s - 1.6, t.x + w * .8, t.y + s + 2, t.x - w * .8, t.y - s + 2, [c[0], c[1], c[2], t.a, 1]); } },
    drawMesh(g) {
      for (const p of ps) {
        const f = 1 - p.t / p.life;
        if (p.k === 1) { const r = p.r * Math.min(1, f * 2.5), c = Math.cos(p.rot) * r, s = Math.sin(p.rot) * r; g.tri(p.x + c, p.y + s, p.x - s * .5, p.y + c * .5, p.x - c, p.y - s, [...p.c, 1, .35]); g.tri(p.x + c, p.y + s, p.x + s * .5, p.y - c * .5, p.x - c, p.y - s, [p.c[0] * .7, p.c[1] * .7, p.c[2] * .8, 1, .2]); }
        else if (p.k === 2) { const l = .022; g.line(p.x, p.y, p.x - p.vx * l, p.y - p.vy * l, p.r * f, [p.c[0] * 1.7, p.c[1] * 1.7, p.c[2] * 1.7, f, 2], [p.c[0], p.c[1], p.c[2], 0, 2], 0); }
      }
      for (const r of rings) { const f = r.t / r.life, e = 1 - (1 - f) ** 3, R0 = r.r * e, a = r.a * (1 - f), c = [...r.c, a, 2]; g.ring(r.x, r.y, Math.max(0, R0 - r.w * (1 - f)), R0, [r.c[0], r.c[1], r.c[2], 0, 2], c, r.sq); g.ring(r.x, r.y, R0, R0 + 2.5, c, [r.c[0], r.c[1], r.c[2], 0, 2], r.sq); }
      for (const q of glints) { const j = q.a.j; if (!j.tip) continue; const f = q.t / .32, k = Math.sin(f * Math.PI), l = (q.red ? 46 : 36) * k * (.7 + .3 * q.a.S), c = q.red ? [1.9, .35, .25, 1, 2] : [1.5, 1.7, 1.9, 1, 2], z = fade(c, 0, 2), x = lerp(j.h1[0], j.tip[0], .85), y = lerp(j.h1[1], j.tip[1], .85), a0 = f * 1.1; for (let i = 0; i < 4; i++) { const a = a0 + i * TAU / 4, L = i % 2 ? l * .5 : l; g.tri(x + Math.cos(a) * L, y + Math.sin(a) * L, x - Math.sin(a) * 2.4, y + Math.cos(a) * 2.4, x + Math.sin(a) * 2.4, y - Math.cos(a) * 2.4, z, c, c); } }
    },
    drawSpr() {
      for (const p of ps) { const f = 1 - p.t / p.life; if (p.k === 0) R.spr(p.x, p.y, lerp(p.r1 || p.r, p.r, f), tintSnow(p.c), p.a * Math.min(1, f * 1.6)); else if (p.k === 3) { R.spr(p.x, p.y, 15, GOLD, .5, true); R.spr(p.x, p.y, 4.5, [2, 1.6, 1], 1, true); } }
      for (const q of glints) if (q.a.j.tip) { const k = Math.sin(q.t / .32 * Math.PI); R.spr(lerp(q.a.j.h1[0], q.a.j.tip[0], .85), lerp(q.a.j.h1[1], q.a.j.tip[1], .85), 52 * k, q.red ? CORAL : ICE, .55, true); }
    },
    // Ribbon left by a blade.
    slash(g, a, c = [1, 1, 1], life = .13) {
      const tr = a.trail, now = G.t; while (tr.length && now - tr[0][4] > life) tr.shift(); if (tr.length < 2) return;
      for (let i = 1; i < tr.length; i++) { const p = tr[i - 1], q = tr[i], u = 1 - (now - p[4]) / life, w = 1 - (now - q[4]) / life, k0 = u * u * .62, k1 = w * w * .62, m = (s, k) => [c[0] * s, c[1] * s, c[2] * s, k, 2], ix = lerp(p[0], p[2], 1 - u * .8), iy = lerp(p[1], p[3], 1 - u * .8), jx = lerp(q[0], q[2], 1 - w * .8), jy = lerp(q[1], q[3], 1 - w * .8); g.quad(ix, iy, jx, jy, q[2], q[3], p[2], p[3], m(.3, 0), m(.3, 0), m(1.1, k1), m(1.1, k0)); }
    },
    flame(g, x, y, s, t) {
      const tongue = (w, h, c, ph) => { const b = Math.sin(t * 9 + ph) * w * .22, d = Math.sin(t * 13.7 + ph * 2) * w * .3; g.blob([x - w, y - h * .16, x - w * .7, y - h * .02, x + w * .7, y - h * .02, x + w, y - h * .16, x + w * .5 + b * .5, y - h * .5, x + d, y - h * (1 + .1 * Math.sin(t * 17 + ph)), x - w * .5 + b, y - h * .55], c, 3); };
      tongue(7 * s, 27 * s, [1.2, .42, .16, .9, 1], 0); tongue(5 * s, 20 * s, [1.5, .74, .26, 1, 1], 1.4); tongue(2.8 * s, 12 * s, [1.9, 1.5, .85, 1, 1], 3);
    },
    // Ambient snowfall lives in camera space and wraps around it.
    weather(cam, vw, vh, amt, wind) {
      const n = Math.min(620, 210 * amt | 0), w = vw + 160, h = vh + 160, c = tintSnow(WHITE), st = Math.abs(wind) > 260;
      for (let i = 0; i < n; i++) {
        const z = .35 + hash1(i * 3.1) * 1.25, fx = hash1(i * 1.7) * w + drift * (.55 + z * .5) - cam.x * z + Math.sin(G.t * (.6 + hash1(i)) + i) * 16, fy = hash1(i * 2.3) * h + dropY * (38 + 46 * z) * (st ? 2.4 : 1) - cam.y * z;
        const x = cam.x - w / 2 + ((fx % w) + w) % w, y = cam.y - h / 2 + ((fy % h) + h) % h, r = (z > 1.45 ? 5 : 1.3) * z * (vh / 720) * 1.25, a = z > 1.45 ? .22 : .8;
        if (st && z < 1.45) R.spr(x, y, r * 4.6, c, a * .55, false, r * .75, .22 * -sign(wind)); else R.spr(x, y, r, c, a);
      }
    }
  };
  const tintSnow = c => { const p = G.pal; return [lerp(p.lit[0], 1, .25) * c[0], lerp(p.lit[1], 1, .25) * c[1], lerp(p.lit[2], 1, .25) * c[2]]; };
  return api;
})();
