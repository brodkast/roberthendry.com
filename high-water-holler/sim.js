// The rules of the game, with no drawing in them, so the same code runs in the page and in the balance tests.
(function (root) {
const CFG = root.CFG || require('./config.js');
const K = CFG.kinds, KINDS = ['chicken', 'fox', 'pig', 'squirrel'];
const TAU = Math.PI * 2, hyp = Math.hypot;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/** How much harder (or softer) kind a hits kind b. */
function edge(a, b) { return CFG.beats[a] === b ? CFG.strong : CFG.beats[b] === a ? CFG.weak : 1; }
/** Average damage a second for one animal, before matchups. */
function dps(k) { const d = K[k]; if (d.clip) return d.dmg * d.clip / (d.cd * d.clip + d.reload); return d.dmg * (d.pellets || 1) * (d.pellets ? 0.8 : 1) / d.cd; }

const SOLID = { // radius of each round thing you bump into; tall ones also stop bullets
  oak: [26, 1], pine: [22, 1], apple: [22, 1], bale: [34, 1], rock: [30, 1], stump: [20, 0], well: [32, 1], still: [38, 1],
  tractor: [52, 1], wagon: [50, 1], outhouse: [32, 1], silo: [66, 1], scarecrow: [12, 0], windmill: [44, 1], trough: [30, 0],
};
const HOUSES = { barn: [300, 150], house: [230, 120], shed: [150, 84], coop: [130, 70] };

class Sim {
  /** opts: seed, level ('easy'|'normal'|'hard'), human (true if squad 0 is played by a person), arena (true for a bare test field) */
  constructor(opts = {}) {
    this.seed = opts.seed ?? (Math.random() * 1e9 | 0);
    this.r = rng(this.seed); this.level = CFG.levels[opts.level || 'normal']; this.human = !!opts.human; this.arena = !!opts.arena;
    this.t = 0; this.id = 1; this.ev = []; this.over = false;
    this.c = CFG.size / 2;
    this.units = []; this.shots = []; this.bombs = []; this.swarms = []; this.drops = []; this.chests = []; this.crates = []; this.guns = []; this.crows = [];
    this.solids = []; this.houses = []; this.fields = []; this.paths = [];
    this.squads = []; this.restockAt = 60;
    const a = this.r() * TAU, d = this.r() * 0.3;
    this.fin = { x: this.c + Math.cos(a) * CFG.worldR * d, y: this.c + Math.sin(a) * CFG.worldR * d };
    this.wob = [this.r() * TAU, this.r() * TAU, this.r() * TAU];
    this.shore = { x: this.c, y: this.c, R: CFG.worldR * 1.0, stage: -1, rising: false, harm: CFG.flood[0].harm };
    if (!this.arena) { this.makeMap(); this.makeSquads(); }
    this.makeGrid();
  }
  emit(type, o) { this.ev.push(Object.assign({ type }, o)); }

  // ---------- flood ----------
  /** Wobble that keeps the shoreline from being a perfect circle. */
  wobble(th) { const w = this.wob; return 1 + 0.045 * Math.sin(3 * th + w[0]) + 0.03 * Math.sin(5 * th + w[1]) + 0.015 * Math.sin(11 * th + w[2]); }
  /** Metres of dry land left between a point and the water. Negative means it is under. */
  dry(x, y, S = this.shore) { const dx = x - S.x, dy = y - S.y; return S.R * this.wobble(Math.atan2(dy, dx)) - hyp(dx, dy); }
  shoreAt(dryShare) { const p = 1 - dryShare; return { x: this.c + (this.fin.x - this.c) * p, y: this.c + (this.fin.y - this.c) * p, R: CFG.worldR * dryShare }; }
  stepFlood() {
    const F = CFG.flood; let share = 1, st = -1, rising = false, next = null;
    for (let i = 0; i < F.length; i++) {
      const prev = i ? F[i - 1].dry : 1;
      if (this.t >= F[i].to) { share = F[i].dry; st = i; }
      else if (this.t >= F[i].from) { share = prev + (F[i].dry - prev) * (this.t - F[i].from) / (F[i].to - F[i].from); st = i; rising = true; next = F[i]; break; }
      else { next = F[i]; break; }
    }
    const S = this.shore, was = S.rising;
    Object.assign(S, this.shoreAt(share)); S.stage = st; S.rising = rising; S.harm = F[Math.max(0, st)].harm; S.next = next;
    this.safe = next ? this.shoreAt(next.dry) : this.shoreAt(0);
    if (rising && !was) this.emit('flood', { stage: st });
  }

  // ---------- map ----------
  free(x, y, r, gap = 30) {
    if (this.dry(x, y) < 90) return false;
    for (const s of this.solids) if (hyp(s.x - x, s.y - y) < s.r + r + gap) return false;
    for (const h of this.houses) if (Math.abs(h.x - x) < h.w / 2 + r + gap && Math.abs(h.y - y) < h.h / 2 + r + gap) return false;
    return true;
  }
  spot(r, gap, maxR = CFG.worldR - 130, tries = 60, S) {
    for (let i = 0; i < tries; i++) {
      const a = this.r() * TAU, d = Math.sqrt(this.r()) * maxR, x = (S ? S.x : this.c) + Math.cos(a) * d, y = (S ? S.y : this.c) + Math.sin(a) * d;
      if (this.free(x, y, r, gap)) return { x, y };
    }
    return null;
  }
  solid(type, x, y) { this.solids.push({ type, x, y, r: SOLID[type][0], tall: !!SOLID[type][1], v: this.r() }); }
  makeMap() {
    const r = this.r, c = this.c, put = (type, x, y) => { if (this.free(x, y, SOLID[type][0], 24)) this.solid(type, x, y); };
    const turn = r() * TAU, at = (a, d) => [c + Math.cos(a + turn) * d, c + Math.sin(a + turn) * d];
    this.spawns = []; for (let i = 0; i < CFG.squads; i++) { const [x, y] = at(i / CFG.squads * TAU, CFG.worldR * 0.82); this.spawns.push({ x, y }); }
    const mid = i => at((i + 0.5) / CFG.squads * TAU, CFG.worldR * (i % 2 ? 0.5 : 0.62));
    const house = (type, x, y) => { const [w, h] = HOUSES[type]; this.houses.push({ type, x, y, w, h }); };
    // Eight homesteads between the starting places, one big barnyard in the middle.
    house('barn', c - 150, c - 60); this.solid('silo', c + 110, c - 90); this.solid('well', c + 40, c + 170); this.solid('wagon', c + 290, c + 60); this.solid('windmill', c - 420, c + 60);
    ['house', 'shed', 'coop', 'barn', 'shed', 'house', 'coop', 'shed'].forEach((t, i) => {
      const [x, y] = mid(i); house(t, x, y);
      const extra = [['tractor', 'trough'], ['still', 'stump'], ['trough', 'bale'], ['silo', 'bale'], ['wagon', 'outhouse'], ['well', 'outhouse'], ['scarecrow', 'trough'], ['still', 'tractor']][i];
      put(extra[0], x + 240, y + 60); put(extra[1], x - 220, y + 90);
    });
    // Dirt roads: a ring and spokes.
    const ring = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU; ring.push(at(a, CFG.worldR * (0.74 + 0.03 * Math.sin(a * 5)))); }
    this.paths.push(ring);
    for (let i = 0; i < CFG.squads; i++) { const a = i / CFG.squads * TAU, p = []; for (let k = 0; k <= 10; k++) p.push(at(a + Math.sin(k * 0.9 + i) * 0.05, CFG.worldR * (0.74 - k * 0.062))); this.paths.push(p); }
    // Corn: tall enough to hide a squad.
    for (let i = 0; i < 9; i++) { const p = this.spot(150, 40, CFG.worldR - 350); if (p) this.fields.push({ x: p.x, y: p.y, rx: 150 + r() * 70, ry: 100 + r() * 40 }); }
    const clear = (x, y, g) => !this.spawns.some(s => hyp(s.x - x, s.y - y) < g) && !this.fields.some(f => ((x - f.x) / (f.rx + 30)) ** 2 + ((y - f.y) / (f.ry + 30)) ** 2 < 1);
    const scatter = (type, n, gap) => { for (let i = 0; i < n; i++) { const p = this.spot(SOLID[type][0], gap); if (p && clear(p.x, p.y, 200)) this.solid(type, p.x, p.y); } };
    scatter('oak', 46, 55); scatter('pine', 40, 50); scatter('apple', 24, 50); scatter('bale', 36, 45); scatter('rock', 26, 45); scatter('stump', 18, 40);
    // Things to collect.
    for (let i = 0; i < CFG.cornOnMap / 6; i++) { const p = this.spot(20, 10); if (p) for (let k = 0; k < 6; k++) this.drop('corn', p.x + (r() - 0.5) * 130, p.y + (r() - 0.5) * 100); }
    for (let i = 0; i < CFG.crates; i++) this.addCrate();
    for (const s of this.spawns) { const a = Math.atan2(c - s.y, c - s.x) + (r() - 0.5); this.addChest(s.x + Math.cos(a) * 230, s.y + Math.sin(a) * 230); for (let k = 0; k < 6; k++) this.drop('corn', s.x + (r() - 0.5) * 340, s.y + (r() - 0.5) * 300); }
    for (let i = 0; i < CFG.chests; i++) { const p = this.spot(34, 30); if (p) this.addChest(p.x, p.y); }
    for (let i = 0; i < CFG.goldChests; i++) { const p = this.spot(34, 30, CFG.worldR * 0.42); if (p) this.addChest(p.x, p.y, true); }
    const gk = Object.keys(CFG.dogGuns).slice(1);
    for (let i = 0; i < CFG.guns; i++) { const p = this.spot(20, 20); if (p) this.guns.push({ id: this.id++, k: gk[i % gk.length], x: p.x, y: p.y, ammo: CFG.dogGuns[gk[i % gk.length]].ammo }); }
    for (let i = 0; i < CFG.crowFlocks; i++) { const p = this.spot(60, 40); if (p && clear(p.x, p.y, 420)) for (let k = 0; k < 4; k++) this.addCrow(p.x + (r() - 0.5) * 110, p.y + (r() - 0.5) * 90); }
  }
  addCrow(x, y) { this.crows.push({ id: this.id++, k: 'crow', x, y, hx: x, hy: y, vx: 0, vy: 0, hp: K.crow.hp, max: K.crow.hp, s: -1, r: K.crow.r, cd: 0, face: 1, air: 0, hurt: 0, kx: 0, ky: 0 }); }
  /** Slide a pickup out of trees, rocks and buildings, so nothing is ever out of reach. */
  clearOf(x, y, m) {
    for (let n = 0; n < 6; n++) { let ok = true;
      for (const s of this.solids) { const dx = x - s.x, dy = y - s.y, q = hyp(dx, dy) || 1; if (q < s.r + m) { x = s.x + (q > 1 ? dx / q : 1) * (s.r + m + 1); y = s.y + dy / q * (s.r + m + 1); ok = false; } }
      for (const h of this.houses) { const dx = x - h.x, dy = y - h.y, ex = h.w / 2 + m - Math.abs(dx), ey = h.h / 2 + m - Math.abs(dy); if (ex > 0 && ey > 0) { if (ex < ey) x += (dx < 0 ? -1 : 1) * (ex + 1); else y += (dy < 0 ? -1 : 1) * (ey + 1); ok = false; } }
      if (ok) break; }
    return { x, y };
  }
  addChest(x, y, gold) { ({ x, y } = this.clearOf(x, y, 34)); this.chests.push({ id: this.id++, x, y, gold: !!gold, prog: 0, by: -1 }); }
  addCrate(S) { const p = this.spot(22, 25, S ? S.R * 0.8 : undefined, 40, S); if (p) this.crates.push({ id: this.id++, k: 'crate', x: p.x, y: p.y, r: 20, hp: 45, s: -1, hurt: 0, air: 0 }); }
  drop(k, x, y, o) { ({ x, y } = this.clearOf(x, y, 16)); const d = Object.assign({ id: this.id++, k, x, y, t: this.t }, o); this.drops.push(d); return d; }

  // ---------- squads ----------
  makeSquads() {
    const names = CFG.names.slice(); for (let i = names.length - 1; i > 0; i--) { const j = this.r() * (i + 1) | 0; [names[i], names[j]] = [names[j], names[i]]; }
    for (let i = 0; i < CFG.squads; i++) {
      const s = this.addSquad(this.spawns[i].x, this.spawns[i].y, { ai: !(this.human && i === 0), name: this.human && i === 0 ? 'You' : names[i] });
      KINDS.forEach(k => this.addUnit(s, k));
    }
  }
  addSquad(x, y, o = {}) {
    const L = this.level, r = this.r, rnd = ([a, b]) => a + (b - a) * r(), i = this.squads.length;
    const s = {
      i, name: o.name || 'squad ' + i, ai: o.ai !== false, alive: true, corn: CFG.startCorn, opened: 0, picks: [], gun: 'slingshot', ammo: -1, gcd: 0, kills: 0, dealt: 0, best: 0, place: 0,
      cds: { chicken: 0, fox: 0, pig: 0, squirrel: 0 }, sprint: 0, scd: 0, mx: 0, my: 0, ax: 1, ay: 0, aiming: false, fire: false, act: {}, seenT: -9, moving: 0, n: 0,
      brain: { next: r(), nerve: rnd(L.nerve), eye: 1, goal: null, path: null, like: KINDS[r() * 4 | 0], stuck: 0, lx: x, ly: y, mood: 0 },
    };
    this.squads.push(s);
    s.dog = this.mk('dog', i, x, y);
    return s;
  }
  mk(k, s, x, y) {
    const u = { id: this.id++, k, s, x, y, px: x, py: y, vx: 0, vy: 0, kx: 0, ky: 0, hp: K[k].hp, max: K[k].hp, r: K[k].r, cd: this.r() * 0.6, clip: K[k].clip || 0, face: 1, aim: 0, tgt: null, tt: this.r() * 0.3, hurt: 0, hitT: -99, air: 0, dash: 0, dx: 0, dy: 0, hitSet: null, spd: 0.94 + this.r() * 0.12, off: this.r() * TAU, fly: 0, wet: false, born: this.t };
    this.units.push(u); return u;
  }
  addUnit(s, k) {
    if (this.count(s) >= CFG.cap) return null;
    const a = this.r() * TAU, u = this.mk(k, s.i, s.dog.x + Math.cos(a) * 46, s.dog.y + Math.sin(a) * 46); this.emit('join', { u }); s.n++; return u;
  }
  count(s, k) { let n = 0; for (const u of this.units) if (u.s === s.i && u.k !== 'dog' && u.hp > 0 && (!k || u.k === k)) n++; return n; }
  comp(s) { const c = { chicken: 0, fox: 0, pig: 0, squirrel: 0, n: 0, hp: 0 }; for (const u of s.herd || []) { c[u.k] += u.hp / u.max; c.n++; } return c; }
  price(s) { return Math.min(CFG.chestMax, Math.round(CFG.chestBase + s.opened * CFG.chestStep)); }

  /** Chance-of-winning ratio for herd a against herd b, using each animal's worth and matchup. Above 1 favours a. */
  odds(a, b) {
    const pw = (p, q) => { let hit = 0, body = 0, qn = 0; for (const k of KINDS) qn += q[k]; if (!qn) return 9; for (const i of KINDS) { if (!p[i]) continue; let m = 0; for (const j of KINDS) m += q[j] / qn * edge(i, j); hit += p[i] * dps(i) * m; body += p[i] * K[i].hp; } return hit * body; };
    const x = pw(a, b), y = pw(b, a); return Math.sqrt((x + 1) / (y + 1));
  }

  // ---------- one tick ----------
  step(dt) {
    if (this.over) return;
    this.t += dt; if (!this.arena) this.stepFlood();
    this.index();
    for (const s of this.squads) if (s.alive) { if (s.ai && !this.arena) root.Brain ? root.Brain.think(this, s, dt) : Brain.think(this, s, dt); this.stepSquad(s, dt); }
    for (const u of this.units) if (u.k !== 'dog' && u.hp > 0) this.stepUnit(u, dt);
    this.spread();
    for (const u of this.units) if (u.hp > 0) this.settle(u, dt);
    this.stepCrows(dt); this.stepShots(dt); this.stepBombs(dt);
    this.reap();
    if (!this.arena && this.t > this.restockAt && this.t < 190) {
      this.restockAt += 24; const S = this.safe, live = this.squads.filter(s => s.alive).length;
      for (let i = 0; i < 3 + live; i++) this.addCrate(S);
      for (let i = 0; i < 1 + live * CFG.restock; i++) { const p = this.spot(34, 30, S.R * 0.8, 40, S); if (p) { this.addChest(p.x, p.y, this.r() < 0.15); this.emit('restock', { x: p.x, y: p.y }); } }
    }
  }
  index() { // buckets for neighbour lookups
    const cell = 80, W = Math.ceil(CFG.size / cell) + 1; this.cell = cell; this.W = W;
    const g = this.g = this.g || Array.from({ length: W * W }, () => []); if (this.used) for (const i of this.used) g[i].length = 0; const used = this.used = [];
    for (const s of this.squads) s.herd = [];
    const put = u => { const i = clamp(u.y / cell | 0, 0, W - 1) * W + clamp(u.x / cell | 0, 0, W - 1); if (!g[i].length) used.push(i); g[i].push(u); };
    for (const u of this.units) if (u.hp > 0) { put(u); if (u.k !== 'dog') this.squads[u.s].herd.push(u); }
    for (const u of this.crows) if (u.hp > 0) put(u); for (const u of this.crates) if (u.hp > 0) put(u);
    for (const s of this.squads) { s.n = s.herd.length; if (s.n > s.best) s.best = s.n; }
  }
  near(x, y, R, fn) {
    const { cell, W, g } = this, x0 = clamp((x - R) / cell | 0, 0, W - 1), x1 = clamp((x + R) / cell | 0, 0, W - 1), y0 = clamp((y - R) / cell | 0, 0, W - 1), y1 = clamp((y + R) / cell | 0, 0, W - 1);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (const u of g[j * W + i]) fn(u);
  }
  inCorn(x, y) { for (const f of this.fields) if (((x - f.x) / f.rx) ** 2 + ((y - f.y) / f.ry) ** 2 < 1 && this.dry(f.x, f.y) > -60) return true; return false; }
  /** Can squad s see unit u? Corn hides squads that hold their fire. */
  sees(s, u) { if (u.s < 0 || u.s === s.i) return true; const o = this.squads[u.s]; if (this.t - o.seenT < 1.2 || !this.inCorn(u.x, u.y)) return true; return hyp(u.x - s.dog.x, u.y - s.dog.y) < 150 || this.inCorn(s.dog.x, s.dog.y) && hyp(u.x - s.dog.x, u.y - s.dog.y) < 260; }
  /** An enemy dog can only be hurt once its herd is gone. */
  open(u) { return u.hp > 0 && u.air <= 0 && (u.k !== 'dog' || !this.squads[u.s].herd.length); }

  stepSquad(s, dt) {
    const d = s.dog; s.gcd -= dt; s.scd -= dt; s.sprint -= dt; for (const k of KINDS) s.cds[k] -= dt;
    let m = hyp(s.mx, s.my); if (m > 1) { s.mx /= m; s.my /= m; m = 1; }
    if (s.act.sprint && s.scd <= 0 && m > 0.2) { s.sprint = CFG.sprint.time; s.scd = CFG.sprint.cd; this.emit('sprint', { u: d }); }
    s.moving = m > 0.25 ? Math.min(1, s.moving + dt * 5) : Math.max(0, s.moving - dt * 6);
    const sp = this.pace(s) * (s.sprint > 0 ? CFG.sprint.mul : 1) * (d.wet ? 0.72 : 1);
    d.vx += (s.mx * sp - d.vx) * Math.min(1, dt * 12); d.vy += (s.my * sp - d.vy) * Math.min(1, dt * 12);
    if (m > 0.2) { d.face = s.mx > 0.05 ? 1 : s.mx < -0.05 ? -1 : d.face; if (!s.aiming) { s.lx = s.mx / m; s.ly = s.my / m; } }
    // Who is in reach of the dog: used for aim help and for abilities.
    let best = null, bd = 1e9; this.near(d.x, d.y, 520, u => { if (u.s === s.i || !this.open(u) || !this.sees(s, u)) return; let q = hyp(u.x - d.x, u.y - d.y); if (q > 520) return; if (u.s < 0) q += 260; if (q < bd) { bd = q; best = u; } });
    s.foe = best; s.foeD = best ? hyp(best.x - d.x, best.y - d.y) : 1e9;
    if (!s.aiming) { if (best) { s.ax = best.x - d.x; s.ay = best.y - d.y; } else { s.ax = s.lx || d.face; s.ay = s.ly || 0; } const q = hyp(s.ax, s.ay) || 1; s.ax /= q; s.ay /= q; }
    d.aim = Math.atan2(s.ay, s.ax); if (s.aiming || best && m < 0.2) d.face = s.ax >= 0 ? 1 : -1;
    for (const k of KINDS) if (s.act[k]) this.ability(s, k);
    if (s.fire && s.gcd <= 0) this.dogFire(s);
    // Chests, with the choice of three.
    if (s.picks.length) { const p = s.picks[0]; p.t -= dt; const c = s.act.pick; if (c != null && p.cards[c] || p.t <= 0) this.take(s, c != null && p.cards[c] ? c : 0); }
    else for (const c of this.chests) if (hyp(c.x - d.x, c.y - d.y) < 74) {
      if (s.corn < this.price(s) || s.n >= CFG.cap) { if (c.by === s.i) c.prog = 0; c.poor = s.i; c.poorT = this.t; break; }
      if (c.by !== s.i) { c.by = s.i; c.prog = 0; } c.prog += dt / CFG.chestTime; c.pt = this.t;
      if (c.prog >= 1) this.openChest(s, c); break;
    }
    // Pick things up.
    for (const g of this.guns) if (!g.gone && hyp(g.x - d.x, g.y - d.y) < 46) { const same = g.k === s.gun; s.near = g; s.nearT = this.t; if (same || s.gun === 'slingshot' || s.act.swap) { this.takeGun(s, g); break; } }
    for (const o of this.drops) { if (o.gone) continue; const q = hyp(o.x - d.x, o.y - d.y); if (o.k === 'corn' && q < 95 && this.t - o.t > 0.25) { o.gone = true; s.corn++; this.emit('corn', { x: o.x, y: o.y, s: s.i }); } }
    if (this.t - d.hitT > CFG.regenWait) d.hp = Math.min(d.max, d.hp + d.max * CFG.regen * dt);
    s.act = {};
  }
  pace(s) { return K.dog.speed * (1 - CFG.crowdSlow * s.n); }
  openChest(s, c) {
    s.corn -= this.price(s); s.opened++; c.gone = true;
    const ks = KINDS.slice(); for (let i = 3; i > 0; i--) { const j = this.r() * (i + 1) | 0; [ks[i], ks[j]] = [ks[j], ks[i]]; }
    s.picks.push({ t: CFG.pickTime, gold: c.gold, cards: ks.slice(0, 3).map(k => ({ k, n: K[k].card * (c.gold ? 2 : 1) })) });
    this.emit('chest', { x: c.x, y: c.y, s: s.i, gold: c.gold });
  }
  take(s, i) { const p = s.picks.shift(), c = p.cards[i]; for (let n = 0; n < c.n; n++) this.addUnit(s, c.k); this.emit('pick', { s: s.i, k: c.k, n: c.n }); }
  takeGun(s, g) {
    const D = CFG.dogGuns[g.k]; g.gone = true;
    if (g.k === s.gun) s.ammo = Math.min(D.ammo * 2, s.ammo + g.ammo);
    else { if (s.gun !== 'slingshot' && s.ammo > 0) this.guns.push({ id: this.id++, k: s.gun, ammo: s.ammo, ...this.clearOf(s.dog.x - s.ax * 60, s.dog.y - s.ay * 60, 20) }); s.gun = g.k; s.ammo = g.ammo; }
    this.emit('gun', { s: s.i, k: g.k });
  }
  dogFire(s) {
    const D = CFG.dogGuns[s.gun], d = s.dog, a = d.aim; s.gcd = D.cd; s.seenT = this.t;
    if (D.lob) { const q = s.aiming ? D.range * 0.85 : clamp(s.foeD, 90, D.range); this.bombs.push({ id: this.id++, k: s.gun, s: s.i, x0: d.x, y0: d.y, x: d.x, y: d.y, tx: d.x + Math.cos(a) * q, ty: d.y + Math.sin(a) * q, t: 0, T: D.fuse }); }
    else for (let i = 0; i < (D.pellets || 1); i++) this.shoot(d, a + (D.pellets ? (this.r() - 0.5) * D.spread * 2 : 0), D, 'dog', D.pierce || 0);
    this.emit('shot', { u: d, gun: s.gun, a, s: s.i });
    if (s.ammo > 0 && --s.ammo === 0) { s.gun = 'slingshot'; s.ammo = -1; this.emit('empty', { s: s.i }); }
  }
  shoot(u, a, D, k, pierce) {
    const n = u.r + 12;
    this.shots.push({ id: this.id++, k, gun: D.gun || (k === 'dog' ? this.squads[u.s].gun : ''), s: u.s, x: u.x + Math.cos(a) * n, y: u.y + Math.sin(a) * n, vx: Math.cos(a) * D.shotV, vy: Math.sin(a) * D.shotV, a, life: (D.range * 1.18) / D.shotV, dmg: D.dmg, pierce, knock: D.knock || 0, hit: pierce ? new Set() : null });
  }
  aimAt(s, d) { return s.aiming || !s.foe ? d.aim : Math.atan2(s.foe.y - d.y, s.foe.x - d.x); }
  ability(s, k) {
    const A = CFG.abilities[k]; if (s.cds[k] > 0) return false; const us = s.herd.filter(u => u.k === k && u.hp > 0); if (!us.length) return false;
    s.cds[k] = A.cd; const d = s.dog; let n = 0;
    // Left alone, a press goes at the nearest rival; with nobody close it goes where the squad is heading.
    const foe = s.foe && s.foe.s >= 0 ? s.foe : null, base = s.aiming ? d.aim : foe ? null : Math.atan2(s.ly || 0, s.lx || d.face);
    for (const u of us) {
      const a = base ?? Math.atan2(foe.y - u.y, foe.x - u.x);
      if (k === 'chicken') { u.air = A.time * (0.9 + this.r() * 0.2); const b = foe && !s.aiming ? Math.atan2(foe.y - d.y, foe.x - d.x) : a; const go = foe && !s.aiming ? clamp((s.foeD - 190) / 1.5, -A.speed, A.speed) : A.speed; u.dx = Math.cos(b) * go; u.dy = Math.sin(b) * go; }
      else if (k === 'squirrel') { if (n++ < A.max) { const q = this.r() * TAU; this.drop('acorn', u.x + Math.cos(q) * 34, u.y + Math.sin(q) * 26, { s: s.i }); } }
      else { u.dash = A.time; u.dx = Math.cos(a) * A.speed; u.dy = Math.sin(a) * A.speed; u.hitSet = new Set(); }
    }
    s.seenT = this.t; this.emit('ability', { s: s.i, k, x: d.x, y: d.y, n: us.length }); return true;
  }

  stepUnit(u, dt) {
    const s = this.squads[u.s], d = s.dog, D = K[u.k]; u.cd -= dt * (s.moving > 0.5 && u.k !== 'chicken' ? CFG.moveFire : 1); u.tt -= dt;
    if (this.t - u.hitT > CFG.regenWait && !u.wet) u.hp = Math.min(u.max, u.hp + u.max * CFG.regen * dt);
    if (u.air > 0) { u.air -= dt; u.vx = u.dx; u.vy = u.dy; if (u.dx) u.face = u.dx > 0 ? 1 : -1; if (u.air <= 0) { u.cd = this.r() * 0.15; this.emit('land', { u }); } return; }
    if (u.dash > 0) {
      const A = CFG.abilities[u.k]; u.dash -= dt; u.vx = u.dx; u.vy = u.dy; u.face = u.dx > 0 ? 1 : -1;
      this.near(u.x, u.y, 60, o => { if (o.s === u.s || !this.open(o) || u.hitSet.has(o.id) || hyp(o.x - u.x, o.y - u.y) > u.r + o.r + 10) return; u.hitSet.add(o.id); const q = hyp(u.dx, u.dy); this.hurt(o, A.dmg * edge(u.k, o.k), u.s, u.k); if (A.knock && o.k !== 'crate') { o.kx += u.dx / q * A.knock; o.ky += u.dy / q * A.knock; } this.emit('bonk', { x: o.x, y: o.y }); });
      return;
    }
    // Acorns: whoever is hurt and nearest eats.
    if (u.hp < u.max * 0.85) for (const o of this.drops) if (o.k === 'acorn' && !o.gone && this.t - o.t > 0.35 && hyp(o.x - u.x, o.y - u.y) < 46) { o.gone = true; u.hp = Math.min(u.max, u.hp + u.max * CFG.abilities.squirrel.heal); this.emit('heal', { x: u.x, y: u.y }); break; }
    if (u.tt <= 0 || u.tgt && !this.open(u.tgt)) { u.tt = 0.22 + this.r() * 0.12; u.tgt = this.pickTarget(u, s, D); }
    const T = u.tgt; let gx = d.x, gy = d.y; const ring = 26 + 15 * Math.sqrt(s.n), fromDog = hyp(u.x - d.x, u.y - d.y);
    // Stand in a loose crowd: pigs lean to the front, chickens hang back.
    const lean = u.k === 'pig' ? 0.75 : u.k === 'fox' ? 0.25 : u.k === 'chicken' ? -0.7 : 0; gx += s.ax * ring * lean; gy += s.ay * ring * lean;
    let want = 0, wx = 0, wy = 0;
    if (T) {
      const q = hyp(T.x - u.x, T.y - u.y); u.aim = Math.atan2(T.y - u.y, T.x - u.x); u.face = T.x >= u.x ? 1 : -1;
      const leash = ring + (u.k === 'pig' ? 190 : 120);
      if (q > D.range * 0.86 && T.s !== -1 && fromDog < leash && s.moving < 0.6) { wx = T.x - u.x; wy = T.y - u.y; want = 0.8; }
      else if (q < D.range * 0.4 && u.k !== 'pig' && fromDog < leash) { wx = u.x - T.x; wy = u.y - T.y; want = 0.5; }
      if (q <= D.range + T.r && u.cd <= 0) this.unitFire(u, D, T, q);
    } else { u.aim = s.ax >= 0 ? 0.25 : Math.PI - 0.25; if (hyp(d.vx, d.vy) > 30) u.face = d.vx >= 0 ? 1 : -1; }
    const q = hyp(gx - u.x, gy - u.y), far = ring * 0.62;
    if (!want || fromDog > ring + 200) { if (q > far) { wx = gx - u.x; wy = gy - u.y; want = clamp((q - far) / 60, 0.25, 1) * (q > 260 ? 1.35 : 1); } else if (s.moving > 0.4) { wx = d.vx; wy = d.vy; want = 0.86 * hyp(d.vx, d.vy) / D.speed; } }
    const w = hyp(wx, wy) || 1, sp = D.speed * u.spd * want * (s.sprint > 0 ? CFG.sprint.mul : 1) * (u.wet ? 0.75 : 1);
    u.vx += (wx / w * sp - u.vx) * Math.min(1, dt * 9); u.vy += (wy / w * sp - u.vy) * Math.min(1, dt * 9);
  }
  pickTarget(u, s, D) {
    let best = null, bd = 1e9; const R = D.range + 110;
    this.near(u.x, u.y, R, o => { if (o.s === u.s || !this.open(o)) return; let q = hyp(o.x - u.x, o.y - u.y); if (q > R || !this.sees(s, o)) return; if (o.s < 0) { if (o.k === 'crate' && q > D.range) return; q += 420; } else q *= edge(u.k, o.k) > 1 ? 0.72 : edge(u.k, o.k) < 1 ? 1.25 : 1; if (o === u.tgt) q *= 0.85; if (q < bd) { bd = q; best = o; } });
    return best;
  }
  unitFire(u, D, T, q) {
    const s = this.squads[u.s]; if (T.s >= 0) s.seenT = this.t; else if (T.k === 'crow') s.seenT = this.t;
    const lead = q / D.shotV * 0.7, a = Math.atan2(T.y + (T.vy || 0) * lead - u.y, T.x + (T.vx || 0) * lead - u.x); u.aim = a;
    if (D.pellets) for (let i = 0; i < D.pellets; i++) this.shoot(u, a + ((i + 0.5) / D.pellets - 0.5) * D.spread * 2 + (this.r() - 0.5) * 0.08, D, u.k, 0);
    else this.shoot(u, a + (this.r() - 0.5) * 0.09, D, u.k, 0);
    if (D.clip) { u.clip--; u.cd = u.clip > 0 ? D.cd : D.reload; if (u.clip <= 0) u.clip = D.clip; } else u.cd = D.cd * (0.92 + this.r() * 0.16);
    this.emit('shot', { u, gun: D.gun, a, s: u.s });
  }
  spread() { // nobody stands on anybody
    for (const u of this.units) { if (u.hp <= 0 || u.air > 0) continue; this.near(u.x, u.y, 44, o => { if (o.id <= u.id || o.hp <= 0 || o.air > 0 || o.k === 'crate') return; const dx = o.x - u.x, dy = (o.y - u.y) * 1.25, m = (u.r + o.r) * 1.02, q = dx * dx + dy * dy; if (q >= m * m) return; const l = Math.sqrt(q) || 0.01, p = (m - l) * 0.28; let a = 1, b = 1; if (u.k === 'dog') { a = 0.12; b = 1.6; } else if (o.k === 'dog') { a = 1.6; b = 0.12; } u.x -= dx / l * p * a; u.y -= dy / l * p * a; o.x += dx / l * p * b; o.y += dy / l * p * b; }); }
  }
  settle(u, dt) {
    u.px = u.x; u.py = u.y; u.x += (u.vx + u.kx) * dt; u.y += (u.vy + u.ky) * dt; const f = Math.exp(-7 * dt); u.kx *= f; u.ky *= f; u.hurt -= dt;
    if (u.air <= 0) this.push(u);
    const e = 40; u.x = clamp(u.x, e, CFG.size - e); u.y = clamp(u.y, e, CFG.size - e);
    if (this.arena) return;
    const wet = u.air <= 0 && this.dry(u.x, u.y) < 0; if (wet && !u.wet) this.emit('splash', { x: u.x, y: u.y }); u.wet = wet;
    if (wet) { u.hp -= u.max * this.shore.harm * dt; u.hitT = this.t; if (u.hp <= 0) u.drowned = true; }
  }
  push(u) {
    for (const s of this.solids) { const dx = u.x - s.x, dy = u.y - s.y, m = u.r * 0.8 + s.r; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const q = hyp(dx, dy) || 0.01; if (q < m) { u.x = s.x + dx / q * m; u.y = s.y + dy / q * m; } }
    for (const h of this.houses) { const w = h.w / 2 + u.r * 0.8, v = h.h / 2 + u.r * 0.8, dx = u.x - h.x, dy = u.y - h.y; if (Math.abs(dx) < w && Math.abs(dy) < v) { if (w - Math.abs(dx) < v - Math.abs(dy)) u.x = h.x + Math.sign(dx || 1) * w; else u.y = h.y + Math.sign(dy || 1) * v; } }
  }
  blocked(x, y) { for (const s of this.solids) if (s.tall && Math.abs(s.x - x) < s.r && hyp(s.x - x, s.y - y) < s.r * 0.86) return s; for (const h of this.houses) if (Math.abs(h.x - x) < h.w / 2 && Math.abs(h.y - y) < h.h / 2) return h; return null; }

  stepCrows(dt) {
    for (const u of this.crows) {
      if (u.hp <= 0) continue; u.cd -= dt; u.hurt -= dt; let T = null, bd = u.mad > 0 ? 320 : 120; u.mad = (u.mad || 0) - dt;
      if ((u.tt = (u.tt || 0) - dt) <= 0) { u.tt = 0.3; this.near(u.x, u.y, bd, o => { if (o.s < 0 || !this.open(o)) return; const q = hyp(o.x - u.x, o.y - u.y); if (q < bd) { bd = q; T = o; } }); u.tgt = T; }
      T = u.tgt; let tx = u.hx, ty = u.hy; if (T && T.hp > 0) { tx = T.x; ty = T.y; const q = hyp(T.x - u.x, T.y - u.y); if (q < K.crow.range + T.r * 0.5 && u.cd <= 0) { u.cd = K.crow.cd; this.hurt(T, K.crow.dmg, -1, 'crow'); } }
      const dx = tx - u.x, dy = ty - u.y, q = hyp(dx, dy); const sp = q > 24 ? K.crow.speed : 0; u.vx = dx / (q || 1) * sp; u.vy = dy / (q || 1) * sp; if (sp) u.face = dx > 0 ? 1 : -1;
      u.x += (u.vx + u.kx) * dt; u.y += (u.vy + u.ky) * dt; u.kx *= 0.9; u.ky *= 0.9; if (this.dry(u.x, u.y) < -30) u.hp = 0, u.flew = true;
    }
  }
  stepShots(dt) {
    for (const p of this.shots) {
      p.life -= dt; const steps = Math.ceil(hyp(p.vx, p.vy) * dt / 14);
      for (let i = 0; i < steps && p.life > 0; i++) {
        p.x += p.vx * dt / steps; p.y += p.vy * dt / steps; let got = null;
        this.near(p.x, p.y, 24, o => { if (got || o.s === p.s || !this.open(o) || p.hit && p.hit.has(o.id)) return; if (hyp(o.x - p.x, (o.y - p.y) * 1.1) < o.r + 5) got = o; });
        if (got) {
          this.hurt(got, p.dmg * (p.k === 'dog' ? 1 : edge(p.k, got.k)), p.s, p.k); if (p.knock) { got.kx = (got.kx || 0) + p.vx / 800 * p.knock * 0.3; got.ky = (got.ky || 0) + p.vy / 800 * p.knock * 0.3; }
          this.emit('hit', { x: p.x, y: p.y, k: got.k, good: p.k !== 'dog' && edge(p.k, got.k) > 1 }); if (p.hit && p.hit.size < p.pierce) p.hit.add(got.id); else p.life = 0;
        } else if (this.blocked(p.x, p.y)) { p.life = 0; this.emit('thud', { x: p.x, y: p.y }); }
      }
    }
    this.shots = this.shots.filter(p => p.life > 0);
  }
  stepBombs(dt) {
    for (const b of this.bombs) {
      b.t += dt; const f = Math.min(1, b.t / (b.T * 0.75)); b.x = b.x0 + (b.tx - b.x0) * f; b.y = b.y0 + (b.ty - b.y0) * f; b.z = Math.sin(f * Math.PI) * 90;
      if (b.t < b.T) continue; const D = CFG.dogGuns[b.k]; b.done = true;
      if (b.k === 'dynamite') {
        this.emit('boom', { x: b.x, y: b.y, R: D.radius });
        this.near(b.x, b.y, D.radius + 30, o => { if (o.s === b.s || !this.open(o)) return; const q = hyp(o.x - b.x, o.y - b.y); if (q > D.radius + o.r) return; this.hurt(o, D.dmg * (1 - 0.5 * q / D.radius), b.s, 'dog'); o.kx = (o.kx || 0) + (o.x - b.x) / (q || 1) * D.knock; o.ky = (o.ky || 0) + (o.y - b.y) / (q || 1) * D.knock; });
        for (const s of this.solids) if ((s.type === 'bale' || s.type === 'stump') && hyp(s.x - b.x, s.y - b.y) < D.radius) { s.gone = true; this.emit('smash', { x: s.x, y: s.y, solid: s }); } this.solids = this.solids.filter(s => !s.gone);
      } else { this.swarms.push({ id: this.id++, x: b.x, y: b.y, s: b.s, t: D.last, R: D.radius }); this.emit('hive', { x: b.x, y: b.y }); }
    }
    this.bombs = this.bombs.filter(b => !b.done);
    for (const w of this.swarms) { w.t -= dt; this.near(w.x, w.y, w.R + 20, o => { if (o.s === w.s || !this.open(o) || o.k === 'crate' || hyp(o.x - w.x, o.y - w.y) > w.R + o.r) return; this.hurt(o, CFG.dogGuns.beehive.dmg * dt, w.s, 'dog', true); }); }
    this.swarms = this.swarms.filter(w => w.t > 0);
  }
  hurt(o, dmg, by, k, quiet) {
    if (o.hp <= 0) return; if (o.dash > 0 && o.k === 'pig') dmg *= CFG.abilities.pig.armor;
    if (this.human && o.s === 0 && by > 0) dmg *= this.level.dmg; // the level decides how hard rivals hit the player
    o.hp -= dmg; if (!quiet) o.hurt = 0.14; o.hitT = this.t; o.by = by; if (o.k === 'crow') for (const c of this.crows) if (hyp(c.x - o.x, c.y - o.y) < 160) c.mad = 4;
    if (by >= 0 && o.s >= 0) { this.squads[by].dealt += dmg; o.foe = by; this.squads[o.s].hitBy = by; this.squads[o.s].hitT = this.t; }
  }
  reap() {
    for (const u of this.crows) if (u.hp <= 0) { if (!u.flew) { this.drop('corn', u.x, u.y); if (this.r() < 0.5) this.drop('corn', u.x + 14, u.y + 8); } this.emit('ko', { u }); }
    this.crows = this.crows.filter(u => u.hp > 0);
    for (const u of this.crates) if (u.hp > 0 && this.dry(u.x, u.y) < -40) u.hp = 0, u.flew = true; else if (u.hp <= 0) { for (let i = 0; i < CFG.crateCorn; i++) this.drop('corn', u.x + (this.r() - 0.5) * 60, u.y + (this.r() - 0.5) * 44); this.emit('smash', { x: u.x, y: u.y, crate: u }); }
    this.crates = this.crates.filter(u => u.hp > 0);
    const out = []; let dead = false;
    for (const u of this.units) if (u.hp <= 0) {
      dead = true; const by = u.drowned ? -1 : u.by; if (by >= 0) this.squads[by].kills++; this.emit('ko', { u, by, drowned: u.drowned });
      if (u.k === 'dog') out.push(u); else if (!this.arena) for (let i = 0; i < CFG.dropCorn; i++) this.drop('corn', u.x + (this.r() - 0.5) * 50, u.y + (this.r() - 0.5) * 40);
    }
    if (dead) this.units = this.units.filter(u => u.hp > 0);
    out.sort((a, b) => this.squads[a.s].dealt - this.squads[b.s].dealt);
    for (const u of out) this.knockOut(this.squads[u.s], u);
    this.drops = this.drops.filter(o => !o.gone); this.guns = this.guns.filter(o => !o.gone); this.chests = this.chests.filter(c => { if (c.pt !== undefined && this.t - c.pt > 0.3) c.prog = 0; return !c.gone && this.dry(c.x, c.y) > -70 || this.arena && !c.gone; });
    for (const o of this.drops) if (!this.arena && this.dry(o.x, o.y) < -60) o.gone = true; for (const o of this.guns) if (this.dry(o.x, o.y) < -60) o.gone = true;
  }
  knockOut(s, u) {
    const left = this.squads.filter(q => q.alive).length; s.alive = false; s.place = left; s.outT = this.t; const by = u.drowned ? -1 : u.by; if (by >= 0) this.squads[by].wins = (this.squads[by].wins || 0) + 1;
    for (const o of this.units) if (o.s === s.i && o.k !== 'dog') { o.hp = 0; this.emit('ko', { u: o }); } this.units = this.units.filter(o => o.hp > 0);
    if (!this.arena) for (let i = 0; i < Math.min(14, 4 + s.corn / 2); i++) this.drop('corn', u.x + (this.r() - 0.5) * 120, u.y + (this.r() - 0.5) * 90);
    if (s.gun !== 'slingshot' && s.ammo > 0) this.guns.push({ id: this.id++, k: s.gun, ammo: s.ammo, x: u.x, y: u.y });
    this.emit('out', { s: s.i, by, place: left, drowned: !!u.drowned });
    const live = this.squads.filter(q => q.alive); if (live.length <= 1) { this.over = true; if (live[0]) live[0].place = 1; this.winner = live[0] || s; this.winner.place = 1; this.emit('over', { s: this.winner.i }); }
  }

  // ---------- finding a way round things (for the computer squads) ----------
  makeGrid() {
    const G = this.G = 60, n = this.gn = Math.ceil(CFG.size / G), b = this.gb = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) * G, y = (j + 0.5) * G; let v = 0; for (const s of this.solids) if (hyp(s.x - x, s.y - y) < s.r + 28) { v = 1; break; } if (!v) for (const h of this.houses) if (Math.abs(h.x - x) < h.w / 2 + 34 && Math.abs(h.y - y) < h.h / 2 + 34) { v = 1; break; } b[j * n + i] = v; }
  }
  clearLine(x0, y0, x1, y1) { const q = hyp(x1 - x0, y1 - y0), n = Math.ceil(q / 30); for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (this.gb[clamp(y / this.G | 0, 0, this.gn - 1) * this.gn + clamp(x / this.G | 0, 0, this.gn - 1)]) return false; } return true; }
  /** Next point to walk to on the way from one place to another. */
  route(x0, y0, x1, y1) {
    if (this.clearLine(x0, y0, x1, y1)) return [{ x: x1, y: y1 }];
    const n = this.gn, G = this.G, ci = v => clamp(v / G | 0, 0, n - 1), start = ci(y0) * n + ci(x0), end = ci(y1) * n + ci(x1), ex = end % n, ey = end / n | 0;
    const cost = new Float32Array(n * n).fill(1e9), from = new Int32Array(n * n).fill(-1), heap = [[0, start]]; cost[start] = 0; let steps = 0, best = start, bh = 1e9;
    const up = v => { let i = heap.push(v) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    while (heap.length && steps++ < 1500) {
      const [, i] = pop(); if (i === end) { best = end; break; } const x = i % n, y = i / n | 0, h = hyp(ex - x, ey - y); if (h < bh) { bh = h; best = i; }
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const j = Y * n + X; if (this.gb[j] && j !== end) continue; const c = cost[i] + (a && b ? 1.414 : 1); if (c < cost[j]) { cost[j] = c; from[j] = i; up([c + hyp(ex - X, ey - Y), j]); } }
    }
    const p = []; for (let i = best; i >= 0 && i !== start; i = from[i]) p.push({ x: (i % n + 0.5) * G, y: ((i / n | 0) + 0.5) * G }); p.reverse(); if (best === end && p.length) p[p.length - 1] = { x: x1, y: y1 }; return p.length ? p : [{ x: x1, y: y1 }];
  }
}

// ---------- the computer squads ----------
const Brain = {
  think(sim, s, dt) {
    const b = s.brain, d = s.dog, r = sim.r, L = sim.level; b.next -= dt; b.mood -= dt;
    if (s.picks.length && s.picks[0].t < CFG.pickTime - 0.5 - b.eye * 0.4) s.act.pick = this.choose(sim, s);
    if (b.next <= 0) { b.next = L.think[0] + r() * (L.think[1] - L.think[0]); this.decide(sim, s); }
    // Walk the route.
    const g = b.goal; s.mx = s.my = 0;
    if (g) {
      if (g.foe) { const o = g.foe, q = hyp(o.x - d.x, o.y - d.y) || 1; let k = 0; if (q > b.keep + 30) k = 1; else if (q < b.keep - 50) k = -0.7; const side = Math.sin(sim.t * 0.9 + s.i * 2) * 0.55; if (k > 0 && !sim.clearLine(d.x, d.y, o.x, o.y)) this.walk(sim, s, o.x, o.y); else { s.mx = (o.x - d.x) / q * k - (o.y - d.y) / q * side; s.my = (o.y - d.y) / q * k + (o.x - d.x) / q * side; if (!k && Math.abs(side) < 0.35) s.mx = s.my = 0; } }
      else if (hyp(g.x - d.x, g.y - d.y) > (g.stop || 16)) this.walk(sim, s, g.x, g.y);
    }
    // Shaken loose when stuck.
    b.stuck += dt; if (b.stuck > 1) { if (hyp(d.x - b.lx, d.y - b.ly) < 20 && hyp(s.mx, s.my) > 0.3 && !(g && g.foe)) { b.jog = 0.5; b.ja = r() * TAU; b.path = null; b.goal = null; b.next = 0.5; } b.stuck = 0; b.lx = d.x; b.ly = d.y; }
    if (b.jog > 0) { b.jog -= dt; s.mx = Math.cos(b.ja); s.my = Math.sin(b.ja); }
    s.fire = !!(s.foe && s.foe.s >= 0 && s.foeD < CFG.dogGuns[s.gun].range && (s.gun === 'slingshot' || s.foeD > (s.gun === 'dynamite' ? 90 : 0))) || !!(s.foe && s.foe.s < 0 && s.gun === 'slingshot' && s.foeD < 240 && s.foe.k === 'crow');
  },
  walk(sim, s, x, y) {
    const b = s.brain, d = s.dog; if (!b.path || !b.path.length || hyp(b.tx - x, b.ty - y) > 90 || sim.t > b.pt) { b.path = sim.route(d.x, d.y, x, y); b.tx = x; b.ty = y; b.pt = sim.t + 1.6; }
    while (b.path.length > 1 && (hyp(b.path[0].x - d.x, b.path[0].y - d.y) < 36 || sim.clearLine(d.x, d.y, b.path[1].x, b.path[1].y))) b.path.shift();
    const p = b.path[0], q = hyp(p.x - d.x, p.y - d.y) || 1; s.mx = (p.x - d.x) / q; s.my = (p.y - d.y) / q;
  },
  decide(sim, s) {
    const b = s.brain, d = s.dog, r = sim.r, L = sim.level, me = sim.comp(s), S = sim.shore, dryNow = sim.dry(d.x, d.y), soon = S.next && S.next.from - sim.t < 9, dryNext = sim.dry(d.x, d.y, sim.safe);
    b.goal = null;
    // 1. Keep out of the water.
    if (dryNow < 130 || (S.rising || soon) && dryNext < 60) { const T = sim.safe, a = Math.atan2(d.y - T.y, d.x - T.x) + (r() - 0.5) * 0.5, q = T.R * 0.55; b.goal = { x: T.x + Math.cos(a) * q, y: T.y + Math.sin(a) * q, run: 1 }; if (dryNow < 40) { s.act.sprint = true; } }
    // 2. Size up whoever is close.
    let foe = null, fd = 1e9; for (const o of sim.squads) if (o !== s && o.alive) { const q = hyp(o.dog.x - d.x, o.dog.y - d.y); if (q < 640 && q < fd && sim.sees(s, o.dog)) { fd = q; foe = o; } }
    if (foe) {
      const odds = sim.odds(me, sim.comp(foe)) * (1 + (r() - 0.5) * 2 * L.misjudge), hit = sim.t - (s.hitT || -9) < 2, tight = S.R < 520, shy = sim.human && !foe.ai ? 1 + 2 * clamp(1 - sim.t / (L.grace || 1), 0, 1) : 1, brave = tight ? 0.75 : shy * b.nerve * (sim.t < 75 ? 2.4 - sim.t * 0.018 : 1); // everyone is careful early on
      const busy = foe.hitT && sim.t - foe.hitT < 2 && foe.hitBy !== s.i; // already in a fight with someone else
      if (me.n && (odds > (busy ? brave * 0.8 : brave) || hit && !(shy > 2.2) && odds > (sim.t < 60 ? 1.1 : 0.85)) && !(b.goal && dryNow < 40)) {
        const w = me.n || 1; b.keep = clamp((me.pig * 115 + me.squirrel * 190 + me.fox * 215 + me.chicken * 270) / Math.max(0.5, me.pig + me.squirrel + me.fox + me.chicken), 110, 270); b.goal = { foe: this.front(sim, d, foe) }; if (b.mood <= 0 && r() < 0.15) { b.mood = 9; sim.emit('mood', { s: s.i, m: odds > 1.6 ? 'laugh' : 'angry' }); }
        this.powers(sim, s, fd, odds); return;
      }
      if (odds < 0.95 && (fd < 520 || hit)) { // run for it, away from them and towards dry land
        if (b.mood <= 0 && r() < 0.3) { b.mood = 9; sim.emit('mood', { s: s.i, m: 'yikes' }); }
        let bx = 0, by = 0, bv = -1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = d.x + Math.cos(a) * 420, y = d.y + Math.sin(a) * 420; let v = Math.min(200, sim.dry(x, y, S.rising || soon ? sim.safe : S)) * 2; for (const o of sim.squads) if (o !== s && o.alive) v += Math.min(700, hyp(o.dog.x - x, o.dog.y - y)) * (o === foe ? 1 : 0.35); if (!sim.clearLine(d.x, d.y, x, y)) v -= 160; if (v > bv) { bv = v; bx = x; by = y; } }
        b.goal = { x: bx, y: by }; if (fd < 330 && r() < L.ability) s.act.sprint = true; if (hit) this.powers(sim, s, fd, odds); return;
      }
    }
    if (s.herd.some(u => u.hp < u.max * 0.55) && r() < L.ability) s.act.squirrel = true;
    if (b.goal) return;
    // 3. Shop: chests when they can pay, corn when they cannot.
    let best = null, bv = 0; const see = (x, y, worth, stop) => { if (sim.dry(x, y) < 70 || (S.rising || soon) && sim.dry(x, y, sim.safe) < 20) return; const q = hyp(x - d.x, y - d.y); if (q > 1500) return; let v = worth / (q + 120); if (foe && hyp(foe.dog.x - x, foe.dog.y - y) < 330) v *= 0.35; if (b.last && hyp(b.last.x - x, b.last.y - y) < 30) v *= 1.35; if (v > bv) { bv = v; best = { x, y, stop }; } };
    if (s.corn >= sim.price(s) && s.n < CFG.cap && !s.picks.length) for (const c of sim.chests) see(c.x, c.y, c.gold ? 14 : 8, 40);
    for (const o of sim.drops) if (o.k === 'corn') see(o.x, o.y, 1.2, 12); for (const c of sim.crates) see(c.x, c.y, 2.6, 150); for (const c of sim.crows) if (s.n > 2) see(c.x, c.y, 1.6, 170); if (s.gun === 'slingshot') for (const g of sim.guns) see(g.x, g.y, 4, 12);
    if (best) b.goal = b.last = best;
    // 4. Nothing to shop for: go and look for trouble in the middle of what is left.
    else { const T = sim.safe, a = r() * TAU; if (!b.roam || hyp(b.roam.x - d.x, b.roam.y - d.y) < 80 || r() < 0.08) b.roam = { x: T.x + Math.cos(a) * T.R * 0.5 * r(), y: T.y + Math.sin(a) * T.R * 0.5 * r() }; b.goal = { x: b.roam.x, y: b.roam.y, stop: 40 }; }
  },
  front(sim, d, foe) { let best = foe.dog, bd = 1e9; for (const u of foe.herd) if (u.hp > 0) { const q = hyp(u.x - d.x, u.y - d.y); if (q < bd) { bd = q; best = u; } } return best; },
  powers(sim, s, fd, odds) {
    const L = sim.level, r = sim.r, go = k => { if (s.cds[k] <= 0 && r() < L.ability) s.act[k] = true; }, q = s.foeD;
    if (q < 330) { go('fox'); } if (q < 290) go('pig'); if (q < 420 && (odds < 1.1 || r() < 0.3)) go('chicken'); let low = 0; for (const u of s.herd) if (u.hp < u.max * 0.6) low++; if (low > s.n * 0.3) go('squirrel');
  },
  choose(sim, s) {
    const p = s.picks[0].cards, me = sim.comp(s); let foe = null, fd = 1100; for (const o of sim.squads) if (o !== s && o.alive) { const q = hyp(o.dog.x - s.dog.x, o.dog.y - s.dog.y); if (q < fd) { fd = q; foe = o; } } const them = foe ? sim.comp(foe) : null; let b = 0, bv = -1;
    p.forEach((c, i) => { let v = c.n * Math.sqrt(dps(c.k) * K[c.k].hp) * (0.7 + sim.r() * 0.6); if (them) for (const k of KINDS) v *= 1 + (edge(c.k, k) - 1) * 0.5 * them[k] / Math.max(1, them.n); if (c.k === s.brain.like) v *= 1.25; if (me[c.k] > me.n * 0.5) v *= 0.75; if (v > bv) { bv = v; b = i; } }); return b;
  },
};

const api = { Sim, Brain, KINDS, edge, dps, rng, SOLID, HOUSES };
Object.assign(root, api); if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
