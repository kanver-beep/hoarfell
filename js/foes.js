'use strict';
// The rimebound: raiders, archers, wolves, a captain and the Tollkeeper.
// glints: when the warning flash shows. White can be parried or blocked. Red must be dodged or jumped.
const FM = {
  over: { dur: 1.28, lock: .50, glints: [.36], wins: [[.59, .69]], adv: [[.50, .64, 320]], dmg: 18, reach: 62, kb: 230,
    keys: [[.32, { hx: -4, hy: 1, tl: -.24, ax: -6, ay: -18, wa: -2.45, bx: 9, by: 3, f1: 8, f2: -10 }, 'out'], [.55, { hx: -6, hy: 0, tl: -.32, ax: -8, ay: -18, wa: -2.8, bx: 10, by: 1, f1: 7, l1: 5, f2: -11 }], [.645, { hx: 12, hy: 9, tl: .54, ax: 20, ay: 12, wa: .95, bx: -9, by: 9, f1: 20, f2: -12 }, 'in'], [.95, { hx: 12, hy: 10, tl: .56, ax: 18, ay: 15, wa: 1.15, bx: -9, by: 10, f1: 20, f2: -12 }], [1.28, {}]] },
  double: { dur: 1.6, lock: .95, glints: [.26, .74], wins: [[.47, .56], [.96, 1.06]], adv: [[.38, .52, 300], [.86, 1.0, 340]], dmg: 14, reach: 62, kb: 170,
    keys: [[.38, { hx: -5, hy: 5, tl: .05, ax: -14, ay: 2, wa: -3.1, bx: 12, by: 5, f1: 9, f2: -11 }, 'out'], [.53, { hx: 8, hy: 7, tl: .42, ax: 20, ay: 8, wa: .5, bx: -9, by: 8, f1: 17, f2: -11 }, 'in'], [.86, { hx: 5, hy: 8, tl: .34, ax: 2, ay: 20, wa: 2.1, bx: 8, by: 9, f1: 14, f2: -12 }], [1.02, { hx: 10, hy: 2, tl: -.02, ax: 17, ay: -13, wa: -1.2, bx: -8, by: 12, f1: 20, f2: -12 }, 'in'], [1.25, { hx: 9, hy: 2, tl: -.08, ax: 8, ay: -18, wa: -1.8, bx: -8, by: 12, f1: 20, f2: -12 }], [1.6, {}]] },
  lunge: { dur: 1.45, lock: .56, glints: [.38], wins: [[.62, .80]], adv: [[.56, .78, 720]], dmg: 20, reach: 60, kb: 260,
    keys: [[.40, { hx: -8, hy: 11, tl: .26, ax: -13, ay: 3, wa: -2.9, bx: 13, by: 4, f1: 11, f2: -14 }, 'out'], [.57, { hx: -9, hy: 13, tl: .30, ax: -14, ay: 3, wa: -3.05, bx: 14, by: 4, f1: 11, f2: -15 }], [.74, { hx: 14, hy: 6, tl: .55, ax: 21, ay: 8, wa: .6, bx: -11, by: 4, f1: 24, l1: 2, f2: -17 }, 'in'], [1.08, { hx: 14, hy: 11, tl: .6, ax: 17, ay: 16, wa: 1.2, bx: -10, by: 8, f1: 23, f2: -15 }], [1.45, {}]] },
  sweep: { dur: 1.75, lock: .82, glints: [.52], red: 1, wins: [[.90, 1.06]], adv: [[.84, 1.02, 520]], dmg: 27, reach: 84, kb: 420, big: 1, armor: 1,
    keys: [[.45, { hx: -7, hy: 9, tl: .1, ax: -14, ay: 9, wa: 2.9, bx: 9, by: 8, f1: 11, f2: -14 }, 'out'], [.86, { hx: -9, hy: 11, tl: .06, ax: -15, ay: 9, wa: 3.15, bx: 9, by: 8, f1: 11, f2: -15 }], [1.0, { hx: 13, hy: 9, tl: .46, ax: 22, ay: 7, wa: .12, bx: -9, by: 8, f1: 24, f2: -15 }, 'in'], [1.35, { hx: 13, hy: 8, tl: .3, ax: 14, ay: -8, wa: -1.2, bx: -9, by: 8, f1: 24, f2: -15 }, 'out'], [1.75, {}]] },
  // Tollkeeper
  bsweep: { dur: 1.55, lock: .62, glints: [.44], wins: [[.70, .84]], adv: [[.62, .80, 420]], dmg: 22, reach: 128, kb: 360, armor: 1, next: 'bback',
    keys: [[.44, { hx: -6, hy: 6, tl: -.05, ax: -14, ay: 5, wa: -2.9, f1: 11, f2: -13 }, 'out'], [.65, { hx: -8, hy: 7, tl: -.08, ax: -15, ay: 5, wa: -3.1, f1: 11, f2: -14 }], [.79, { hx: 11, hy: 8, tl: .48, ax: 20, ay: 8, wa: .35, f1: 22, f2: -13 }, 'in'], [1.02, { hx: 10, hy: 9, tl: .5, ax: 11, ay: 17, wa: 1.5, f1: 22, f2: -13 }, 'out'], [1.55, {}]] },
  bback: { dur: 1.45, lock: .42, glints: [.26], wins: [[.52, .66]], adv: [[.44, .62, 380]], dmg: 20, reach: 124, kb: 340, armor: 1,
    keys: [[.40, { hx: 6, hy: 10, tl: .42, ax: 0, ay: 20, wa: 2.4, f1: 16, f2: -12 }, 'out'], [.60, { hx: 11, hy: 2, tl: .02, ax: 17, ay: -11, wa: -1.0, f1: 20, f2: -13 }, 'in'], [.90, { hx: 10, hy: 1, tl: -.12, ax: 5, ay: -18, wa: -2.2, f1: 20, f2: -13 }, 'out'], [1.45, {}]] },
  bslam: { dur: 2.05, lock: .80, glints: [.62], red: 1, wins: [[.94, 1.05]], adv: [[.84, .98, 260]], slam: .985, dmg: 32, reach: 122, kb: 460, big: 1, armor: 1,
    keys: [[.55, { hx: -3, hy: -3, tl: -.34, ax: -4, ay: -21, wa: -2.1, f1: 9, f2: -11 }, 'out'], [.88, { hx: -5, hy: -4, tl: -.42, ax: -6, ay: -21, wa: -2.6, f1: 8, l1: 7, f2: -12 }], [.985, { hx: 13, hy: 13, tl: .66, ax: 20, ay: 14, wa: 1.02, f1: 21, f2: -14 }, 'in'], [1.55, { hx: 13, hy: 14, tl: .68, ax: 20, ay: 15, wa: 1.06, f1: 21, f2: -14 }], [2.05, {}]] },
  bleap: { dur: 1.9, lock: .5, glints: [.36], red: 1, wins: [], leap: .56, dmg: 30, reach: 112, kb: 460, big: 1, armor: 1,
    keys: [[.52, { hx: -4, hy: 14, tl: .5, ax: -12, ay: 6, wa: -2.8, f1: 11, f2: -12 }, 'out'], [.75, { hx: 0, hy: -2, tl: -.3, ax: -4, ay: -21, wa: -2.4, f1: 9, l1: 10, f2: -9, l2: 4 }], [1.9, { hx: 0, hy: -2, tl: -.3, ax: -4, ay: -21, wa: -2.4, f1: 9, l1: 10, f2: -9, l2: 4 }]] },
  bcharge: { dur: 2.0, lock: .72, glints: [.46], red: 1, wins: [[.76, 1.55]], adv: [[.74, 1.55, 640]], dmg: 24, reach: 54, kb: 480, big: 1, armor: 1, plough: 1,
    keys: [[.55, { hx: -8, hy: 9, tl: .5, hd: .4, ax: -13, ay: 9, wa: 2.75, f1: 12, f2: -15 }, 'out'], [.78, { hx: 8, hy: 9, tl: .92, hd: .35, ax: -14, ay: 5, wa: 2.9, f1: 14, f2: -13 }], [1.55, { hx: 8, hy: 9, tl: .92, hd: .35, ax: -14, ay: 5, wa: 2.9, f1: 14, f2: -13 }], [2.0, {}]] },
  bspike: { dur: 1.9, lock: .5, glints: [.4], red: 1, wins: [], spikes: .82, dmg: 22, reach: 0, kb: 200, armor: 1,
    keys: [[.60, { hx: -2, hy: -5, tl: -.2, ax: 7, ay: -20, wa: -1.5, f1: 9, f2: -11 }, 'out'], [.82, { hx: 5, hy: 12, tl: .34, ax: 15, ay: 14, wa: 1.5, f1: 12, f2: -12 }, 'in'], [1.45, { hx: 5, hy: 12, tl: .36, ax: 15, ay: 14, wa: 1.5, f1: 12, f2: -12 }], [1.9, {}]] }
};

class Foe extends Actor {
  constructor(o) { super({ aggro: false, cool: rnd(.5, 1.2), hurtN: 0, hurtT: 9, tempo: 1, mass: 1, xp: 12, sight: 440, spd: 150, range: 108, st: 'idle', seenT: 0, ...o }); this.home = this.x; this.f = -1; this.cape = new Chain(7, 6.2 * this.S); }
  onStep() { if (Math.abs(this.x - G.hero.x) < 500) Fx.track(this.x + this.f * 9, 5 * this.S, .18); }
  onLand(imp) { Fx.puff(this.x, this.y - 3, 6 + imp / 90, { r: 11 * this.S, sp: 90 }); if (this.st === 'air') { this.go('down'); this.gs *= .7; } }
  get dist() { return Math.abs(G.hero.x - this.x); }
  get angry() { return this.st === 'atk' && this.mv?.red; }
  stagger(p, dir) { if (this.dead) return; this.flash = .1; this.addPost(p); if (this.st !== 'broken' && this.mass < 2) { this.go('hurt'); this.stun = .55; this.gs = dir * 260; } }
  addPost(n) { this.post += n; this.postT = 0; if (this.post >= this.maxPost && !this.dead && this.st !== 'broken') { this.post = this.maxPost; this.mv = null; this.go('broken'); this.gs = 0; Au.play.brk(); Fx.ring(this.x, this.mid, 80 * this.S, Fx.GOLD, .45, 18); G.slow(.4, .25); G.ui.teach('break'); } }
  parried() { this.trail.length = 0; this.mv = null; this.go('hurt'); this.stun = .8; this.gs = -this.f * 240; this.addPost(this.kind === 'boss' ? 26 : 34); this.cool = .5; }
  hit(m, dir, dmg, post) {
    const arm = this.st === 'atk' && this.mv && (this.mv.armor || this.t > (this.mv.glints[0] ?? 0)) && !(m.big && this.mass < 2), was = this.st; this.hp -= dmg; this.flash = .07; this.hurtN = this.hurtT < 1.1 ? this.hurtN + 1 : 1; this.hurtT = 0; this.aggro = true;
    if (this.hp <= 0) { this.die(dir, m); return; } this.addPost(post); if (this.st === 'broken' && was !== 'broken') return; if (was === 'broken') { this.t += .1; return; }
    if (this.mass >= 2 || arm) { this.gs += dir * m.kb * .12; return; }
    this.mv = null; this.trail.length = 0; const k = 1 / this.mass; if (m.up && this.mass < 1.6 || !this.ground) { this.ground = false; this.vy = -Math.max(260, (m.up || 240) * k); this.vx = dir * m.kb * (m.air ? .5 : .7) * k; this.go('air'); } else { this.gs = dir * m.kb * k; this.stun = m.big ? .52 : .32; this.go('hurt'); }
  }
  die(dir, m = {}) { this.hp = 0; this.dead = true; this.mv = null; this.go('dead'); this.f = -dir; this.gs = dir * (m.kb || 160) * 1.1; if (this.ground && this.mass < 2) { this.ground = false; this.vx = dir * Math.max(180, (m.kb || 160) * .8); this.vy = -210; } G.onKill(this); }
  executed(dir) { this.die(dir, { kb: 260 }); this.t = .2; }
  burst() { this.gone = true; Au.play.shatter(); const s = this.S; Fx.shards(this.x, this.mid, 26 * s | 0, this.vx * .5, -120, 300, s); Fx.puff(this.x, this.mid, 14, { r: 16 * s, sp: 130, a: .5 }); Fx.ring(this.x, this.mid, 70 * s, Fx.ICE, .4, 14); const n = Math.min(12, Math.ceil(this.xp / 3)); for (let i = 0; i < n; i++) Fx.mote(this.x, this.mid, this.xp / n); }
  tick(dt) { this.t += dt * (this.st === 'atk' ? this.tempo : 1); this.flash -= dt; this.hurtT += dt; this.postT += dt; this.cool -= dt; if (this.postT > 1.8 && this.st !== 'broken') this.post = Math.max(0, this.post - this.maxPost * .16 * dt); }
  begin(k) { this.mv = FM[k]; this.mk = k; Object.assign(this.from, this.cur); this.from.wa = nearAngle(this.cur.wa, this.mv.keys[0][1].wa ?? 0); this.gl = 0; this.hitN = -1; this.trail.length = 0; this.fired = false; this.go('atk'); }
  runMove(dt, s) {
    const m = this.mv, h = G.hero, t = this.t; if (t < m.lock && !(m.wins[0] && t > m.wins[0][0] - .06 && t < m.wins[0][1] + .08)) this.f = sign(h.x - this.x);
    if (this.gl < m.glints.length && t >= m.glints[this.gl]) { this.gl++; Fx.glint(this, m.red); Au.play.glint(m.red); if (m.red) G.ui.teach('red'); }
    keyPose(this.cur, this.from, m.keys, t); let v = 0; for (const [a, b, q] of m.adv || []) if (t >= a && t < b) v = q * (1 + clamp(s * this.f, -.5, .6) * .8); if (v && !m.plough && this.dist < 34 + this.w) v *= .1; if (this.ground) this.gs = v ? this.f * v * this.tempo : damp(this.gs, 0, 11, dt);
    const wi = m.wins.findIndex(w => t >= w[0] - .02 && t <= w[1] + .03); if (wi >= 0) { this.mark(); if (this.sw !== wi || t < .1) { this.sw = wi; if (!m.plough) m.big ? Au.play.heavy() : Au.play.whoosh(.75); } const w = m.wins[wi]; if (t >= w[0] && t <= w[1] && this.hitN !== wi && this.reaches(m.reach)) { this.hitN = wi; const r = G.foeHits(this, m); if (r === 'parry') return this.parried(); if (r === 'miss') this.hitN = m.plough ? -1 : wi; } } else this.sw = -1;
    if (m.plough && v) { Fx.puff(this.x + this.f * 20, this.y - 6, 1, { r: 16, a: .5, vx: this.f * 200, vy: -110, sp: 90 }); if (Math.random() < dt * 40) Fx.track(this.x, 12, .3); }
    this.special?.(m, t); if (t >= m.dur) { const nx = m.next && this.phase > 1 && Math.random() < .75 && this.dist < 200 ? m.next : null; this.mv = null; if (nx) this.begin(nx); else { this.go('stalk'); this.cool = rnd(.7, 1.6) / this.tempo; } }
  }
  reaches(r) { const h = G.hero, dx = (h.x - this.x) * this.f; return dx > -18 - this.w * .5 && dx < r + 11 && Math.abs(h.mid - this.mid) < 34 + this.tall * .5; }
  // Shared reactions for two-legged foes. Returns true while one is playing.
  react(dt, s) {
    switch (this.st) {
      case 'hurt': if (this.ground) this.gs += (-this.gs * 5.2 + s * 420) * dt; this.pose({ hx: -5, hy: 3, tl: -.36, hd: -.3, ax: -7, ay: 4, wa: 2.1, bx: 12, by: 2, f1: 10, f2: -9 }, 22, dt); if (this.t > this.stun) { this.go('stalk'); if (this.hurtN >= 3 && this.hop) { this.hurtN = 0; this.hopBack(); } } return true;
      case 'air': this.gScale = .85; this.flat = true; this.py = -18; this.rot = damp(this.rot, -1.25, 5, dt); this.pose({ tl: -.3, hd: -.3, ax: -6, ay: -14, wa: -2.4, bx: 8, by: -12, f1: 14, l1: 9, f2: 3, l2: 3 }, 14, dt); return true;
      case 'down': this.gScale = 1; this.flat = this.t < .55; this.py = -4; this.gs += (-this.gs * 3.4 + s * 700) * dt; this.rot = this.t < .55 ? damp(this.rot, -1.42 + s * this.f * .8, 16, dt) : damp(this.rot, 0, 13, dt); this.pose(this.t < .55 ? { hy: 2, tl: -.1, ax: -4, ay: -8, wa: -2, bx: 8, by: 8, f1: 6, f2: 0 } : { hy: 13, tl: .5 }, 14, dt); if (this.t > .85) { this.rot = 0; this.go('stalk'); this.cool = Math.max(this.cool, .35); } return true;
      case 'broken': this.gs = damp(this.gs, 0, 8, dt); this.pose({ hx: -2, hy: 15 + Math.sin(this.t * 5) * .6, tl: .5, hd: .45, ax: 6, ay: 19, wa: 1.5, bx: 3, by: 20, f1: 12, f2: -13 }, 12, dt); if (this.t > (this.kind === 'boss' ? 3.4 : 2.7)) { this.post = 0; this.go('stalk'); this.cool = .4; } return true;
      case 'exec': this.gs = 0; this.pose({ hx: -2, hy: 12, tl: -.25 - Math.min(.3, this.t * .4), hd: -.4, ax: -8, ay: 14, wa: 1.9, bx: -6, by: 14, f1: 11, f2: -12 }, 10, dt); return true;
      case 'dead': this.gScale = 1; this.flat = true; this.py = -18; if (this.ground) this.gs = damp(this.gs, 0, 4, dt); this.rot = damp(this.rot, -1.3, 7, dt); this.pose({ tl: -.3, ax: -8, ay: -10, wa: -2.4, bx: 9, by: -10, f1: 12, l1: 6, f2: 2 }, 12, dt); if (this.t > .42) this.burst(); return true;
    } return false;
  }
  hopBack() { this.go('hop'); this.ground = false; this.vx = -this.f * 300; this.vy = -250; this.y -= 2; }
  see() { const h = G.hero; if (!this.aggro && !h.dead && this.dist < this.sight && Math.abs(h.y - this.y) < 300) { this.aggro = true; this.go('alert'); } return this.aggro; }
  wrap(dt) { this.move(dt); if (T.inGap(this.x) && this.y > T.flat(this.x) + 400 && !this.gone) { if (!this.dead) { this.dead = true; G.onKill(this); } this.gone = true; for (let i = 0; i < 4; i++) Fx.mote(G.hero.x + rnd(-60, 60), G.hero.mid - 60, this.xp / 4); } this.swing(dt); this.solve(); const a = this.F(20, -7); this.cape.step(a[0], a[1], this.f, dt, G.wind * .7, 0, 760, 5, .7); }
}

class Raider extends Foe {
  constructor(o) { super({ kind: 'raider', S: 1.12, hp: 86, maxHp: 86, maxPost: 62, w: 13, tall: 70, blade: 40, xp: 12, hop: 1, spd: 158, ...o }); this.draw = drawRaider; }
  update(dt) {
    this.tick(dt); const s = T.slope(this.x), h = G.hero, dx = h.x - this.x, d = Math.abs(dx), dir = sign(dx); this.flat = false; this.gScale = 1; if (this.react(dt, s)) return this.wrap(dt); this.rot = 0; let k = 12;
    switch (this.st) {
      case 'idle': this.gs = damp(this.gs, Math.sin(G.t * .35 + this.home) > .6 ? this.f * 34 : 0, 5, dt); if (Math.abs(this.x - this.home) > 60) this.f = sign(this.home - this.x); this.loco(false, dt); if (this.see()) Au.play.growl(); break;
      case 'alert': this.f = dir; this.gs = damp(this.gs, 0, 10, dt); Object.assign(this.tp, STANCE, { hy: -1, tl: -.12, ax: 12, ay: -12, wa: -1.3 }); if (this.t > .5) this.go('stalk'); break;
      case 'hop': this.pose({ hy: 4, tl: .1, f1: 11, l1: 6, f2: -8, l2: 9 }, 14, dt); if (this.ground && this.t > .1) { this.go('stalk'); this.cool = Math.min(this.cool, .3); } return this.wrap(dt);
      case 'guard': this.f = dir; this.gs = damp(this.gs, dir * 40, 6, dt); Object.assign(this.tp, STANCE, { hx: -2, hy: 5, tl: .04, ax: 13, ay: 0, wa: -1.5, bx: 15, by: 8 }); k = 20; if (this.t > this.gT) { this.go('stalk'); if (d < 90 && G.may(this)) this.begin('over'); } break;
      case 'stalk': {
        this.f = dir; if (h.dead) { this.gs = damp(this.gs, 0, 6, dt); this.loco(false, dt); break; } const lead = G.may(this), want = lead ? this.range - 20 : this.range + 62; let v = d > want + 18 ? dir * this.spd * (d > 260 ? 1.3 : .7) : d < want - 24 ? -dir * this.spd * .55 : Math.sin(G.t * 1.4 + this.home) * 38;
        for (const e of G.foes) if (e !== this && !e.dead && Math.abs(e.x - this.x) < 44) v += sign(this.x - e.x || rnd(-1, 1)) * 90; this.gs = damp(this.gs, v * (1 + clamp(s * sign(v), -.5, .5) * .5), 6, dt); this.loco(true, dt);
        if (h.st === 'atk' && d < 96 && Math.random() < dt * (this.kind === 'captain' ? 5 : 2.4) && this.hurtT > .8) { this.go('guard'); this.gT = rnd(.5, .9); break; } if (this.cool <= 0 && lead && Math.abs(h.y - this.y) < 130) { const up = s * dir > .12; if (d < 96) this.begin(this.pickNear()); else if (d < (up ? 270 : 215) && Math.random() < .7) this.begin('lunge'); else if (d < 230) this.cool = .25; } break;
      }
      case 'atk': this.runMove(dt, s); return this.wrap(dt);
    } if (k) this.blend(k, dt); this.wrap(dt);
  }
  pickNear() { return G.hero.st === 'tea' ? 'lunge' : Math.random() < .52 ? 'over' : 'double'; }
}
class Captain extends Raider {
  constructor(o) { super({ kind: 'captain', name: 'Rime Captain', S: 1.34, hp: 250, maxHp: 250, maxPost: 120, w: 16, tall: 84, blade: 58, mass: 1.7, xp: 36, spd: 170, range: 122, ...o }); }
  pickNear() { const r = Math.random(); return r < .36 ? 'sweep' : r < .68 ? 'double' : 'over'; }
}
class Archer extends Foe {
  constructor(o) { super({ kind: 'archer', S: 1.04, hp: 50, maxHp: 50, maxPost: 40, w: 11, tall: 64, xp: 10, sight: 640, hop: 1, spd: 165, range: 330, blade: 4, ...o }); this.draw = drawArcher; this.pull = 0; this.aim = [-1, 0]; }
  update(dt) {
    this.tick(dt); const s = T.slope(this.x), h = G.hero, dx = h.x - this.x, d = Math.abs(dx), dir = sign(dx); this.flat = false; this.gScale = 1; if (this.st !== 'shoot') this.pull = damp(this.pull, 0, 20, dt); if (this.react(dt, s)) return this.wrap(dt); this.rot = 0; const bow = { ax: 12, ay: 6, bx: 16, by: 6, wa: 0 };
    const tt = clamp(d / 760, .12, 1), ty = (h.mid - (this.y - 44)) / tt - .5 * 300 * tt, tx = dx / tt, tl = Math.hypot(tx, ty) || 1;
    switch (this.st) {
      case 'idle': this.f = -1; this.loco(false, dt); Object.assign(this.tp, bow, { by: 16 }); this.see(); break; case 'alert': this.f = dir; Object.assign(this.tp, STANCE, bow); if (this.t > .35) this.go('stalk'); break;
      case 'hop': this.pose({ ...bow, hy: 4, f1: 11, l1: 6, f2: -8, l2: 9 }, 14, dt); if (this.ground && this.t > .1) { this.go('stalk'); this.cool = Math.min(this.cool, .15); } return this.wrap(dt);
      case 'stalk': { this.f = dir; const v = h.dead ? 0 : d > 440 ? dir * this.spd : d < 190 ? -dir * this.spd * .9 : 0; this.gs = damp(this.gs, v, 6, dt); this.loco(true, dt); Object.assign(this.tp, bow); this.aim = [damp(this.aim[0], dir, 9, dt), damp(this.aim[1], .15, 9, dt)]; if (d < 96 && this.cool < .6 && Math.random() < dt * 4) this.hopBack(); if (this.cool <= 0 && d < 620 && !h.dead && G.may(this)) { this.go('shoot'); this.gl = 0; this.fired = false; } break; }
      case 'shoot': {
        this.f = dir; this.gs = damp(this.gs, 0, 10, dt); const u = this.t; if (u < .92) this.aim = [damp(this.aim[0], tx / tl, 14, dt), damp(this.aim[1], ty / tl, 14, dt)]; const a = this.aim; this.pull = u < .95 ? smooth(.2, .75, u) : 0; Object.assign(this.tp, STANCE, { hx: -2, hy: 3, tl: -.04, bx: 21 * Math.abs(a[0]) + 1, by: 21 * a[1], ax: lerp(16, -6, this.pull) * Math.abs(a[0]), ay: lerp(16, -6, this.pull) * a[1], f1: 11, f2: -11 }); this.blend(20, dt);
        if (u > .66 && !this.gl) { this.gl = 1; this.j.tip = [this.j.h2[0] + a[0] * 18, this.j.h2[1] + a[1] * 18]; Fx.glint(this); Au.play.glint(); } if (u > .95 && !this.fired) { this.fired = true; Au.play.bow(); G.shots.push({ k: 'arrow', x: this.j.h2[0], y: this.j.h2[1], vx: a[0] * tl, vy: a[1] * tl, t: 0, by: this }); } if (u > 1.25) { this.go('stalk'); this.cool = rnd(1.1, 2.2); } this.wrap(dt); return;
      }
    } this.blend(14, dt); this.wrap(dt);
  }
}
class Wolf extends WolfBody {
  constructor(o) { super({ kind: 'wolf', hp: 46, maxHp: 46, maxPost: 36, mass: .9, xp: 8, sight: 520, spd: 330, st: 'idle', cool: rnd(.3, 1), aggro: false, hurtN: 0, hurtT: 9, tempo: 1, ...o }); this.home = this.x; this.f = -1; this.side = 1; this.cape = this.tail; }
  onStep() { }
  onLand(imp) { Fx.puff(this.x, this.y - 3, 7, { r: 10, vx: this.vx * .2 }); if (this.st === 'air') { this.go('down'); } else if (this.st === 'atk') { this.go('skid'); } }
  hopBack() { }
  update(dt) {
    this.tick(dt); const s = T.slope(this.x), h = G.hero, dx = h.x - this.x, d = Math.abs(dx), dir = sign(dx), k = this.k; let cr = 0, st = 0, hd = 0, jaw = 0, q = 10; this.gScale = 1; const run = v => { this.gs = damp(this.gs, v * (1 + clamp(s * sign(v), -.5, .5) * .5), 5, dt); if (Math.abs(this.gs) > 12) this.ph += Math.abs(this.gs) * dt / (Math.abs(this.gs) > 150 ? 13 : 8); };
    switch (this.st) {
      case 'idle': run(0); hd = .35 + Math.sin(G.t * 1.3 + this.home) * .08; if (this.see()) { if (Math.random() < .5) Au.play.howl(); else Au.play.growl(); } break; case 'alert': this.f = dir; hd = -.7; jaw = .5; if (this.t > .45) this.go('stalk'); break;
      case 'stalk': { const lead = G.may(this); if (this.t > 1.8) { this.t = 0; this.side = Math.random() < .5 ? -1 : 1; } const goal = h.x + this.side * (lead ? 150 : 250), g = goal - this.x; if (Math.abs(g) > 30) { const v = sign(g) * (Math.abs(g) > 130 ? this.spd : 120); run(v); this.f = sign(this.gs || g); } else { run(0); this.f = dir; hd = .3; cr = .35; } if (this.cool <= 0 && lead && !h.dead && d > 80 && d < 250 && Math.abs(h.y - this.y) < 150) { this.f = dir; this.go('atk'); this.mv = { dmg: 13, kb: 200, glints: [.2] }; this.gl = 0; this.leapt = false; this.bit = false; } break; }
      case 'atk': { const m = this.mv; if (!this.leapt) { this.f = dir; run(0); cr = 1; hd = .25; jaw = .35; q = 16; if (this.t > .22 && !this.gl) { this.gl = 1; Fx.glint(this); Au.play.glint(); } if (this.t > .50) { this.leapt = true; this.ground = false; this.y -= 3; this.vx = dir * clamp(d * 2.1, 330, 620); this.vy = -290 + clamp((h.y - this.y) * 1.3, -170, 120); Au.play.growl(); Fx.puff(this.x, this.y, 8, { r: 10 }); } } else { st = 1; jaw = 1; hd = -.1; q = 20; this.gScale = .92; if (!this.bit && Math.abs(h.x - this.x - this.f * 14) < 32 && Math.abs(h.mid - this.mid) < 46) { this.bit = true; const r = G.foeHits(this, m); if (r === 'parry') { this.addPost(40); if (this.st !== 'broken') { this.go('air'); } this.vx = -this.f * 260; this.vy = -230; } else if (r !== 'miss') { this.vx *= .25; } } } break; }
      case 'skid': this.gs = damp(this.gs, 0, 4.5, dt); cr = .5; if (this.t > .55) { this.go('stalk'); this.t = 0; this.side = this.f; this.cool = rnd(.9, 2); } break; case 'hurt': this.gs += (-this.gs * 5 + s * 400) * dt; cr = .4; hd = .6; jaw = .6; q = 18; if (this.t > this.stun) { this.go('stalk'); this.cool = Math.max(this.cool, .4); } break;
      case 'air': st = .4; hd = .6; k.up = 0; break; case 'down': this.gs += (-this.gs * 3 + s * 700) * dt; cr = 1.55; hd = .5; if (this.t > .8) { this.go('stalk'); this.cool = .6; } break; case 'broken': if (this.ground) this.gs = damp(this.gs, 0, 6, dt); cr = 1.5; hd = .75 + Math.sin(this.t * 6) * .05; if (this.t > 2.6) { this.post = 0; this.go('stalk'); } break; case 'exec': this.gs = 0; cr = 1.3; hd = -.5; jaw = .8; break;
      case 'dead': cr = 1.2; hd = .5; if (this.ground) this.gs = damp(this.gs, 0, 4, dt); if (this.t > .38) this.burst(); break;
    } k.cr = damp(k.cr, cr, q, dt); k.st = damp(k.st, st, q, dt); k.hd = damp(k.hd, hd, q, dt); k.jaw = damp(k.jaw, jaw, q, dt); this.move(dt); if (T.inGap(this.x) && this.y > T.flat(this.x) + 400 && !this.gone) { if (!this.dead) { this.dead = true; G.onKill(this); } this.gone = true; } this.solve(); const a = this.F(-7, 4); this.tail.step(a[0], a[1], this.f, dt, G.wind * .3 - this.f * 60, -60, 240, 6, .5);
  }
}
for (const k of ['stagger', 'addPost', 'hit', 'die', 'executed', 'burst', 'tick', 'see']) Wolf.prototype[k] = Foe.prototype[k];
Object.defineProperty(Wolf.prototype, 'dist', { get() { return Math.abs(G.hero.x - this.x); } });

class Boss extends Foe {
  constructor(o) { super({ kind: 'boss', name: 'The Tollkeeper', S: 2.05, hp: 900, maxHp: 900, maxPost: 230, w: 26, tall: 126, blade: 50, mass: 3, xp: 120, spd: 130, range: 150, two: 17, phase: 1, st: 'wait', ...o, B: { hip: 27, tor: 20, neck: 11, leg: 14.6, arm: 13.4 } }); this.draw = drawBoss; this.dig = -16; this.last = ''; }
  onStep() { if (this.dist < 700) { G.cam.shake(2.2); Au.play.land(.7); Fx.puff(this.x + this.f * 14, this.y - 3, 4, { r: 13 }); Fx.track(this.x + this.f * 14, 12, .26); } }
  onLand(imp) { if (this.st !== 'atk') return; this.slamAt(this.x + this.f * 70); this.mv = null; this.go('land'); }
  slamAt(x, waves = true) { G.cam.shake(15); G.stop(.07); Au.play.boom(1); const y = T.h(x); Fx.ring(x, y - 8, 190, Fx.WHITE, .5, 26, .35); Fx.puff(x, y - 6, 34, { r: 24, sp: 300, vy: -150, a: .6, life: 1 }); Fx.spray(x, y - 8, 40, 0, -330, 330); G.light(x, y - 40, 400, .7, [.6, .85, 1], .4); if (waves) for (const d of this.phase > 1 ? [-1, 1] : [this.f]) G.shots.push({ k: 'shock', x: x + d * 30, d, v: 390, t: 0, life: 1.5 }); if (Math.abs(G.hero.x - x) < 84 && G.hero.y > y - 60) G.foeHits(this, { dmg: 30, kb: 460, big: 1, red: 1 }); }
  special(m, t) {
    if (m.slam && t >= m.slam && !this.fired) { this.fired = true; this.slamAt(this.x + this.f * 104); }
    if (m.leap && t >= m.leap && !this.fired) { this.fired = true; const d = clamp(G.hero.x - this.x - this.f * 60, -560, 560); this.ground = false; this.y -= 3; const vy = -640, tt = 2 * -vy / GRAV + .04; this.vy = vy; this.vx = d / tt; Fx.puff(this.x, this.y, 20, { r: 20, sp: 200 }); Au.play.heavy(); }
    if (m.spikes && t >= m.spikes && !this.fired) { this.fired = true; G.cam.shake(9); Au.play.boom(.7); const n = this.phase > 1 ? 9 : 7; for (let i = 0; i < n; i++) G.shots.push({ k: 'spike', x: this.x + this.f * (84 + i * 58), t: -i * .085, h: 58 + rnd(20), s: rnd(9) }); }
  }
  hit(m, dir, dmg, post) { super.hit(m, dir, dmg, post); if (!this.dead && this.phase === 1 && this.hp < this.maxHp * .5) this.enrage(); }
  enrage() { this.phase = 2; this.tempo = 1.14; this.post = 0; this.mv = null; this.go('roar'); }
  executed(dir) { this.hp -= 170; this.post = 0; this.flash = .2; Fx.shards(this.x, this.mid, 34, dir * 200, -260, 380, 1.5); Au.play.shatter(); if (this.hp <= 0) { this.die(dir, { kb: 0 }); G.slow(.18, 1.6); return; } this.phase === 1 && this.hp < this.maxHp * .62 ? this.enrage() : this.go('roar'); }
  update(dt) {
    this.tick(dt); const s = T.slope(this.x), h = G.hero, dx = h.x - this.x, d = Math.abs(dx), dir = sign(dx); this.flat = false; this.gScale = 1;
    if (this.st === 'dead') { this.gs = 0; this.pose({ hx: 2, hy: 16, tl: .75, hd: .6, ax: 12, ay: 18, wa: 1.2, f1: 13, f2: -15 }, 4, dt); if (Math.random() < dt * 40) { Fx.add({ k: 2, x: this.x + rnd(-40, 40), y: this.mid + rnd(-50, 50), vy: rnd(-160, -40), d: 1, r: 1.6, c: Fx.ICE, life: .7 }); } this.flash = this.t > 1.5 ? .1 : this.flash; if (this.t > 1.75) { G.cam.shake(16); Au.play.boom(1); Fx.ring(this.x, this.mid, 420, Fx.GOLD, 1.1, 60); this.burst(); this.burst(); } return this.wrap(dt); }
    if (this.react(dt, s)) return this.wrap(dt); this.rot = 0; const idle = { ax: 6, ay: 15, wa: -1.05, f1: 11, f2: -11, hy: 3 + Math.sin(G.t * 1.7), tl: .14 };
    switch (this.st) {
      case 'wait': this.f = -1; this.gs = 0; Object.assign(this.tp, STANCE, { ax: 13, ay: 12, wa: 1.52, hy: 1 + Math.sin(G.t * 1.2) * .7, tl: .08, hd: .2, f1: 9, f2: -9 }); break;
      case 'roar': this.f = dir; this.gs = damp(this.gs, 0, 8, dt); Object.assign(this.tp, STANCE, { hy: -2, tl: this.t < .4 ? .4 : -.34, hd: this.t < .4 ? .3 : -.55, ax: 3, ay: 19, wa: 1.9, f1: 13, f2: -12 }); if (this.t > .42 && !this.rrd) { this.rrd = true; Au.play.roar(); G.cam.shake(10, .9); Fx.ring(this.x, this.y - 110, 420, Fx.ICE, .9, 50); if (d < 240) h.gs = dir * 420; } if (this.t > 1.5) { this.rrd = false; this.aggro = true; this.go('stalk'); this.cool = .3; } break;
      case 'land': this.gs = 0; Object.assign(this.tp, STANCE, { hx: 12, hy: 13, tl: .66, ax: 20, ay: 14, wa: 1.05, f1: 20, f2: -14 }); if (this.t > .85) { this.go('stalk'); this.cool = rnd(.4, .9); } this.blend(30, dt); return this.wrap(dt);
      case 'stalk': {
        this.f = dir; const v = h.dead ? 0 : d > this.range ? dir * this.spd * (d > 330 ? 1.6 : 1) : d < 80 ? -dir * 60 : 0; this.gs = damp(this.gs, v * (1 + clamp(s * sign(v), -.4, .4) * .5), 5, dt); this.loco(true, dt); if (Math.abs(this.gs) < 14) Object.assign(this.tp, idle); else { this.tp.ax = 7; this.tp.ay = 13; this.tp.wa = -1.1; this.tp.tl = .2; }
        if (this.cool <= 0 && !h.dead) { const o = d < 176 ? ['bsweep', 'bsweep', 'bslam', this.phase > 1 ? 'bspike' : 'bback'] : d < 420 ? ['bcharge', 'bleap', this.phase > 1 ? 'bspike' : 'bslam'] : d < 700 ? ['bcharge', 'bleap', 'bspike'] : []; const c = o.filter(k => k !== this.last || k === 'bsweep'); if (c.length) { this.last = pick(c); this.begin(this.last); } } break;
      }
      case 'atk': this.runMove(dt, s); return this.wrap(dt);
    } this.blend(9, dt); this.wrap(dt);
  }
}

// Foe weapons and the hero's ridge wave: anything that runs along the snow on its own.
const Shots = {
  step(dt) {
    const L = G.shots, h = G.hero;
    for (let i = L.length - 1; i >= 0; i--) {
      const q = L[i]; q.t += dt; let end = false;
      if (q.k === 'arrow') {
        q.vy += 300 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.stuck) { end = q.t > 3; } else if (q.y > T.h(q.x)) { q.stuck = true; q.t = 0; q.vx *= .001; q.vy = 0; q.y = T.h(q.x); Fx.puff(q.x, q.y, 5, { r: 7 }); }
        else if (!q.own) { if (Math.abs(q.x - h.x) < 15 && q.y > h.y - 66 && q.y < h.y + 4) { const r = h.take({ x: q.x - sign(q.vx) * 10 }, { dmg: 11, kb: 130 }, sign(q.vx)); if (r === 'parry') { q.own = true; q.vx *= -1.25; const e = q.by, tt = Math.abs((e.x - q.x) / q.vx); q.vy = clamp((e.mid - q.y) / Math.max(.05, tt) - 150 * tt, -500, 500); q.t = 0; } else if (r !== 'miss') end = true; } } else for (const e of G.foes) if (!e.dead && Math.abs(q.x - e.x) < 16 + e.w && Math.abs(q.y - e.mid) < e.tall * .6) { G.strike(h, e, { dmg: 40, post: 40, kb: 220, hs: .08, big: 1, crit: 1 }, sign(q.vx)); end = true; break; } if (q.t > 4) end = true; if (q.stuck) { q.vx = q.vy = 0; q.y = T.h(q.x); }
      } else if (q.k === 'wave') {
        const s = T.slope(q.x); q.v = clamp(q.v + s * q.d * 900 * dt, 380, 1000); q.x += q.d * q.v * dt / Math.hypot(1, s); q.y = T.h(q.x); if (Math.random() < dt * 90) Fx.puff(q.x, q.y - 4, 1, { r: 11, a: .5, vx: q.d * 120, vy: -120 }); if (Math.random() < dt * 60) Fx.track(q.x, 9, .22); for (const e of G.foes) if (!e.dead && !q.hits.has(e) && Math.abs(e.x - q.x) < 20 + e.w && Math.abs(e.y - q.y) < 80) { q.hits.add(e); G.strike(h, e, { dmg: 26 * h.atkMul, post: 26, kb: 260, hs: .05, big: 1 }, q.d); if (!q.pierce) q.t = Math.max(q.t, q.life - .08); } end = q.t > q.life || T.inGap(q.x);
      } else if (q.k === 'shock') { const s = T.slope(q.x); q.x += q.d * q.v * dt / Math.hypot(1, s); q.y = T.h(q.x); if (Math.random() < dt * 80) Fx.puff(q.x, q.y - 3, 1, { r: 11, a: .5, vy: -90 }); if (!q.hit && Math.abs(h.x - q.x) < 20 && h.y > q.y - 24) { const r = h.take({ x: q.x - q.d * 20 }, { dmg: 18, kb: 240, big: 1, red: 1 }, q.d); if (r !== 'miss' || h.st === 'dodge') q.hit = true; } end = q.t > q.life; }
      else if (q.k === 'spike') { if (q.t > .56 && !q.up) { q.up = true; Au.play.crack(); Fx.shards(q.x, T.h(q.x) - 10, 5, 0, -260, 160); Fx.puff(q.x, T.h(q.x), 5, { r: 11, vy: -100 }); } if (q.up && q.t < .80 && !q.hit && Math.abs(h.x - q.x) < 24 && h.y > T.h(q.x) - q.h * .8) { const r = h.take({ x: q.x }, { dmg: 20, kb: 200, big: 1, red: 1 }, sign(h.x - q.x)); if (r !== 'miss' || h.st === 'dodge') q.hit = true; } if (q.t > 1.35) { Fx.shards(q.x, T.h(q.x) - q.h * .4, 7, 0, -60, 140); end = true; } }
      if (end) L.splice(i, 1);
    }
  },
  draw(g) {
    for (const q of G.shots) {
      if (q.k === 'arrow') { const l = Math.hypot(q.vx, q.vy) || 1, dx = q.stuck ? q.sx : q.vx / l, dy = q.stuck ? q.sy : q.vy / l; if (!q.stuck) { q.sx = dx; q.sy = dy; } g.line(q.x - dx * 26, q.y - dy * 26, q.x + dx * 5, q.y + dy * 5, .9, EC.bone); for (const s of [-1, 1]) g.tri(q.x - dx * 26, q.y - dy * 26, q.x - dx * 19, q.y - dy * 19, q.x - dx * 28 - dy * 3 * s, q.y - dy * 28 + dx * 3 * s, EC.fur); crystals(g, q.x + dx * 2, q.y + dy * 2, 1, Math.atan2(dy, dx), 1, 11); if (!q.stuck) g.line(q.x - dx * 20, q.y - dy * 20, q.x - dx * 90, q.y - dy * 90, 1.6, q.own ? [1.4, 1, .5, .6, 2] : [.6, .9, 1.2, .5, 2], [.3, .5, .7, 0, 2], 0); }
      else if (q.k === 'wave') { const f = Math.min(1, q.t * 8) * clamp((q.life - q.t) * 7), a = Math.atan(T.slope(q.x)), c = Math.cos(a), s = Math.sin(a), P = (x, y) => [q.x + q.d * x * c - y * s * 1, q.y + q.d * x * s + y * c]; const o = [], n = 14; for (let i = 0; i <= n; i++) { const t = i / n; o.push(P(-34 * t * t + 6 + Math.sin(t * 3) * 14, 2 - 66 * f * t)); } for (let i = 0; i < n; i++) { const t = i / n, w = (1 - t) * 26 * f + 2, A = o[i], B = o[i + 1]; g.quad(A[0], A[1], B[0], B[1], B[0] - q.d * w * .9, B[1] + 2, A[0] - q.d * w, A[1] + 2, [1.2, 1.5, 1.7, .95 * f, 2], [1.2, 1.5, 1.7, .95 * f, 2], [.4, .8, 1, 0, 2], [.4, .8, 1, 0, 2]); } }
      else if (q.k === 'shock') { const f = clamp(q.t * 9) * clamp((q.life - q.t) * 4); for (let i = 0; i < 5; i++) { const x = q.x - q.d * i * 13, H = (34 - i * 5) * f * (.75 + .25 * Math.sin(G.t * 40 + i * 2)); crystals(g, x, T.h(x) + 4, 1, -Math.PI / 2 + q.d * .5, 2, H, .6); } }
      else if (q.k === 'spike') { const y = T.h(q.x); if (q.t > 0 && !q.up) { const f = q.t / .56, w = 10 + 16 * f, s = T.slope(q.x); for (let i = 0; i < 3; i++) { const o = (i - 1) * 11; g.line(q.x + o - w * .4, y + (o - w * .4) * s - 2, q.x + o + w * .4, y + (o + w * .4) * s - 2 - (i % 2) * 3, 1.1, [1.5 * f, .5 * f, .4 * f, 1, 2]); } } else if (q.up) { const u = q.t - .56, H = q.h * Math.min(1, u * 14) * (q.t > 1.2 ? .96 : 1); crystals(g, q.x, y + 8, 1.5, -Math.PI / 2, 5, H / 1.5, 1.1); } }
    }
  },
  glow() { for (const q of G.shots) if (q.k === 'wave') R.spr(q.x - q.d * 10, q.y - 26, 80, Fx.ICE, .5, true); else if (q.k === 'shock') R.spr(q.x, q.y - 10, 54, Fx.ICE, .4, true); else if (q.k === 'spike' && q.t > 0) R.spr(q.x, T.h(q.x) - 8, 46, q.up ? Fx.ICE : Fx.CORAL, q.up ? .35 : q.t * .9, true); }
};
