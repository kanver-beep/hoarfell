'use strict';
// The wanderer: moves, combo tree, guard, dodge, slide.

// keys: [time, pose, easing]. win: [from, to] while the blade can hit. adv: [from, to, speed] forward drive.
const MOVES = {
  l1: { dur: .44, win: [.10, .20], chain: .20, free: .30, adv: [[.05, .17, 270]], dmg: 10, post: 9, reach: 66, kb: 130, stam: 8, hs: .045, sfx: 1,
    keys: [[.08, { hx: -3, hy: 3, tl: -.10, ax: -7, ay: -13, wa: -2.35, bx: 11, by: 8, f1: 8, f2: -10 }, 'out'], [.155, { hx: 7, hy: 6, tl: .36, ax: 20, ay: 9, wa: .72, bx: -9, by: 11, f1: 17, f2: -11 }], [.23, { hx: 7, hy: 6, tl: .38, ax: 14, ay: 17, wa: 1.4, bx: -9, by: 12, f1: 17, f2: -11 }, 'out'], [.44, {}]] },
  l2: { dur: .46, win: [.09, .19], chain: .20, free: .32, adv: [[.04, .16, 250]], dmg: 10, post: 9, reach: 66, kb: 130, stam: 8, hs: .045, sfx: 1.15,
    keys: [[.07, { hx: 5, hy: 7, tl: .32, ax: 3, ay: 21, wa: 2.1, bx: 7, by: 10, f1: 13, f2: -12 }, 'out'], [.15, { hx: 9, hy: 2, tl: -.04, ax: 18, ay: -12, wa: -1.1, bx: -8, by: 13, f1: 15, f2: -12 }], [.23, { hx: 8, hy: 1, tl: -.12, ax: 6, ay: -19, wa: -2, bx: -8, by: 13, f1: 15, f2: -12 }, 'out'], [.46, {}]] },
  l3: { dur: .62, win: [.16, .27], chain: .40, free: .46, adv: [[.08, .24, 360]], dmg: 17, post: 19, reach: 72, kb: 300, stam: 12, hs: .085, sfx: .8, big: 1,
    keys: [[.15, { hx: 1, hy: -2, tl: -.26, ax: -5, ay: -21, wa: -2.9, bx: 9, by: -8, f1: 6, l1: 9, f2: -11 }, 'out'], [.225, { hx: 14, hy: 10, tl: .60, ax: 20, ay: 13, wa: 1.05, bx: -10, by: 8, f1: 23, f2: -14 }, 'in'], [.36, { hx: 14, hy: 11, tl: .62, ax: 17, ay: 17, wa: 1.3, bx: -10, by: 9, f1: 23, f2: -14 }], [.62, {}]] },
  heavy: { dur: .58, win: [.03, .16], chain: .36, free: .42, adv: [[.0, .13, 440]], dmg: 23, post: 26, reach: 76, kb: 340, stam: 16, hs: .10, sfx: .7, big: 1, armor: 1,
    keys: [[.05, { hx: 4, hy: 4, tl: .1, ax: -2, ay: -20, wa: -1.7, bx: 8, by: 4, f1: 15, f2: -13 }], [.12, { hx: 15, hy: 9, tl: .56, ax: 21, ay: 9, wa: .8, bx: -10, by: 8, f1: 24, f2: -15 }], [.30, { hx: 15, hy: 10, tl: .6, ax: 13, ay: 19, wa: 1.75, bx: -10, by: 9, f1: 24, f2: -15 }, 'out'], [.58, {}]] },
  thrust: { dur: .54, win: [.14, .25], chain: .34, free: .40, adv: [[.10, .23, 760]], dmg: 18, post: 24, reach: 84, kb: 210, stam: 13, hs: .08, sfx: 1.3, big: 1, pierce: 1,
    keys: [[.12, { hx: -6, hy: 7, tl: .10, ax: -11, ay: 5, wa: -.04, bx: 14, by: 4, f1: 10, f2: -13 }, 'out'], [.17, { hx: 13, hy: 8, tl: .46, ax: 24, ay: 2, wa: -.12, bx: -12, by: 6, f1: 25, f2: -17 }], [.32, { hx: 13, hy: 8, tl: .46, ax: 23, ay: 3, wa: -.10, bx: -12, by: 7, f1: 25, f2: -17 }], [.54, {}]] },
  launch: { dur: .50, win: [.11, .22], chain: .24, free: .34, adv: [[.06, .16, 220]], dmg: 13, post: 14, reach: 66, kb: 60, up: 620, stam: 13, hs: .08, sfx: .95, big: 1,
    keys: [[.10, { hx: 3, hy: 11, tl: .46, ax: 4, ay: 22, wa: 2.2, bx: 9, by: 8, f1: 13, f2: -13 }, 'out'], [.18, { hx: 7, hy: -4, tl: -.22, ax: 13, ay: -21, wa: -1.55, bx: -7, by: 14, f1: 12, f2: -9 }], [.30, { hx: 6, hy: -3, tl: -.24, ax: 5, ay: -22, wa: -2.1, bx: -7, by: 14, f1: 12, f2: -9 }], [.50, {}]] },
  air1: { dur: .30, win: [.06, .16], chain: .15, free: .22, dmg: 11, post: 8, reach: 64, kb: 70, up: 300, stam: 6, hs: .05, sfx: 1.2, air: 1,
    keys: [[.05, { tl: -.1, ax: -6, ay: -15, wa: -2.4, f1: 8, l1: 12, f2: -8, l2: 6 }, 'out'], [.12, { tl: .38, ax: 19, ay: 11, wa: 1, bx: -9, by: 6, f1: 10, l1: 8, f2: -10, l2: 9 }], [.30, { tl: .2, ax: 10, ay: 16, wa: 1.5, f1: 8, l1: 8, f2: -8, l2: 8 }]] },
  air2: { dur: .32, win: [.06, .16], chain: .16, free: .24, dmg: 11, post: 8, reach: 64, kb: 90, up: 280, stam: 6, hs: .05, sfx: 1.3, air: 1,
    keys: [[.05, { tl: .3, ax: 2, ay: 20, wa: 2.2, f1: 8, l1: 10, f2: -8, l2: 8 }, 'out'], [.12, { tl: -.1, ax: 18, ay: -12, wa: -1, bx: -9, by: 9, f1: 10, l1: 10, f2: -9, l2: 6 }], [.32, { tl: .05, ax: 6, ay: -15, wa: -1.9, f1: 8, l1: 8, f2: -8, l2: 8 }]] },
  carve: { dur: .40, win: [.06, .22], chain: .24, free: .30, dmg: 14, post: 18, reach: 74, kb: 330, stam: 10, hs: .08, sfx: .9, big: 1, slide: 1,
    keys: [[.05, { hx: -1, hy: 13, tl: -.05, ax: -14, ay: 7, wa: -3.3, bx: 12, by: 0, f1: 10, f2: -9 }, 'out'], [.15, { hx: 3, hy: 13, tl: .5, ax: 21, ay: 8, wa: .25, bx: -12, by: 4, f1: 11, f2: -9 }], [.40, { hx: 1, hy: 11, tl: .3, ax: 10, ay: 16, wa: 1.4, bx: -10, by: 4, f1: 10, f2: -9 }]] }
};
const NEXT = { l1: { strike: 'l2', heavy: 'thrust' }, l2: { strike: 'l3', heavy: 'launch' }, l3: { strike: 'l1' }, heavy: { strike: 'l2' }, thrust: { strike: 'l2' }, launch: {}, carve: { strike: 'l2' }, air1: { strike: 'air2' }, air2: { strike: 'air1' } };
const CHARGE = { hx: -7, hy: 8, tl: -.10, hd: .1, ax: -15, ay: 5, wa: -2.9, bx: 13, by: 6, f1: 12, f2: -14 };
const GUARD = { hx: -1, hy: 5, tl: .10, ax: -6, ay: 6, wa: -.95, bx: 14, by: 5, f1: 11, f2: -10 };

const ARTS = {
  downhill: ['Downhill fury', 'Slide strikes hit half again as hard and throw anything they touch.'],
  still: ['Still water', 'A perfect dodge holds time for longer, and your next hit is critical.'],
  ringing: ['Ringing steel', 'A parry sends out a ring that staggers everyone close to you.'],
  echo: ['Long echo', 'The ridge wave runs twice as far and passes through enemies.'],
  breath: ['Second breath', 'Each kill gives back 10 health and all your stamina.'],
  riposte: ['Cold answer', 'The strike after a parry deals double damage.']
};

class Hero extends Actor {
  constructor(x) {
    super({ x, S: 1, hp: 100, maxHp: 100, w: 11, tall: 62, blade: 44 }); this.stam = 100; this.maxStam = 100; this.stT = 0; this.focus = 1; this.maxFocus = 3; this.tea = 3; this.maxTea = 3;
    this.scarf = new Chain(13, 5.4); this.scarf2 = new Chain(10, 5.2); this.inv = 0; this.parryT = 9; this.guardUp = 9; this.crit = 0; this.edge = 0; this.power = 0; this.spin = 0; this.shieldAt = 'back'; this.stats = { vigor: 0, edge: 0, breath: 0 }; this.arts = []; this.dmgMul = 1; this.combo = 0; this.hitsT = 0; this.blinkT = 2; this.cyo = 0;
  }
  has(a) { return this.arts.includes(a); }
  recalc() { const s = this.stats; this.maxHp = 100 + s.vigor * 18; this.maxStam = 100 + s.breath * 15; this.regen = 38 + s.breath * 5; }
  get atkMul() { return this.dmgMul * (1 + this.stats.edge * .12); }
  spend(n) { if (this.stam <= 0) { G.ui.nag('stam'); return false; } this.stam = Math.max(0, this.stam - n); this.stT = .55; return true; }
  want(k) { return In.take(k); }
  onStep() { const run = Math.abs(this.gs) > 150; Au.play.step(run ? 1 : .6); const fx = this.x + this.f * 9; Fx.track(fx, 5, .20); if (run) Fx.puff(this.x, this.y - 2, 2, { r: 5, a: .3, vx: -this.gs * .15, vy: -30, sp: 26, life: .5 }); }
  onLeave() { if (this.sliding) { this.spin = 0; this.go('air'); } else if (!['atk', 'hurt', 'dead', 'dodge', 'exec'].includes(this.st)) { this.go('air'); this.cyo = .1; } }
  onLand(imp) {
    Au.play.land(clamp(imp / 900)); Fx.puff(this.x, this.y - 3, 4 + imp / 90, { r: 11, a: .5, vx: this.vx * .2, vy: -50, sp: 70 + imp * .1 }); if (imp > 620) G.cam.shake(imp / 260);
    if (this.st === 'plunge') return this.slam(imp);
    if (Math.abs(this.spin) > .6) {
      const turns = Math.round(Math.abs(this.spin) / TAU), off = Math.abs(Math.abs(this.spin) - turns * TAU); this.spin = 0; this.rot = 0;
      if (off > 1.15) { this.hurtBy(8, -this.f, 1); return; } if (turns > 0) { this.focus = Math.min(this.maxFocus, this.focus + turns); Fx.text(this.x, this.y - 84, turns > 1 ? 'Double backflip' : 'Backflip', '#ffe1ac', 20, 1.3); Au.play.flip(); this.gs += this.f * 120; G.stats.flips += turns; }
    }
    if (this.st === 'air') { if (In.slide) { this.go('slide'); this.sliding = true; } else { this.go('move'); this.sliding = false; } }
  }
  // Damage taken. Returns what happened so the attacker can react.
  take(a, m, dir) {
    if (this.dead || this.st === 'exec' || this.inv > 0 || G.scene) return 'miss';
    if (this.st === 'dodge' && this.t < .30) {
      if (!this.perfect && this.t < .24) { this.perfect = true; this.focus = Math.min(this.maxFocus, this.focus + 1); G.slowFoes(this.has('still') ? 2.1 : 1.15); if (this.has('still')) this.crit = 3; Fx.text(this.x, this.y - 82, 'Perfect dodge', '#bfefff', 18, 1); Fx.ring(this.x, this.mid, 90, Fx.ICE, .5, 16); Au.play.calm(); G.stats.dodges++; }
      return 'miss';
    }
    const facing = (a.x - this.x) * this.f > -6;
    if (this.st === 'guard' && facing && !m.red) {
      if (this.t < this.parryWin) {
        this.parryT = 0; this.go('parry'); this.focus = Math.min(this.maxFocus, this.focus + 1); this.stam = Math.min(this.maxStam, this.stam + 22); G.stats.parries++;
        const px = this.x + this.f * 24, py = this.mid - 6; Fx.sparks(px, py, this.f > 0 ? -.4 : Math.PI + .4, 22, Fx.GOLD, 760); Fx.ring(px, py, 62, Fx.GOLD, .32, 12); R.spr && G.light(px, py, 240, .8, [1, .8, .5], .22); G.stop(.10); G.slow(.35, .22); G.cam.shake(5); G.cam.punch(.05); Au.play.parry(); Fx.text(this.x, this.y - 82, 'Parry', '#ffe1ac', 19, .9);
        if (this.has('ringing')) { Fx.ring(this.x, this.mid, 170, Fx.GOLD, .5, 22); for (const e of G.foes) if (e !== a && !e.dead && Math.abs(e.x - this.x) < 170) e.stagger(20, sign(e.x - this.x)); }
        return 'parry';
      }
      this.stam -= m.dmg * 1.35; this.stT = .8; this.gs = dir * (m.kb || 160) * .8; Au.play.block(); Fx.sparks(this.x + this.f * 20, this.mid, this.f > 0 ? -.5 : Math.PI + .5, 8, Fx.ICE, 380); G.cam.shake(3); G.stop(.04);
      if (this.stam <= 0) { this.stam = 0; this.go('hurt'); this.stun = .85; this.gs = dir * 260; Fx.text(this.x, this.y - 82, 'Guard broken', '#ff9c86', 18); Au.play.brk(); } return 'block';
    }
    if ((this.mv?.armor && this.st === 'atk' && this.t < .16)) { this.hp -= m.dmg * .6; this.flash = .08; Au.play.hit(.6); if (this.hp <= 0) this.die(dir); return 'hit'; }
    this.hurtBy(m.dmg, dir, m.big, m.kb); return 'hit';
  }
  hurtBy(dmg, dir, big, kb = 220) {
    this.hp -= dmg; G.stats.taken += dmg | 0; this.flash = .09; this.sliding = false; this.flat = false; this.rot = 0; this.spin = 0; this.cup = false; this.stun = big ? .95 : .36; this.big = big; G.cam.shake(big ? 11 : 6); G.stop(big ? .09 : .05); G.hurtFx = 1; Au.play.hurt(); Fx.puff(this.x, this.mid, 8, { r: 9, vx: dir * 120 }); Fx.sparks(this.x, this.mid, dir > 0 ? 0 : Math.PI, 8, Fx.CORAL, 420);
    this.f = -dir; this.gs = dir * kb; this.go('hurt'); if (big) { this.ground = false; this.vx = dir * kb; this.vy = -330; } this.inv = big ? 1.2 : .45; if (this.hp <= 0) this.die(dir);
  }
  die(dir) { this.hp = 0; this.dead = true; this.go('dead'); this.sliding = false; G.onDeath(); }

  foe(r) { let b = null, bd = r; for (const e of G.foes) { if (e.dead) continue; const d = Math.abs(e.x - this.x) + Math.abs(e.mid - this.mid) * .5; if (d < bd) { bd = d; b = e; } } return b; }
  aimFace(r = 190) { const d = In.dir, e = this.foe(r); if (e && (!d || sign(e.x - this.x) === d)) this.f = sign(e.x - this.x); else if (d) this.f = d; }
  attack(k) {
    const m = MOVES[k]; if (!this.spend(m.stam)) return false; this.aimFace(); this.mv = m; this.mk = k; this.hits = new Set(); this.trail.length = 0; Object.assign(this.from, this.cur); this.from.wa = nearAngle(this.cur.wa, m.keys[0][1].wa); this.went = false; this.power = 0; this.go('atk'); return true;
  }
  tryAct() {
    const g = this.ground;
    if (this.want('dodge') && this.spend(18)) { const d = In.dir; this.go('dodge'); this.back = !d && g; if (d) this.f = d; this.ddir = d || -this.f; this.perfect = false; this.sliding = false; this.rot = 0; Au.play.dodge(); if (g) Fx.puff(this.x, this.y - 3, 7, { vx: -this.ddir * 90, r: 10 }); return true; }
    const br = G.foes.find(e => e.st === 'broken' && !e.dead && Math.abs(e.x - this.x) < 86 + e.w && Math.abs(e.y - this.y) < 70);
    if (br && g && (In.peek('strike') || In.peek('heavy'))) { In.clear(); this.exec(br); return true; }
    if (this.want('strike')) { if (this.st === 'slide' || this.sliding) return this.attack('carve'); if (!g) { if (In.down) return this.plunge(); return this.attack('air1'); } return this.attack('l1'); }
    if (this.want('heavy')) { if (!g) return this.plunge(); if (this.sliding) return this.attack('carve'); if (this.stam > 0) { this.aimFace(); this.go('charge'); this.full = false; return true; } G.ui.nag('stam'); }
    if (this.want('wave')) { if (this.focus > 0) { this.focus--; this.aimFace(500); this.sliding = false; this.go('wave'); this.shot = false; Au.play.wave(); return true; } G.ui.nag('focus'); }
    if (this.want('tea') && g) { if (this.tea > 0 && this.hp < this.maxHp) { this.sliding = false; this.go('tea'); this.sip = false; Au.play.drink(); return true; } G.ui.nag(this.tea ? 'hp' : 'tea'); }
    if (In.guard && g && !this.sliding) { this.go('guard'); this.parryWin = this.guardUp < .30 ? .08 : .18; return true; }
    return false;
  }
  plunge() { if (!this.spend(12)) return false; this.go('plunge'); this.sliding = false; this.rot = 0; this.spin = 0; this.vy = Math.max(this.vy, -120); this.vx *= .4; this.trail.length = 0; return true; }
  slam(imp) {
    this.go('land'); this.sliding = false; G.cam.shake(9); G.stop(.07); Au.play.boom(.7); Fx.ring(this.x, this.y - 6, 120, Fx.WHITE, .4, 18, .35); Fx.puff(this.x, this.y - 4, 22, { r: 16, sp: 210, vy: -110, a: .6 }); Fx.spray(this.x, this.y - 6, 26, 0, -230, 240);
    const k = clamp(imp / 900, .5, 1.6); for (const e of G.foes) if (!e.dead && Math.abs(e.x - this.x) < 104 + e.w && Math.abs(e.y - this.y) < 80) G.strike(this, e, { dmg: 20 * k, post: 26 * k, kb: 280, hs: .06, big: 1 }, sign(e.x - this.x));
  }
  exec(e) { this.go('exec'); this.tgt = e; this.phase = 0; this.f = sign(e.x - this.x); this.sliding = false; e.go('exec'); e.f = -this.f; e.gs = 0; G.focusOn(e, 1.15); }

  update(dt) {
    this.t += dt; const g = this.ground, d = In.dir; this.stT -= dt; this.inv -= dt; this.flash -= dt; this.parryT += dt; this.guardUp += dt; this.crit -= dt; this.cyo -= dt; this.edge = this.crit > 0 ? 1 : 0;
    if (this.stT <= 0) this.stam = Math.min(this.maxStam, this.stam + (this.regen || 38) * dt * (this.st === 'guard' ? .4 : 1)); this.blinkT -= dt; this.blink = this.blinkT < .1; if (this.blinkT < 0) this.blinkT = rnd(1.6, 5);
    const near = G.heat > .2, s = T.slope(this.x); this.flat = false; this.shieldAt = 'back'; this.gScale = 1; let k = 16;
    switch (this.st) {
      case 'move': {
        const down = clamp(s * d, -.7, .7), sp = 238 * (1 + down * .5) * (near ? .96 : 1); this.gs = d ? damp(this.gs, d * sp, sign(this.gs) === d ? 8 : 13, dt) : damp(this.gs, 0, 13, dt); if (Math.abs(this.gs) < 4 && !d) this.gs = 0; if (d) this.f = d; else if (near) { const e = this.foe(320); if (e) this.f = sign(e.x - this.x); }
        this.loco(near, dt); if (this.tryAct()) break; if (In.pressed('jump')) { this.jump(); break; }
        if (In.slide && (Math.abs(this.gs) > 60 || Math.abs(s) > .16)) { if (Math.abs(this.gs) < 60) this.f = sign(s); this.gs = this.f * Math.max(Math.abs(this.gs) + 50, 150); this.go('slide'); Au.play.land(.3); Fx.puff(this.x, this.y, 6, { r: 9 }); break; }
        if (In.slide) { this.tp.hy = 12; this.tp.tl = .3; } break;
      }
      case 'slide': {
        this.sliding = true; const v = this.gs, dir = sign(v || this.f); this.gs += (GRAV * .52 * s / Math.hypot(1, s) - dir * 46 - v * Math.abs(v) * .00062) * dt; if (d) this.gs += d * (d === dir ? 60 : -90 * -1) * dt; this.gs = clamp(this.gs, -940, 940); if (Math.abs(this.gs) > 30) this.f = sign(this.gs);
        const cr = clamp(Math.abs(this.gs) / 700); this.slidePose(cr); if (g) { this.rail(dt); }
        if (this.tryAct()) break; if (In.pressed('jump')) { this.jump(); break; } if (!In.slide) { this.sliding = false; this.go('move'); break; } if (Math.abs(this.gs) < 44 && Math.abs(s) < .2) { this.sliding = false; this.go('move'); } break;
      }
      case 'air': {
        if (!this.sliding) { this.vx = damp(this.vx, d ? d * Math.max(235, Math.abs(this.vx)) : this.vx * .6, d ? 5 : 1.4, dt); if (d) this.f = d; }
        const up = this.vy < 0; Object.assign(this.tp, STANCE, up ? { tl: .16, ax: -10, ay: 8, wa: 2.9, bx: 12, by: -2, f1: 9, l1: 13, f2: -8, l2: 3 } : { tl: .02, ax: -13, ay: -2, wa: 3.3, bx: 14, by: -7, f1: 8, l1: 5, f2: -7, l2: 9 }); k = 13;
        if (this.sliding) { this.slidePose(.4); if (In.held.jump && this.air > .16) { this.spin -= 7.2 * dt * 1; this.rot = this.spin; this.py = -24; } else if (this.spin) { const goal = Math.round(this.spin / TAU) * TAU; this.spin = damp(this.spin, goal, 3.4, dt); this.rot = this.spin; this.py = -24; } else { this.rot = clamp(Math.atan2(this.vy, Math.abs(this.vx) + 100), -.5, .6); this.py = 0; } }
        if (this.cyo > 0 && In.pressed('jump')) this.jump(); else if (!this.spin) this.tryAct(); break;
      }
      case 'dodge': {
        const D = this.back ? .32 : .42, u = this.t / D, v = this.back ? 330 : 470, sl = clamp(s * this.ddir, -.6, .6); if (g) this.gs = this.ddir * v * (1 - u * .62) * (1 + sl * .7); else this.vx = this.ddir * v * .8;
        if (this.back) { Object.assign(this.tp, STANCE, { hx: -3, hy: 6, tl: .32, ax: 12, ay: 7, wa: -.5, f1: 15, l1: 3, f2: -10, l2: u < .6 ? 6 : 0 }); this.blend(26, dt); } else { this.rot = EASE.io(u) * TAU; this.py = -16; this.flat = true; Object.assign(this.tp, STANCE, { hy: 13, tl: 1.25, hd: .5, ax: 12, ay: 2, wa: 1.9, bx: 11, by: 5, f1: 9, l1: 5, f2: 2, l2: 7 }); this.blend(30, dt); }
        if (u < .7 && g && Math.random() < dt * 40) Fx.puff(this.x, this.y - 3, 1, { r: 7, a: .35 }); if (this.t > .27 && this.t < D && !this.back && (In.peek('strike') || In.peek('heavy'))) { this.rot = 0; if (this.tryAct()) break; } if (u >= 1) { this.rot = 0; this.go(this.ground ? 'move' : 'air'); if (this.ground) this.tryAct(); } return this.finish(dt, 0);
      }
      case 'atk': return this.doAttack(dt, g, d, s);
      case 'charge': {
        const p = clamp(this.t / .72); this.power = p; this.gs = damp(this.gs, d * 50, 10, dt); if (d) this.f = d; const sh = p >= 1 ? .5 : p * .4; Object.assign(this.tp, STANCE, CHARGE); this.tp.ax += rnd(-sh, sh); this.tp.ay += rnd(-sh, sh);
        if (Math.random() < p * dt * 50) { const a = rnd(TAU), r = 46; Fx.add({ k: 2, x: this.j.tip[0] + Math.cos(a) * r, y: this.j.tip[1] + Math.sin(a) * r, vx: -Math.cos(a) * 190, vy: -Math.sin(a) * 190, d: 0, r: .9, c: Fx.GOLD, life: .22 }); } if (p >= 1 && !this.full) { this.full = this.t; Fx.glint(this); Au.play.glint(); }
        if (this.want('dodge')) { In.buf.dodge = .01; this.tryAct(); break; } if (!In.held.heavy && !In.held.strike && this.t > .12 || this.t > 2.4) { const pw = this.power, sweet = this.full && this.t - this.full < .24; if (this.attack('heavy')) { this.power = pw; this.sweet = sweet; Au.play.heavy(); } else this.go('move'); } break;
      }
      case 'guard': {
        this.shieldAt = 'hand'; this.gs = damp(this.gs, d * 96, 9, dt); const e = this.foe(420); if (e) this.f = sign(e.x - this.x); else if (d) this.f = d; Object.assign(this.tp, STANCE, GUARD); k = 30; if (Math.abs(this.gs) > 14) { this.ph += this.gs * this.f * dt / 9; this.tp.f1 += Math.cos(this.ph) * 6; this.tp.f2 -= Math.cos(this.ph) * 6; this.tp.l1 = Math.max(0, -Math.sin(this.ph)) * 4; this.tp.l2 = Math.max(0, Math.sin(this.ph)) * 4; }
        if (!In.guard) { this.guardUp = 0; this.go('move'); break; } if (In.peek('dodge') || In.peek('strike') || In.peek('heavy')) this.tryAct(); break;
      }
      case 'parry': this.shieldAt = 'hand'; this.gs = damp(this.gs, 0, 12, dt); Object.assign(this.tp, STANCE, GUARD, { hx: 5, tl: .28, bx: 22, by: 0, ax: -10, ay: 0, wa: -1.6 }); k = 34; if (this.t > .10 && this.tryAct()) break; if (this.t > .30) { this.guardUp = 9; this.go(In.guard ? 'guard' : 'move'); this.parryWin = .18; } break;
      case 'wave': {
        this.gs = damp(this.gs, 0, 12, dt); const u = this.t; Object.assign(this.tp, STANCE, u < .17 ? { hx: -5, hy: 8, tl: .2, ax: -14, ay: 12, wa: 2.7, bx: 12, by: 4, f1: 11, f2: -14 } : { hx: 8, hy: 3, tl: .1, ax: 21, ay: -8, wa: -.9, bx: -9, by: 9, f1: 18, f2: -13 }); k = u < .17 ? 22 : 40;
        if (u > .20 && !this.shot) { this.shot = true; G.wave(this); } if (u > .46) this.go('move'); break;
      }
      case 'tea': this.gs = damp(this.gs, 0, 12, dt); this.cup = this.t < .8; Object.assign(this.tp, REST, { ax: 0, ay: 21, wa: 2.5, tl: this.t > .3 ? -.10 : .05, hd: this.t > .3 ? -.3 : 0, bx: this.t < .85 ? 9 : 3, by: this.t < .85 ? -9 : 21 }); if (this.t > .56 && !this.sip) { this.sip = true; this.tea--; this.hp = Math.min(this.maxHp, this.hp + 46); Au.play.heal(); Fx.ring(this.x, this.mid, 50, Fx.GOLD, .5, 14); for (let i = 0; i < 9; i++) Fx.add({ k: 2, x: this.x + rnd(-14, 14), y: this.mid + rnd(-10, 24), vy: rnd(-90, -30), d: 1, r: 1.3, c: Fx.GOLD, life: rnd(.4, .9) }); } if (this.want('dodge')) { this.cup = false; In.buf.dodge = .01; this.go('move'); this.tryAct(); break; } if (this.t > .95) { this.cup = false; this.go('move'); } break;
      case 'plunge': { this.gScale = 1.9; this.pose({ hy: -2, tl: .24, hd: .25, ax: 7, ay: 9, wa: 1.5, bx: 4, by: 6, f1: 6, l1: 13, f2: -7, l2: 8 }, 26, dt); this.mark(); return this.finish(dt, 0); }
      case 'land': this.gs = 0; Object.assign(this.tp, STANCE, { hx: 2, hy: 14, tl: .5, ax: 13, ay: 13, wa: 1.25, bx: -8, by: 10, f1: 13, f2: -12 }); k = 34; if (this.t > .20 && this.tryAct()) break; if (this.t > .36) this.go('move'); break;
      case 'hurt': {
        if (g) this.gs += (-this.gs * 5 + s * 300) * dt; Object.assign(this.tp, STANCE, { hx: -4, hy: 3, tl: -.34, hd: -.25, ax: -8, ay: 6, wa: 2.2, bx: 12, by: 4, f1: 11, f2: -8 }); k = 24;
        if (this.big) { if (!g) { this.rot = damp(this.rot, -1.35, 8, dt); this.py = -8; this.flat = true; } else { this.flat = this.t < .7; this.py = -3; this.rot = this.t < .62 ? damp(this.rot, -1.42 + s * this.f * .8, 14, dt) : damp(this.rot, 0, 15, dt); } } if (this.t > this.stun && g) { this.rot = 0; this.go('move'); } break;
      }
      case 'exec': return this.doExec(dt);
      case 'dead': if (g) this.gs = damp(this.gs, 0, 4, dt); this.flat = true; this.py = -3; this.rot = damp(this.rot, 1.46 - (g ? s * -this.f * .8 : 0), 4.5, dt); Object.assign(this.tp, STANCE, { hy: 4, tl: .2, ax: 15, ay: 5, wa: .6, bx: 8, by: 12, f1: 3, f2: -5 }); k = 8; break;
      case 'raise': this.gs = 0; Object.assign(this.tp, REST, { tl: -.06, hd: -.18, bx: 14, by: -18, ax: 0 }); k = 7; break;
      case 'calm': { const to = this.goal === undefined ? 0 : this.goal - this.x; if (Math.abs(to) > 5) { this.gs = damp(this.gs, clamp(to * 5, -130, 130), 9, dt); this.f = sign(to); } else { this.gs = damp(this.gs, 0, 14, dt); if (this.goal !== undefined) this.f = 1; } } this.loco(false, dt); k = 8; break;
      case 'walk': this.gs = damp(this.gs, this.walkV || 0, 7, dt); if (this.walkV) this.f = sign(this.walkV); this.loco(false, dt); break;
    }
    if (this.sliding) { this.flat = true; if (this.ground) { this.py = 0; this.rot = Math.atan(s) * this.f * .92; } this.shieldAt = 'feet'; } else if (this.rot && ['move', 'air', 'guard', 'charge', 'atk', 'wave', 'tea'].includes(this.st)) this.rot = 0;
    this.finish(dt, k);
  }
  jump() { this.vx = this.ground ? this.gs / Math.hypot(1, T.slope(this.x)) : this.vx; const s = T.slope(this.x); this.vy = Math.min(this.ground ? this.vx * s : 0, 60) - 565; this.ground = false; this.air = 0; this.spin = 0; this.cyo = 0; this.y -= 2; this.go('air'); In.buf.jump = 9; Au.play.jump(); Fx.puff(this.x, this.y, 6, { r: 9, vy: -20, sp: 60 }); }
  slidePose(cr) { const w = Math.sin(G.t * 7) * 1.1 * cr; Object.assign(this.tp, STANCE, { hx: -1, hy: 8 + cr * 4 + w, tl: .10 + cr * .32, hd: -.12, ax: -13, ay: 5 + w, wa: 3.1 + w * .04, bx: 14, by: 1 - w, f1: 9, f2: -8 }); }
  rail(dt) {
    const v = Math.abs(this.gs), n = v / 700; this.railD = (this.railD || 0) + v * dt; if (this.railD > 13) { this.railD = 0; Fx.track(this.x - this.f * 8, 8.5, .26); }
    if (Math.random() < n * dt * 110) Fx.puff(this.x - this.f * 14, this.y - 2, 1, { r: 6 + 9 * n, a: .42, vx: this.vx * .35, vy: this.vy * .35 - 50 * n, sp: 40 + 60 * n, life: .6 }); if (Math.random() < n * n * dt * 120) Fx.spray(this.x - this.f * 15, this.y - 3, 1, this.vx * .5, this.vy * .5 - 120 * n, 80); G.slideV = v;
  }
  doAttack(dt, g, d, s) {
    const m = this.mv, W = m.win;
    if (this.mk === 'l1' && this.t >= .075 && In.held.strike && !this.went) { if (In.age.strike > .19) { this.go('charge'); this.full = false; this.stam = Math.min(this.maxStam, this.stam + m.stam); return this.finish(dt, 16); } this.t = .075; }
    if (this.t >= W[0] - .03 && !this.went) { this.went = true; m.big ? Au.play.heavy() : Au.play.whoosh(m.sfx); }
    keyPose(this.cur, this.from, m.keys, this.t); if (m.slide && this.sliding) { this.shieldAt = 'feet'; this.flat = true; this.py = 0; this.rot = Math.atan(s) * this.f * .92; if (g) { this.gs += GRAV * .4 * s * dt; this.rail(dt); } }
    else if (g) { let v = 0; for (const [a, b, q] of m.adv || []) if (this.t >= a && this.t < b) v = q * (1 + clamp(s * this.f, -.5, .6) * .8) * (1 + (this.power || 0) * .35); const e = this.foe(120); if (v && e && !m.pierce && Math.abs(e.x - this.x) < 30 + e.w && sign(e.x - this.x) === this.f) v *= .12; this.gs = v ? this.f * v : damp(this.gs, 0, 13, dt); } else { if (m.air) { this.gScale = .55; this.vx = damp(this.vx, d * 150, 3, dt); if (this.t < .16) this.vy = Math.min(this.vy, 60); } }
    if (this.t >= W[0] - .02 && this.t <= W[1] + .04) this.mark();
    if (this.t >= W[0] && this.t <= W[1]) for (const e of G.foes) if (!e.dead && !this.hits.has(e) && this.reaches(e, m.reach)) {
      this.hits.add(e); const p = this.power || 0, v = Math.abs(this.gs), sl = m.slide ? 1 + Math.min(1.7, v / 420) : 1, fury = m.slide && this.has('downhill'); let mul = (1 + p * .75) * sl * (fury ? 1.5 : 1) * (this.sweet && p >= 1 ? 1.3 : 1), rip = this.parryT < 1.1 ? (this.has('riposte') ? 2 : 1.4) : 1;
      G.strike(this, e, { ...m, dmg: m.dmg * mul * rip * (this.crit > 0 ? 1.8 : 1) * this.atkMul, post: m.post * (1 + p * .8) * sl * (rip > 1 ? 1.3 : 1), kb: m.kb * (1 + p * .5) * (m.slide ? 1 + v / 600 : 1), up: m.up || (fury ? 420 : m.slide && v > 460 ? 330 : 0), hs: m.hs * (1 + p * .5), crit: rip > 1 || this.crit > 0 || this.sweet }, this.f); if (this.crit > 0) this.crit = 0; if (rip > 1) this.parryT = 9;
      if (m.air) this.vy = -170; if (m.slide) this.gs *= .82;
    }
    if (this.t > W[1]) { // branch into the next move of the tree
      this.sweet = false; if (this.t > m.chain) { const nx = NEXT[this.mk] || {}; for (const b of ['strike', 'heavy']) if (nx[b] && (this.ground === !nx[b].startsWith('air')) && In.peek(b) && !G.foes.some(e => e.st === 'broken' && Math.abs(e.x - this.x) < 86 + e.w)) { In.take(b); if (this.attack(nx[b])) return this.finish(dt, 0); } }
      if (this.mk === 'launch' && this.t < .34 && In.held.jump && this.ground) { this.jump(); this.vy = -640; }
      if (In.peek('dodge') || (In.guard && this.t > m.chain) || this.t > m.free) { const sl = this.sliding; if (this.tryAct()) return this.finish(dt, 0); if (this.t > m.free && (d || In.slide || !this.ground)) { this.go(this.ground ? sl && In.slide ? 'slide' : 'move' : 'air'); if (this.ground && In.pressed('jump')) this.jump(); } }
    } if (this.st === 'atk' && this.t >= m.dur) { this.go(!this.ground ? 'air' : this.sliding && In.slide ? 'slide' : 'move'); if (this.st === 'move') this.sliding = false; }
    this.finish(dt, 0);
  }
  reaches(e, r) { const dx = (e.x - this.x) * this.f; return dx > -20 - e.w * .4 && dx < r + e.w && Math.abs(e.mid - this.mid) < 46 + e.tall * .45; }
  doExec(dt) {
    const e = this.tgt, t = this.t, side = e.x - this.f * (30 + e.w * .8); this.ground = true; this.x = damp(this.x, side, 16, dt); this.y = T.h(this.x); this.gs = 0; this.inv = .3;
    if (t < .24) this.pose({ hx: -7, hy: 9, tl: .02, ax: -13, ay: 3, wa: -.16, bx: 13, by: 2, f1: 12, f2: -13 }, 24, dt); else if (t < .82) this.pose({ hx: 14, hy: 7, tl: .42, ax: 24, ay: 1, wa: -.2, bx: -11, by: 6, f1: 24, f2: -16 }, 48, dt); else { this.pose({ hx: 2, hy: 3, tl: -.1, ax: 10, ay: -18, wa: -1.9, bx: -8, by: 12, f1: 12, f2: -12 }, 30, dt); this.mark(); }
    if (t > .22 && t < .36) this.mark(); if (t > .27 && this.phase === 0) { this.phase = 1; Au.play.hit(1.4); Au.play.brk(); G.stop(.16); G.slow(.25, .4); G.cam.shake(9); G.light(e.x, e.mid, 380, 1, [.7, .95, 1], .5); Fx.sparks(e.x, e.mid, this.f > 0 ? 0 : Math.PI, 30, Fx.ICE, 900); Fx.shards(e.x, e.mid, 14, this.f * 260, -160); } if (t > .86 && this.phase === 1) { this.phase = 2; e.executed(this.f); } if (t > 1.1) { this.stam = this.maxStam; this.go('move'); } this.finish(dt, 0);
  }
  finish(dt, k) {
    if (k) this.blend(k, dt); this.move(dt); if (T.inGap(this.x) && this.y > T.flat(this.x) + 520 && !this.dead) G.fell();
    this.swing(dt); this.solve(); const j = this.j, a = this.F(22, -5), w = G.wind + (this.f < 0 ? 30 : -30) * 0; this.scarf.step(a[0], a[1], this.f, dt, w, -22); this.scarf2.step(a[0] - this.f, a[1] + 1.5, this.f, dt, w, 10, 520, 6, 1.2);
  }
}
Hero.prototype.draw = drawHero;
