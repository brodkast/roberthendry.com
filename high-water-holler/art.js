// Every picture in the game is drawn here in code: ink lines over flat colour with one soft shadow, like a painted cel.
// Characters stand with their feet at 0,0 and are about 100 units tall, facing right.
(function (root) {
const INK = '#1e1512', TAU = Math.PI * 2;
let G; // the canvas being drawn on
const P2 = f => { const p = new Path2D(); f(p); return p; };
/** Smooth closed shape through a list of points. */
function blob(pts, open) {
  const n = pts.length / 2, X = i => pts[((i + n) % n) * 2], Y = i => pts[((i + n) % n) * 2 + 1], p = new Path2D(); p.moveTo(X(0), Y(0));
  for (let i = 0; i < (open ? n - 1 : n); i++) { const a = open && i === 0 ? 0 : i - 1, d = open && i === n - 2 ? n - 1 : i + 2; p.bezierCurveTo(X(i) + (X(i + 1) - X(a)) / 6, Y(i) + (Y(i + 1) - Y(a)) / 6, X(i + 1) - (X(d) - X(i)) / 6, Y(i + 1) - (Y(d) - Y(i)) / 6, X(i + 1), Y(i + 1)); }
  if (!open) p.closePath(); return p;
}
const oval = (x, y, rx, ry, rot = 0) => P2(p => p.ellipse(x, y, rx, ry || rx, rot, 0, TAU));
/** Round shape with a shaggy edge. */
function fluff(cx, cy, rx, ry, n, amp = 0.14, rot = 0) {
  const p = new Path2D(); for (let i = 0; i <= n; i++) { const a = rot + i / n * TAU, b = rot + (i - 0.5) / n * TAU, k = 1 + amp * 2; const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; i ? p.quadraticCurveTo(cx + Math.cos(b) * rx * k, cy + Math.sin(b) * ry * k, x, y) : p.moveTo(x, y); } p.closePath(); return p;
}
/** Fill, one crescent of shade on the lower left, ink outline. */
function cel(path, col, lw = 3.4, sh = [7, -7], dark = 'rgba(70,30,50,.26)') {
  if (col) { G.fillStyle = col; G.fill(path); if (sh) { G.save(); G.clip(path); const q = new Path2D(); q.rect(-400, -500, 900, 900); q.addPath(path, new DOMMatrix([1, 0, 0, 1, sh[0], sh[1]])); G.fillStyle = dark; G.fill(q, 'evenodd'); G.restore(); } }
  if (lw) { G.lineWidth = lw; G.strokeStyle = INK; G.lineJoin = G.lineCap = 'round'; G.stroke(path); }
}
const line = (pts, lw = 2.6, col = INK) => { G.lineWidth = lw; G.strokeStyle = col; G.lineCap = G.lineJoin = 'round'; G.stroke(blob(pts, true)); };
/** A bendy tube: ink, then colour inside it. */
function hose(pts, w, col) { const p = blob(pts, true); G.lineCap = 'round'; G.lineJoin = 'round'; G.strokeStyle = INK; G.lineWidth = w + 5; G.stroke(p); if (col) { G.strokeStyle = col; G.lineWidth = w; G.stroke(p); } }
/** Old cartoon eye: tall white, black pupil with a slice out of it. */
function eye(x, y, rx, ry, look = 0.25, lid = 0, rot = 0) {
  G.save(); G.translate(x, y); G.rotate(rot); const e = oval(0, 0, rx, ry); cel(e, '#fffdf2', 2.6, null); G.clip(e);
  const px = rx * look, py = ry * 0.18; G.fillStyle = INK; G.beginPath(); G.moveTo(px, py); G.arc(px, py, Math.min(rx * 0.82, ry * 0.62), -0.25 * Math.PI + 0.35, -0.25 * Math.PI - 0.35 + TAU); G.closePath(); G.fill();
  if (lid) { G.fillStyle = lid.c; G.fillRect(-rx * 2, -ry * 1.2, rx * 4, ry * lid.h * 2); G.lineWidth = 2.6; G.strokeStyle = INK; G.beginPath(); G.moveTo(-rx * 2, -ry * 1.2 + ry * lid.h * 2 + (lid.t || 0)); G.lineTo(rx * 2, -ry * 1.2 + ry * lid.h * 2 - (lid.t || 0)); G.stroke(); } G.restore();
}
function boot(x, y, col, tip = 0) { G.save(); G.translate(x, y); G.rotate(tip); cel(blob([-8, -9, 2, -10, 12, -9, 19, -4, 17, 1, 4, 2, -8, 1]), col, 3, [3, -4]); G.restore(); }
function scarf(x, y, w, col, rot = 0) { G.save(); G.translate(x, y); G.rotate(rot); cel(blob([-w, -4, 0, 3, w, -4, w * 0.9, 5, w * 0.35, 9, w * 0.2, 22, -w * 0.25, 10, -w * 0.9, 6]), col, 3, [3, -3]); G.fillStyle = 'rgba(255,250,230,.8)'; for (const [a, b] of [[-w * .55, 1], [-w * .1, 7], [w * .3, 5], [w * .68, 0], [w * .08, 14]]) { G.beginPath(); G.arc(a, b, 1.9, 0, TAU); G.fill(); } G.restore(); }

/** f: walk frame 0..7, or 8/9 for standing. Returns leg offsets and body bob. */
function gait(f) { if (f > 7) return { b: f === 9 ? 2.2 : 0, L: [-1, 0, 0], R: [1, 0, 0], sq: f === 9 ? 1.03 : 1, run: 0 }; const p = f / 8 * TAU, l = q => [Math.sin(q) * 15, Math.max(0, Math.cos(q)) * 11, Math.cos(q) > 0 ? Math.sin(q) * 0.5 - 0.15 : 0]; return { b: -Math.abs(Math.sin(p * 1 + 0.6)) * 6, L: l(p), R: l(p + Math.PI), sq: 1 + 0.045 * Math.cos(2 * p), run: 1 }; }
function legs(g, hipY, w, col, shoe, sp = 9, x0 = 0) { for (const [s, l] of [[-1, g.L], [1, g.R]]) { const hx = x0 + s * sp, fx = x0 + s * sp + l[0], fy = -4 - l[1]; hose([hx, hipY + g.b, (hx + fx) / 2 + 6 - l[0] * .2, (hipY + fy) / 2, fx, fy], w, col); shoe(fx, fy + 3, l[2]); } }
const body = (g, f) => { G.save(); G.translate(0, g.b); G.scale(2 - g.sq, g.sq); f(); G.restore(); };

const CAST = {
  chicken(t, f) {
    const g = gait(f), foot = (x, y, r) => { G.save(); G.translate(x, y); G.rotate(r); hose([-7, 0, 0, -3, 0, -3], 2.4, '#eda32c'); hose([0, -3, 11, 0], 2.4, '#eda32c'); hose([0, -3, 4, 2], 2.4, '#eda32c'); G.restore(); };
    legs(g, -26, 2.6, '#eda32c', foot, 7, -2);
    body(g, () => {
      for (const [x, y, r] of [[-36, -62, -0.9], [-40, -50, -1.3], [-37, -38, -1.7]]) { G.save(); G.translate(-20, -44); G.rotate(r + 0.2); cel(blob([-6, 0, -9, -20, 0, -33, 9, -20, 6, 0]), '#f3e6c8', 3, [4, -3]); G.restore(); }
      cel(blob([-27, -48, -14, -62, 0, -72, 14, -74, 24, -58, 25, -38, 12, -20, -10, -20, -26, -32]), '#fbf3dd');
      cel(blob([-4, -72, -4, -92, 8, -101, 22, -96, 25, -80, 20, -62, 0, -60]), '#fbf3dd', 3.4, [5, -4]);
      line([-12, -44, -4, -34, 8, -34], 2.4); 
      cel(blob([19, -86, 40, -82, 30, -75, 20, -76]), '#f0a830', 3, [2, -3]); cel(blob([20, -77, 33, -75, 25, -70, 19, -71]), '#d8852a', 2.6, null);
      cel(blob([19, -70, 25, -66, 23, -56, 17, -60]), '#d2402f', 2.6, [2, -2]);
      eye(12, -87, 5.6, 8.6, 0.3); eye(21, -88, 4.4, 8, 0.2);
      scarf(9, -63, 16, t);
      // an upturned cook pot for a helmet
      cel(blob([-7, -96, -4, -112, 8, -118, 21, -114, 27, -99]), '#8a9094', 3.2, [5, -5]); hose([-9, -96, 10, -99, 30, -100], 3.4, '#aab0b2'); hose([-7, -104, -18, -108, -24, -103], 2.6, '#5d6266'); line([4, -110, 10, -112], 2.4, '#dfe6e6');
    });
  },
  fox(t, f) {
    const g = gait(f);
    G.save(); G.translate(0, g.b * 0.5); const w = Math.sin(f / 8 * TAU) * 6 * g.run; cel(blob([-10, -36, -30, -26, -56, -34 + w, -66, -58 + w, -52, -74 + w, -44, -56 + w, -32, -50, -14, -46]), '#cf6527', 3.4, [6, -6]); cel(blob([-66, -58 + w, -52, -74 + w, -47, -61 + w, -53, -55 + w, -58, -48 + w]), '#fbf0da', 3, [3, -3]); G.restore();
    legs(g, -28, 5, '#3a231c', (x, y, r) => boot(x, y, '#7a4a2a', r), 7);
    body(g, () => {
      cel(blob([-17, -40, -14, -62, 0, -70, 14, -62, 18, -42, 12, -24, -10, -24]), '#cf6527'); cel(blob([2, -62, 13, -58, 15, -40, 8, -27, 0, -34]), '#fbf0da', 0, null);
      // patched waistcoat
      cel(blob([-18, -58, -6, -64, -1, -50, -2, -30, -17, -30, -19, -44]), '#40606e', 3, [3, -3]); cel(P2(p => p.rect(-14, -46, 8, 8)), '#c9a24b', 2, null);
      cel(blob([-22, -90, -20, -122, -6, -104]), '#cf6527', 3.4, [3, -3]); cel(blob([-18, -96, -17, -112, -10, -102]), '#3a231c', 0, null); cel(blob([6, -104, 20, -122, 22, -92]), '#cf6527', 3.4, [3, -3]);
      cel(blob([-24, -84, -18, -102, 0, -108, 18, -102, 27, -88, 48, -78, 50, -72, 36, -67, 14, -64, -8, -66, -22, -74]), '#cf6527'); G.save(); G.clip(blob([-24, -84, -18, -102, 0, -108, 18, -102, 27, -88, 48, -78, 50, -72, 36, -67, 14, -64, -8, -66, -22, -74])); cel(blob([-26, -78, -6, -80, 12, -78, 28, -84, 60, -84, 60, -50, -30, -50]), '#fbf0da', 0, null); G.restore();
      line([-24, -84, -22, -74, -8, -66, 14, -64, 36, -67, 50, -72, 48, -78, 27, -88], 3.4); cel(oval(48, -78, 6, 5), INK, 0, null); line([16, -69, 30, -68, 38, -72], 2.6);
      eye(6, -88, 6, 9.5, 0.3, { c: '#cf6527', h: .3, t: -2 }); eye(19, -89, 5, 9, 0.25, { c: '#cf6527', h: .3, t: 2 });
      scarf(4, -64, 17, t);
      // a dented derby
      G.save(); G.translate(-4, -104); G.rotate(-0.16); cel(blob([-15, -2, -14, -14, -6, -22, 6, -22, 14, -14, 16, -2]), '#4c3a34', 3.2, [4, -4]); cel(P2(p => p.rect(-15, -9, 31, 6)), t, 2.4, null); cel(blob([-24, -4, -14, 0, 0, 1, 14, 0, 25, -4, 22, 3, 8, 6, -8, 6, -22, 3]), '#4c3a34', 3.2, [2, -3]); G.restore();
    });
  },
  pig(t, f) {
    const g = gait(f);
    line([-38, -46, -48, -52, -44, -60, -38, -54, -46, -46, -54, -50], 5.5); line([-38, -46, -48, -52, -44, -60, -38, -54, -46, -46, -54, -50], 2.4, '#efa7a0');
    legs(g, -24, 9, '#38628a', (x, y, r) => boot(x, y, '#2b211e', r), 13);
    body(g, () => {
      const b = blob([-38, -44, -32, -68, -8, -78, 18, -74, 34, -56, 34, -34, 20, -18, -14, -17, -33, -26]); cel(b, '#efa7a0', 3.6, [8, -8]);
      G.save(); G.clip(b); cel(blob([-44, -46, -20, -40, 4, -52, 26, -52, 40, -44, 44, -4, -44, -4]), '#3f6d99', 3, [6, -6]); hose([-26, -72, -18, -56, -12, -44], 5, '#3f6d99'); hose([20, -76, 20, -62, 18, -48], 5, '#3f6d99'); G.restore(); G.lineWidth = 3.6; G.strokeStyle = INK; G.stroke(b);
      for (const x of [-12, 18]) cel(oval(x, -45, 3.4), '#e2b54a', 2, null); cel(P2(p => p.rect(0, -40, 15, 13)), '#5b88b3', 2.4, null);
      cel(blob([-18, -94, -30, -112, -12, -112, -6, -100]), '#e6948f', 3.2, [3, -3]); cel(blob([20, -100, 30, -116, 36, -100, 30, -92]), '#e6948f', 3.2, [3, -3]);
      cel(blob([-24, -84, -16, -104, 6, -110, 28, -102, 34, -84, 26, -66, 4, -60, -16, -68]), '#efa7a0', 3.6, [7, -6]);
      cel(blob([18, -84, 40, -88, 48, -78, 42, -67, 22, -67, 15, -75]), '#e88f8b', 3.2, [4, -4]); G.fillStyle = INK; for (const x of [32, 41]) { G.beginPath(); G.ellipse(x, -78, 2.4, 4, 0, 0, TAU); G.fill(); }
      line([4, -68, 14, -62, 28, -64], 2.8); eye(4, -88, 5.6, 9, 0.3); eye(18, -92, 5, 8.4, 0.25); G.fillStyle = 'rgba(214,80,80,.35)'; G.beginPath(); G.ellipse(-8, -74, 7, 5, 0, 0, TAU); G.fill();
      hose([16, -63, 30, -56, 38, -57], 1.6, '#e8c765'); scarf(2, -62, 24, t);
      // torn straw hat
      G.save(); G.translate(2, -105); G.rotate(0.1); cel(blob([-16, -2, -13, -19, 0, -23, 14, -18, 17, -2]), '#e8c765', 3.2, [4, -4]); cel(P2(p => p.rect(-16, -9, 33, 6)), t, 2.4, null); cel(blob([-34, 2, -18, -4, 0, -3, 18, -4, 34, -1, 30, 5, 22, 3, 17, 8, 10, 4, -10, 6, -28, 7]), '#e8c765', 3.2, [3, -3]); line([-8, -16, -2, -18], 2, '#a87f2f'); line([4, -14, 9, -15], 2, '#a87f2f'); G.restore();
    });
  },
  squirrel(t, f) {
    const g = gait(f), w = Math.sin(f / 8 * TAU) * 4 * g.run;
    const tail = blob([-8, -18, -34, -16, -52, -38, -50 + w, -76, -30 + w, -98, -8 + w, -92, -6 + w, -76, -20 + w, -74, -26, -58, -18, -40, -6, -36]); cel(tail, '#9a6a44', 3.4, [7, -7]); line([-38, -36, -40 + w, -62, -28 + w, -84], 2.4, 'rgba(60,30,20,.55)'); line([-30, -28, -33 + w * .5, -48], 2.4, 'rgba(60,30,20,.55)');
    legs(g, -24, 5, '#b9432f', (x, y, r) => boot(x, y, '#d9a441', r), 7);
    body(g, () => {
      const b = blob([-14, -34, -12, -54, 0, -61, 13, -55, 16, -36, 9, -20, -9, -20]); cel(b, '#c14a34', 3.4, [5, -5]); for (const y of [-49, -40, -31]) cel(oval(6, y, 2.2), '#fbf0da', 1.8, null); line([-10, -26, 0, -23, 12, -26], 2);
      cel(blob([-18, -88, -20, -106, -8, -98]), '#a87450', 3.2, [2, -2]); cel(blob([8, -98, 18, -108, 20, -90]), '#a87450', 3.2, [2, -2]);
      const h = blob([-21, -76, -16, -94, 2, -101, 19, -94, 28, -80, 27, -68, 12, -59, -10, -60, -20, -67]); cel(h, '#a87450', 3.4, [6, -5]); G.save(); G.clip(h); cel(blob([2, -72, 16, -78, 34, -76, 32, -56, 2, -56]), '#f3dfbd', 0, null); G.restore(); G.strokeStyle = INK; G.lineWidth = 3.4; G.stroke(h);
      cel(oval(28, -77, 4.4, 3.6), INK, 0, null); cel(P2(p => p.rect(17, -65, 10, 10)), '#fffdf2', 2.2, null); line([22, -65, 22, -56], 1.6); line([8, -67, 18, -65, 27, -69], 2.6);
      eye(3, -80, 6.4, 9.5, 0.3); eye(16, -82, 5.4, 9, 0.25); scarf(1, -57, 15, t);
      // hat two sizes too big
      G.save(); G.translate(0, -94); G.rotate(-0.1); cel(blob([-15, -2, -17, -22, -6, -29, 0, -24, 7, -29, 17, -22, 16, -2]), '#6b4a34', 3.2, [5, -5]); cel(P2(p => p.rect(-16, -9, 32, 6)), t, 2.4, null); cel(blob([-34, -8, -20, 1, 0, 3, 20, 1, 34, -8, 26, 6, 0, 10, -26, 6]), '#6b4a34', 3.2, [3, -3]); G.restore();
    });
  },
  dog(t, f) {
    const g = gait(f), w = Math.sin(f / 4 * TAU) * 5;
    cel(fluff(-31, -46 + g.b + w * 0.4, 10, 9, 7, .16), '#8d97a0', 3.2, [3, -3]);
    legs(g, -28, 10, '#e9e2d3', (x, y, r) => boot(x, y, '#5a3623', r), 11);
    body(g, () => {
      cel(fluff(-4, -46, 26, 27, 11, .1), '#8d97a0', 3.5, [7, -7]); G.save(); G.clip(fluff(-4, -46, 26, 27, 11, .1)); cel(fluff(14, -46, 17, 26, 9, .12), '#f4eee0', 0, null); G.restore();
      cel(blob([-30, -92, -38, -78, -36, -62, -26, -60, -20, -76]), '#7d8790', 3.2, [4, -4]);
      cel(fluff(2, -86, 30, 25, 13, .09, .2), '#f4eee0', 3.5, [7, -6]);
      cel(fluff(20, -74, 21, 13, 9, .1), '#fffaf0', 3.2, [4, -4]);
      cel(blob([14, -66, 24, -64, 32, -66, 29, -52, 21, -50, 16, -56]), '#d9596a', 2.8, [2, -2]); line([23, -64, 23, -56], 1.8); line([6, -66, 18, -63, 34, -67], 2.8);
      cel(blob([30, -88, 42, -88, 45, -80, 37, -74, 29, -80]), '#241a18', 2, null); line([35, -85, 40, -85], 2.4, '#8b7d79');
      eye(7, -88, 6.8, 11, 0.3); eye(22, -89, 6, 10.4, 0.25);
      cel(blob([-20, -114, 0, -120, 24, -114, 31, -103, 27, -97, 21, -104, 15, -96, 9, -103, 2, -94, -4, -101, -10, -88, -16, -96, -24, -84, -28, -100]), '#f4eee0', 3.2, [5, -5]);
      scarf(2, -61, 25, t);
      // brass whistle and a broad felt hat
      line([10, -56, 14, -46], 2); cel(blob([10, -46, 20, -48, 20, -41, 12, -40]), '#e2b54a', 2.2, null);
      G.save(); G.translate(-3, -112); G.rotate(-0.13); cel(blob([-20, -2, -19, -24, -6, -31, 2, -26, 11, -31, 21, -22, 21, -2]), '#b08a5a', 3.4, [6, -6]); cel(P2(p => p.rect(-20, -11, 41, 7.5)), t, 2.6, null); cel(blob([-44, 0, -24, -3, 0, -1, 24, -4, 46, -7, 36, 5, 14, 8, -14, 8, -36, 7]), '#b08a5a', 3.4, [3, -4]); G.restore();
    });
  },
  crow(t, f) {
    const up = f % 2; cel(blob([-14, -14, -34, -18, -32, -8, -14, -6]), '#2c3038', 2.6, null);
    if (up) { cel(blob([-8, -20, -26, -46, -8, -42, 6, -22]), '#3c424d', 3, [3, -3]); } hose([-3, -6, -3, 0], 1.8, '#c98a2c'); hose([5, -6, 5, 0], 1.8, '#c98a2c');
    cel(blob([-16, -14, -6, -26, 8, -30, 18, -26, 16, -12, 2, -4, -12, -6]), '#2c3038', 3, [4, -4], 'rgba(0,0,0,.35)'); cel(blob([6, -28, 12, -42, 24, -40, 26, -28, 16, -22]), '#2c3038', 3, null); cel(blob([24, -36, 40, -30, 25, -27]), '#e0a236', 2.6, [2, -2]); eye(18, -34, 4, 5.6, .3);
    if (!up) cel(blob([-10, -22, 6, -22, 4, -10, -16, -4]), '#3c424d', 3, [3, -3]);
  },
};

// Guns point right with the shoulder at 0,0, so arm and gun turn together.
function arm(col, x, y, bend = 10) { hose([0, 0, x * 0.45, y * .4 + bend, x, y], 5, col); }
const mitt = (x, y, c = '#fffaf0') => cel(blob([x - 7, y - 2, x - 3, y - 7, x + 5, y - 6, x + 8, y, x + 3, y + 6, x - 5, y + 5]), c, 2.8, [2, -3]);
const WOOD = '#9a5f31', IRON = '#6f767b';
const GUNS = {
  musket() { arm('#fbf3dd', 34, 3, 12); cel(blob([-10, 3, 10, -3, 26, -4, 26, 4, 8, 6, -8, 14]), WOOD, 3, [3, -3]); cel(P2(p => p.rect(24, -6, 52, 5)), IRON, 2.6, null); cel(P2(p => p.rect(24, -1, 34, 5)), WOOD, 2.6, null); cel(blob([74, -9, 82, -11, 82, 4, 74, 1]), IRON, 2.6, null); line([20, -5, 17, -11], 3); arm('#fbf3dd', 14, 6, 10); mitt(40, 3, '#fbf3dd'); mitt(12, 6, '#fbf3dd'); },
  bow() { arm('#3a231c', 34, 0, 9); hose([26, -34, 42, -18, 44, 0, 42, 18, 26, 34], 4, WOOD); line([26, -34, 12, 0, 26, 34], 2); line([10, 0, 58, 0], 3.4, INK); line([10, 0, 58, 0], 1.4, '#d8b273'); cel(blob([56, -5, 68, 0, 56, 5]), IRON, 2.4, null); cel(blob([6, -5, 18, -4, 14, 0, 18, 4, 6, 5]), '#d2402f', 2, null); arm('#3a231c', 14, 2, 12); mitt(42, 1); mitt(14, 1); },
  shotgun() { arm('#efa7a0', 32, 6, 12); cel(blob([-12, 4, 6, -5, 22, -6, 22, 5, 6, 8, -10, 17]), WOOD, 3, [3, -3]); cel(P2(p => p.rect(18, -9, 44, 6)), IRON, 2.8, null); cel(P2(p => p.rect(18, -3, 44, 6)), '#565c61', 2.8, null); cel(blob([24, 3, 44, 3, 42, 9, 26, 9]), WOOD, 2.6, null); arm('#efa7a0', 10, 8, 10); mitt(36, 7); mitt(10, 7); },
  revolver() { arm('#c14a34', 26, 3, 12); cel(blob([22, 2, 32, 2, 30, 18, 21, 16]), WOOD, 2.8, null); cel(P2(p => p.rect(28, -8, 34, 6)), IRON, 2.8, null); cel(blob([24, -10, 40, -11, 41, 2, 25, 3]), '#8b9296', 2.8, [2, -3]); line([28, -4, 37, -4], 1.8); line([24, -9, 19, -14], 3); line([60, -9, 60, -12], 3); mitt(25, 8); },
  slingshot() { arm('#e9e2d3', 30, 3, 12); hose([30, 16, 32, 2, 32, -4], 4, WOOD); hose([32, -4, 40, -12, 40, -20], 3.6, WOOD); hose([32, -4, 24, -12, 24, -20], 3.6, WOOD); line([24, -18, 8, -10, 40, -18], 2.6, '#7a2f28'); cel(oval(8, -10, 5), '#8b9296', 2.4, null); mitt(30, 8); },
  double() { arm('#e9e2d3', 34, 6, 12); cel(blob([-14, 5, 6, -6, 24, -8, 24, 6, 6, 9, -12, 20]), '#6e3a22', 3, [3, -3]); cel(P2(p => p.rect(20, -12, 56, 7)), '#565c61', 3, null); cel(P2(p => p.rect(20, -5, 56, 7)), IRON, 3, null); cel(P2(p => p.rect(66, -14, 5, 18)), '#e2b54a', 2.2, null); arm('#e9e2d3', 12, 9, 10); mitt(42, 7); mitt(12, 8); },
  rifle() { arm('#e9e2d3', 36, 4, 12); cel(blob([-14, 5, 8, -4, 30, -5, 30, 5, 6, 8, -12, 18]), '#b5793a', 3, [3, -3]); cel(P2(p => p.rect(28, -6, 74, 5)), IRON, 2.8, null); cel(P2(p => p.rect(28, -1, 46, 5)), '#b5793a', 2.6, null); cel(P2(p => p.rect(28, -13, 26, 5)), '#e2b54a', 2.4, null); arm('#e9e2d3', 12, 8, 10); mitt(46, 4); mitt(12, 7); },
  dynamite() { arm('#e9e2d3', 30, 0, 12); dynamite(38, -8, .3); mitt(32, 3); },
  beehive() { arm('#e9e2d3', 28, 4, 12); hive(40, -10); mitt(30, 6); },
};
function dynamite(x, y, r) { G.save(); G.translate(x, y); G.rotate(r); for (const o of [-6, 6, 0]) cel(P2(p => p.roundRect(o - 4.5, -15, 9, 30, 2)), '#cf3d2c', 2.8, [2, -2]); cel(P2(p => p.rect(-12, -4, 24, 7)), '#e8d9b0', 2.4, null); line([0, -15, 3, -24, 11, -26], 2.6); G.fillStyle = '#ffd552'; G.fill(fluff(12, -27, 4, 4, 6, .5)); G.restore(); }
function hive(x, y) { G.save(); G.translate(x, y); cel(blob([-14, 10, -17, -2, -11, -14, 0, -20, 11, -14, 17, -2, 14, 10, 0, 14]), '#e0a236', 3, [4, -4]); line([-15, 2, 0, 6, 16, 2], 2); line([-13, -8, 0, -4, 13, -8], 2); cel(oval(3, 1, 4.4, 5), INK, 0, null); G.restore(); }

// Things on the map. Drawn with the ground at 0,0.
const bark = '#6b4630';
function tree(r, cols, trunkH, puffs) { cel(blob([-11, 4, -8, -trunkH * .5, -12, -trunkH, 12, -trunkH, 8, -trunkH * .5, 15, 3, 2, 7]), bark, 4, [5, -3]); line([-3, -8, -2, -trunkH * .5], 2.4); puffs.forEach(([x, y, s], i) => { cel(fluff(x, y, s, s * .84, 9 + (s / 9 | 0), .09, i), cols[i % cols.length], 4, [9, -10]); }); puffs.forEach(([x, y, s]) => { line([x - s * .1, y - s * .35, x + s * .15, y - s * .5, x + s * .4, y - s * .35], 2.6, 'rgba(30,21,18,.55)'); line([x - s * .5, y + s * .1, x - s * .3, y - s * .02, x - s * .1, y + s * .1], 2.6, 'rgba(30,21,18,.4)'); }); }
const PROPS = {
  oak: [190, 210, 95, 190, () => tree(0, ['#8f9a3f', '#a3a94a', '#98a243'], 74, [[-38, -96, 40], [38, -98, 40], [0, -136, 46], [2, -88, 38]])],
  oak2: [190, 210, 95, 190, () => tree(0, ['#c9832f', '#d99a3a', '#cf8b33'], 74, [[-34, -92, 38], [40, -104, 40], [-2, -138, 44], [6, -88, 36]])],
  apple: [170, 170, 85, 152, () => { tree(0, ['#7f9a48', '#8ca552'], 52, [[-28, -70, 34], [30, -74, 34], [0, -100, 38], [0, -66, 32]]); for (const [x, y] of [[-34, -66], [-8, -96], [22, -104], [38, -70], [6, -62], [-16, -52]]) cel(oval(x, y, 6.5), '#cf3d2c', 2.6, [2, -2]); }],
  pine: [140, 220, 70, 204, () => { cel(blob([-8, 4, -7, -40, 7, -40, 10, 4]), bark, 4, null); for (const [y, w] of [[-26, 56], [-66, 47], [-106, 37], [-144, 26]]) cel(blob([-w, y, -w * .6, y - 6, -w * .25, y - 38, 0, y - 56, w * .25, y - 38, w * .6, y - 6, w, y, w * .55, y + 7, w * .2, y + 2, -w * .15, y + 9, -w * .55, y + 3]), '#55785a', 4, [8, -8]); }],
  bale: [100, 84, 50, 66, () => { cel(blob([-36, -2, -40, -30, -28, -50, 12, -52, 34, -44, 40, -20, 32, 2, 0, 6]), '#ddb24c', 4, [7, -7]); cel(oval(-16, -24, 20, 26, .08), '#ecc766', 3.6, null); line([-16, -24, -10, -30, -20, -36, -28, -22, -16, -10, -4, -22, -8, -40], 2.4, '#8f6b25'); line([14, -46, 20, -22, 14, 0], 2.6, '#8f6b25'); line([26, -42, 32, -20, 25, -2], 2.6, '#8f6b25'); }],
  rock: [90, 74, 45, 58, () => { cel(blob([-32, 0, -34, -22, -16, -42, 8, -44, 28, -30, 34, -6, 22, 6, -14, 7]), '#a7a093', 4, [8, -8]); line([-6, -40, 0, -26, -8, -16], 2.4); line([14, -28, 20, -18], 2.4); G.fillStyle = '#8f9a4f'; G.fill(blob([-34, -4, -24, -10, -10, -2, 0, 4, -20, 8])); }],
  stump: [70, 56, 35, 42, () => { cel(blob([-24, 4, -17, -10, -18, -26, 18, -26, 18, -10, 26, 3, 0, 8]), bark, 3.6, [5, -3]); cel(oval(0, -26, 18, 8), '#dcb381', 3.2, null); G.lineWidth = 2; G.strokeStyle = '#8c5f3a'; G.stroke(oval(0, -26, 10, 4)); G.stroke(oval(1, -26, 4, 1.8)); }],
  well: [110, 130, 55, 108, () => { cel(blob([-32, 2, -34, -30, 34, -30, 32, 2, 0, 12]), '#a7a093', 4, [6, -6]); for (const [x, y] of [[-20, -10], [2, -4], [20, -14], [-4, -18]]) line([x - 7, y, x, y + 1, x + 7, y], 2.2); cel(oval(0, -30, 34, 11), '#3f5558', 3.6, null); for (const x of [-28, 28]) cel(P2(p => p.rect(x - 4, -82, 8, 54)), WOOD, 3.2, null); cel(blob([-44, -74, 0, -104, 44, -74, 40, -68, 0, -88, -40, -68]), '#b8452f', 4, [4, -5]); line([0, -84, 0, -46], 2.4); cel(blob([-8, -50, 8, -50, 6, -36, -6, -36]), '#8a6242', 3, null); }],
  still: [130, 130, 62, 106, () => { cel(P2(p => p.roundRect(-34, -8, 60, 14, 4)), '#6f6760', 3.6, null); cel(blob([-30, -8, -36, -36, -22, -60, 12, -60, 26, -36, 20, -8]), '#c9763c', 4, [9, -8]); cel(blob([-14, -58, -12, -74, 6, -74, 8, -58]), '#d98a4c', 3.6, null); hose([-2, -76, 6, -92, 34, -90, 42, -66, 42, -40], 5, '#d98a4c'); cel(blob([28, 4, 27, -40, 58, -40, 57, 4]), WOOD, 3.6, [4, -4]); line([28, -28, 57, -28], 2.6); line([28, -8, 57, -8], 2.6); G.fillStyle = '#f0a030'; G.fill(fluff(-6, 0, 12, 7, 7, .4)); line([-26, -34, -14, -38], 2.4, '#ffe0b0'); }],
  tractor: [180, 150, 90, 124, () => { cel(blob([-30, -20, -28, -56, 0, -60, 4, -50, 58, -52, 64, -20]), '#c9402e', 4, [8, -8]); for (const x of [26, 36, 46]) line([x, -44, x, -28], 2.6); cel(P2(p => p.rect(40, -84, 7, 34)), IRON, 3.2, null); G.fillStyle = 'rgba(90,80,75,.5)'; line([-26, -60, -34, -86], 5); hose([-14, -58, -6, -78], 3, IRON); cel(oval(-4, -80, 11, 4), IRON, 3, null); cel(oval(-34, -30, 38), '#38302d', 4, [7, -7]); cel(oval(-34, -30, 20), '#e2b54a', 3.4, [4, -4]); cel(oval(-34, -30, 5), INK, 0, null); cel(oval(50, -14, 21), '#38302d', 4, [4, -4]); cel(oval(50, -14, 10), '#e2b54a', 3, null); }],
  wagon: [180, 130, 90, 106, () => { cel(blob([-62, -34, -68, -66, 64, -66, 60, -34]), '#9a6a3a', 4, [8, -8]); line([-66, -50, 62, -50], 2.8); for (const x of [-34, 0, 34]) line([x, -64, x, -36], 2.4); G.save(); cel(fluff(-2, -70, 54, 18, 13, .12), '#e3be5c', 3.6, [6, -6]); G.restore(); for (const x of [-38, 40]) { cel(oval(x, -20, 26), null, 0, null); G.lineWidth = 11; G.strokeStyle = INK; G.stroke(oval(x, -20, 23)); G.lineWidth = 5.5; G.strokeStyle = WOOD; G.stroke(oval(x, -20, 23)); for (let a = 0; a < 6; a++) line([x, -20, x + Math.cos(a * Math.PI / 3) * 20, -20 + Math.sin(a * Math.PI / 3) * 20], 3.4); cel(oval(x, -20, 6), IRON, 3, null); } hose([60, -30, 84, -16], 4, WOOD); }],
  outhouse: [110, 150, 55, 130, () => { cel(blob([-30, 4, -27, -86, 28, -90, 31, 4]), '#b58a5b', 4, [7, -7]); for (const x of [-14, 0, 14]) line([x, -86, x * 1.08, 2], 2.2); cel(P2(p => p.rect(-14, -66, 30, 66)), '#8f6843', 3.4, null); G.fillStyle = INK; G.beginPath(); G.arc(1, -50, 7.5, .5, 5.2); G.arc(4, -52, 6, 5, .7, true); G.fill(); cel(oval(10, -30, 2.6), '#e2b54a', 2, null); cel(blob([-42, -82, 0, -112, 42, -90, 38, -82, 0, -98, -36, -74]), '#6d5a4c', 4, null); }],
  scarecrow: [120, 150, 60, 132, () => { cel(P2(p => p.rect(-3.5, -90, 7, 92)), WOOD, 3, null); hose([-44, -72, 0, -76, 44, -70], 5, WOOD); cel(blob([-40, -80, 0, -84, 40, -78, 38, -64, 16, -62, 18, -34, -16, -34, -16, -62, -38, -66]), '#a85040', 3.6, [5, -5]); line([-8, -60, -8, -40], 2, '#e9c36a'); line([4, -62, 4, -38], 2, '#e9c36a'); cel(oval(0, -98, 15, 16), '#e6cf9c', 3.6, [4, -4]); line([-8, -100, -3, -96], 2.6); line([-3, -100, -8, -96], 2.6); line([4, -100, 9, -96], 2.6); line([9, -100, 4, -96], 2.6); line([-6, -90, 0, -88, 7, -91], 2.4); cel(blob([-24, -106, -10, -112, 0, -130, 12, -112, 25, -107, 0, -102]), '#5c4a3e', 3.6, null); for (const s of [-1, 1]) for (const a of [-6, 0, 6]) line([s * 40, -72, s * 52, -72 + a], 2.4, '#c99b3a'); }],
  silo: [180, 330, 90, 296, () => { cel(blob([-60, 0, -62, -90, -60, -190, 60, -190, 62, -90, 60, 0, 0, 16]), '#c9bfa9', 4.4, [16, -6]); for (const y of [-40, -84, -128, -170]) line([-61, y - 8, 0, y + 6, 61, y - 8], 2.6, 'rgba(30,21,18,.6)'); cel(blob([-64, -186, -48, -236, 0, -262, 48, -236, 64, -186, 0, -174]), '#a53f30', 4.4, [12, -10]); line([0, -260, -20, -230, -26, -182], 2.4); line([0, -260, 22, -230, 28, -182], 2.4); hose([0, -262, 0, -282], 3, IRON); for (let y = -20; y > -180; y -= 18) line([26, y, 42, y - 2], 3); line([26, -10, 26, -180], 3); line([42, -10, 42, -182], 3); }],
  windmill: [150, 330, 75, 304, () => { for (const [a, b] of [[-40, -9], [40, 9], [-14, -4], [16, 4]]) { G.lineWidth = 8; G.strokeStyle = INK; G.beginPath(); G.moveTo(a, 0); G.lineTo(b, -210); G.stroke(); G.lineWidth = 3.4; G.strokeStyle = '#a5784d'; G.stroke(); } for (const y of [-40, -90, -140, -180]) { const w = 40 * (1 + y / 260); line([-w, y, w, y], 4); line([-w, y, w * .86, y - 40], 2.6); } cel(blob([-8, -206, -8, -224, 12, -224, 12, -206]), IRON, 3.4, null); cel(blob([10, -216, 46, -232, 48, -200]), '#c9402e', 3.6, null); }],
  fan: [150, 150, 75, 75, () => { for (let i = 0; i < 10; i++) { G.save(); G.rotate(i / 10 * TAU); cel(blob([-5, -14, -13, -62, 12, -60, 5, -14]), i % 2 ? '#e9dfc6' : '#d6c9a8', 3, null); G.restore(); } cel(oval(0, 0, 13), '#c9402e', 3.4, [2, -3]); }],
  trough: [110, 60, 55, 44, () => { cel(blob([-42, -26, 42, -26, 34, 2, -34, 2]), '#8f6843', 3.8, [5, -5]); cel(oval(0, -26, 42, 9), '#6fa3a0', 3.4, null); line([-20, -26, -8, -28], 2, '#e8f4ee'); }],
  stalk: [70, 120, 35, 108, () => { hose([0, 2, 3, -40, 0, -84], 4, '#8a9a3f'); for (const [s, y, l] of [[-1, -20, 28], [1, -34, 30], [-1, -50, 26], [1, -62, 22]]) cel(blob([0, y, s * l * .6, y - 20, s * l, y - 8, s * l * .7, y - 10, s * 3, y + 7]), s > 0 ? '#9fac49' : '#8a9a3f', 2.6, null); cel(blob([-5, -52, 0, -72, 8, -66, 7, -48]), '#ecc64f', 2.6, [2, -2]); for (const [x, y] of [[-7, -98], [0, -102], [8, -97]]) line([0, -82, x, y], 2.8, '#b98a35'); }],
  tuft: [40, 34, 20, 28, () => { for (const [x, y] of [[-12, -13], [-5, -20], [3, -17], [11, -12]]) line([x * .3, 0, x * .6, y * .5, x, y], 2.4, 'rgba(48,40,20,.62)'); }],
  daisy: [34, 40, 17, 34, () => { line([0, 0, 1, -16], 2.4, '#5e6a2c'); cel(fluff(1, -20, 6, 6, 7, .5), '#fffaf0', 2, null); cel(oval(1, -20, 2.8), '#e2a52e', 0, null); }],
  poppy: [34, 40, 17, 34, () => { line([0, 0, -1, -16], 2.4, '#5e6a2c'); cel(blob([-8, -20, -6, -28, 0, -25, 7, -28, 8, -19, 0, -14]), '#d2532f', 2.2, null); }],
  pebble: [40, 24, 20, 18, () => { cel(oval(-5, -5, 8, 5.5), '#b3a995', 2.4, [2, -2]); cel(oval(8, -2, 5, 3.6), '#c4bba6', 2.2, null); }],
  fence: [130, 74, 65, 62, () => { for (const y of [-38, -20]) cel(blob([-60, y - 4, 0, y - 6, 60, y - 3, 60, y + 5, 0, y + 3, -60, y + 5]), '#c2a27a', 3.2, null); for (const x of [-46, 0, 46]) cel(blob([x - 6, 2, x - 5, -48, x, -54, x + 6, -47, x + 6, 2]), '#b08d64', 3.4, [3, -3]); }],
  chest: [110, 100, 55, 82, () => chest('#a8653a', '#e2b54a', 0)], chestopen: [110, 130, 55, 112, () => chest('#a8653a', '#e2b54a', 1)],
  gold: [110, 100, 55, 82, () => chest('#d9a12e', '#fff0b0', 0)], goldopen: [110, 130, 55, 112, () => chest('#d9a12e', '#fff0b0', 1)],
  crate: [80, 76, 40, 62, () => { cel(blob([-26, 0, -28, -40, 28, -40, 26, 0, 0, 4]), '#c99a5e', 3.6, [5, -5]); line([-26, -28, 27, -28], 2.6); line([-26, -13, 26, -13], 2.6); for (const [x, y] of [[-14, -44], [2, -48], [16, -44]]) ear(x, y, .7, .5 - x * .03); }],
  corn: [44, 44, 22, 30, () => ear(0, -10, 1, .5)],
  acorn: [40, 44, 20, 34, () => { cel(blob([-10, -14, 10, -14, 7, -3, 0, 4, -7, -3]), '#c08a4a', 3, [3, -3]); cel(blob([-13, -14, -9, -23, 0, -26, 9, -23, 13, -14, 0, -11]), '#6b4630', 3, null); line([0, -26, 3, -31], 3); line([-4, -9, -3, -4], 2, '#f0d3a0'); }],
};
function ear(x, y, s, r) { G.save(); G.translate(x, y); G.rotate(r); G.scale(s, s); cel(blob([0, 14, -7, 6, -7, -8, 0, -17, 7, -8, 7, 6]), '#f2cb4e', 3, [3, -3]); line([-3, -8, -3, 5], 1.6, '#b98a25'); line([2, -10, 2, 6], 1.6, '#b98a25'); cel(blob([0, 16, -13, 6, -10, -8, -4, 4]), '#8a9a3f', 2.6, null); cel(blob([0, 16, 13, 6, 10, -8, 4, 4]), '#9fac49', 2.6, null); G.restore(); }
function chest(wood, brass, open) {
  if (open) { cel(blob([-38, -36, -42, -70, -20, -84, 24, -84, 42, -70, 38, -36]), wood, 4, [6, -6]); cel(blob([-34, -36, -30, -62, 30, -62, 34, -36]), '#4a2a1c', 3, null); G.fillStyle = '#ffe9a0'; G.fill(fluff(0, -38, 30, 12, 9, .25)); }
  cel(blob([-38, 0, -40, -34, 40, -34, 38, 0, 0, 4]), wood, 4, [7, -7]); if (!open) cel(blob([-42, -32, -40, -50, -22, -62, 22, -62, 40, -50, 42, -32]), wood, 4, [7, -7]);
  for (const x of [-24, 24]) cel(P2(p => p.rect(x - 4, open ? -34 : -60, 8, open ? 34 : 60)), brass, 2.8, null); if (!open) { cel(P2(p => p.rect(-9, -38, 18, 17)), brass, 3, null); G.fillStyle = INK; G.beginPath(); G.arc(0, -32, 3, 0, TAU); G.rect(-1.4, -32, 2.8, 7); G.fill(); }
}
// Buildings: the front wall stands on the lower edge of the footprint. [w, h, ox, oy, draw] with 0,0 at the middle of the footprint.
const gable = (w, h, top, wall, roof, door) => () => {
  const b = h / 2, L = -w / 2, R = w / 2;
  cel(blob([L - 6, b - 4, L, b - 6, L + 3, -b - 30, R - 3, -b - 30, R, b - 6, R + 6, b - 4, 0, b + 5]), wall, 5, [14, -4]); for (let x = L + 22; x < R - 8; x += 24) line([x, -b, x + 1, b - 4], 2.2, 'rgba(30,21,18,.45)');
  cel(blob([L - 22, -b + 22, L - 4, -b - top * .55, L + w * .2, -b - top, R - w * .2, -b - top, R + 4, -b - top * .55, R + 22, -b + 22, 0, -b + 28]), roof, 5, [12, -12]); for (let i = 1; i < 4; i++) line([L - 18 + i * 9, -b + 24 - i * top * .27, 0, -b + 30 - i * top * .27, R + 18 - i * 9, -b + 24 - i * top * .27], 2.4, 'rgba(30,21,18,.5)'); door(b, L, R);
};
const win = (x, y, s = 1) => { cel(P2(p => p.rect(x - 13 * s, y - 15 * s, 26 * s, 30 * s)), '#f4d98a', 3.6, null); line([x, y - 15 * s, x, y + 15 * s], 2.8); line([x - 13 * s, y, x + 13 * s, y], 2.8); };
const BUILD = {
  barn: [400, 380, 200, 270, gable(300, 150, 130, '#b9432f', '#6d6a66', b => { cel(P2(p => p.rect(-46, b - 88, 92, 84)), '#8f2f22', 4, null); G.lineWidth = 7; G.strokeStyle = '#f4eee0'; G.strokeRect(-46, b - 88, 92, 84); line([-44, b - 86, 44, b - 6], 6, '#f4eee0'); line([44, b - 86, -44, b - 6], 6, '#f4eee0'); G.lineWidth = 2.4; G.strokeStyle = INK; G.strokeRect(-51, b - 93, 102, 90); win(-100, b - 52); win(100, b - 52); cel(fluff(0, -b - 62, 24, 20, 9, .1), '#e3be5c', 3.6, null); })],
  house: [320, 330, 160, 240, gable(230, 120, 108, '#e9dfc6', '#7f8f78', b => { cel(P2(p => p.rect(60, -b - 150, 26, 66)), '#a85040', 4, null); cel(P2(p => p.rect(-20, b - 66, 40, 62)), '#6b8f97', 3.8, null); cel(oval(11, b - 34, 3), '#e2b54a', 2, null); win(-68, b - 42); win(68, b - 42); cel(blob([-56, b - 84, 0, b - 100, 56, b - 84, 50, b - 74, -50, b - 74]), '#7f8f78', 3.8, null); for (const x of [-46, 46]) cel(P2(p => p.rect(x - 3, b - 76, 6, 74)), '#f4eee0', 2.8, null); })],
  shed: [230, 250, 115, 180, gable(150, 84, 74, '#a88158', '#8a5a3e', b => { cel(P2(p => p.rect(-26, b - 60, 44, 56)), '#6d4c32', 3.6, null); win(46, b - 34, .8); })],
  coop: [210, 220, 105, 158, gable(130, 70, 62, '#d9b56a', '#b8452f', b => { G.fillStyle = INK; G.beginPath(); G.arc(-14, b - 24, 17, Math.PI, 0); G.lineTo(3, b - 4); G.lineTo(-31, b - 4); G.closePath(); G.fill(); win(34, b - 32, .7); cel(blob([-34, b - 6, 4, b - 6, 14, b + 14, -40, b + 14]), '#b58a5b', 3, null); })],
};
// Flat, screen-readable odds and ends: smoke, stars, muzzle flashes, shots.
const BITS = {
  puff: [60, 60, 30, 30, () => cel(fluff(0, 0, 19, 17, 8, .16), '#f4eee0', 3.2, [5, -5])],
  star: [80, 80, 40, 40, () => { cel(P2(p => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = i % 2 ? 14 : 32 + (i % 4) * 2; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); }), '#ffd552', 3.4, null); cel(oval(0, 0, 9), '#fffaf0', 0, null); }],
  flash: [80, 60, 8, 30, () => { cel(P2(p => { p.moveTo(-4, 0); for (const [x, y] of [[12, -18], [18, -8], [40, -20], [36, -6], [64, 0], [36, 6], [40, 20], [18, 8], [12, 18]]) p.lineTo(x, y); p.closePath(); }), '#ffcf45', 3, null); cel(oval(12, 0, 9, 6), '#fffaf0', 0, null); }],
  bit: [24, 24, 12, 12, () => { cel(P2(p => { p.moveTo(-7, -5); p.lineTo(6, -7); p.lineTo(7, 4); p.lineTo(-4, 7); p.closePath(); }), '#c99a5e', 2.4, null); }],
  feather: [34, 34, 17, 17, () => { G.rotate(.6); cel(blob([0, 13, -6, 2, 0, -13, 6, 2]), '#fbf3dd', 2.4, null); line([0, 12, 0, -6], 1.4); }],
  drip: [40, 40, 20, 20, () => { cel(blob([0, -13, 8, 3, 0, 11, -8, 3]), '#cfe5dc', 2.6, null); }],
  ball: [20, 20, 10, 10, () => cel(oval(0, 0, 5.4), '#3a3432', 2.4, null)], pellet: [16, 16, 8, 8, () => cel(oval(0, 0, 3.6), '#ffcf45', 2.2, null)], slug: [26, 14, 13, 7, () => cel(blob([-7, -3, 4, -3.4, 9, 0, 4, 3.4, -7, 3]), '#e2b54a', 2.2, null)],
  arrow: [60, 20, 30, 10, () => { line([-24, 0, 18, 0], 4.4); line([-24, 0, 18, 0], 2, '#d8b273'); cel(blob([16, -5, 27, 0, 16, 5]), IRON, 2.2, null); cel(blob([-26, -6, -15, -4, -18, 0, -15, 4, -26, 6]), '#d2402f', 2, null); }],
  long: [60, 14, 30, 7, () => { cel(blob([-24, -1.4, 14, -3.6, 23, 0, 14, 3.6, -24, 1.4]), '#fff0b0', 2.2, null); }],
  bee: [26, 24, 13, 12, () => { cel(oval(-2, -7, 4, 6, -.5), '#fffaf0', 1.8, null); cel(oval(4, -7, 4, 6, .4), '#fffaf0', 1.8, null); cel(oval(0, 1, 8, 5.6), '#f2c23e', 2.2, null); line([-2, -4, -2, 6], 2.6); line([3, -4, 3, 6], 2.4); }],
  dyn: [70, 80, 35, 44, () => dynamite(0, 0, .2)], hive: [60, 60, 30, 34, () => hive(0, 0)],
  halo: [60, 30, 30, 15, () => { G.lineWidth = 8; G.strokeStyle = INK; G.stroke(oval(0, 0, 20, 7)); G.lineWidth = 4; G.strokeStyle = '#ffd552'; G.stroke(oval(0, 0, 20, 7)); }],
  wing: [60, 60, 50, 40, () => cel(blob([4, 0, -12, -22, -36, -26, -28, -14, -36, -10, -24, -4, -28, 4, -10, 6]), '#fffaf0', 3, [4, -4])],
  heart: [40, 40, 20, 20, () => cel(blob([0, 13, -13, 0, -10, -12, 0, -6, 10, -12, 13, 0]), '#d9596a', 3, [3, -3])],
  laugh: [92, 80, 46, 72, () => bubble(() => { eye(-10, -44, 5, 6, .1); eye(6, -44, 5, 6, .1); cel(blob([-18, -36, 0, -33, 16, -36, 6, -23, -8, -23]), '#d9596a', 2.6, null); })],
  angry: [92, 80, 46, 72, () => bubble(() => { line([-19, -53, -5, -46], 4); line([17, -53, 3, -46], 4); line([-14, -30, -5, -35, 4, -29, 14, -34], 3.6); cel(oval(-10, -42, 3.4), INK, 0, null); cel(oval(9, -42, 3.4), INK, 0, null); })],
  yikes: [92, 80, 46, 72, () => bubble(() => { cel(blob([-7, -58, 7, -58, 3, -34, -3, -34]), '#d2402f', 2.8, null); cel(oval(0, -26, 4.4), '#d2402f', 2.8, null); })],
};
function bubble(f) { cel(blob([-34, -42, -24, -62, 0, -67, 25, -62, 34, -42, 24, -22, 8, -17, 2, -4, -5, -17, -25, -22]), '#fffaf0', 3.4, null); f(); }

/** Draw something with its own origin into a fresh canvas. */
function make([w, h, ox, oy, draw], s) { const c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); G = c.getContext('2d'); G.scale(s, s); G.translate(ox, oy); draw(); return c; }
/** One sheet holding all ten frames of one animal in one squad's colour. */
function sheet(kind, color, s) { const W = 150, H = 160, c = document.createElement('canvas'); c.width = W * 5 * s; c.height = H * 2 * s; const g = c.getContext('2d'); for (let f = 0; f < 10; f++) { const m = make([W, H, 80, 146, () => CAST[kind](color, f)], s); g.drawImage(m, (f % 5) * W * s, (f / 5 | 0) * H * s); } return { c, W: W * s, H: H * s, ox: 80 / W, oy: 146 / H }; }
/** Draw a character straight onto any canvas, gun and all, for posters and buttons. */
function pose(g, kind, color, f, gun, x, y, s, turn = 0, flip) { G = g; g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); CAST[kind](color, f); if (gun) { g.translate(6, kind === 'dog' ? -52 : -44); g.rotate(turn); GUNS[gun](); } g.restore(); }
const GUNBOX = [130, 90, 26, 45];
root.Art = { INK, make, sheet, pose, CAST, GUNS, PROPS, BUILD, BITS, GUNBOX, cel, blob, fluff, oval, line, hose, tree, with(g, f) { const o = G; G = g; f(); G = o; } };
})(window);
