'use strict';
// Game state, encounters, camera, story beats and the frame loop.
const FOES = [ // [class, x, options]
  [Raider, 3230, { tempo: .78, hp: 66, maxHp: 66 }], [Wolf, 4700], [Wolf, 4900], [Raider, 5330], [Raider, 5440, { tempo: .9 }],
  [Raider, 6560], [Raider, 7020], [Raider, 8560], [Archer, 9150], [Raider, 9330], [Raider, 9700], [Archer, 9900], [Raider, 10010],
  [Wolf, 11330], [Wolf, 11420], [Wolf, 11560], [Raider, 12080], [Archer, 12330], [Captain, 12700], [Wolf, 13250], [Raider, 13420], [Archer, 13900], [Boss, 15760]
];
const STOPS = [
  { x: 300, kind: 'fire', name: "Maren's fire" },
  { x: 5830, kind: 'lantern', name: 'Lantern of the Shoulder', arts: ['downhill', 'ringing', 'breath'] },
  { x: 10440, kind: 'lantern', name: 'Lantern of the Hollow', arts: ['still', 'echo', 'riposte'] },
  { x: 14420, kind: 'fire', name: 'Fire at the gate' },
  { x: 16800, kind: 'beacon', name: 'Beacon of the Pass' }
];
const AREAS = [[-2000, "Maren's Shoulder"], [1000, 'The Long White'], [2700, 'Raider Rise'], [4250, 'Wolf Hollow'], [6150, 'The Drop'], [8240, 'Broken Viaduct'], [10800, 'Cold Hollow'], [12000, 'Standing Stones'], [13100, 'The Stair'], [14700, 'Hoarfell Pass']];
const HINTS = [[930, 'slide'], [1880, 'jump'], [2780, 'fight'], [4300, 'tree'], [5080, 'hill'], [6190, 'carve'], [7230, 'gap'], [8640, 'wave']];

const G = {
  t: 0, on: false, paused: false, over: false, scene: null, foes: [], shots: [], lights: [], hero: null, wind: -70, storm: 0, day: 0, heat: 0, embers: 0, lit: 0, litAt: [], slideV: 0, hurtFx: 0, stats: {}, prompt: null, boss: null, ui: UI,
  hs: 0, ts: 1, tsT: 0, foeT: 0, flash: [1, 1, 1, 0],
  cam: { x: 0, y: 0, z: 1, sx: 0, sy: 0, tr: 0, trT: 0, kick: 0, foc: null, focT: 0, shake(a, d = .32) { if (calm) a *= .3; this.tr = Math.max(this.tr, a); this.trD = d; }, punch(k) { this.kick = k; } },
  stop(t) { this.hs = Math.max(this.hs, t); }, slow(s, t) { this.ts = Math.min(this.ts, s); this.tsT = t; }, slowFoes(t) { this.foeT = t; }, focusOn(a, t) { this.cam.foc = a; this.cam.focT = t; },
  light(x, y, r, i, c, life = .3) { this.lights.push({ x, y, r, i0: i, i, c, life, t: 0 }); },
  gain(v) { this.embers += Math.round(v); Au.play.ember(); },

  // Only one or two foes may commit to an attack at a time; the rest hold their distance.
  may(e) { const r = e.kind === 'archer'; let act = 0, n = 0; for (const f of this.foes) if (!f.dead && f.aggro && (f.kind === 'archer') === r) { n++; if (f !== e && (f.st === 'atk' || f.st === 'shoot')) act++; } return act < (n >= 3 ? 2 : 1); },
  // A hit by the hero. High ground makes it hurt more and carry further.
  strike(a, e, m, dir) {
    if (e.dead || e.st === 'exec') return; const hi = a.ground && e.ground ? clamp((e.y - a.y) / 34, -1, 1) : 0, up = hi > .5; let dmg = m.dmg * (1 + (hi > 0 ? .28 : .14) * hi), x = lerp(a.x + dir * 22, e.x, .72), y = clamp(a.mid, e.y - e.tall * .85, e.y - e.tall * .3);
    if (e.st === 'guard' && dir === -e.f && !m.big) { e.addPost(m.post * .8); e.gs = dir * 150; Fx.sparks(x, y, dir > 0 ? Math.PI : 0, 10, Fx.ICE, 460); Au.play.block(); this.stop(.05); a.gs = -dir * 150; this.stats.hits++; return; }
    if (e.st === 'broken') dmg *= 1.4; this.stop(m.hs || .05); this.cam.shake(m.big ? 7 : 3.4); if (m.big || m.crit) this.cam.punch(.035); Au.play.hit(m.big ? 1.2 : .85); this.light(x, y, m.big ? 220 : 140, m.big ? .7 : .4, [.8, .95, 1], .14);
    Fx.sparks(x, y, dir > 0 ? 0 : Math.PI, m.big ? 16 : 9, m.crit ? Fx.GOLD : Fx.ICE, m.big ? 780 : 560); Fx.shards(x, y, m.big ? 9 : 4, dir * 200, -150, 190, .8); Fx.puff(x, y, 3, { r: 9, vx: dir * 130, a: .4 }); if (m.big) Fx.ring(x, y, 46, Fx.WHITE, .22, 10);
    Fx.text(e.x, e.y - e.tall - 34, Math.round(dmg), m.crit ? '#ffd08a' : up ? '#fff' : 'rgba(255,244,232,.86)', m.crit ? 24 : m.big ? 21 : 17, .8); if (up && m.big && Math.random() < .5) Fx.text(e.x, e.y - e.tall - 58, 'High ground', '#ffe9cf', 15, 1);
    this.stats.hits++; this.stats.best = Math.max(this.stats.best, Math.round(dmg)); e.hit({ ...m, kb: (m.kb || 100) * (1 + hi * .5) }, dir, dmg, m.post * (1 + .2 * Math.max(0, hi)));
  },
  foeHits(e, m) { const h = this.hero, hi = clamp((h.y - e.y) / 40, 0, 1); return h.take(e, { ...m, dmg: m.dmg * (1 + .15 * hi), kb: (m.kb || 200) * (1 + .4 * hi) }, sign(h.x - e.x)); },
  wave(h) { const e = h.has('echo'); this.shots.push({ k: 'wave', x: h.x + h.f * 26, d: h.f, v: 620, t: 0, life: e ? 1.7 : .85, pierce: e, hits: new Set() }); this.cam.shake(5); Fx.puff(h.x + h.f * 24, h.y - 4, 10, { r: 13, vx: h.f * 160 }); },

  onKill(e) {
    this.stats.kills++; const h = this.hero; if (e.def) e.def.down = true; if (h.has('breath')) { h.hp = Math.min(h.maxHp, h.hp + 10); h.stam = h.maxStam; } if (e.kind === 'boss') { UI.boss(null); this.slow(.2, 1.2); this.focusOn(e, 3); this.shots.length = 0; return; }
    if (!this.foes.some(f => f !== e && !f.dead && f.aggro && Math.abs(f.x - h.x) < 700)) { this.slow(.32, .4); this.cam.punch(.06); }
  },
  onDeath() { this.slow(.35, 1); setTimeout(() => UI.dead(true), 700); setTimeout(() => this.on && this.hero.dead && UI.fade(true), 2500); setTimeout(() => { if (this.hero.dead) { this.stats.deaths++; this.respawn(); } }, 3300); },
  fell() { const h = this.hero; if (this.falling) return; this.falling = true; UI.fade(true); setTimeout(() => { this.falling = false; h.hp -= 12; if (h.hp <= 0) h.hp = 12; this.place(7180); UI.fade(false); UI.seen.delete('gap'); }, 750); },
  place(x) { const h = this.hero; Object.assign(h, { x, y: T.h(x), vx: 0, vy: 0, gs: 0, ground: true, sliding: false, rot: 0, spin: 0, dead: false, cup: false, big: 0, f: 1, inv: 1 }); h.go('move'); h.scarf.set = h.scarf2.set = false; Object.assign(this.cam, { x: x + 70, y: h.y - 80, foc: null, focT: 0 }); this.ts = 1; this.tsT = 0; },
  spawn() { this.boss = null; this.foes = FOES.map((d, i) => { const def = this.defs[i]; if (def.down) return null; const e = new d[0]({ x: d[1], ...d[2] }); e.def = def; if (e.kind === 'boss') this.boss = e; return e; }).filter(Boolean); this.shots.length = 0; },
  respawn() { UI.dead(false); UI.boss(null); this.defs.forEach((d, i) => d.down = !!this.saved.down[i]); this.arena = false; this.storm = 0; this.spawn(); const h = this.hero; this.place(this.saved.x); h.hp = h.maxHp; h.stam = h.maxStam; h.tea = h.maxTea; h.focus = Math.max(1, h.focus); Fx.clear(); UI.fade(false); this.scene = null; this.heat = 0; },
  save() { const h = this.hero; this.saved = { x: this.saved.x, down: this.defs.map(d => d.down ? 1 : 0), lit: this.litAt, embers: this.embers, stats: h.stats, arts: h.arts, dmg: h.dmgMul, tea: h.maxTea, gift: this.gift, met: this.met, tally: this.stats, seen: [...UI.seen] }; try { localStorage.setItem('hoarfell.save', JSON.stringify(this.saved)); } catch (e) { } },
  load() { try { return JSON.parse(localStorage.getItem('hoarfell.save')); } catch (e) { return null; } },
  reset() {
    Object.assign(this, { embers: 0, lit: 0, litAt: [], storm: 0, day: 0, dayTo: 0, heat: 0, arena: false, met: false, gift: null, ending: 0, scene: null, over: false, areaN: -1, stats: { time: 0, kills: 0, hits: 0, parries: 0, dodges: 0, taken: 0, flips: 0, deaths: 0, best: 0 } }); UI.seen.clear(); this.defs = FOES.map(() => ({})); this.hero = new Hero(206); this.hero.go('calm'); this.hero.recalc(); this.saved = { x: 206, down: [] }; this.maren = new Actor({ x: 408, S: 1, f: -1 }); this.maren.draw = drawHermit; Fx.clear(); this.spawn(); UI.boss(null);
    Object.assign(this.cam, { x: 330, y: T.h(300) - 130, z: .92 });
  },
  begin(cont) {
    const s = cont && this.load(); if (s) { this.saved = s; this.defs.forEach((d, i) => d.down = !!s.down[i]); this.embers = s.embers; this.litAt = s.lit; this.lit = s.lit.length; const h = this.hero; h.stats = s.stats; h.arts = s.arts; h.dmgMul = s.dmg; h.maxTea = s.tea; h.recalc(); this.gift = s.gift; this.met = s.met; this.stats = { ...this.stats, ...s.tally }; s.seen.forEach(k => UI.seen.add(k)); if (s.lit.includes(16800)) { this.day = this.dayTo = 1; this.ending = 12; } this.respawn(); } this.on = true; this.hero.go('move'); if (!s) UI.teach('move', 7);
  },

  // ---- story
  talkMaren() {
    const h = this.hero, M = 'Old Maren', f = say => ({ who: M, say }); h.goal = 364; h.go('calm'); if (this.met) return UI.talk([f(pick(['Keep the slope behind you. Anyone who fights uphill up here dies tired.', 'When the blade flashes white, meet it. When it flashes red, be somewhere else.', 'Two lanterns, then the beacon. Go on, before my tea freezes.']))], () => { h.goal = undefined; h.go('move'); });
    const gift = (g, fn) => () => { this.gift = g; fn(); Au.play.heal(); };
    UI.talk([f('You came up from the valley in this? Sit. Breathe.'), f('The lanterns on the pass went dark eleven nights ago. The cold walked in behind them, and it is wearing the people it caught.'), f('Light two lanterns, then the beacon at the top. They will see the road home, and so will everyone below.'), { who: M, say: 'Take one thing from my pack. The cold will want the rest.', opts: [['The whetstone', 'Your blows deal 15% more damage.', gift('stone', () => h.dmgMul = 1.15)], ['The second flask', 'Carry one more cup of tea.', gift('flask', () => { h.maxTea++; h.tea++; })]] }, f('Good. Keep the slope behind you. Anyone who fights uphill up here dies tired.')], () => { this.met = true; h.goal = undefined; h.go('move'); this.save(); });
  },
  useStop(p) {
    const h = this.hero, fresh = p.kind !== 'fire' && !this.litAt.includes(p.x); h.sliding = false; h.gs = 0; if (p.kind === 'beacon' && fresh) return this.finale(p);
    const rest = () => { this.saved.x = p.x - 70; h.hp = h.maxHp; h.stam = h.maxStam; h.tea = h.maxTea; h.focus = Math.max(2, h.focus); this.save(); UI.rest(p, fresh ? p.arts : null); this.afterRest = () => { h.go('move'); UI.teach('tea'); }; };
    if (!fresh) { h.go('calm'); return rest(); } this.scene = 'light'; h.f = sign(p.x - h.x); h.go('raise'); setTimeout(() => { this.ignite(p); }, 750); setTimeout(rest, 2300);
  },
  ignite(p) { this.litAt.push(p.x); this.lit++; const y = T.h(p.x) - (p.kind === 'beacon' ? 128 : 84); Au.play.lantern(); this.light(p.x, y, 760, .8, [1, .70, .38], 1.6); Fx.ring(p.x, y, 620, Fx.GOLD, 1.5, 90, 1, .6); for (let i = 0; i < 40; i++) Fx.add({ k: 2, x: p.x + rnd(-10, 10), y, vx: rnd(-160, 160), vy: rnd(-260, 20), g: 160, d: 1.2, r: 1.5, c: Fx.GOLD, life: rnd(.6, 1.6) }); this.focusOn({ get x() { return p.x; }, get mid() { return y + 30; } }, 1.6); },
  finale(p) {
    const h = this.hero; this.scene = 'end'; h.f = sign(p.x - h.x); h.go('raise'); setTimeout(() => { this.ignite(p); this.cam.shake(5, 1); this.dayTo = 1; this.ending = .01; }, 900); setTimeout(() => h.go('calm'), 3600);
    setTimeout(() => { this.saved.x = p.x - 70; this.save(); const s = this.stats, m = Math.floor(s.time / 60), c = Math.floor(s.time % 60); this.over = true; UI.end([['Time', `${m}:${String(c).padStart(2, '0')}`], ['Rimebound freed', s.kills], ['Parries', s.parries], ['Perfect dodges', s.dodges], ['Backflips', s.flips], ['Hardest blow', s.best], ['Times you fell', s.deaths]]); }, 11500);
  },
  director(dt) {
    const h = this.hero, x = h.x; this.prompt = null; let ai = 0; AREAS.forEach((a, i) => { if (x >= a[0]) ai = i; }); if (ai !== this.areaN) { this.areaN = ai; if (this.on) UI.area(AREAS[ai][1]); } for (const [a, k] of HINTS) if (x > a && x < a + 420) UI.teach(k);
    if (In.dir) UI.tipDone('move'); if (h.st === 'slide') UI.tipDone('slide'); const live = this.foes.filter(e => !e.dead && e.aggro && Math.abs(e.x - x) < 760), B = this.boss && !this.boss.dead ? this.boss : null;
    this.heat = damp(this.heat, live.length ? (B?.aggro ? 1 : .62) : 0, live.length ? 3 : .8, dt); if (live.some(e => e.st === 'atk' && Math.abs(e.x - x) < 170)) UI.teach('parry');
    if (h.ground && !live.length && !this.scene && !h.dead) { if (Math.abs(x - 402) < 50) this.prompt = { x: 408, y: T.h(408) - 78, label: 'Talk', fn: () => this.talkMaren() }; else for (const p of STOPS) if (Math.abs(x - p.x) < 52 && !(p.kind === 'beacon' && (this.litAt.includes(p.x) || B))) { const f = p.kind !== 'fire' && !this.litAt.includes(p.x); this.prompt = { x: p.x, y: T.h(p.x) - (p.kind === 'beacon' ? 210 : p.kind === 'fire' ? 74 : 150), label: f ? 'Light the lantern' : 'Rest', fn: () => this.useStop(p) }; } }
    if (this.prompt && In.pressed('use')) this.prompt.fn();
    if (B && !this.arena && x > 15040 && !h.dead) { this.arena = true; this.scene = 'boss'; h.go('walk'); h.walkV = 0; h.sliding = false; this.focusOn(B, 3); setTimeout(() => { if (B.st === 'wait') B.go('roar'); }, 900); setTimeout(() => { UI.boss(B); UI.area(B.name, false); }, 1300); setTimeout(() => { if (this.scene === 'boss') { this.scene = null; h.go('move'); } }, 2600); }
    if (this.arena && B) { this.storm = damp(this.storm, B.phase > 1 ? 1 : .6, .7, dt); const a = 14800, b = 16460; if (h.x < a) { h.x = a; h.gs = Math.max(0, h.gs); } if (h.x > b) { h.x = b; h.gs = Math.min(0, h.gs); } for (const w of [a - 24, b + 24]) if (Math.abs(w - this.cam.x) < 900 && Math.random() < dt * 70) Fx.puff(w + rnd(-20, 20), T.h(w) - rnd(190), 1, { r: 34, a: .5, vy: -120, sp: 60, life: 1.2 }); } else this.storm = damp(this.storm, 0, .35, dt);
    this.day = damp(this.day, this.dayTo || 0, .38, dt); if (this.ending) this.ending += dt;
  },

  // ---- frame
  tick(real) {
    const dt0 = Math.min(real, .05); if (this.paused) return; In.tick(dt0, this.on && !this.scene && !this.hero.dead); const h = this.hero; let dt = dt0;
    if (this.tsT > 0) { this.tsT -= dt0; if (this.tsT <= 0) this.ts = 1; } dt *= this.ts; if (this.hs > 0) { this.hs -= dt0; dt *= .04; } this.foeT -= dt; if (this.on && !this.over) this.stats.time += dt0; const slowF = this.foeT > 0 ? .28 : 1;
    this.slideV = 0; const n = Math.max(1, Math.ceil(dt / (1 / 120))), s = dt / n; for (let i = 0; i < n; i++) { this.t += s; h.update(s); const fs = s * slowF; for (const e of this.foes) if (Math.abs(e.x - h.x) < 1500 || e.dead) e.update(fs); Shots.step(fs); }
    if (this.scene === 'talk' || this.maren) { const m = this.maren; m.flat = false; m.pose({ hx: -3, hy: 16, tl: .30, hd: this.scene === 'talk' ? -.2 : .05, ax: 13, ay: 7 + Math.sin(this.t * 1.3), wa: 0, bx: 9, by: 14, f1: 13, f2: 7 }, 8, dt); m.solve(); }
    for (let i = this.foes.length - 1; i >= 0; i--) if (this.foes[i].gone) this.foes.splice(i, 1);
    const gust = Math.sin(this.t * .31) * 34 + Math.sin(this.t * .83 + 1) * 22; this.wind = lerp(-86 + gust, -470 + gust * 2.4, this.storm); Fx.step(dt, this.wind); for (let i = this.lights.length - 1; i >= 0; i--) { const l = this.lights[i]; l.t += dt; l.i = l.i0 * (1 - l.t / l.life); if (l.t > l.life) this.lights.splice(i, 1); }
    this.director(dt0); this.camera(dt0); this.hurtFx = damp(this.hurtFx, 0, 3.2, dt0); UI.tick(dt0); Au.score(this.heat, this.day); Au.ambience(this.wind, this.slideV);
  },
  camera(dt) {
    const c = this.cam, h = this.hero, asp = R.W / R.H; let tx, ty, vh; const near = this.foes.filter(e => !e.dead && e.aggro && Math.abs(e.x - h.x) < 460 && Math.abs(e.y - h.y) < 320), v = Math.abs(h.sliding || !h.ground ? h.vx : 0); c.focT -= dt;
    if (!this.on) { tx = (R.W > R.H ? 60 : 270) + Math.sin(this.t * .10) * 24; ty = T.h(200) - 122; vh = 690; } else if (c.focT > 0 && c.foc) { tx = lerp(h.x, c.foc.x, .62); ty = lerp(h.mid, c.foc.mid, .5) - 14; vh = h.st === 'exec' ? 400 : 620; }
    else if (this.scene === 'end') { tx = h.x + (this.over && R.W > R.H ? -190 : 60); ty = h.y - 200 - Math.min(90, this.ending * 9); vh = 800 + Math.min(260, this.ending * 26); } else if (this.scene === 'talk' || this.scene === 'rest') { tx = h.x + (this.scene === 'rest' ? (R.W > R.H ? -150 : 0) : 20); ty = h.y - (this.scene === 'rest' ? 48 : 12); vh = 470; }
    else if (near.length) { let a = h.x, b = h.x; for (const e of near) { a = Math.min(a, e.x); b = Math.max(b, e.x); } const boss = near.some(e => e.kind === 'boss'); tx = lerp(h.x, (a + b) / 2, .62); vh = clamp(430 + (b - a) * .55, boss ? 620 : 500, 740); ty = h.y - vh * .13; } else { tx = h.x + h.f * 74 + (h.vx || 0) * .22; vh = 700 + clamp(v / 800) * 200; ty = h.y - vh * .13 + clamp((h.vy || 0) * .10, -40, 90); }
    vh = Math.max(vh, Math.min(1150, 760 / asp)); const k = this.on ? 1 : .6; c.x = damp(c.x, tx, (v > 300 ? 6 : 3.4) * k, dt); c.y = damp(c.y, ty, (h.ground ? 4.2 : 3) * k, dt); if (Math.abs(c.x - h.x) > 520 && this.on) c.x = h.x + sign(c.x - h.x) * 520; c.z = damp(c.z, 720 / vh, near.length ? 2.6 : 1.5, dt); c.kick = damp(c.kick, 0, 9, dt);
    c.tr = damp(c.tr, 0, 1 / (c.trD || .32) * 2.2, dt); c.sx = (noise1(this.t * 27 + performance.now() * .02) * c.tr); c.sy = (noise1(performance.now() * .021 + 50) * c.tr);
  },
  balloons(lv, night) {
    const g = R.D, draw = (x, y, s, i) => { const P = t => 26 * Math.sin(Math.min(1, t * 1.08 + .02) * Math.PI * .82 + .28) * (t < .75 ? 1 : 1 - (t - .75) * .9), H = 64, bob = Math.sin(this.t * .5 + i * 2) * 4; g.at(x, y + bob, s); const cs = [[C.flags[0], C.flags[1]], [C.flags[4], C.flags[1]], [C.flags[3], C.flags[2]]][i % 3]; for (let b = 0; b < 8; b++) for (let k = 0; k < 9; k++) { const t = k / 9, u = (k + 1) / 9, a = Math.cos(Math.PI * (1 - b / 8)), d = Math.cos(Math.PI * (1 - (b + 1) / 8)), hot = fade(mixc(cs[b % 2], hex('#ffb45e'), smooth(.45, 1, t) * night * .9), 1, .15 + smooth(.4, 1, t) * night * .75), hu = fade(mixc(cs[b % 2], hex('#ffb45e'), smooth(.45, 1, u) * night * .9), 1, .15 + smooth(.4, 1, u) * night * .75), sh = .72 + b * .05; g.quad(a * P(t), -H + t * H, d * P(t), -H + t * H, d * P(u), -H + u * H, a * P(u), -H + u * H, shade(hot, sh), shade(hot, sh), shade(hu, sh), shade(hu, sh)); } g.line(-7, 0, -4, 15, .4, C.rope); g.line(7, 0, 4, 15, .4, C.rope); g.quad(-5, 15, 5, 15, 4, 22, -4, 22, C.wood, C.wood, C.woodD, C.woodD); g.at(); };
    const e = this.ending ? smooth(2, 9, this.ending) : 0; draw(150 + this.t * .9, -190, .62, 0); draw(-250 + this.t * .7, -250, .42, 1); draw(1190 - this.t * .6, -215, .5, 2); draw(700 + this.t * .5, -262, .34, 1); if (this.ending) for (let i = 0; i < 9; i++) draw(lv.x - 520 + i * 128 + Math.sin(i * 7) * 40, 90 - e * (210 + (i * 53) % 150), .36 + (i * 37 % 40) / 100, i);
  },
  render() {
    R.resize(); const W = R.W, H = R.H, S0 = H / 720, c = this.cam, D = R.D, t = this.t, h = this.hero, z = c.z * (1 + c.kick), V = { x: c.x + c.sx, y: c.y + c.sy, s: S0 * z, ax: W / 2, ay: H / 2 }, vw = W / V.s, vh = H / V.s, x0 = V.x - vw / 2, x1 = V.x + vw / 2;
    const pal = this.pal = { ...Pal.at(c.x, this.storm, this.day) }; pal.pan = c.x / 4000; const wv = 1 + this.storm * 2.4, trd = T.trend(c.x), st = this.storm, L = [];
    const fl = i => .88 + .12 * Math.sin(t * 11 + i * 3) + .08 * Math.sin(t * 23 + i); for (const p of STOPS) if (Math.abs(p.x - c.x) < vw) { if (p.kind === 'fire') L.push({ x: p.x, y: T.h(p.x) - 18, r: 230, i: .72 * fl(p.x), c: [1, .54, .24] }); else if (this.litAt.includes(p.x)) L.push({ x: p.x, y: T.h(p.x) - (p.kind === 'beacon' ? 128 : 84), r: p.kind === 'beacon' ? 560 : 340, i: .58 * fl(p.x), c: [1, .62, .32] }); }
    if (Math.abs(10230 - c.x) < vw) L.push({ x: 10252, y: T.h(10252) - 30, r: 150, i: .6, c: [1, .7, .36] }); for (const l of this.lights.slice(-4)) L.push(l); if (h.st === 'charge') L.push({ x: h.x, y: h.mid, r: 150, i: h.power * .5, c: [1, .78, .5] }); for (const q of this.shots) if (q.k === 'wave') L.push({ x: q.x, y: q.y - 20, r: 210, i: .9, c: [.55, .85, 1] });
    R.begin(pal, t, wv, L);
    Sc.layers.forEach((l, i) => {
      const lv = { x: c.x * l.p, y: (c.y - trd) * l.p * .55, s: S0 * lerp(1, z, l.p), ax: W / 2, ay: H * .6 }, lw = W / lv.s; R.setView(lv); const f = l.fog; R.fog(lerp(f[0], 1, st * .34), f[1], f[2], f[3]);
      if (i === 2) { R.fog(.42, 0, 1, .42); this.balloons(lv, clamp(pal.stars * 1.2)); R.flush(); R.fog(lerp(f[0], 1, st * .34), f[1], f[2], f[3]); } R.mesh(l.m, false);
      if (i === 2) { const on = this.ending ? this.ending - 1.2 : 0; Sc.beacons.forEach((b, k) => { if (Math.abs(b.x - lv.x) > lw * .55) return; const a = Math.max(clamp(on * 1.6 - Math.abs(b.x - lv.x) / 130), k % 4 === 0 && this.lit > (b.x / .12 > 10440 ? 1 : 0) && b.x / .12 < c.x ? .5 : 0); if (a > 0) { R.spr(b.x, b.y - 4, 34 * a, Fx.GOLD, .6 * a, true); R.spr(b.x, b.y - 4, 7, [2, 1.6, 1], a, true); } }); }
      // mist pooled between the ranges
      const my = [70, 78, 84, 96, 130, 210][i], ma = [.26, .26, .28, .26, .24, .20][i] * (1 + st * .8); for (let k = 0; k < 5; k++) { const sp = lw * .42, X = ((hash1(k * 7 + i) * lw * 1.6 + t * (3 + i * 2) * (st ? -4 : 1) - lv.x * .3) % (lw * 1.6) + lw * 1.6) % (lw * 1.6) - lw * .8 + lv.x; R.spr(X, my + hash1(k + i * 5) * 30, sp, pal.hor, ma, false, 62 + i * 14); } R.flush();
    });
    R.setView(V); const y = V.y; R.fog(.44 + st * .2, y + 40, y + 420, .86); R.mesh(Sc.far, false); R.fog(.36 + st * .2, y + 60, y + 460, .8); const rn = Math.max(0, ((x0 - T.X0) / 12 | 0) - 2) * 2; R.snow(Sc.ridge, rn, Math.min(Sc.ridge.n - rn, (vw / 12 + 6 | 0) * 2), .3, 31);
    R.fog(.25 + st * .16, y + 120, y + 700, .5); R.mesh(Sc.near, true);
    const pn = Math.max(0, ((x0 - T.X0) / 4 | 0) - 2) * 2; R.snow(Sc.path, pn, Math.min(Sc.path.n - pn, (vw / 4 + 6 | 0) * 2), 1, 0);
    for (const p of STOPS) if (p.x > x0 - 80 && p.x < x1 + 80) { const py = T.h(p.x); if (p.kind === 'fire') { for (let i = 0; i < 4; i++) D.limb(p.x - 13 + i * 3, py + 1 - i % 2 * 3, p.x + 13 - i * 4, py - 2 - i % 3 * 2, 2.3, 2, C.woodD); Fx.flame(D, p.x, py - 1, 1.15, t); } else if (this.litAt.includes(p.x)) p.kind === 'beacon' ? Fx.flame(D, p.x, py - 107, 2.1, t) : Fx.flame(D, p.x, py - 70, .92, t); } R.flush();
    // long shadows fall toward the viewer
    const dk = pal.deep, sd = -pal.keyD[0] * 1.25, shadow = (x, w, l, a) => { const yy = T.h(x), s = T.slope(x); D.quad(x - w, yy - 5 - w * s, x + w, yy - 5 + w * s, x + w * .5 + sd * l, yy + l * .55 + sd * l * s * .6, x - w * .5 + sd * l, yy + l * .55 + sd * l * s * .6, [...dk, a, 1], [...dk, a, 1], [...dk, 0, 1], [...dk, 0, 1]); };
    for (const q of Sc.casters) if (q.x > x0 - 260 && q.x < x1 + 260) shadow(q.x, q.w * .8, q.h * .62, .34); Fx.drawTracks(D, x0, x1);
    const acts = [...this.foes.filter(e => e.x > x0 - 160 && e.x < x1 + 160), this.maren, h]; for (const a of acts) { const hgt = clamp((T.h(a.x) - a.y) / 160), W2 = (a.kind === 'wolf' ? 24 : 9 * a.S); if (!T.inGap(a.x)) { shadow(a.x, W2 * .8, a.tall * .9, .34 * (1 - hgt * .8)); const s = Math.atan(T.slope(a.x)); D.oval(a.x, T.h(a.x) + .5, Math.cos(s) * W2 * 1.5, Math.sin(s) * W2 * 1.5, -Math.sin(s) * 3.4, Math.cos(s) * 3.4, [...dk, .34 * (1 - hgt * .85), 1]); } }
    const sx = pal.keyD[0], k = pal.key, rim = [k[0] * 1.05, k[1] * 1.05, k[2] * 1.05]; for (const a of acts) if (a.j.hip) { a.render(D, sx * 1.5, -.95, rim); if (a.trail.length > 1) Fx.slash(D, a, a === h ? (a.edge || a.power > .9 ? [1.3, .95, .5] : [1, 1.05, 1.15]) : a.angry ? [1.3, .4, .3] : [.6, .95, 1.2], a.kind === 'boss' ? .17 : .13); }
    Shots.draw(D); Fx.drawMesh(D); R.flush();
    for (const l of L) if (l.life === undefined) { R.spr(l.x, l.y, l.r * .46, l.c, .20 * l.i, true); R.spr(l.x, l.y, 26, [1.2, .7, .35], .28, true); } if (h.st === 'charge' && h.j.tip) R.spr(h.j.tip[0], h.j.tip[1], 20 + h.power * 34, Fx.GOLD, h.power * .6, true); Shots.glow(); Fx.drawSpr(); R.flush();
    R.fog(.04 + st * .1, y + 100, y + 700, .22); R.mesh(Sc.front, true);
    for (let i = 0; i < 5; i++) { const w = vw * 1.5, X = ((hash1(i * 3 + 2) * w + t * (st ? -190 : -13) * (1 + i * .2) - V.x * 1.15) % w + w) % w - w / 2 + V.x; R.spr(X, T.trend(X) + 250 + i * 20, vw * .30, pal.hor, .12 + st * .12, false, 90); }
    Fx.weather(V, vw, vh, .9 + st * 1.9, this.wind); R.flush();
    const low = this.on ? clamp(1 - h.hp / h.maxHp / .38) : 0; R.end({ foc: [.5 + (h.x - V.x) / vw, .5 - (h.mid - V.y) / vh], rad: calm ? 0 : Math.min(.10, c.kick * 1.4) + clamp((this.slideV - 560) / 5000, 0, .05), des: Math.max(this.foeT > 0 ? .42 : 0, h.dead ? .5 : 0, low * .25), frost: clamp(low * (.75 + .1 * Math.sin(t * 3)) + this.hurtFx * .55 + st * .25), flash: this.flash }); UI.draw(V);
  }
};

(() => {
  if (!R) { $('title').hidden = true; $('nogl').hidden = false; return; }
  R.resize(); Sc.init(); G.pal = Pal.at(0, 0, 0); G.reset(); UI.labels(); UI.title(G.load()); let last = performance.now(), slow = 0, cnt = 0;
  const frame = now => {
    const d = (now - last) / 1000; last = now; G.tick(d); G.render();
    if (d < .1 && !document.hidden) { slow += d; if (++cnt === 90) { if (slow / 90 > .0235 && R.scale > .55) R.setScale(R.scale * .85); slow = cnt = 0; } } requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // Keep progress if the page is replaced by a newer version while someone plays.
  window.claude?.hot?.snapshot?.(() => ({ save: G.saved }));
})();
