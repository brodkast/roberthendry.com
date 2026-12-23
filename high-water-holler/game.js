// The picture and the controls. sim.js decides what happens; this file shows it with Phaser and makes it bounce with GSAP.
(() => {
const { Sim, KINDS } = window, C = CFG, K = CFG.kinds, S = Sound, $ = id => document.getElementById(id), TAU = Math.PI * 2, hyp = Math.hypot, clamp = Phaser.Math.Clamp;
const SCALE = { chicken: 0.55, fox: 0.6, pig: 0.68, squirrel: 0.58, dog: 0.76, crow: 0.72 }, RES = 1.3;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('holler-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('holler-' + k, JSON.stringify(v)); } catch (e) { /* private window */ } } };
const opt = { level: store.get('level', 'normal'), sound: store.get('sound', true), film: store.get('film', matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.35 : 1) };
let phase = 'load', game, play, title, paused = false; // load, title, lobby, count, play, end
S.setOn(opt.sound);

// ---------- controls: pad, keyboard and mouse, touch ----------
const In = { keys: {}, hit: {}, mouse: { x: 0, y: 0, down: false, at: -9e9 }, stick: null, dev: matchMedia('(hover: none) and (pointer: coarse)').matches ? 'touch' : 'keys', pads: [], pad: {}, was: {}, taps: {}, touch: false };
const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, Back: 8, Start: 9, Up: 12, Down: 13, Left: 14, Right: 15 };
const ABKEY = { chicken: ['1', 'Y'], fox: ['2', 'X'], pig: ['3', 'B'], squirrel: ['4', 'A'] };
function dev(d) { if (In.dev !== d) { In.dev = d; document.body.dataset.dev = d; labels(); } }
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.code; S.start(); if (/^(Arrow|Space|Tab)/.test(k) && phase === 'play' && !paused) e.preventDefault(); if (e.repeat) return; In.keys[k] = true; In.hit[k] = true; dev('keys');
  if (k === 'KeyM') toggleSound(); if (k === 'Escape' || k === 'KeyP') pause(); if ((k === 'Enter' || k === 'Space') && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) confirm();
});
addEventListener('keyup', e => { In.keys[e.code] = false; }); addEventListener('blur', () => { In.keys = {}; In.mouse.down = false; In.stick = null; if (phase === 'play' && !paused && !window.__demo) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && phase === 'play' && !paused) pause(); });
const stage = $('stage');
stage.addEventListener('pointerdown', e => { S.start(); if (e.pointerType === 'touch') { In.touch = true; dev('touch'); if (!In.stick) In.stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; } else { In.mouse.down = e.button === 0; In.mouse.at = performance.now(); dev('keys'); } });
addEventListener('pointermove', e => { if (In.stick && e.pointerId === In.stick.id) { In.stick.x = e.clientX; In.stick.y = e.clientY; } else if (e.pointerType === 'mouse') { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) In.mouse.at = performance.now(); In.mouse.x = e.clientX; In.mouse.y = e.clientY; } });
const lift = e => { if (In.stick && e.pointerId === In.stick.id) In.stick = null; else In.mouse.down = false; }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift); stage.addEventListener('contextmenu', e => e.preventDefault());
function pollPad() {
  let p = null; try { for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && g.connected) { p = g; break; } } catch (e) { return; }
  In.was = In.pad; In.pad = {}; In.axes = null; if (!p) return; for (const n in PAD) { const b = p.buttons[PAD[n]]; if (b && (b.pressed || b.value > 0.4)) In.pad[n] = true; } for (const n in In.pad) if (!In.was[n]) In.taps[n] = true;
  const ax = (i, j) => { const x = p.axes[i] || 0, y = p.axes[j] || 0, q = hyp(x, y); if (q < 0.2) return [0, 0]; const k = Math.min(1, (q - 0.2) / 0.75) / q; return [x * k, y * k]; }; In.axes = [...ax(0, 1), ...ax(2, 3)];
  if (Object.keys(In.pad).length || In.axes.some(v => v)) dev('pad');
  if (tapped('Start')) pause(); if (phase !== 'play' || paused) { if (tapped('A')) { S.start(); const f = document.activeElement; f && f.tagName === 'BUTTON' && f.offsetParent ? f.click() : confirm(); } if (tapped('Right') || tapped('Down')) focusStep(1); if (tapped('Left') || tapped('Up')) focusStep(-1); }
}
const tapped = n => In.pad[n] && !In.was[n];
function focusStep(d) { const b = [...document.querySelectorAll('button')].filter(x => x.offsetParent && !x.closest('#hud')); if (!b.length) return; const i = b.indexOf(document.activeElement); b[(i + d + b.length) % b.length].focus(); S.play('click'); }
/** The main button of whatever is on screen. */
function confirm() { if (paused) return pause(); if (phase === 'title') $('go').click(); else if (phase === 'end' && !$('end').hidden) $('again').click(); }

/** Pressed since the squad last took orders. Screens can draw faster than the rules run, so presses wait here until used. */
const fresh = n => In.taps[n];
// While chest cards are up the controls belong to them and the valley all but stops. A key or stick already held does nothing until it is let go and pressed again.
const Pick = { on: false, sel: 1, take: null, at: 0, stick: false };
function movePick(i) { const b = $('picks').querySelectorAll('button'); if (i < 0 || i >= b.length || i === Pick.sel) return; Pick.sel = i; markPick(); S.play('click'); }
function markPick() { $('picks').querySelectorAll('button').forEach((b, i) => { b.classList.toggle('sel', i === Pick.sel); b.setAttribute('aria-current', i === Pick.sel); }); }
function takePick(i = Pick.sel) { if (!Pick.on || Pick.take != null || performance.now() - Pick.at < 350) return; Pick.sel = i; markPick(); Pick.take = i; play.slow = 1; }
function stepPick() {
  const h = In.hit, x = In.axes ? In.axes[0] || In.axes[2] : 0, early = performance.now() - Pick.at < 350, tilt = Math.abs(x) > 0.5; if (Math.abs(x) < 0.3) Pick.stick = false;
  if (!early && Pick.take == null) {
    if (h.KeyA || h.ArrowLeft || fresh('Left')) movePick(Pick.sel - 1); if (h.KeyD || h.ArrowRight || fresh('Right')) movePick(Pick.sel + 1); if (tilt && !Pick.stick) movePick(Pick.sel + Math.sign(x));
    ['KeyQ', 'KeyE', 'KeyR'].forEach((c, i) => { if (h[c] || h['Digit' + (i + 1)]) takePick(i); }); if (h.Enter || h.NumpadEnter || h.Space || fresh('A')) takePick();
  }
  if (tilt) Pick.stick = true; if (play.me.picks.length && play.me.picks[0].t < 0.2) takePick(); In.hit = {}; In.taps = {};
}
/** Turn whatever the player is holding into orders for the squad. */
function readInput(s) {
  const k = In.keys, h = In.hit, d = s.dog; let x = 0, y = 0; if (k.KeyA) x--; if (k.KeyD) x++; if (k.KeyW) y--; if (k.KeyS) y++; let ax = 0, ay = 0; if (k.ArrowLeft) ax--; if (k.ArrowRight) ax++; if (k.ArrowUp) ay--; if (k.ArrowDown) ay++;
  s.fire = false; s.aiming = false; const act = s.act = {}; if (s.picks.length) { s.mx = s.my = 0; if (Pick.take != null) act.pick = Pick.take; return; }
  if (ax || ay) { s.aiming = true; const q = hyp(ax, ay); s.ax = ax / q; s.ay = ay / q; s.fire = true; }
  else if (In.dev === 'keys' && (In.mouse.down || performance.now() - In.mouse.at < 3000)) { const w = play.toWorld(In.mouse.x, In.mouse.y), q = hyp(w.x - d.x, w.y - d.y) || 1; if (q > 20) { s.aiming = true; s.ax = (w.x - d.x) / q; s.ay = (w.y - d.y) / q; s.reach = q; } s.fire = In.mouse.down; }
  if (In.axes) { const a = In.axes; if (a[0] || a[1]) { x = a[0]; y = a[1]; } if (hyp(a[2], a[3]) > 0.3) { const q = hyp(a[2], a[3]); s.aiming = true; s.ax = a[2] / q; s.ay = a[3] / q; } if (In.pad.RT) s.fire = true; }
  if (In.stick) { const q = hyp(In.stick.x - In.stick.x0, In.stick.y - In.stick.y0), m = Math.min(1, q / 55); if (q > 8) { x = (In.stick.x - In.stick.x0) / q * m; y = (In.stick.y - In.stick.y0) / q * m; } }
  if (In.touch && In.dev === 'touch') s.fire = !!(s.foe && s.foeD < C.dogGuns[s.gun].range && (s.foe.s >= 0 || s.gun === 'slingshot'));
  s.mx = x; s.my = y;
  for (const a of KINDS) if (h['Digit' + ABKEY[a][0]] || h['Numpad' + ABKEY[a][0]] || fresh(ABKEY[a][1]) || In.tap === a) act[a] = true;
  if (h.ShiftLeft || h.ShiftRight || h.Space || fresh('LT') || fresh('LB') || In.tap === 'sprint') act.sprint = true; if (h.KeyF || fresh('RB') || In.tap === 'swap') act.swap = true;
  for (const a of KINDS) if (act[a] && (s.cds[a] > 0 || !s.herd.some(u => u.k === a))) { S.play('no'); gsap.fromTo($('ab-' + a), { x: -4 }, { x: 0, duration: 0.3, ease: 'elastic.out(2,0.3)' }); }
  In.hit = {}; In.taps = {}; In.tap = undefined;
}

// ---------- pictures into Phaser ----------
let uid = 0;
function tex(scene, key, canvas) { if (scene.textures.exists(key)) scene.textures.remove(key); return scene.textures.addCanvas(key, canvas); }
const meta = {}; // key -> origin and scale for a drawn thing
function bake(scene, key, box, s) { if (meta[key]) return; const c = Art.make(box, s); tex(scene, key, c); meta[key] = { ox: box[2] / box[0], oy: box[3] / box[1], s }; }
function bakeSheet(scene, kind, i) { const key = kind + i; if (meta[key]) return; const m = Art.sheet(kind, i < 0 ? '#000' : C.colors[i], RES), t = tex(scene, key, m.c); for (let f = 0; f < 10; f++) t.add(f, 0, (f % 5) * m.W, (f / 5 | 0) * m.H, m.W, m.H); meta[key] = { ox: m.ox, oy: m.oy, s: RES, H: m.H, W: m.W }; }
const pic = (scene, key, x, y, k = 1) => { const m = meta[key], i = scene.add.image(x, y, key).setOrigin(m.ox, m.oy).setScale(k / m.s); i.k = k / m.s; return i; };
function bakeCommon(scene) {
  for (const k in Art.PROPS) bake(scene, k, Art.PROPS[k], RES); for (const k in Art.BUILD) bake(scene, k, Art.BUILD[k], 1.2); for (const k in Art.BITS) bake(scene, 'b-' + k, Art.BITS[k], RES);
  bakeSheet(scene, 'crow', -1); Puppet.load(scene, RES); for (const n in Puppet.guns) if (!meta['g-' + n]) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 150 * RES; c.height = 90 * RES; Puppet.gunArt(g, n, 70 * RES, 54 * RES, RES); tex(scene, 'g-' + n, c); meta['g-' + n] = { ox: 70 / 150, oy: 54 / 90, s: RES }; }
  bake(scene, 'shade', [100, 40, 50, 20, () => { const g = document.createElement('canvas'); void g; Art.cel(Art.oval(0, 0, 44, 16), 'rgba(50,25,30,.34)', 0, null); }], 1);
  for (let i = 0; i < 8; i++) bake(scene, 'ring' + i, [110, 54, 55, 27, () => { Art.cel(Art.oval(0, 0, 40, 17), null, 0, null); }], RES), ringArt(scene, i);
  bake(scene, 'arrow', [60, 60, 30, 30, () => Art.cel(Art.blob([20, 0, -10, -17, -4, 0, -10, 17]), '#ffd552', 3.6, null)], RES);
}
function ringArt(scene, i) { const c = document.createElement('canvas'), s = RES; c.width = 110 * s; c.height = 54 * s; const g = c.getContext('2d'); g.scale(s, s); g.translate(55, 27); g.fillStyle = 'rgba(45,25,28,.30)'; g.beginPath(); g.ellipse(0, 0, 40, 17, 0, 0, TAU); g.fill(); g.lineWidth = 7.5; g.strokeStyle = 'rgba(30,21,18,.75)'; g.stroke(); g.lineWidth = 4.6; g.strokeStyle = C.colors[i]; g.stroke(); tex(scene, 'ring' + i, c); }

// ---------- title: five on a barn door, going downstream ----------
class Title extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    title = this; this.film = Film.film(this); this.film.amount = opt.film; this.sky = this.add.image(0, 0, tex(this, 'poster' + ++uid, posterSky())).setOrigin(0.5); this.w = [];
    const band = (key, col, line, d) => this.w.push(this.add.tileSprite(0, 0, 10, 260, tex(this, key + uid, wave(col, line))).setOrigin(0.5, 0).setDepth(d)); band('wa', '#7fa89a', '#cfe0cc', 2); band('wb', '#5d8f88', '#e6ecd6', 4); band('wc', '#3f6f70', '#f2f1da', 12);
    this.raft = this.add.container(0, 0).setDepth(8); const door = Art.make([560, 120, 280, 40, () => { Art.cel(Art.blob([-262, -8, -180, -16, 0, -12, 190, -16, 264, -6, 250, 40, 0, 48, -254, 38]), '#b9432f', 5, [10, -10]); for (let x = -200; x < 250; x += 52) Art.line([x, -12, x + 3, 40], 3); Art.line([-256, 6, 0, 8, 256, 6], 9, '#f4eee0'); Art.line([-256, 1, 0, 3, 256, 1], 2.4); Art.line([-256, 11, 0, 13, 256, 11], 2.4); }], 1.6); this.raft.add(this.add.image(0, 0, tex(this, 'door' + uid, door)).setScale(1 / 1.6).setOrigin(0.5, 40 / 120));
    this.crew = [['squirrel', 'revolver', -222, 1.36, 3, true, -0.5], ['chicken', 'musket', -118, 1.36, 0, true, -0.35], ['pig', 'shotgun', 122, 1.45, 2, false, -0.2], ['fox', 'bow', 226, 1.42, 1, false, -0.35], ['dog', 'double', -8, 1.58, 0, false, -0.55]].map(([k, gun, x, s, c, flip, turn], i) => { const cv = Art.make([210, 190, 90, 150, () => { }], 2.4), g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); void turn; Puppet.portrait(g, k, C.colors[c], 90 * 2.4, 150 * 2.4, 2.4); const im = this.add.image(x, -4, tex(this, 'crew' + i + uid, cv)).setOrigin(90 / 210, 150 / 190).setScale(s * (flip ? -1 : 1) / 2.4, s / 2.4); this.raft.add(im); im.s = s / 2.4; im.f = flip ? -1 : 1;
      gsap.fromTo(im, { scaleY: im.s * 1.03, scaleX: im.f * im.s * 0.98 }, { scaleY: im.s * 0.95, scaleX: im.f * im.s * 1.04, duration: 0.262, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: i % 2 * 0.262 }); return im; });
    this.letters = []; const put = (str, size, col) => { const row = [...str].map(ch => { if (ch === ' ') return { gap: size * 0.32 }; const m = letter(ch, size, col), im = this.add.image(0, 0, tex(this, 'l' + ++uid, m.c)).setOrigin(0.5).setDepth(20); im.adv = m.w; im.k = 0.5; return im; }); this.letters.push(row); }; put('HIGH WATER', 118, ['#fbe9b7', '#efb93f']); put('HOLLER', 214, ['#f0573d', '#b72f25']);
    this.scale.on('resize', this.fit, this); this.events.once('shutdown', () => { this.scale.off('resize', this.fit, this); gsap.killTweensOf([this.raft, ...this.crew, ...this.letters.flat()]); }); this.fit();
    this.letters.flat().filter(l => !l.gap).forEach((l, i) => { gsap.from(l, { scale: 0, angle: l.angle + (i % 2 ? 60 : -60), duration: 0.75, delay: 0.35 + i * 0.045, ease: 'elastic.out(1,0.5)' }); gsap.to(l, { y: '+=7', duration: 0.524, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 1.6 + i * 0.07 }); });
    this.film.iris = 0; gsap.to(this.film, { iris: 1.4, duration: 1.1, ease: 'power2.inOut', delay: 0.15 });
  }
  fit() {
    const W = this.scale.width, H = this.scale.height, tall = H > W * 0.95, u = Math.min(W / (tall ? 640 : 1230), H / (tall ? 1130 : 800)); this.u = u; this.sky.setPosition(W / 2, H * 0.5).setScale(Math.max(W / 1600, H / 900)); const lvl = H * (tall ? 0.58 : 0.64); this.base = lvl;
    this.w.forEach((w, i) => { w.setPosition(W / 2, lvl + [-34, 0, 46][i] * u).setSize(W / u + 40, H / u).setScale(u); }); this.raft.setPosition(W / 2, lvl + 14 * u).setScale(u * (tall ? 1.02 : 1.05));
    this.letters.forEach((row, r) => { const k = 0.5 * u * (tall ? 0.94 : 0.82); let w = 0; for (const l of row) w += (l.gap || l.adv) * 2 * k; let x = -w / 2; const top = (tall ? [150, 285] : [62, 184])[r] * u; for (const l of row) { const a = (l.gap || l.adv) * 2 * k; if (!l.gap) { const c = (x + a / 2) / (w / 2); l.setPosition(W / 2 + x + a / 2, top + c * c * 26 * u - 6 * u).setAngle(c * 6).setScale(k); } x += a; } });
  }
  update(t, dt) { pollPad(); const s = Math.floor(t / 83) * 0.083; this.film.frame = Math.floor(t / 83) % 997; this.w.forEach((w, i) => { w.tilePositionX = s * [14, -26, 44][i]; w.y = this.base + ([-34, 0, 46][i] + Math.sin(s * 1.2 + i * 1.7) * 6) * this.u; }); this.raft.y = this.base + (14 + Math.sin(s * 1.2 + 0.9) * 9) * this.u; this.raft.angle = Math.sin(s * 0.9) * 2.4; }
}
function letter(ch, size, [a, b]) { const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `${size * 2}px Ranchers, Impact, sans-serif`; const w = g.measureText(ch).width; c.width = w + size * 0.5; c.height = size * 2.6; g.font = `${size * 2}px Ranchers, Impact, sans-serif`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const x = size * 0.25, y = size * 2; g.lineWidth = size * 0.3; g.strokeStyle = Art.INK; g.fillStyle = Art.INK; for (let i = 0; i < 8; i++) g.strokeText(ch, x - i * size * 0.012, y + i * size * 0.022); g.lineWidth = size * 0.13; g.strokeStyle = '#fffaf0'; g.strokeText(ch, x, y); const m = g.createLinearGradient(0, size * 0.5, 0, size * 2); m.addColorStop(0, a); m.addColorStop(1, b); g.fillStyle = m; g.fillText(ch, x, y); return { c, w: w / 2 * 1.09 }; }
function wave(col, line) { const c = document.createElement('canvas'); c.width = 320; c.height = 260; const g = c.getContext('2d'); g.fillStyle = col; g.beginPath(); g.moveTo(0, 26); for (let i = 0; i < 4; i++) { const x = i * 80; g.quadraticCurveTo(x + 22, 26, x + 40, 10); g.quadraticCurveTo(x + 52, 28, x + 80, 26); } const top = () => { g.beginPath(); g.moveTo(0, 26); for (let i = 0; i < 4; i++) { const x = i * 80; g.quadraticCurveTo(x + 22, 26, x + 40, 10); g.quadraticCurveTo(x + 52, 28, x + 80, 26); } }; g.lineTo(320, 260); g.lineTo(0, 260); g.fill(); top(); g.lineWidth = 5; g.strokeStyle = Art.INK; g.stroke(); g.lineWidth = 3.4; g.strokeStyle = line; for (const [y, o] of [[50, 10], [86, 60], [128, 24]]) { g.beginPath(); g.moveTo(o, y); g.quadraticCurveTo(o + 40, y - 12, o + 84, y); g.moveTo(o + 150, y + 8); g.quadraticCurveTo(o + 180, y, o + 214, y + 8); g.stroke(); } return c; }
function posterSky() {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 900; const g = c.getContext('2d'); g.fillStyle = '#eccb78'; g.fillRect(0, 0, 1600, 900); g.save(); g.translate(800, 560); for (let i = 0; i < 28; i++) { g.fillStyle = i % 2 ? '#e3a94f' : '#f0d58c'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1300, i / 28 * TAU, (i + 1) / 28 * TAU); g.fill(); } g.restore();
  Art.with(g, () => { for (const [x, y, s] of [[210, 250, 1.1], [1390, 210, 1.3], [1130, 90, 0.7], [470, 110, 0.6]]) { g.save(); g.translate(x, y); g.scale(s, s); Art.cel(Art.blob([-110, 20, -100, -14, -60, -20, -34, -52, 20, -50, 44, -22, 90, -20, 112, 18, 40, 28, -50, 28]), '#fbf0d6', 4, [8, -10]); g.restore(); }
    Art.cel(Art.blob([-60, 640, 160, 470, 420, 520, 620, 600, 700, 900, -60, 900]), '#a9a653', 5, [16, -16]); Art.cel(Art.blob([900, 620, 1130, 500, 1400, 440, 1700, 560, 1700, 900, 900, 900]), '#bcae58', 5, [16, -16]);
    const at = (box, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); box[4](); g.restore(); }; g.save(); at(Art.BUILD.barn, 1330, 470, 0.95); at(Art.PROPS.silo, 1130, 560, 0.8); at(Art.PROPS.windmill, 170, 520, 0.95); at(Art.PROPS.oak2, 420, 580, 1.15); at(Art.PROPS.oak, 300, 610, 1); at(Art.PROPS.pine, 1500, 610, 1.1); at(Art.PROPS.outhouse, 540, 620, 0.8); g.restore(); g.save(); g.translate(166, 320); Art.PROPS.fan[4](); g.restore(); }); return c;
}

// ---------- the match ----------
class Play extends Phaser.Scene {
  constructor() { super('play'); }
  init(d) { this.opts = d; }
  create() {
    play = this; const sim = this.sim = new Sim({ seed: this.opts.seed, level: this.opts.level, human: !this.opts.demo }), size = C.size; this.me = sim.squads[0]; this.me.brain.like = 'fox'; bakeCommon(this); this.acc = 0; this.clock = 0; this.views = new Map(); this.things = new Map(); this.shots = new Map(); this.bits = []; this.free = {}; this.statics = []; this.focus = { x: this.me.dog.x, y: this.me.dog.y }; this.slow = 1;
    this.film = Film.film(this); this.film.amount = opt.film; this.film.iris = 0; this.add.image(0, 0, tex(this, 'ground', ground(sim))).setOrigin(0).setScale(size / 2700).setDepth(0); this.water = Film.water(this, sim, size).setDepth(3); this.decor();
    this.names = sim.squads.map(s => this.add.text(0, 0, s.name, { fontFamily: 'Corben, Georgia, serif', fontStyle: 'bold', fontSize: '34px', color: '#fffaf0', stroke: Art.INK, strokeThickness: 10 }).setOrigin(0.5, 1).setDepth(1100).setVisible(!!s.i)); this.names.forEach((n, i) => { n.setTint(0xffffff); n.setStroke(shadeOf(C.colors[i]), 10); });
    this.point = pic(this, 'arrow', 0, 0, 0.8).setDepth(1090).setVisible(false); this.pointChest = pic(this, 'chest', 0, 0, 0.42).setDepth(1091).setVisible(false); this.cameras.main.setBackgroundColor('#2f4f50'); this.sync(1); this.look(1);
    this.events.once('shutdown', () => { gsap.killTweensOf('*'); play = null; });
  }
  decor() { // everything that never moves
    const sim = this.sim, r = window.rng(sim.seed + 5), add = (key, x, y, k, d, flat) => { const i = pic(this, key, x, y, k).setDepth(d ?? 10 + y / 10); if (r() < 0.5 && !/house|barn|shed|coop|tractor|outhouse/.test(key)) i.setFlipX(true), i.setOrigin(1 - meta[key].ox, meta[key].oy); this.statics.push(i); i.flat = flat; return i; };
    for (let i = 0; i < 900; i++) { const a = r() * TAU, q = Math.sqrt(r()) * C.worldR, x = sim.c + Math.cos(a) * q, y = sim.c + Math.sin(a) * q; add(['tuft', 'tuft', 'tuft', 'pebble', 'daisy', 'poppy', 'tuft'][r() * 7 | 0], x, y, 0.8 + r() * 0.5, 1, true); }
    for (const s of sim.solids) { let k = s.type; if (k === 'oak' && s.v < 0.42) k = 'oak2'; const big = { oak: 1.25, oak2: 1.2, pine: 1.2, apple: 1.15, bale: 0.95, rock: 1, tractor: 1.05, wagon: 1.0, silo: 1.12, windmill: 1.2 }[k] || 1; s.view = add(k, s.x, s.y + s.r * 0.45, big * (0.94 + s.v * 0.12), 10 + (s.y + s.r * 0.3) / 10); s.view.tall = meta[k].oy * this.textures.get(k).getSourceImage().height / RES * big; if (k === 'windmill') { const f = pic(this, 'fan', s.x - 3, s.y + s.r * .45 - 222 * big, 1.05).setDepth(11 + (s.y + s.r * .3) / 10); this.statics.push(f); gsap.to(f, { angle: 360, duration: 5, repeat: -1, ease: 'steps(48)' }); } }
    for (const h of sim.houses) { h.view = add(h.type, h.x, h.y, 1, 10 + (h.y + h.h / 2) / 10); h.view.tall = h.h + 190; }
    this.stalks = []; for (const f of sim.fields) for (let y = -f.ry; y < f.ry; y += 30) for (let x = -f.rx + (Math.round(y / 30) % 2 ? 16 : 0); x < f.rx; x += 33) if ((x / f.rx) ** 2 + (y / f.ry) ** 2 < 0.97) { const i = add('stalk', f.x + x + r() * 8, f.y + y + r() * 8 + 8, 0.85 + r() * 0.25); this.stalks.push(i); }
  }
  toWorld(cx, cy) { const q = stage.getBoundingClientRect(), z = this.scale.width / q.width, cam = this.cameras.main; return cam.getWorldPoint((cx - q.left) * z, (cy - q.top) * z); }
  look(snap) { // camera
    const cam = this.cameras.main, W = this.scale.width, H = this.scale.height, m = this.me, d = this.watch || m.dog, view = 690 + 11 * (m.herd ? m.n : 0), z = Math.min(H / view, W / (view * 0.92)), f = this.focus, k = snap ? 1 : 0.09, lead = m.alive && phase === 'play' ? 70 : 0;
    f.x += ((d.sx ?? d.x) + (m.ax * lead || 0) - f.x) * k; f.y += ((d.sy ?? d.y) + (m.ay * lead * 0.7 || 0) - 20 - f.y) * k; this.zoom = this.zoom ? this.zoom + (z - this.zoom) * (snap ? 1 : 0.04) : z; cam.setZoom(this.zoom); const hw = W / this.zoom / 2, hh = H / this.zoom / 2; cam.centerOn(clamp(f.x, hw - 300, C.size - hw + 300), clamp(f.y, hh - 300, C.size - hh + 300)); this.box = { x0: f.x - hw - 260, x1: f.x + hw + 260, y0: f.y - hh - 160, y1: f.y + hh + 380 };
  }
  see(x, y) { const b = this.box; return !b || x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1; }
  far(x, y) { return clamp((hyp(x - this.focus.x, y - this.focus.y) - 260) / 800, 0, 1); }
  say(name, x, y, extra) { S.play(name, x == null ? 0 : this.far(x, y), extra); }

  update(t, dt) {
    pollPad(); dt = Math.min(dt, 60) / 1000; if (paused) return; this.clock += dt; const tw = Math.floor(this.clock * 12); this.film.frame = tw % 997; this.water.u.t = tw / 12;
    if (phase === 'play' || phase === 'end') {
      this.acc += dt * this.slow; let n = 0; if (phase === 'play' && this.me.alive && !this.me.ai) { if (Pick.on) stepPick(); if (this.acc >= 1 / 60) readInput(this.me); } while (this.acc >= 1 / 60 && n++ < 4) { for (const u of this.sim.units) { u.ox = u.x; u.oy = u.y; } for (const p of this.sim.shots) { p.ox = p.x; p.oy = p.y; } const was = this.me.act; this.sim.step(1 / 60); void was; this.acc -= 1 / 60; this.events2(); } if (n > 3) this.acc = 0;
    }
    this.sync(clamp(this.acc * 60, 0, 1)); this.look(); this.stepBits(dt); if (phase === 'play') hud(this, dt);
  }
  // ----- keep the pictures in step with the rules -----
  sync(a) {
    const sim = this.sim, tw = Math.floor(this.clock * 12), me = this.me, seen = this.seen = new Set(), inCorn = sim.inCorn(me.dog.x, me.dog.y);
    for (const u of sim.units) { seen.add(u.id); this.unit(u, a, tw, me, inCorn); } for (const u of sim.crows) { seen.add(u.id); this.unit(u, 1, tw, me, false); }
    for (const [id, v] of this.views) if (!seen.has(id)) { this.drop(v); this.views.delete(id); }
    // Things lying about.
    const T = this.things, live = new Set(), thing = (o, key, k, flat) => { live.add(o.id); let v = T.get(o.id); if (!v) { v = { im: pic(this, key, o.x, o.y, k).setDepth(flat ? 5 : 10 + o.y / 10), key }; if (this.clock > 0.5) { const s = v.im.scaleX; gsap.fromTo(v.im, { scaleX: s * 0.2, scaleY: s * 0.2 }, { scaleX: s, scaleY: s, duration: 0.5, ease: 'elastic.out(1.1,0.5)' }); } T.set(o.id, v); } v.im.setVisible(this.see(o.x, o.y)); return v; };
    for (const o of sim.drops) { const v = thing(o, o.k, o.k === 'acorn' ? 0.85 : 0.72); v.im.y = o.y - Math.abs(Math.sin(tw / 4 + o.id)) * 4; }
    for (const o of sim.guns) { const v = thing(o, 'g-' + o.k, 0.95); v.im.setOrigin(0.5).setAngle(-14); v.im.y = o.y - 14 - Math.abs(Math.sin(tw / 5 + o.id)) * 9; if (!v.sh) { v.sh = pic(this, 'shade', o.x, o.y + 8, 0.7).setDepth(5); v.star = pic(this, 'b-star', o.x, o.y, 0.9).setDepth(6).setAlpha(0.8); } v.sh.setVisible(v.im.visible); v.star.setVisible(v.im.visible).setPosition(o.x, v.im.y).setAngle(tw * 6); v.im.setDepth(12 + o.y / 10); }
    for (const o of sim.chests) { const v = thing(o, o.gold ? 'gold' : 'chest', 0.86); const rich = me.corn >= sim.price(me); v.im.setAngle(o.prog > 0 ? Math.sin(tw * 2.4) * 7 : rich && this.see(o.x, o.y) && tw % 26 < 5 ? Math.sin(tw * 2.2) * 4 : 0); }
    for (const o of sim.crates) { const v = thing(o, 'crate', 0.95); v.im.setAngle(o.hurt > 0 ? (tw % 2 ? 5 : -5) : 0); o.hurt -= 0.016; }
    for (const b of sim.bombs) { const v = thing(b, b.k === 'dynamite' ? 'b-dyn' : 'b-hive', 0.8); gsap.killTweensOf(v.im); v.im.setPosition(b.x, b.y - b.z - 12).setAngle(b.t * 620).setDepth(900); if (!v.sh) v.sh = pic(this, 'shade', b.x, b.y, 0.5).setDepth(5); v.sh.setPosition(b.x, b.y); }
    for (const w of sim.swarms) { live.add(w.id); let v = T.get(w.id); if (!v) { v = { im: pic(this, 'b-hive', w.x, w.y, 0.9).setDepth(10 + w.y / 10), bees: [] }; for (let i = 0; i < 16; i++) v.bees.push(pic(this, 'b-bee', w.x, w.y, 0.95).setDepth(910)); T.set(w.id, v); } v.bees.forEach((b, i) => { const q = tw * 0.33 * (i % 2 ? 1 : -1.2) + i * 2.4, R = w.R * (0.35 + 0.65 * Math.abs(Math.sin(i * 7.1 + tw * 0.11))); b.setPosition(w.x + Math.cos(q) * R, w.y - 22 + Math.sin(q * 1.3) * R * 0.7).setFlipX(i % 2 > 0); }); }
    for (const [id, v] of T) if (!live.has(id)) { for (const i of [v.im, v.sh, v.star, ...(v.bees || [])]) if (i) { gsap.killTweensOf(i); i.destroy(); } T.delete(id); }
    // Shots.
    const alive = new Set(); for (const p of sim.shots) { alive.add(p.id); let v = this.shots.get(p.id); if (!v) { v = this.grab({ chicken: 'b-ball', fox: 'b-arrow', pig: 'b-pellet', squirrel: 'b-slug' }[p.k] || (p.pierce ? 'b-long' : p.gun === 'double' ? 'b-pellet' : 'b-ball'), 0.9).setDepth(880).setRotation(p.a).setAlpha(1); this.shots.set(p.id, v); } v.setPosition(p.ox + (p.x - p.ox) * a, p.oy + (p.y - p.oy) * a - 26).setVisible(this.see(p.x, p.y)); } for (const [id, v] of this.shots) if (!alive.has(id)) { this.give(v); this.shots.delete(id); }
    // Water, and which scenery to show.
    const sh = sim.shore, nx = sim.safe || sh, U = this.water.u; U.shore = [sh.x, sh.y, sh.R, 0]; U.next = [nx.x, nx.y, Math.max(1, nx.R), 0]; U.warn = sh.next && (sh.rising || sh.next.from - sim.t < 16) && nx.R > 30 ? 0.9 : 0;
    if (tw !== this.lastTw) { this.lastTw = tw; const d = me.dog; for (const i of this.statics) { const v = this.see(i.x, i.y); if (v !== i.visible) i.setVisible(v); if (v && !i.flat && i.tall) { const w = i.displayWidth * 0.42, hide = Math.abs(d.x - i.x) < w && d.y < i.y + 10 && d.y > i.y - i.tall * 0.9 + 30; i.alpha += ((hide ? 0.45 : 1) - i.alpha) * 0.4; } } for (const i of this.stalks) if (i.visible) { const q = Math.abs(i.x - d.x) < 110 && Math.abs(i.y - 20 - d.y) < 80; i.alpha += ((q ? 0.35 : 1) - i.alpha) * 0.5; if (tw % 3 === 0) i.setAngle(Math.sin(this.clock * 1.5 + i.x * 0.01) * 3.5 + (q ? Math.sin(tw + i.x) * 4 : 0)); } }
    // Names over rival dogs.
    for (const s of sim.squads) { const n = this.names[s.i]; if (!s.i) continue; const v = s.alive && this.views.get(s.dog.id); if (!v || !v.body.visible) { n.setVisible(false); continue; } const q = clamp(0.62 / this.zoom * (this.scale.height / 900), 0.35, 0.9); n.setVisible(true).setText(s.name + '  ' + s.n).setPosition(s.dog.sx, s.dog.sy - 100).setScale(q); }
    // Arrow to the nearest chest the player can pay for.
    let best = null, bd = 1e9; if (me.alive && phase === 'play' && me.corn >= sim.price(me) && me.n < C.cap && !me.picks.length) for (const c of sim.chests) { const q = hyp(c.x - me.dog.x, c.y - me.dog.y); if (q < bd && sim.dry(c.x, c.y) > 40) { bd = q; best = c; } } const show = !!best && bd > 240; this.point.setVisible(show); this.pointChest.setVisible(show); if (show) { const g = Math.atan2(best.y - me.dog.y, best.x - me.dog.x), R = 150 + Math.sin(tw / 2) * 6; this.point.setPosition(me.dog.sx + Math.cos(g) * R, me.dog.sy - 30 + Math.sin(g) * R).setRotation(g); this.pointChest.setPosition(me.dog.sx + Math.cos(g) * (R - 42), me.dog.sy - 16 + Math.sin(g) * (R - 42)); }
  }
  unit(u, a, tw, me, inCorn) {
    let v = this.views.get(u.id); const crow = u.k === 'crow', dog = u.k === 'dog', S0 = SCALE[u.k], x = u.ox == null || crow ? u.x : u.ox + (u.x - u.ox) * a, y = u.oy == null || crow ? u.y : u.oy + (u.y - u.oy) * a; u.sx = x; u.sy = y;
    if (!v) {
      v = { k: u.k, s: u.s, sq: { x: 1, y: 1, kick: 0 }, walk: u.id * 1.7, u, hurtAt: -9 }; v.ring = crow ? pic(this, 'shade', x, y, 0.5) : pic(this, 'ring' + u.s, x, y, dog ? 0.86 : 0.36 + u.r * 0.014); v.ring.setDepth(4);
      if (crow) { const M = meta['crow-1']; v.body = this.add.image(x, y, 'crow-1', 8).setOrigin(M.ox, M.oy); } else { v.doll = new Puppet(this, u.k, dog ? this.sim.squads[u.s].gun : K[u.k].gun, parseInt(C.colors[u.s].slice(1), 16)); v.body = v.doll.body; }
      this.views.set(u.id, v); if (this.clock > 0.3 && !crow) gsap.from(v.sq, { x: 0.1, y: 0.1, duration: 0.7, ease: 'elastic.out(1.2,0.45)' });
    }
    const on = this.see(x, y) && (u.s === 0 || crow || this.sim.sees(me, u)); if (on !== v.on) { v.on = on; if (v.doll) v.doll.setVisible(on); else v.body.setVisible(on); v.ring.setVisible(on); if (v.hb) { v.hb.setVisible(false); v.hf.setVisible(false); } } if (!on) return;
    const sp = hyp(u.vx, u.vy), run = sp > 34, q = v.sq; if (run) v.walk += sp * 0.0021;
    let z = 0; if (u.air > 0) z = Math.sin(clamp(1 - u.air / 1.5, 0, 1) * Math.PI) * 74 + Math.abs(Math.sin(tw * 1.6 + u.id)) * 8; else if (crow && run) z = 26; const face = u.face, dip = u.wet ? 16 * S0 : 0, sh = u.hurt > 0 ? (tw % 2 ? 2.4 : -2.4) : 0, depth = 10 + y / 10 + (u.air > 0 ? 12 : 0), step = Math.floor(v.walk * 4.2 / S0 * 0.7);
    if (crow) { const M = meta['crow-1'], f = run ? tw % 2 : 0, k = S0 / M.s; if (v.f !== f) { v.f = f; v.body.setFrame(f, false, false); } v.body.setPosition(x + sh, y - z + dip).setScale(k * q.x * face, k * q.y).setDepth(depth); if (u.hurt > 0) v.body.setTint(0xffb0a0); else v.body.clearTint(); }
    else {
      const D = v.doll, s = this.sim.squads[u.s], trick = u.air > 0 || u.dash > 0, foe = dog ? s.aiming || s.foe : u.tgt, cd = dog ? C.dogGuns[s.gun].cd : K[u.k].cd; if (dog) D.setGun(s.gun);
      if (u.hurt > 0 && this.clock - v.hurtAt > 1.6 && !trick) { v.hurtAt = this.clock; D.start('hurt', this.clock, 0.42); } D.kick = q.kick;
      D.place(x + sh, y - z + dip - (D.pose && !trick ? -D.pose.y * S0 * 0.8 : 0), S0, face, q.x, q.y, u.air > 0 ? Math.sin(tw * 1.7 + u.id) * 0.1 : 0, depth, { now: this.clock, run, walk: step, aim: foe && u.air <= 0 ? u.aim : null, reload: clamp(1 - (dog ? s.dog.cd : u.cd) / Math.max(cd, 0.3), 0, 1), trick, sad: dog && s.alive && s.herd && !s.herd.length && !foe, seed: u.id });
      if ((u.hurt > 0) !== v.red) { v.red = u.hurt > 0; for (const i of [D.body, D.near, D.far]) if (v.red) i.setTint(0xffb0a0); else i.clearTint(); }
      if (u.wet !== v.wet || u.wet) { v.wet = u.wet; for (const i of [D.body, D.band]) if (u.wet) i.setCrop(0, 0, i.frame.width, i.frame.height * 0.8); else i.setCrop(); }
      const al = u.s === 0 && inCorn ? 0.85 : 1; if (v.al !== al) { v.al = al; for (const i of D.all) i.setAlpha(al); }
    }
    v.ring.setPosition(x, y + 1); v.ring.setAlpha(u.air > 0 ? 0.6 : 1); if (u.s === 0 && dog) v.ring.setScale(v.ring.k * (1 + 0.05 * Math.sin(tw * 0.7)));
    // Health, shown only once something has been lost.
    const hurt = u.hp < u.max * 0.98 && u.s >= 0; if (hurt) { if (!v.hb) { v.hb = this.add.rectangle(0, 0, 10, 8, 0x1e1512).setOrigin(0, 0.5).setDepth(1000); v.hf = this.add.rectangle(0, 0, 10, 4.4, 0xffffff).setOrigin(0, 0.5).setDepth(1001); } const w = u.k === 'dog' ? 54 : 30, hy = y - z - (u.k === 'dog' ? 96 : 118 * S0) , p = clamp(u.hp / u.max, 0, 1); v.hb.setVisible(true).setPosition(x - w / 2 - 2, hy).setSize(w + 4, 8); v.hf.setVisible(true).setPosition(x - w / 2, hy).setSize(Math.max(0.5, w * p), 4.4).setFillStyle(u.s === 0 ? 0x9fce5a : 0xf0674a); } else if (v.hb && v.hb.visible) { v.hb.setVisible(false); v.hf.setVisible(false); }
  }
  drop(v) { gsap.killTweensOf(v.sq); if (v.doll) v.doll.destroy(); else v.body.destroy(); for (const i of [v.ring, v.hb, v.hf]) if (i) i.destroy(); }
  /** Has an animal act something out, if it is in view. */
  play(u, name, dur, loops) { const v = u && this.views.get(u.id); if (v && v.doll && v.on) v.doll.start(name, this.clock, dur, loops); }
  grab(key, k) { const f = this.free[key] || (this.free[key] = []), i = f.pop() || pic(this, key, 0, 0); i.poolKey = key; return i.setVisible(true).setActive(true).setScale(k / meta[key].s).setAlpha(1).setAngle(0).clearTint(); }
  give(i) { i.setVisible(false); this.free[i.poolKey].push(i); }
  bit(key, x, y, o = {}) { if (this.bits.length > 240 || !this.see(x, y)) return; const i = this.grab(key, o.k || 1).setPosition(x, y).setDepth(o.d || 905).setAngle(o.a ?? 0); this.bits.push({ i, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, spin: o.spin || 0, t: 0, life: o.life || 0.4, k0: (o.k || 1) / meta[key].s, k1: (o.k1 ?? 0) / meta[key].s }); return i; }
  stepBits(dt) { for (const b of this.bits) { b.t += dt; const p = b.t / b.life; if (p >= 1) { this.give(b.i); b.dead = true; continue; } b.vy += b.g * dt; b.i.x += b.vx * dt; b.i.y += b.vy * dt; b.i.angle += b.spin * dt; b.i.setScale(b.k0 + (b.k1 - b.k0) * p * p); } this.bits = this.bits.filter(b => !b.dead); }
  spray(key, x, y, n, sp, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = sp * (0.4 + Math.random() * 0.6); this.bit(key, x, y, Object.assign({ vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.7 - (o.up || 0), spin: (Math.random() - 0.5) * 700, a: Math.random() * 360 }, o)); } }
  squash(u, x, y, d = 0.45) { const v = u && this.views.get(u.id); if (!v) return; gsap.killTweensOf(v.sq, 'x,y'); gsap.fromTo(v.sq, { x, y }, { x: 1, y: 1, duration: d, ease: 'elastic.out(1.1,0.4)' }); }
  shake(p, x, y) { const f = 1 - this.far(x, y); if (f > 0.2) this.cameras.main.shake(140, p * f * f * 0.006); }

  /** Turn what the rules just reported into noise, smoke and wobble. */
  events2() {
    const me = this.me; for (const e of this.sim.ev) switch (e.type) {
      case 'shot': { const v = this.views.get(e.u.id); if (!v || !v.body.visible) break; const lob = e.gun === 'dynamite' || e.gun === 'beehive'; this.say(e.gun, e.u.x, e.u.y); v.sq.kick = 1; this.play(e.u, 'kick', 0.2); gsap.to(v.sq, { kick: 0, duration: 0.22, ease: 'power2.out', overwrite: 'auto' }); this.squash(e.u, 1.12, 0.9, 0.35); if (lob || e.gun === 'bow' || e.gun === 'slingshot') break; const L = { musket: 62, shotgun: 58, revolver: 48, double: 78, rifle: 92 }[e.gun] * SCALE[e.u.k] + 6, x = e.u.x + Math.cos(e.a) * L, y = e.u.y - 28 + Math.sin(e.a) * L; const f = this.bit('b-flash', x, y, { k: e.gun === 'revolver' ? 0.5 : 0.85, k1: 0.4, life: 0.1, d: 915 }); if (f) f.setRotation(e.a); if (e.gun !== 'revolver') for (let i = 0; i < (e.u.s === 0 ? 2 : 1); i++) this.bit('b-puff', x, y, { k: 0.5, k1: 1, vx: Math.cos(e.a) * 60 + (Math.random() - .5) * 40, vy: Math.sin(e.a) * 60 - 30, life: 0.38 }); break; }
      case 'hit': this.bit('b-star', e.x, e.y - 24, { k: e.good ? 0.72 : 0.4, k1: 0.15, life: 0.16, a: Math.random() * 90 }); this.say(e.good ? 'good' : 'hit', e.x, e.y); break;
      case 'thud': this.bit('b-puff', e.x, e.y - 24, { k: 0.3, k1: 0.5, life: 0.2 }); this.say('thud', e.x, e.y); break;
      case 'bonk': this.bit('b-star', e.x, e.y - 30, { k: 0.95, k1: 0.3, life: 0.24 }); this.say('bonk', e.x, e.y); this.shake(0.6, e.x, e.y); break;
      case 'ko': this.ghost(e.u); this.say('ko', e.u.x, e.u.y); if (e.u.k === 'chicken' || e.u.k === 'crow') this.spray('b-feather', e.u.x, e.u.y - 24, 4, 160, { life: 0.7, g: 260, k: 0.9, k1: 0.5 }); break;
      case 'smash': this.spray('b-bit', e.x, e.y - 14, 7, 220, { life: 0.5, g: 700, up: 120, k: 1, k1: 0.5 }); this.say('smash', e.x, e.y); if (e.solid && e.solid.view) { e.solid.view.destroy(); this.statics = this.statics.filter(i => i !== e.solid.view); } break;
      case 'boom': { const f = this.bit('b-star', e.x, e.y - 20, { k: 1.4, k1: 5.4, life: 0.17, d: 950 }); void f; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; this.bit('b-puff', e.x + Math.cos(a) * 30, e.y - 20 + Math.sin(a) * 20, { k: 1.3, k1: 2.2, vx: Math.cos(a) * 190, vy: Math.sin(a) * 130 - 40, life: 0.55 + Math.random() * 0.2 }); } this.spray('b-bit', e.x, e.y, 10, 420, { life: 0.7, g: 900, up: 260 }); this.say('boom', e.x, e.y); this.shake(2.4, e.x, e.y); if (this.far(e.x, e.y) < 0.4) { this.film.flash = 0.35 * Math.min(1, opt.film + 0.2); gsap.to(this.film, { flash: 0, duration: 0.25 }); } break; }
      case 'hive': this.say('hive', e.x, e.y); this.spray('b-bit', e.x, e.y, 5, 160, { life: 0.4, g: 600 }); break;
      case 'corn': if (e.s === 0) { this.cornRun = this.clock - (this.cornAt || 0) < 0.6 ? (this.cornRun || 0) + 1 : 0; this.cornAt = this.clock; S.play('corn', 0, this.cornRun); bump('corn'); this.bit('corn', e.x, e.y - 10, { k: 0.7, k1: 0.2, vx: (me.dog.x - e.x) * 4, vy: (me.dog.y - 40 - e.y) * 4, life: 0.22 }); } break;
      case 'chest': { const c = pic(this, e.gold ? 'goldopen' : 'chestopen', e.x, e.y, 0.9).setDepth(10 + e.y / 10); gsap.fromTo(c, { scaleY: c.k * 0.6, scaleX: c.k * 1.3 }, { scaleY: c.k, scaleX: c.k, duration: 0.6, ease: 'elastic.out(1.2,0.4)' }); gsap.to(c, { alpha: 0, delay: 1.4, duration: 0.4, onComplete: () => c.destroy() }); this.spray('b-star', e.x, e.y - 40, 6, 230, { k: 0.45, k1: 0.1, life: 0.5, up: 90, g: 300 }); this.say('chest', e.x, e.y); if (e.s === 0) showPicks(me); break; }
      case 'pick': if (e.s === 0) { if (me.picks.length) showPicks(me); else { hidePicks(e.k); this.play(me.dog, 'cheer', 1.3); } S.play('pick'); S.play(e.k, 0.35); } break;
      case 'join': this.play(e.u, 'cheer', 1.3); this.bit('b-puff', e.u.x, e.u.y - 20, { k: 0.8, k1: 1.3, life: 0.3 }); break;
      case 'ability': { const s = this.sim.squads[e.s]; this.say(e.k, e.x, e.y); this.play(s.dog, 'trick', 0.8); for (const u of s.herd) if (u.k === e.k) { if (e.k === 'squirrel') this.play(u, 'trick', 0.8); this.squash(u, 0.7, 1.35, 0.5); this.bit('b-puff', u.x, u.y - 6, { k: 0.7, k1: 1.2, life: 0.35 }); if (e.k === 'chicken') this.bit('b-feather', u.x, u.y - 24, { vy: -90, vx: (Math.random() - .5) * 120, g: 200, life: 0.9, spin: 300, k: .9, k1: .6 }); } if (e.s === 0) gsap.fromTo($('ab-' + e.k), { scale: 0.8 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2,0.4)' }); break; }
      case 'land': this.squash(e.u, 1.35, 0.68, 0.5); this.bit('b-puff', e.u.x, e.u.y, { k: 0.5, k1: 0.9, life: 0.25 }); break;
      case 'heal': this.bit('b-heart', e.x, e.y - 40, { k: 0.7, k1: 0.5, vy: -70, life: 0.6 }); this.say('heal', e.x, e.y); break;
      case 'splash': for (let i = 0; i < 3; i++) this.bit('b-drip', e.x + (i - 1) * 9, e.y - 14, { vx: (i - 1) * 70, vy: -170, g: 620, life: 0.45, k: 0.7, k1: 0.4 }); this.say('splash', e.x, e.y); if (hyp(e.x - me.dog.x, e.y - me.dog.y) < 30) tip('water'); break;
      case 'sprint': this.say('sprint', e.u.x, e.u.y); if (e.u.s === 0) S.play('whistle'); this.spray('b-puff', e.u.x, e.u.y, 4, 90, { k: 0.6, k1: 1, life: 0.35 }); break;
      case 'gun': if (e.s === 0) { S.play('gun'); hudGun(me); tip('gun'); } break; case 'empty': if (e.s === 0) { S.play('no'); hudGun(me); } break;
      case 'flood': S.play('flood'); banner(['The creek is rising!', 'Higher ground, now!', 'The water keeps coming!', 'Not much holler left!', 'Last dry patch!'][e.stage]); tip('flood'); S.tempo(1 + e.stage * 0.05); break;
      case 'restock': if (this.see(e.x, e.y)) this.spray('b-star', e.x, e.y - 30, 4, 140, { k: 0.4, k1: 0.1 }); break;
      case 'mood': { const s = this.sim.squads[e.s], v = this.views.get(s.dog.id); if (!v || !v.body.visible) break; const b = pic(this, 'b-' + e.m, s.dog.x + 34, s.dog.y - 92, 0.95).setDepth(1105); gsap.from(b, { scale: 0, duration: 0.4, ease: 'back.out(3)' }); const f = { t: 0 }; gsap.to(f, { t: 1, duration: 1.7, onUpdate: () => { if (b.active) b.setPosition(s.dog.sx + 34, s.dog.sy - 92); }, onComplete: () => b.destroy() }); break; }
      case 'out': { const s = this.sim.squads[e.s], by = e.by >= 0 ? this.sim.squads[e.by] : null; feed(s, by, e.drowned); if (e.s !== 0) S.play('out'); else lost(this, by, e.place); break; }
      case 'over': for (const s of this.sim.squads) if (s.alive) for (const u of [s.dog, ...s.herd]) this.play(u, 'cheer', 12, 9); if (this.me.alive) won(this); break;
    } this.sim.ev.length = 0;
  }
  ghost(u) { // off they go, harp not included
    if (!this.see(u.x, u.y) || this.ghosts > 18) return; if (u.s > 0 && !this.sim.sees(this.me, u)) return; this.ghosts = (this.ghosts || 0) + 1; const crow = u.k === 'crow', M = meta['crow-1'], ps = !crow && Puppet.sets[u.k], f = crow ? 8 : ps.at.idle[2].i, k = SCALE[u.k] / M.s, put = (key, o) => this.add.image(0, 0, key, f).setOrigin(...o).setScale(k * (u.face || 1), k), o = Puppet.origin, b = put(crow ? 'crow-1' : 'body-' + u.k, crow ? [M.ox, M.oy] : o), b2 = crow ? null : put('band-' + u.k, o).setTint(parseInt(C.colors[u.s].slice(1), 16)), bs = b2 ? [b, b2] : [b], c = this.add.container(u.x, u.y).setDepth(960), w1 = pic(this, 'b-wing', -4, -34, 0.9), w2 = pic(this, 'b-wing', 8, -34, 0.9).setFlipX(true); w2.setOrigin(1 - meta['b-wing'].ox, meta['b-wing'].oy); const h = pic(this, 'b-halo', 2, -(u.k === 'dog' ? 128 : 124) * SCALE[u.k], 0.8); c.add([w1, w2, ...bs, h]).setAlpha(0.88); this.bit('b-puff', u.x, u.y - 16, { k: 0.8, k1: 1.7, life: 0.35 });
    gsap.fromTo(bs, { scaleY: k * 0.35, scaleX: k * 1.5 * (u.face || 1) }, { scaleY: k, scaleX: k * (u.face || 1), duration: 0.5, ease: 'elastic.out(1.2,0.4)' }); gsap.to([w1, w2], { angle: i => i ? -24 : 24, duration: 0.14, repeat: 9, yoyo: true }); gsap.to(c, { y: u.y - 170, duration: 1.4, ease: 'power1.in' }); gsap.to(c, { alpha: 0, duration: 0.4, delay: 1, onComplete: () => { this.ghosts--; gsap.killTweensOf([...bs, w1, w2]); c.destroy(); } });
  }
}
function shadeOf(h) { const n = parseInt(h.slice(1), 16), f = v => Math.round(v * 0.45).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f(n >> 8 & 255) + f(n & 255); }

/** The valley floor, painted once per match. */
function ground(sim) {
  const N = 2700, k = N / C.size, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = window.rng(sim.seed + 9), R = C.worldR; g.fillStyle = '#c5b974'; g.fillRect(0, 0, N, N); g.scale(k, k);
  const dab = (x, y, s, col, a) => { const m = g.createRadialGradient(x, y, 0, x, y, s); m.addColorStop(0, col); m.addColorStop(0.7, col); m.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = m; g.beginPath(); g.ellipse(x, y, s, s * (0.55 + r() * 0.35), r() * 3, 0, TAU); g.fill(); };
  for (let i = 0; i < 240; i++) dab(r() * C.size, r() * C.size, 130 + r() * 260, ['#a8a850', '#d3c07a', '#b6b05c', '#c9a95e', '#9aa052'][r() * 5 | 0], 0.16 + r() * 0.16); g.globalAlpha = 1;
  // mown stripes in a few meadows
  for (let i = 0; i < 16; i++) { const a = r() * TAU, q = Math.sqrt(r()) * R * 0.9, x = sim.c + Math.cos(a) * q, y = sim.c + Math.sin(a) * q; g.save(); g.translate(x, y); g.rotate(r() * 0.6 - 0.3); g.beginPath(); g.ellipse(0, 0, 210, 140, 0, 0, TAU); g.clip(); g.fillStyle = 'rgba(255,246,190,.16)'; for (let j = -220; j < 220; j += 52) g.fillRect(j, -160, 26, 320); g.restore(); }
  const road = (p, w, col, j) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => { const X = x + (j ? (r() - .5) * j : 0), Y = y + (j ? (r() - .5) * j : 0); if (!i) return g.moveTo(X, Y); const [a, b] = p[i - 1]; g.quadraticCurveTo(a, b, (a + X) / 2, (b + Y) / 2); }); g.stroke(); };
  const yard = (x, y, w, h) => { g.fillStyle = '#d9bd86'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + (r() - .5) * w * .5, y + (r() - .5) * h * .5, w * (.32 + r() * .16), h * (.32 + r() * .16), 0, 0, TAU); g.fill(); } };
  for (const p of sim.paths) road(p, 104, 'rgba(120,85,45,.20)'); for (const h of sim.houses) yard(h.x, h.y + 60, h.w + 190, h.h + 220); for (const p of sim.paths) road(p, 88, '#d9bd86'); for (const p of sim.paths) { road(p, 58, 'rgba(238,214,164,.55)'); } for (const p of sim.paths) for (const o of [-17, 17]) road(p.map(([x, y]) => [x + o * .7, y + o * .7]), 5, 'rgba(120,80,40,.28)');
  for (const s of sim.spawns) { g.strokeStyle = 'rgba(255,250,230,.6)'; g.lineWidth = 9; g.setLineDash([34, 22]); g.beginPath(); g.ellipse(s.x, s.y, 120, 88, 0, 0, TAU); g.stroke(); g.setLineDash([]); }
  for (const f of sim.fields) { g.fillStyle = '#a88650'; g.beginPath(); g.ellipse(f.x, f.y + 8, f.rx + 22, f.ry + 20, 0, 0, TAU); g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(80,50,30,.35)'; g.lineWidth = 7; for (let y = -f.ry; y < f.ry + 20; y += 30) { g.beginPath(); g.moveTo(f.x - f.rx - 30, f.y + y + 14); g.lineTo(f.x + f.rx + 30, f.y + y + 14); g.stroke(); } g.restore(); }
  // pen hatching, then cast shadows (light comes from the upper right)
  g.strokeStyle = 'rgba(70,50,25,.20)'; g.lineWidth = 3; for (let i = 0; i < 900; i++) { const x = r() * C.size, y = r() * C.size; g.beginPath(); for (let j = 0; j < 3; j++) { g.moveTo(x + j * 11, y); g.lineTo(x + j * 11 - 9, y + 15 + r() * 6); } g.stroke(); }
  g.fillStyle = 'rgba(60,30,40,.26)'; for (const s of sim.solids) { const t = { oak: 74, pine: 58, apple: 60, silo: 104, windmill: 60 }[s.type] || s.r * 1.25; g.beginPath(); g.ellipse(s.x - t * 0.32, s.y + s.r * 0.5 + 4, t, t * 0.42, 0.12, 0, TAU); g.fill(); } for (const h of sim.houses) { g.beginPath(); g.moveTo(h.x + h.w / 2, h.y + h.h / 2 + 4); g.lineTo(h.x - h.w / 2 - 70, h.y + h.h / 2 + 34); g.lineTo(h.x - h.w / 2 - 78, h.y - h.h / 2 + 30); g.lineTo(h.x - h.w / 2, h.y - h.h / 2); g.fill(); }
  // paper tooth
  const n = document.createElement('canvas'); n.width = n.height = 256; const q = n.getContext('2d'), d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 108 + r() * 40; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.5; g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, N, N); return c;
}

// ---------- the paper on top: signs, buttons, cards ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function face(el, kind, color, gun, s = 0.8, y = 0.96) { const c = document.createElement('canvas'), w = 300, h = 300; c.width = w; c.height = h; Puppet.portrait(c.getContext('2d'), kind, color, w * 0.44, h * y, s * 2.12); el.replaceChildren(c); }
function gunPic(el, g) { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 208; c.height = 104; Puppet.gunArt(q, g, 96, 62, 1.6); el.replaceChildren(c); }
function labels() { const pad = In.dev === 'pad'; for (const k of KINDS) { const b = $('ab-' + k); if (b) b.querySelector('kbd').textContent = ABKEY[k][pad ? 1 : 0]; } $('k-swap').textContent = pad ? 'RB' : 'F'; $('k-run').textContent = pad ? 'LT' : 'Shift'; $('k-fire').textContent = pad ? 'RT' : 'Click'; document.querySelectorAll('#picks kbd').forEach((e, i) => { e.textContent = pad ? 'A' : 'Enter'; }); const how = document.querySelector('#picks p'); if (how) how.innerHTML = In.dev === 'touch' ? 'Tap who joins you' : `<kbd>${pad ? '◀ ▶' : 'A D'}</kbd> choose <kbd>${pad ? 'A' : 'Enter'}</kbd> take`; $('go-key').textContent = pad ? 'A' : 'Enter'; }
let last = {};
function put(id, v) { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } }
function bump(id) { gsap.fromTo($(id), { scale: 1.35 }, { scale: 1, duration: 0.4, ease: 'elastic.out(1.2,0.4)', overwrite: true }); }
function hudGun(m) { gunPic($('gunpic'), m.gun); put('gunname', C.dogGuns[m.gun].name); bump('gunbox'); }
function hud(p, dt) {
  const sim = p.sim, m = p.me; put('corn', m.corn); const price = sim.price(m); put('price', m.n >= C.cap ? 'Herd is full' : 'Next chest ' + price); $('corn').parentElement.classList.toggle('rich', m.corn >= price); put('herd', m.n); put('alive', sim.squads.filter(s => s.alive).length); put('ammo', m.ammo < 0 ? 'Never runs out' : m.ammo + ' left');
  const n = sim.shore.next; put('flood', sim.shore.rising ? 'The creek is rising' : n ? 'Creek rises in ' + Math.max(0, Math.ceil(n.from - sim.t)) + ' s' : 'Nowhere left to run'); $('flood').parentElement.classList.toggle('hot', sim.shore.rising || !n);
  for (const k of KINDS) { const b = $('ab-' + k), c = m.herd ? m.herd.filter(u => u.k === k).length : 0, w = Math.max(0, m.cds[k] / C.abilities[k].cd), key = c + '|' + Math.ceil(w * 60); if (b._k === key) continue; const ready = c && !w; if (b._r === false && ready) gsap.fromTo(b, { scale: 1.18 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2,0.4)' }); b._r = !!ready; b._k = key; b.querySelector('b').textContent = c; b.style.setProperty('--w', (w * 100).toFixed(1) + '%'); b.classList.toggle('off', !c); }
  const run = Math.max(0, m.scd / C.sprint.cd); $('run').style.setProperty('--w', (run * 100).toFixed(0) + '%');
  const near = m.near && !m.near.gone && sim.t - m.nearT < 0.15 && m.gun !== 'slingshot' && m.near.k !== m.gun; $('swap').hidden = !near; if (near) put('swapname', 'Take the ' + C.dogGuns[m.near.k].name.toLowerCase()); $('shield').hidden = m.n > 0;
  p.mapT = (p.mapT || 0) - dt; if (p.mapT <= 0) { p.mapT = 0.12; minimap(p); } p.tipT = (p.tipT || 0) + dt; if (p.tipT > 0.6) tip('move'); if (p.tipT > 7 && m.corn >= price) tip('chest'); if (m.foe && m.foe.s > 0 && m.foeD < 420) tip('fight'); if (!m.n) tip('alone');
}
function minimap(p) {
  const c = $('map'), g = c.getContext('2d'), W = c.width, sim = p.sim, k = W / (C.worldR * 2.12), X = x => (x - sim.c) * k + W / 2, Y = y => (y - sim.c) * k + W / 2; g.fillStyle = '#4d7f7c'; g.fillRect(0, 0, W, W); const shape = S => { g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, q = S.R * sim.wobble(a); g.lineTo(X(S.x + Math.cos(a) * q), Y(S.y + Math.sin(a) * q)); } g.closePath(); };
  shape(sim.shore); g.fillStyle = '#d8c98a'; g.fill(); g.save(); g.clip(); g.strokeStyle = '#c0a368'; g.lineWidth = 5; for (const r of sim.paths) { g.beginPath(); r.forEach(([x, y]) => g.lineTo(X(x), Y(y))); g.stroke(); } g.fillStyle = '#8f9c48'; for (const f of sim.fields) { g.beginPath(); g.ellipse(X(f.x), Y(f.y), f.rx * k, f.ry * k, 0, 0, TAU); g.fill(); } g.restore(); shape(sim.shore); g.lineWidth = 3; g.strokeStyle = Art.INK; g.stroke(); if (sim.safe && sim.safe.R > 40) { shape(sim.safe); g.setLineDash([7, 6]); g.lineWidth = 3; g.strokeStyle = '#c4321f'; g.stroke(); g.setLineDash([]); }
  for (const s of sim.chests) { g.fillStyle = s.gold ? '#f0b52e' : '#8a4f28'; g.strokeStyle = Art.INK; g.lineWidth = 1.6; g.beginPath(); g.rect(X(s.x) - 4, Y(s.y) - 3, 8, 6); g.fill(); g.stroke(); }
  for (const s of sim.squads) if (s.alive) { const me = s === p.me; if (!me && !(hyp(s.dog.x - p.me.dog.x, s.dog.y - p.me.dog.y) < 1000 && sim.sees(p.me, s.dog))) continue; g.fillStyle = C.colors[s.i]; g.strokeStyle = me ? '#fffaf0' : Art.INK; g.lineWidth = me ? 4 : 2; g.beginPath(); g.arc(X(s.dog.x), Y(s.dog.y), (me ? 7 : 5) + Math.min(5, s.n * 0.18), 0, TAU); g.fill(); g.stroke(); }
}
function showPicks(m) { const p = m.picks[0], beat = { fox: 'chickens', chicken: 'squirrels', squirrel: 'pigs', pig: 'foxes' }; $('picks').innerHTML = p.cards.map((c, i) => `<button data-i="${i}"><i></i><strong>${c.n} ${c.n > 1 ? { fox: 'foxes' }[c.k] || c.k + 's' : c.k}</strong><span>Beats ${beat[c.k]}</span><kbd></kbd></button>`).join('') + '<p></p>'; Object.assign(Pick, { on: true, sel: Math.min(1, p.cards.length - 1), take: null, at: performance.now(), stick: true }); if (play && !play.me.ai) play.slow = 0.06; In.stick = null; p.cards.forEach((c, i) => face($('picks').querySelectorAll('i')[i], c.k, C.colors[0], K[c.k].gun)); $('picks').hidden = false; gsap.killTweensOf('#tip'); $('tip').hidden = true; tipOn = performance.now(); labels(); markPick(); gsap.killTweensOf('#picks button'); gsap.from('#picks button', { y: 120, rotation: i => (i - 1) * 14, opacity: 0, duration: 0.55, stagger: 0.06, ease: 'back.out(1.8)', clearProps: 'transform,opacity' }); $('picks').querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); takePick(+b.dataset.i); }); b.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 0) movePick(+b.dataset.i); }); }); }
function hidePicks() { Pick.on = false; if (play) play.slow = 1; gsap.to('#picks button', { y: 90, opacity: 0, duration: 0.16, onComplete: () => { if (play && !play.me.picks.length) $('picks').hidden = true; } }); }
function feed(s, by, drowned) { const li = document.createElement('li'), tag = q => `<b style="--c:${C.colors[q.i]}">${esc(q.name)}</b>`; li.innerHTML = by ? `${tag(by)} ran off ${tag(s)}` : `${tag(s)} ${drowned ? 'went under' : 'is out'}`; $('feed').prepend(li); gsap.from(li, { x: -60, opacity: 0, duration: 0.35, ease: 'back.out(2)' }); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => { if (li.isConnected) gsap.to(li, { opacity: 0, duration: 0.5, onComplete: () => li.remove() }); }, 6500); }
function banner(t, hold = 1.7) { const b = $('banner'); b.textContent = t; b.hidden = false; gsap.killTweensOf(b); gsap.fromTo(b, { scale: 0.2, rotation: -8, opacity: 1 }, { scale: 1, rotation: -2, duration: 0.6, ease: 'elastic.out(1.1,0.5)' }); gsap.to(b, { opacity: 0, scale: 1.1, delay: hold, duration: 0.3, onComplete: () => { b.hidden = true; } }); }
const TIPS = { move: ['Move your sheepdog and the herd follows. They shoot by themselves.', { keys: 'W A S D', pad: 'Left stick', touch: 'Drag anywhere' }], chest: ['You have the corn for a chest. Follow the arrow and stand beside it.'], fight: ['Every animal has a trick on its own button. Save them for a fight.', { keys: '1 2 3 4', pad: 'A B X Y', touch: 'Round buttons' }], gun: ['That one is for you. Point and shoot.', { keys: 'Mouse, or arrow keys', pad: 'Right stick and RT', touch: 'Fires by itself' }], flood: ['Stay inside the red dashes. Water hurts the whole herd.'], water: ['Get out of the water!'], alone: ['No herd left to hide behind. Run, and open a chest.'] };
const told = store.get('tips', {}); let tipOn = 0;
function tip(k) { if (Pick.on || told[k] || performance.now() < tipOn || !TIPS[k]) return; told[k] = 1; store.set('tips', told); const [t, key] = TIPS[k]; $('tip').innerHTML = (key ? `<kbd>${key[In.dev]}</kbd>` : '') + `<span>${t}</span>`; $('tip').hidden = false; tipOn = performance.now() + 6000; gsap.killTweensOf('#tip'); gsap.fromTo('#tip', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'back.out(2)' }); gsap.to('#tip', { opacity: 0, delay: 5.6, duration: 0.3, onComplete: () => { $('tip').hidden = true; } }); }

// ---------- getting from one screen to the next ----------
const show = (id, v) => { $(id).hidden = !v; };
function toTitle() { phase = 'title'; paused = false; Pick.on = false; for (const i of ['hud', 'end', 'lobby', 'pause', 'picks', 'tip', 'banner']) show(i, false); show('menu', true); if (game.scene.isActive('play')) game.scene.stop('play'); game.scene.start('title'); S.music(false); S.tempo(1); S.duck(false); S.music(true); gsap.from('#menu > *', { y: 40, opacity: 0, duration: 0.5, delay: 0.9, stagger: 0.08, ease: 'back.out(1.6)', clearProps: 'all' }); }
function closeIris(f, then, x = 0.5, y = 0.5) { f.ix = x; f.iy = y; if (f.iris > 1.4) f.iris = 1.4; gsap.killTweensOf(f, 'iris'); gsap.to(f, { iris: 0, duration: 0.6, ease: 'power2.in', onComplete: then }); }
function begin(seed) {
  if (phase !== 'title' && phase !== 'end') return; const from = phase === 'title' ? title.film : play.film; phase = 'lobby'; S.start(); S.play('click'); S.music(true); S.tempo(1); show('menu', false); show('end', false);
  closeIris(from, () => { for (const s of ['title', 'play']) if (game.scene.isActive(s)) game.scene.stop(s); lobby(seed ?? (Math.random() * 1e9 | 0)); });
}
function lobby(seed) {
  $('rows').innerHTML = C.colors.map((c, i) => `<li style="--c:${c}"><i></i><span>${i ? 'Listening for a squad' : 'You'}</span></li>`).join(''); show('lobby', true); put('lcount', '1 of 8 squads here'); const li = [...$('rows').children]; li.forEach((l, i) => { if (!i) { face(l.querySelector('i'), 'dog', C.colors[0], 'slingshot'); l.classList.add('in'); } }); gsap.from('#lobby .card', { scale: 0.7, rotation: -4, opacity: 0, duration: 0.5, ease: 'back.out(1.8)', clearProps: 'all' });
  setTimeout(() => { game.scene.start('play', { seed, level: opt.level, demo: window.__demo }); game.events.once('poststep', () => setTimeout(() => {
    const sq = play.sim.squads; let t = 0.1; sq.slice(1).map(s => s.i).sort(() => Math.random() - 0.5).forEach((i, n) => { t += 0.12 + Math.random() * 0.26; gsap.delayedCall(t, () => { if (phase !== 'lobby') return; const l = li[i]; l.classList.add('in'); l.querySelector('span').textContent = sq[i].name; face(l.querySelector('i'), 'dog', C.colors[i], 'slingshot'); gsap.from(l, { scale: 0.7, duration: 0.4, ease: 'elastic.out(1.2,0.5)' }); S.play('corn', 0, n); put('lcount', n + 2 + ' of 8 squads here'); }); });
    gsap.delayedCall(t + 0.7, () => { show('lobby', false); startMatch(); });
  }, 60)); }, 120);
}
function startMatch() {
  phase = 'count'; last = {}; for (const k of KINDS) $('ab-' + k)._k = null; show('hud', true); $('feed').replaceChildren(); hudGun(play.me); play.sim.index(); hud(play, 1); tipOn = performance.now() + 3400; play.tipT = 0; play.film.ix = play.film.iy = 0.5; play.film.iris = 0; gsap.to(play.film, { iris: 1.4, duration: 0.9, ease: 'power2.inOut' }); gsap.from('#hud > *', { opacity: 0, duration: 0.4, delay: 0.5, clearProps: 'opacity' });
  ['Ready', 'Steady'].forEach((w, i) => gsap.delayedCall(0.7 + i * 0.75, () => { banner(w, 0.45); S.play('count'); })); gsap.delayedCall(2.2, () => { if (phase !== 'count') return; banner('Holler!', 0.8); S.play('go'); S.play('whistle'); phase = 'play'; In.hit = {}; In.taps = {}; play.acc = 0; });
}
const nth = n => n + (['', 'st', 'nd', 'rd'][n] || 'th');
function finish(p, title, line, place) {
  if (phase === 'end') return; phase = 'end'; hidePicks(); show('picks', false); show('tip', false); const m = p.me, best = store.get('best', {}), k = p.opts.level; if (!best[k] || place < best[k]) { best[k] = place; store.set('best', best); }
  gsap.delayedCall(1.6, () => { const d = m.dog, cam = p.cameras.main, x = clamp((((d.sx ?? d.x) - cam.worldView.x) * cam.zoom) / p.scale.width, 0.2, 0.8), y = clamp((((d.sy ?? d.y) - 40 - cam.worldView.y) * cam.zoom) / p.scale.height, 0.2, 0.8); p.film.ix = x; p.film.iy = y; p.film.iris = Math.min(p.film.iris, 1.4); gsap.to(p.film, { iris: 0.17, duration: 0.8, ease: 'power2.inOut' }); gsap.to(p.film, { iris: 0, duration: 0.4, delay: 1.5, ease: 'back.in(2)' });
    gsap.delayedCall(1.95, () => { show('hud', false); $('etitle').textContent = title; $('eline').textContent = line; $('stats').innerHTML = [[nth(place), 'place'], [m.best, 'biggest herd'], [m.kills, 'animals run off'], [m.wins || 0, 'squads beaten'], [m.opened, 'chests opened']].map(([a, b]) => `<div><dt>${b}</dt><dd>${a}</dd></div>`).join(''); face($('eface'), 'dog', C.colors[0], place === 1 ? 'double' : 'slingshot'); show('end', true); gsap.from('#end .card', { scale: 0.6, rotation: 5, opacity: 0, duration: 0.55, ease: 'back.out(1.7)', clearProps: 'all' }); if (In.dev === 'pad') $('again').focus(); }); });
}
function won(p) { banner('Last squad standing!', 1.6); S.music(false); S.play('win'); p.squash(p.me.dog, 0.6, 1.5, 1); for (const u of p.me.herd) p.squash(u, 0.6, 1.5, 0.9); finish(p, 'Last squad standing', `Seven squads took to the hills and ${p.me.n ? 'your ' + p.me.n + ' stayed dry' : 'you did it on your own'}.`, 1); }
function lost(p, by, place) { S.music(false); S.play('lose'); banner('That’s you licked!', 1.6); if (by) p.watch = by.dog; finish(p, nth(place) + ' of 8', by ? `${by.name} ran you off with ${by.n} animals.` : 'The creek got you.', place); }
function pause() { if (phase !== 'play') return; paused = !paused; In.taps = {}; Pick.at = performance.now(); show('pause', paused); S.play('click'); S.suspend(paused); gsap.ticker.lagSmoothing(500, 33); paused ? gsap.globalTimeline.pause() : gsap.globalTimeline.resume(); if (paused) $('resume').focus(); else { In.hit = {}; document.activeElement.blur(); } }
function toggleSound() { opt.sound = !opt.sound; store.set('sound', opt.sound); S.setOn(opt.sound); document.querySelectorAll('.snd').forEach(b => { b.textContent = opt.sound ? 'Sound: on' : 'Sound: off'; }); }
function toggleFilm() { opt.film = opt.film > 0.6 ? 0.35 : opt.film > 0.1 ? 0 : 1; store.set('film', opt.film); filmText(); for (const s of [title, play]) if (s && s.film) s.film.amount = opt.film; }
const filmText = () => document.querySelectorAll('.flm').forEach(b => { b.textContent = 'Film grain: ' + (opt.film > 0.6 ? 'full' : opt.film > 0.1 ? 'light' : 'off'); });
function setLevel(l) { opt.level = l; store.set('level', l); document.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === l)); }

// ---------- start up ----------
const quit = () => { if (paused) pause(); toTitle(); };
$('go').addEventListener('click', () => begin()); $('again').addEventListener('click', () => begin()); $('home').addEventListener('click', quit); $('resume').addEventListener('click', pause); $('quit').addEventListener('click', quit); $('pausebtn').addEventListener('click', pause);
document.querySelectorAll('.snd').forEach(b => b.addEventListener('click', toggleSound)); document.querySelectorAll('.flm').forEach(b => b.addEventListener('click', toggleFilm)); document.querySelectorAll('[data-level]').forEach(b => b.addEventListener('click', () => { S.start(); S.play('click'); setLevel(b.dataset.level); })); $('how').addEventListener('click', () => { show('help', true); $('helpok').focus({ preventScroll: true }); document.querySelector('#help .card').scrollTop = 0; }); $('helpok').addEventListener('click', () => show('help', false));
document.querySelectorAll('#hud button').forEach(b => { b.addEventListener('pointerdown', e => { if (b.id === 'pausebtn') return; e.preventDefault(); e.stopPropagation(); In.tap = b.dataset.tap; }); b.tabIndex = -1; });
function faces() { for (const k of KINDS) face($('ab-' + k).querySelector('i'), k, C.colors[0], null, 0.92, 1.03); document.querySelectorAll('[data-face]').forEach(e => face(e, e.dataset.face, C.colors[+e.dataset.c || 0], (K[e.dataset.face] || {}).gun || 'double')); face($('lone'), 'dog', C.colors[0], null, 0.9, 1.0); }
$('cornpic').append(Art.make(Art.PROPS.corn, 2)); setLevel(opt.level); filmText(); if (!opt.sound) { opt.sound = true; toggleSound(); } document.body.dataset.dev = In.dev; labels();
const dpr = () => Math.min(window.devicePixelRatio || 1, 2) * (window.__cheap || 1);
const size = () => { const w = stage.clientWidth || 640, h = stage.clientHeight || 480, d = Math.min(dpr(), 2300 / Math.max(w, h)); return [Math.round(w * d), Math.round(h * d)]; };
function boot() {
  const [w, h] = size(); game = new Phaser.Game({ type: Phaser.WEBGL, parent: 'stage', width: w, height: h, backgroundColor: '#120d0b', scale: { mode: Phaser.Scale.NONE }, input: { keyboard: false, mouse: false, touch: false, gamepad: false }, audio: { noAudio: true }, banner: false, render: { ...(window.__render || {}), antialias: true, powerPreference: 'high-performance' }, scene: [] });
  game.scene.add('title', Title); game.scene.add('play', Play); let q = 0; const fit = () => { clearTimeout(q); q = setTimeout(() => { const [a, b] = size(); game.scale.resize(a, b); }, 60); }; addEventListener('resize', fit); new ResizeObserver(fit).observe(stage);
  const ready = () => { show('loading', false); toTitle(); }; game.isBooted ? ready() : game.events.once('ready', ready); window.HWH = { game, get play() { return play; }, get title() { return title; }, get phase() { return phase; }, get paused() { return paused; }, begin, In, opt, pause, toTitle };
}
const fonts = Promise.all(['40px Ranchers', 'bold 20px Corben', '20px Corben'].map(f => document.fonts.load(f))).catch(() => 0); Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(() => Puppet.ready).then(() => { faces(); boot(); });
})();
