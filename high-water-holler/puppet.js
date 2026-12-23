// The animals as the game shows them: a body from a ready-made sheet, with live arms and a gun on top.
// Every picture was drawn ahead of time (toon/bake.cjs writes animals.js), so nothing here draws ink.
// Bodies come once per animal. A white copy of the hat band and scarf goes over them, tinted per squad.
(function (root) {
const { W, H, OX, OY, COLS, BENDS, AW, AH, GW, GH, GX, GY, PW, PH, PX, PY, PS } = ANIMALS.sizes, S0 = ANIMALS.sizes.S, sets = ANIMALS.kinds, guns = ANIMALS.guns;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, hyp = Math.hypot; let S = S0;
const pics = {}, jobs = [], need = (key, src) => jobs.push(new Promise((ok, no) => { const i = new Image(); i.onload = () => { pics[key] = i; ok(); }; i.onerror = () => no(new Error('picture ' + key)); i.src = src; }));
for (const k in sets) for (const p of ['body', 'band', 'arm', 'big', 'bigBand']) need(p + '-' + k, sets[k][p]); for (const n in guns) need('gun-' + n, guns[n].img);
const ready = Promise.all(jobs);
function add(scene, key, w, h, cols) {
  if (scene.textures.exists(key)) return; w = Math.ceil(w * S0); h = Math.ceil(h * S0); const im = pics[key], q = S / S0, rows = Math.round(im.height / h), W2 = Math.ceil(w * q), H2 = Math.ceil(h * q), c = document.createElement('canvas'); c.width = W2 * cols; c.height = H2 * rows; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  if (q === 1) g.drawImage(im, 0, 0); else for (let i = 0; i < cols * rows; i++) { const x = i % cols, y = i / cols | 0; g.drawImage(im, x * w, y * h, w, h, x * W2, y * H2, W2, H2); }
  const t = scene.textures.addCanvas(key, c); for (let i = 0; i < cols * rows; i++) t.add(i, 0, i % cols * W2, (i / cols | 0) * H2, W2, H2);
}
/** Hands Phaser the pictures. res is pixels per unit, 1.3 at most; lower it for small screens. */
function load(scene, res) {
  S = Math.min(S0, res || S0); for (const k in sets) { add(scene, 'body-' + k, W, H, COLS); add(scene, 'band-' + k, W, H, COLS); add(scene, 'arm-' + k, AW, AH, BENDS); } for (const n in guns) add(scene, 'gun-' + n, GW, GH, 5);
}
const scratch = document.createElement('canvas');
/** An animal at rest with its own gun, feet at x, y, onto any canvas. */
function portrait(g, k, col, x, y, s) {
  const a = pics['big-' + k], b = pics['bigBand-' + k], q = s / PS, put = im => g.drawImage(im, x - PX * s, y - PY * s, a.width * q, a.height * q); g.imageSmoothingQuality = 'high'; scratch.width = a.width; scratch.height = a.height; const t = scratch.getContext('2d'); t.drawImage(b, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = col; t.fillRect(0, 0, a.width, a.height); put(a); put(scratch);
}
/** A gun on its own, grip at x, y. */
function gunArt(g, n, x, y, s) { const w = Math.ceil(GW * S0), h = Math.ceil(GH * S0), q = s / S0; g.imageSmoothingQuality = 'high'; g.drawImage(pics['gun-' + n], w * 4, 0, w, h, x - GX * s, y - GY * s, w * q, h * q); }

/** One animal on screen. The game sets where it is; act() starts something, pose() decides how it looks this instant. */
class Puppet {
  constructor(scene, k, gun, color) {
    const im = (key, f, x, y) => scene.add.image(0, 0, key, f).setOrigin(x, y), s = this.set = sets[k]; this.k = k; this.gunName = gun; this.up = 0; this.ang = .4; this.gx = 30; this.gy = -36; this.kick = 0; this.act = null; this.tick = -1; this.next = 0;
    this.far = im('arm-' + k, 0, 14 / AW, 14 / AH); this.body = im('body-' + k, 0, OX / W, OY / H); this.band = im('band-' + k, 0, OX / W, OY / H).setTint(color); this.near = im('arm-' + k, BENDS, 14 / AW, 14 / AH); this.gun = im('gun-' + gun, 0, GX / GW, GY / GH); this.all = [this.far, this.body, this.band, this.near, this.gun]; void s;
  }
  setVisible(v) { if (this.vis !== v) { this.vis = v; for (const i of this.all) i.setVisible(v); } return this; }
  setGun(n) { if (n !== this.gunName) { this.gunName = n; this.gun.setTexture('gun-' + n, 0); } }
  start(name, now, dur, loops = 1) { this.act = { name, t: now, dur, loops }; }
  destroy() { for (const i of this.all) i.destroy(); }
  /** m: now, run, walk (steps), aim or null, reload 0..1, trick, air, lean, seed */
  choose(m) {
    const A = this.set.at; let a = this.act; if (a && m.now - a.t > a.dur) a = this.act = null; if (m.trick) return A.trick[Math.floor(m.now * 12 + m.seed) % A.trick.length];
    if (a) { const L = A[a.name], u = (m.now - a.t) / a.dur; if (!(a.name === 'kick' && m.run) && !(a.name === 'cheer' && m.run)) return L[Math.min(L.length - 1, Math.floor(u * a.loops * L.length) % L.length)]; }
    if (m.run) return A.walk[(m.walk % 8 + 8) % 8]; if (m.sad) return A.sad[0]; if (m.aim != null) return A.aim[0]; const q = (m.now * .9 + m.seed * .37) % 4; return A.idle[q < 2.4 ? 0 : q < 2.8 ? 1 : q < 3.6 ? 2 : 3];
  }
  /** x, y feet; k size; face 1 or -1; sx, sy squash; rot lean; d depth. */
  place(x, y, k, face, sx, sy, rot, d, m) {
    const tw = Math.floor(m.now * 24 + m.seed), f = this.pose = this.choose(m), G = guns[this.gunName], q = k / S, B = this.set;
    if (this.frame !== f.i) { this.frame = f.i; this.body.setFrame(f.i, false, false); this.band.setFrame(f.i, false, false); }
    const free = this.act && (this.act.name === 'cheer' || this.act.name === 'hurt') || m.trick, aiming = m.aim != null && !free;
    if (tw !== this.tick) { // the gun swings on twos, a little late and a little too far
      this.tick = tw; const cx = (f.S[0][0] + f.S[1][0]) / 2, cy = (f.S[0][1] + f.S[1][1]) / 2 + 4; let a = f.gun[2], gx = f.gun[0], gy = f.gun[1]; if (aiming) { a = face > 0 ? m.aim : Math.PI - m.aim; gx = cx + Math.cos(a) * G.len * .92; gy = cy + Math.sin(a) * G.len * .8; }
      this.va = (this.va || 0) * .45 + Math.atan2(Math.sin(a - this.ang), Math.cos(a - this.ang)) * .42; this.ang += clamp(this.va, -1.2, 1.2); this.gx += (gx - this.gx) * .6; this.gy += (gy - this.gy) * .6;
    }
    const kick = this.kick, up = Math.cos(this.ang) < 0 ? -1 : 1, ang = this.ang - kick * .4 * up, gx = this.gx - Math.cos(this.ang) * kick * 11, gy = this.gy - Math.sin(this.ang) * kick * 11, c = Math.cos(rot), n = Math.sin(rot);
    const X = (a, b) => x + (a * sx * c - b * sy * n) * k * face, Y = (a, b) => y + (a * sx * n + b * sy * c) * k;
    this.body.setPosition(x, y).setScale(q * sx * face, q * sy).setRotation(rot * face).setDepth(d); this.band.setPosition(x, y).setScale(q * sx * face, q * sy).setRotation(rot * face).setDepth(d + .01);
    // hands: one on the front of the gun, the other on the back of it unless it has something better to do
    let hx, hy, grip = false; if (!free && G.back && (aiming || f.grip)) { const [bx, by] = G.back[m.reload > .45 && aiming ? 2 : 1]; hx = gx + bx * Math.cos(ang) - by * up * Math.sin(ang); hy = gy + bx * Math.sin(ang) + by * up * Math.cos(ang); grip = true; } else { hx = f.hand[0]; hy = f.hand[1]; }
    this.reach(this.near, f.S[0], hx, hy, grip ? 1 : 2, k, face, X, Y, B, d + .02); this.reach(this.far, f.S[1], gx, gy, 0, k, face, X, Y, B, d - .02);
    const gf = G.pull ? (grip ? (m.reload > .45 ? 1 : m.reload > .2 ? 0 : 2) : 3) : grip ? 0 : 3; const fr = G.thrown ? (m.reload < .35 ? 3 : 0) : gf; if (this.gf !== fr) { this.gf = fr; this.gun.setFrame(fr, false, false); }
    this.gun.setPosition(X(gx, gy), Y(gx, gy)).setScale(q * face, q * up).setRotation((ang + rot) * face).setDepth(free ? d - .01 : d + .03);
  }
  reach(im, s, hx, hy, row, k, face, X, Y, B, d) {
    const dx = hx - s[0], dy = hy - s[1], D = hyp(dx, dy), i = clamp(Math.round((D / B.al - .22) / .84 * (BENDS - 1)), 0, BENDS - 1), real = B.al * (.22 + i / (BENDS - 1) * .84), x0 = X(s[0], s[1]), y0 = Y(s[0], s[1]), a = Math.atan2(Y(hx, hy) - y0, (X(hx, hy) - x0) * face), f = row * BENDS + i, q = k / S;
    if (im.fr !== f) { im.fr = f; im.setFrame(f, false, false); } const st = clamp(D / real, .8, 1.35); im.setPosition(x0, y0).setScale(q * st * face, q * (Math.cos(a) < -.15 ? -1 : 1)).setRotation(a * face).setDepth(d);
  }
}
root.Puppet = Puppet; Object.assign(Puppet, { load, ready, portrait, gunArt, sets, guns, origin: [OX / W, OY / H] });
})(window);
