'use strict';
// All sound is synthesised here: a small generative score, the wind, and combat sounds.
const Au = (() => {
  let ac, master, mus, sfx, rev, windG, windF, slideG, slideF, battle, nbuf, next = 0, step = 0, pw; const vol = { mus: .7, sfx: .8 };
  const now = () => ac.currentTime, mt = n => 440 * 2 ** ((n - 69) / 12);
  function init() {
    if (ac) { ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC();
    master = ac.createGain(); const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; master.connect(cp); cp.connect(ac.destination); master.gain.value = .85;
    const len = ac.sampleRate * 3.6, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .42 * t); d[i] = lp * (1 - t) ** 2.8; } }
    rev = ac.createConvolver(); rev.buffer = ir; const rg = ac.createGain(); rg.gain.value = .85; rev.connect(rg); rg.connect(master);
    mus = ac.createGain(); mus.connect(master); sfx = ac.createGain(); sfx.connect(master); battle = ac.createGain(); battle.gain.value = 0; battle.connect(mus); setVol();
    nbuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); { const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const loop = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(sfx); s.start(); return [g, b]; };
    [windG, windF] = loop('bandpass', 420, .7); [slideG, slideF] = loop('bandpass', 1500, .5);
    const re = new Float32Array([0, 1, .42, .20, .11, .05, .03, .015]); pw = ac.createPeriodicWave(new Float32Array(8), re); next = now() + .3;
  }
  const setVol = () => { if (ac) { mus.gain.value = vol.mus * .62; sfx.gain.value = vol.sfx; } };
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function piano(n, t, v, out = mus, d = 2.8) {
    const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900 + v * 5200, t); f.frequency.exponentialRampToValueAtTime(380, t + 1.4); env(g, t, .006, v * .30, d);
    for (const c of [-3, 3]) { const o = ac.createOscillator(); o.setPeriodicWave(pw); o.frequency.value = mt(n); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + d + .1); }
    f.connect(g); g.connect(out); const s = ac.createGain(); s.gain.value = .55; g.connect(s); s.connect(rev);
  }
  function pad(ns, t, d, v) { for (const n of ns) for (const c of [-7, 6]) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = mt(n); o.detune.value = c; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(620, t + d * .5); f.frequency.linearRampToValueAtTime(260, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .4); g.gain.linearRampToValueAtTime(0, t + d * 1.25); o.connect(f); f.connect(g); g.connect(mus); g.connect(rev); o.start(t); o.stop(t + d * 1.3); } }
  function noise(t, d, f0, f1, q, v, type = 'bandpass', out = sfx, wet = 0) { const s = ac.createBufferSource(); s.buffer = nbuf; const b = ac.createBiquadFilter(), g = ac.createGain(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); env(g, t, Math.min(.02, d * .25), v, d); s.connect(b); b.connect(g); g.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(rev); } s.start(t, rnd(2)); s.stop(t + d + .1); }
  function tone(t, f0, f1, d, v, type = 'sine', out = sfx, wet = 0) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, .004, v, d); o.connect(g); g.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(rev); } o.start(t); o.stop(t + d + .1); }
  const drum = (t, v, f = 82) => { tone(t, f * 1.7, f * .62, .42, v, 'sine', battle, .25); noise(t, .07, 900, 200, .7, v * .5, 'lowpass', battle); };

  // Score: eight bars, melody phrases chosen by chord, and drums that rise with danger.
  const NIGHT = [[38, 57, 60, 64, 65], [34, 53, 57, 62, 65], [41, 53, 57, 60, 67], [36, 55, 60, 62, 64], [38, 57, 60, 64, 65], [34, 53, 57, 62, 65], [43, 55, 58, 62, 65], [45, 52, 57, 62, 64]];
  const DAWN = [[41, 57, 60, 64, 67], [36, 55, 60, 64, 67], [38, 57, 60, 65, 69], [34, 53, 58, 62, 65], [41, 57, 60, 65, 69], [36, 55, 60, 64, 67], [34, 58, 62, 65, 69], [36, 55, 60, 65, 67]];
  const PH = [[[0, 74], [1.5, 72], [2, 69]], [[0, 77], [1, 76], [2.5, 72]], [[.5, 69], [1, 72], [2, 74], [3, 77]], [[0, 76], [2, 74]], [[1, 69], [1.5, 72], [2, 74]], [[0, 81], [1.5, 79], [2, 77], [3, 74]], [[0, 74], [2, 70], [3, 72]], [[0, 69], [2, 64]]];
  function score(heat, day) {
    if (!ac || ac.state !== 'running') return; const bpm = 74, q = 60 / bpm / 2; if (next < now() - 1) next = now() + .1;
    battle.gain.setTargetAtTime(heat, now(), .6);
    while (next < now() + .35) {
      const e = step % 8, bar = (step / 8 | 0) % 8, ch = (day > .5 ? DAWN : NIGHT)[bar], t = next + rnd(.012);
      if (e === 0) { pad(ch.slice(1, 4), t, q * 8, .013); piano(ch[0], t, .42, mus, 4.5); }
      if (e % 2 === 0 && Math.random() < .55) piano(ch[1 + (e / 2 + bar) % 4], t, rnd(.12, .22)); else if (e % 2 && Math.random() < .16) piano(ch[1 + (Math.random() * 4 | 0)] + 12, t, .10);
      if (e === 0 && ((step / 64 | 0) % 2 === 0 || Math.random() < .5)) for (const [b, n] of PH[bar]) piano(n + (day > .5 && n % 12 === 10 ? 2 : 0), t + b * q * 2 + rnd(.02), rnd(.28, .42), mus, 3.4);
      if (heat > .03 || battle.gain.value > .02) {
        if ([0, 3, 6].includes(e)) drum(t, e ? .30 : .5); if (heat > .8 && (e === 5 || e === 7)) drum(t, .22, 120); noise(t, .04, 5200, 4200, 1.4, e % 2 ? .035 : .06, 'bandpass', battle);
        const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = mt(ch[0] + (e % 4 === 3 ? 7 : e % 4 === 2 ? 12 : 0)); f.type = 'lowpass'; f.frequency.value = 420 + 260 * heat; env(g, t, .01, .14, q * .8); o.connect(f); f.connect(g); g.connect(battle); o.start(t); o.stop(t + q);
      }
      next += q; step++;
    }
  }
  const S = {
    whoosh(p = 1) { noise(now(), .17 / p, 700 * p, 2600 * p, 1.1, .30); }, heavy() { const t = now(); noise(t, .30, 300, 1500, .9, .5); tone(t, 130, 60, .22, .22); },
    hit(k = 1) { const t = now(); tone(t, 190 * rnd(.9, 1.1), 54, .15, .55 * k); noise(t, .10, 2400, 500, .8, .5 * k); noise(t + .01, .16, 6500, 3000, 3, .16 * k); }, block() { const t = now(); tone(t, 240, 120, .10, .35, 'triangle'); noise(t, .08, 1800, 700, 1, .35); },
    parry() { const t = now(); [1, 1.51, 2.32, 2.94, 4.1].forEach((k, i) => tone(t, 1240 * k, 1225 * k, .75 - i * .1, .15 / (1 + i * .5), 'sine', sfx, .7)); noise(t, .06, 7000, 3000, .7, .5); }, brk() { const t = now(); tone(t, 90, 36, .6, .7); noise(t, .5, 3800, 400, .6, .5, 'lowpass', sfx, .5); [2093, 2637, 3136].forEach((f, i) => tone(t + i * .03, f, f * .98, .5, .05, 'triangle', sfx, .8)); },
    hurt() { const t = now(); tone(t, 130, 48, .26, .6); noise(t, .2, 900, 200, .7, .5, 'lowpass'); }, dodge() { noise(now(), .22, 1300, 420, .7, .26); }, jump() { noise(now(), .14, 500, 1300, .8, .16); }, land(k = 0) { noise(now(), .16, 900, 260, .6, .16 + .3 * k, 'lowpass'); }, step(k = 1) { noise(now(), .07, rnd(1500, 2300), 800, .8, .055 * k); },
    glint(r) { const t = now(); tone(t, r ? 620 : 2350, r ? 560 : 2320, r ? .4 : .28, r ? .16 : .075, r ? 'sawtooth' : 'sine', sfx, .5); }, shatter() { const t = now(); noise(t, .5, 5200, 900, .5, .4, 'bandpass', sfx, .4); for (let i = 0; i < 6; i++) tone(t + rnd(.16), rnd(1700, 4300), rnd(1500, 3000), rnd(.1, .3), .04, 'triangle', sfx, .5); },
    ember() { tone(now(), rnd(1250, 1450), 1700, .10, .035, 'sine', sfx, .4); }, lantern() { const t = now();[62, 69, 74, 77, 81, 86].forEach((n, i) => piano(n, t + i * .11, .6, sfx, 4)); noise(t, 1.2, 240, 1500, .5, .24, 'bandpass', sfx, .6); }, ui() { if (ac) piano(81, now(), .16, sfx, .6); }, wave() { const t = now(); noise(t, .55, 500, 2900, .8, .42, 'bandpass', sfx, .3); tone(t, 320, 640, .4, .12, 'triangle', sfx, .5); },
    boom(k = 1) { const t = now(); tone(t, 88, 28, .8, .85 * k); noise(t, .6, 700, 90, .5, .7 * k, 'lowpass', sfx, .3); }, roar() { const t = now(); for (const f of [62, 78, 93]) tone(t, f * 1.5, f * .8, 1.5, .24, 'sawtooth', sfx, .5); noise(t, 1.5, 500, 160, .8, .6, 'bandpass', sfx, .5); }, growl() { const t = now(); tone(t, 118, 82, .4, .12, 'sawtooth'); noise(t, .4, 420, 240, 2, .2); }, howl() { const t = now(), o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(560, t + .5); o.frequency.linearRampToValueAtTime(500, t + 1.5); o.frequency.linearRampToValueAtTime(380, t + 2.1); env(g, t, .3, .05, 1.9); o.connect(g); g.connect(sfx); g.connect(rev); o.start(t); o.stop(t + 2.4); },
    drink() { const t = now(); for (let i = 0; i < 3; i++) tone(t + i * .16, 380, 620, .08, .10); }, heal() { const t = now();[69, 74, 77].forEach((n, i) => piano(n, t + i * .07, .32, sfx, 1.8)); }, bow() { noise(now(), .10, 2400, 900, 2, .3); tone(now(), 260, 150, .1, .18, 'triangle'); }, calm() { const t = now(); noise(t, .9, 2200, 180, .8, .3, 'bandpass', sfx, .6); tone(t, 1480, 1480, 1, .06, 'sine', sfx, .9); }, crack() { const t = now(); for (let i = 0; i < 4; i++) noise(t + rnd(.12), .05, rnd(1500, 4000), 600, 2, .3); }, flip() { const t = now(); piano(86, t, .3, sfx, 1.4); piano(93, t + .07, .24, sfx, 1.4); }
  };
  const play = new Proxy({}, { get: (_, k) => (...a) => { if (ac && ac.state === 'running') S[k](...a); } });
  return { init, play, vol, setVol, score, ambience(w, sl) { if (!ac) return; const t = now(); windG.gain.setTargetAtTime(.05 + Math.min(.32, Math.abs(w) / 1500), t, .5); windF.frequency.setTargetAtTime(330 + Math.abs(w) * .8 + 120 * Math.sin(t * .37), t, .6); slideG.gain.setTargetAtTime(Math.min(.30, sl / 2200), t, .06); slideF.frequency.setTargetAtTime(700 + sl * 1.9, t, .08); }, mute(m) { if (ac) m ? ac.suspend() : ac.resume(); } };
})();
