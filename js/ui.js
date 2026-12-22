'use strict';
// Input from keyboard, mouse, gamepad and touch, and every piece of interface.
const In = (() => {
  const KEYS = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'jump', Space: 'jump', ArrowUp: 'jump', KeyS: 'slide', ArrowDown: 'slide', KeyJ: 'strike', KeyZ: 'strike', KeyK: 'heavy', KeyX: 'heavy', KeyL: 'guard', KeyC: 'guard', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyV: 'dodge', KeyF: 'wave', KeyI: 'wave', KeyQ: 'tea', KeyR: 'tea', KeyE: 'use', Enter: 'use', Escape: 'pause', KeyP: 'pause' };
  const LAB = {
    kb: { move: 'A</kbd><kbd>D', jump: 'Space', slide: 'S', strike: 'J', heavy: 'K', guard: 'L', dodge: 'Shift', wave: 'F', tea: 'Q', use: 'E' },
    pad: { move: 'Stick', jump: 'A', slide: 'LT', strike: 'X', heavy: 'Y', guard: 'LB', dodge: 'B', wave: 'RB', tea: 'D-pad up', use: 'D-pad down' },
    touch: { move: 'Stick', jump: 'Jump', slide: 'stick down', strike: 'Strike', heavy: 'Heavy', guard: 'Guard', dodge: 'Dodge', wave: 'Wave', tea: 'Tea', use: 'Use' }
  };
  const src = { kb: {}, ms: {}, pad: {}, tch: {} }, held = {}, buf = {}, age = {}; let mode = matchMedia('(hover: none) and (pointer: coarse)').matches ? 'touch' : 'kb'; $('game').classList.toggle('touch', mode === 'touch');
  const press = k => { buf[k] = 0; age[k] = 0; if (k === 'pause') UI.togglePause(); else UI.key(k); };
  const put = (s, k, v) => { if (!!src[s][k] === !!v) return; src[s][k] = v; const h = src.kb[k] || src.ms[k] || src.pad[k] || src.tch[k]; if (h && !held[k]) press(k); held[k] = !!h; };
  const setMode = m => { if (mode === m) return; mode = m; $('game').classList.toggle('touch', m === 'touch'); UI.labels(); };
  const clearAll = () => { for (const s in src) for (const k in src[s]) src[s][k] = false; for (const k in held) held[k] = false; };
  addEventListener('keydown', e => { const k = KEYS[e.code]; if (!k || e.ctrlKey || e.metaKey || e.altKey) return; const el = document.activeElement, ui = el && el !== document.body && el.id !== 'gl' && el.offsetParent !== null; if (ui && (e.code === 'Enter' || e.code === 'Space') && el.tagName === 'BUTTON') return; if (el?.type === 'range' && e.code.startsWith('Arrow')) return; e.preventDefault(); if (e.repeat) return; setMode('kb'); Au.init(); put('kb', k, true); });
  addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) put('kb', k, false); });
  addEventListener('blur', () => { clearAll(); if (G.on && !G.scene && !G.paused && !G.over) UI.togglePause(true); });
  const cv = $('gl');
  cv.addEventListener('pointerdown', e => { Au.init(); if (e.pointerType === 'touch') return; cv.focus({ preventScroll: true }); put('ms', e.button === 2 ? 'guard' : e.button === 1 ? 'heavy' : 'strike', true); });
  addEventListener('pointerup', e => { if (e.pointerType !== 'touch') put('ms', e.button === 2 ? 'guard' : e.button === 1 ? 'heavy' : 'strike', false); });
  $('game').addEventListener('contextmenu', e => e.preventDefault());
  // touch
  const pad = $('pad'), knob = $('knob'), dot = knob.firstElementChild; let sid = null, ox = 0, oy = 0;
  addEventListener('touchstart', () => { setMode('touch'); Au.init(); }, { passive: true });
  const stick = $('stick'); stick.addEventListener('pointerdown', e => { sid = e.pointerId; const b = knob.getBoundingClientRect(); ox = b.left + 52; oy = b.top + 52; stick.setPointerCapture(sid); mv(e); });
  const mv = e => { if (e.pointerId !== sid) return; const x = clamp((e.clientX - ox) / 44, -1, 1), y = clamp((e.clientY - oy) / 44, -1, 1); dot.style.transform = `translate(${x * 26}px,${y * 26}px)`; put('tch', 'left', x < -.32); put('tch', 'right', x > .32); put('tch', 'slide', y > .55); };
  stick.addEventListener('pointermove', mv); const up = e => { if (e.pointerId !== sid) return; sid = null; dot.style.transform = ''; for (const k of ['left', 'right', 'slide']) put('tch', k, false); }; stick.addEventListener('pointerup', up); stick.addEventListener('pointercancel', up);
  for (const [k, n, r, b, s] of [['strike', 'Strike', 96, 40, 78], ['jump', 'Jump', 22, 28, 66], ['guard', 'Guard', 20, 106, 66], ['dodge', 'Dodge', 184, 26, 62], ['heavy', 'Heavy', 104, 128, 62], ['wave', 'Wave', 30, 184, 52], ['tea', 'Tea', 96, 200, 52], ['use', 'Use', 180, 100, 52]]) {
    const el = document.createElement('div'); el.className = 'tb'; el.textContent = n; el.style.cssText = `right:calc(var(--r) + ${r - 20}px);bottom:calc(var(--b) + ${b - 10}px);width:${s}px;height:${s}px`; pad.append(el);
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('d'); put('tch', k, true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => { el.classList.remove('d'); put('tch', k, false); });
  }
  const poll = () => {
    let p = null; try { for (const g of navigator.getGamepads?.() || []) if (g?.connected && g.buttons.length > 9) { p = g; break; } } catch (e) { return; } if (!p) return; const b = i => p.buttons[i]?.pressed || p.buttons[i]?.value > .4, x = p.axes[0] || 0, y = p.axes[1] || 0; if (p.buttons.some(q => q.pressed) || Math.abs(x) > .5) { setMode('pad'); Au.init(); }
    put('pad', 'left', x < -.35 || b(14)); put('pad', 'right', x > .35 || b(15)); put('pad', 'slide', b(6) || y > .6); put('pad', 'jump', b(0)); put('pad', 'strike', b(2)); put('pad', 'heavy', b(3) || b(7)); put('pad', 'dodge', b(1)); put('pad', 'guard', b(4)); put('pad', 'wave', b(5)); put('pad', 'tea', b(12)); put('pad', 'use', b(13)); put('pad', 'pause', b(9));
  };
  const api = {
    held, buf, age, clearAll, get mode() { return mode; }, lab: k => `<kbd>${LAB[mode][k]}</kbd>`, dir: 0, slide: false, guard: false, down: false,
    tick(dt, live) { poll(); for (const k in buf) buf[k] += dt; for (const k in age) age[k] += dt; api.dir = live ? (held.right ? 1 : 0) - (held.left ? 1 : 0) : 0; api.slide = api.down = live && !!held.slide; api.guard = live && !!held.guard; if (!live) for (const k in buf) buf[k] = 9; },
    peek: k => (buf[k] ?? 9) < .17, take: k => { if ((buf[k] ?? 9) < .17) { buf[k] = 9; return true; } return false; }, pressed: k => { if ((buf[k] ?? 9) < .11) { buf[k] = 9; return true; } return false; }, clear() { for (const k in buf) buf[k] = 9; }
  };
  return api;
})();

const UI = (() => {
  const game = $('game'), ov = $('ov'), cx = ov.getContext('2d'), q = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const E = { emb: $('emb'), hpI: q('#hp i'), hpU: q('#hp u'), st: q('#st i'), pips: $('pips'), alt: $('alt'), place: $('place'), qn: $('qn'), quest: $('quest'), boss: $('boss'), bI: q('#boss .bar i'), bU: q('#boss .bar u'), bP: q('#boss .p i'), tip: $('tip'), area: $('area') };
  const last = {}, put = (k, v, fn) => { if (last[k] !== v) { last[k] = v; fn(v); } };
  let ghost = 1, bg = 1, tipT = 0, tipK = '', areaT = 0, talk = null, nagT = 0; const seen = new Set();
  const TEACH = {
    move: () => `${In.lab('move')} to walk`, slide: () => `Hold ${In.lab('slide')} on a slope to ride your shield. Steep snow is fast snow.`, jump: () => `${In.lab('jump')} at a lip to fly. Keep it held in the air to backflip.`,
    fight: () => `${In.lab('strike')} to strike, hold it to charge. ${In.lab('heavy')} for heavy blows. ${In.lab('dodge')} to dodge.`, parry: () => `White flash: the blow is about to land. Tap ${In.lab('guard')} right then to parry.`, red: () => `Red flash: it cannot be blocked. ${In.lab('dodge')} through it or jump over.`,
    break: () => `Posture broken. ${In.lab('strike')} up close to finish it.`, hill: () => `Stand uphill of your enemy. Blows that fall downhill hit harder and throw further.`, carve: () => `${In.lab('strike')} while sliding cuts with all your speed.`, gap: () => `The bridge is gone. Stay on the shield and jump at the lip.`, wave: () => `${In.lab('wave')} spends a blue pip on a wave that runs along the snow, faster downhill.`, tea: () => `${In.lab('tea')} to drink tea and warm up.`, tree: () => `Try ${In.lab('strike')}${In.lab('heavy')} for a thrust, or ${In.lab('strike')}${In.lab('strike')}${In.lab('heavy')} to throw them upward.`
  };
  const show = (html, t, k = '') => { E.tip.innerHTML = html; E.tip.classList.add('on'); tipT = t; tipK = k; };
  const KEYT = [['move', 'Walk'], ['jump', 'Jump'], ['slide', 'Slide, crouch'], ['strike', 'Strike, hold to charge'], ['heavy', 'Heavy blow'], ['guard', 'Guard, tap to parry'], ['dodge', 'Dodge'], ['wave', 'Ridge wave'], ['tea', 'Drink tea'], ['use', 'Talk, light, rest']];
  const sheet = id => { game.classList.toggle('menu', !!id); for (const s of ['rest', 'pause', 'end']) $(s).hidden = s !== id; };
  const api = {
    teach(k, t = 6.5) { if (seen.has(k) || !G.on) return; seen.add(k); show(TEACH[k](), t, k); }, seen, tipDone(k) { if (tipK === k && tipT > .7) tipT = .7; },
    nag(k) { if (nagT > 0) return; nagT = 1; Au.play.block(); Fx.text(G.hero.x, G.hero.y - 84, { stam: 'Out of breath', focus: 'No focus', tea: 'No tea left', hp: 'Warm enough' }[k], '#ffd9c8', 17, .8); if (k === 'stam') { E.st.animate([{ background: '#ff7460' }, { background: '#fff4e8' }], 500); } },
    area(n, sub = true) { E.area.textContent = n; E.area.classList.add('on'); areaT = 3.4; if (sub) E.place.textContent = n; }, labels() { const h = KEYT.map(([k, n]) => `<div>${In.lab(k)}<span>${n}</span></div>`).join(''); $('keys').innerHTML = h; $('keys2').innerHTML = h; if (tipT > 0 && TEACH[tipK]) E.tip.innerHTML = TEACH[tipK](); },
    start(cont) { Au.init(); $('title').classList.add('off'); game.classList.add('on'); $('gl').focus({ preventScroll: true }); G.begin(cont); }, title(save) { $('title').classList.remove('off'); game.classList.remove('on'); $('cont').hidden = !save; },
    togglePause(force) { if (!G.on || G.over || talk || !$('rest').hidden) return; const p = force ?? !G.paused; if (p === G.paused) return; G.paused = p; sheet(p ? 'pause' : ''); Au.mute(p); if (p) $('resume').focus(); else $('gl').focus({ preventScroll: true }); },
    key(k) { if (talk && (k === 'use' || k === 'strike' || k === 'jump')) { const f = document.activeElement; if (talk.opts && f?.classList.contains('opt')) f.click(); else api.advance(); } else if (!$('rest').hidden && (k === 'left' || k === 'right' || k === 'jump' || k === 'slide')) nav(k === 'left' || k === 'jump' ? -1 : 1, $('rest')); else if (!$('rest').hidden && (k === 'strike' || (In.mode === 'pad' && k === 'use'))) document.activeElement?.click?.(); if (talk?.opts && (k === 'left' || k === 'right')) nav(k === 'left' ? -1 : 1, $('talk')); },
    // talk: [{who, say, opts:[[label, note, fn]], run}]
    talk(lines, done) { talk = { lines, i: -1, done }; G.scene = 'talk'; tipT = 0; tipK = ''; E.tip.classList.remove('on'); $('talk').hidden = false; api.advance(); },
    advance() { if (!talk || talk.opts) return; const l = talk.lines[++talk.i]; if (!l) { $('talk').hidden = true; const d = talk.done; talk = null; G.scene = null; $('gl').focus({ preventScroll: true }); d?.(); return; } Au.play.ui(); $('who').textContent = l.who || ''; $('line').textContent = l.say; $('opts').innerHTML = ''; $('next').innerHTML = l.opts ? '' : `${In.lab('use')} to go on`; if (l.opts) { talk.opts = true; for (const [n, s, f] of l.opts) { const b = document.createElement('button'); b.className = 'opt'; b.innerHTML = `<b>${esc(n)}</b><span>${esc(s)}</span>`; b.onclick = e => { e.stopPropagation(); f(); talk.opts = false; api.advance(); }; $('opts').append(b); } $('opts').firstChild.focus(); } },
    rest(p, arts) {
      const h = G.hero; G.scene = 'rest'; sheet('rest'); $('restN').textContent = p.name;
      const draw = foc => {
        const n = h.stats.vigor + h.stats.edge + h.stats.breath, cost = 18 + n * 13; $('restP').textContent = arts ? 'The flame takes. It has something to teach you.' : 'You warm your hands. Your flask is full again.'; $('stats').innerHTML = ''; $('arts').innerHTML = ''; const mk = (box, html, dis, fn) => { const b = document.createElement('button'); b.className = 'opt'; b.innerHTML = html; b.disabled = dis; b.onclick = fn; box.append(b); return b; };
        if (arts) { $('arts').innerHTML = '<h3>Learn one technique</h3>'; for (const a of arts) mk($('arts'), `<b>${ARTS[a][0]}</b><span>${ARTS[a][1]}</span>`, false, () => { h.arts.push(a); arts = null; Au.play.heal(); G.save(); draw(0); }); }
        const s = $('stats'); s.innerHTML = `<h3>Spend embers: ${G.embers} held, ${cost} a level</h3>`; for (const [k, l, t] of [['vigor', 'Vigor', 'More health'], ['edge', 'Edge', 'Harder blows'], ['breath', 'Breath', 'More stamina, faster to return']]) mk(s, `<div class="stat"><b>${l}</b><div class="dots">${Array.from({ length: 6 }, (_, i) => `<i class="${i < h.stats[k] ? 'f' : ''}"></i>`).join('')}</div><span>${t}</span></div>`, G.embers < cost || h.stats[k] > 5, () => { G.embers -= cost; h.stats[k]++; h.recalc(); h.hp = h.maxHp; h.stam = h.maxStam; Au.play.heal(); G.save(); draw(k); });
        const l = [...$('rest').querySelectorAll('button:not(:disabled)')]; (arts ? l[0] : $('leave')).focus();
      }; draw();
    }, leave() { sheet(''); G.scene = null; $('gl').focus({ preventScroll: true }); G.afterRest?.(); }, end(rows) { sheet('end'); $('tally').innerHTML = rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join(''); $('stay').focus(); }, sheet,
    boss(b) { E.boss.classList.toggle('on', !!b); if (b) $('bossN').textContent = b.name; }, fade(on) { $('fade').classList.toggle('on', on); }, dead(on) { $('dead').classList.toggle('on', on); }, get talking() { return !!talk; },

    tick(dt) {
      const h = G.hero; nagT -= dt; if (tipT > 0 && (tipT -= dt) <= 0) { E.tip.classList.remove('on'); tipK = ''; } if (areaT > 0 && (areaT -= dt) <= 0) E.area.classList.remove('on');
      const hp = clamp(h.hp / h.maxHp); ghost = hp > ghost ? hp : damp(ghost, hp, 2.6, dt); put('hp', hp.toFixed(3), v => E.hpI.style.transform = `scaleX(${v})`); put('gh', ghost.toFixed(3), v => E.hpU.style.transform = `scaleX(${v})`); put('hw', h.maxHp, v => $('hp').style.width = `min(${Math.round(210 * v / 100)}px,40vw)`); put('st', clamp(h.stam / h.maxStam).toFixed(2), v => E.st.style.transform = `scaleX(${v})`); put('emb', G.embers, v => E.emb.textContent = v);
      put('pip', [h.tea, h.maxTea, h.focus, h.maxFocus].join(), () => { E.pips.innerHTML = Array.from({ length: h.maxTea }, (_, i) => `<svg class="tea ${i < h.tea ? 'f' : ''}" viewBox="0 0 15 16"><path d="M2 5h9v5.500a3.500 3.500 0 0 1-3.500 3.500h-2A3.500 3.500 0 0 1 2 10.500ZM11 6.500h1.500a1.700 1.700 0 0 1 0 3.700H11"/></svg>`).join('') + '<b></b>' + Array.from({ length: h.maxFocus }, (_, i) => `<svg class="foc ${i < h.focus ? 'f' : ''}" viewBox="0 0 15 16"><path d="M7.500 1.500 12.500 8l-5 6.500L2.500 8Z"/></svg>`).join(''); });
      put('alt', Math.round(2438 - (h.ground ? h.y : Math.min(h.y, T.flat(h.x))) / 5), v => E.alt.textContent = v.toLocaleString('en-US') + 'm'); put('qn', G.lit, v => E.qn.textContent = `${v} of 3`);
      const b = G.boss; if (b && E.boss.classList.contains('on')) { const v = clamp(b.hp / b.maxHp); bg = v > bg ? v : damp(bg, v, 2, dt); E.bI.style.transform = `scaleX(${v})`; E.bU.style.transform = `scaleX(${bg})`; E.bP.style.transform = `scaleX(${clamp(b.post / b.maxPost)})`; }
    },
    // names, bars and numbers that follow things in the world
    draw(V) {
      const pr = Math.min(devicePixelRatio || 1, 2), w = game.clientWidth, h = game.clientHeight; if (ov.width !== Math.round(w * pr) || ov.height !== Math.round(h * pr)) { ov.width = Math.round(w * pr); ov.height = Math.round(h * pr); } cx.setTransform(pr, 0, 0, pr, 0, 0); cx.clearRect(0, 0, w, h); if (!G.on) return;
      const k = V.s * w / R.W, X = x => (x - V.x) * k + w / 2, Y = y => (y - V.y) * k + h / 2, F = '"Alegreya Sans","Segoe UI",sans-serif'; cx.textAlign = 'center'; cx.lineCap = 'round'; cx.shadowColor = 'rgba(24,16,50,.6)'; cx.shadowBlur = 6;
      for (const e of G.foes) { if (e.dead || !e.aggro || e.kind === 'boss' || (e.hp >= e.maxHp && e.post < 1)) continue; const x = X(e.x), y = Y(e.y - e.tall - 26), l = (e.kind === 'captain' ? 74 : 44), bar = (yy, v, c, t) => { cx.lineWidth = t; cx.strokeStyle = 'rgba(24,18,50,.45)'; cx.beginPath(); cx.moveTo(x - l / 2, yy); cx.lineTo(x + l / 2, yy); cx.stroke(); if (v > .01) { cx.strokeStyle = c; cx.beginPath(); cx.moveTo(x - l / 2, yy); cx.lineTo(x - l / 2 + l * v, yy); cx.stroke(); } }; bar(y, clamp(e.hp / e.maxHp), '#fff4e8', 3); if (e.post > 1) bar(y + 6, clamp(e.post / e.maxPost), '#ffd08a', 2); }
      for (const e of G.foes) if (!e.dead && e.st === 'broken') { const y = Y(e.mid) - 4, s = 8 + Math.sin(G.t * 9) * 1.6; cx.fillStyle = '#ffd08a'; cx.beginPath(); cx.moveTo(X(e.x), y - s * 1.4); cx.lineTo(X(e.x) + s, y); cx.lineTo(X(e.x), y + s * 1.4); cx.lineTo(X(e.x) - s, y); cx.fill(); }
      for (const t of Fx.texts) { const f = t.t / t.life; cx.globalAlpha = clamp((1 - f) * 2.4); cx.font = `500 ${t.size}px ${F}`; cx.fillStyle = t.c; cx.fillText(t.s, X(t.x), Y(t.y) - EASE.out(f) * 24); } cx.globalAlpha = 1;
      if (G.prompt && !G.scene) { cx.font = `400 19px ${F}`; cx.fillStyle = '#fff4e8'; const key = { kb: 'E', pad: 'D-pad down', touch: 'Use' }[In.mode]; cx.fillText(`${key}   ${G.prompt.label}`, X(G.prompt.x), Y(G.prompt.y)); } cx.shadowBlur = 0;
    }
  };
  const nav = (d, box) => { const l = [...box.querySelectorAll('button:not(:disabled)')]; if (!l.length) return; const i = l.indexOf(document.activeElement); l[(i + d + l.length) % l.length].focus(); Au.play.ui(); };
  $('begin').onclick = () => api.start(false); $('cont').onclick = () => api.start(true); $('resume').onclick = () => api.togglePause(false); $('pauseB').onclick = () => api.togglePause(true); $('leave').onclick = () => api.leave(); $('talk').onclick = () => api.advance();
  $('retry').onclick = () => { api.togglePause(false); G.respawn(); }; $('fresh').onclick = $('again').onclick = () => { sheet(''); Au.mute(false); G.paused = false; G.over = false; G.reset(); api.start(false); }; $('stay').onclick = () => { sheet(''); G.over = false; G.scene = null; $('gl').focus({ preventScroll: true }); };
  $('vMus').oninput = e => { Au.vol.mus = +e.target.value; Au.setVol(); }; $('vSfx').oninput = e => { Au.vol.sfx = +e.target.value; Au.setVol(); };
  return api;
})();
