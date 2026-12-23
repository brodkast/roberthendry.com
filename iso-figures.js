// Original isometric figures for roberthendry.com, one per case study.
// Drawn on the hairline kernel (vendor/hairline-kernel.js, MIT, Lucas Marques): rounded solids, one stroke, one highlight.
(() => {
if (!window.HL) return;
const { Cam, fit, proj, facing, rings, circ, prism, mk, solid, put, open, spring, stepS, register, pointer, disposer, inject, clamp, lerp, hull, ringAt, poly, run } = HL;

/* parts: every build() returns the same parts in the same order, back to front */
const box = (x0, y0, x1, y1, z0, z1, o = {}) => ({ k: 'b', x0, y0, x1, y1, z0, z1: Math.max(z1, z0 + 0.6), r: o.r ?? 2.5, hi: !!o.hi, op: o.op ?? 1, grey: !!o.grey, rot: o.rot || 0, pivot: !!o.pivot });
const cyl = (cx, cy, R, z0, z1, o = {}) => ({ k: 'c', cx, cy, R, z0, z1: Math.max(z1, z0 + 0.6), hi: !!o.hi, op: o.op ?? 1 });
const line = (pts, cls = 'lo') => ({ k: 'l', pts, cls });
const ball = (x, y, z, R, o = {}) => ({ k: 's', x, y, z, R, hi: !!o.hi, grey: !!o.grey, op: 1 });
const rod = (a, b, r = 1.3) => ({ k: 'r', a, b, r, op: 1 });
const cone = (cx, cy, R0, R1, z0, z1, o = {}) => ({ k: 'n', cx, cy, R0, R1, z0, z1, hi: !!o.hi, op: o.op ?? 1 });
/* a solid lying along y: radius R0 at y0, R1 at y1, its axis at height zc above x (a marker body, or with R1 < R0 a tapered cap) */
const lie = (x, y0, y1, zc, R0, R1, o = {}) => ({ k: 'h', x, y0, y1, zc, R0, R1, hi: !!o.hi, op: o.op ?? 1, end: !!o.end });
const shift = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
const ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };

const FIG = {
  radial: { label: 'A tray of interface parts beside three screens of different sizes; the same button sits on all of them.',
    cap: 'One kit of parts. Every product is built from the same pieces.',
    build(t) { const r = t * 9; return [
      box(0, 0, 52, 74, 0, 4, { r: 7 }),
      box(8, 8, 19, 46, 4, 7 + r, { r: 5, hi: 1 }), box(27, 8, 44, 24, 4, 7, { r: 3 }), cyl(35.5, 37, 8, 4, 7),
      box(8, 52, 44, 60, 4, 7, { r: 2 }), box(8, 64, 30, 69, 4, 6, { r: 2 }),
      box(66, -8, 140, 46, 0, 3, { r: 5 }), line([[73, -4, 3.1], [73, 42, 3.1]]),
      box(80, -2, 91, 34, 3, 5.5 + r, { r: 5, hi: 1 }), line([[98, -2, 3.1], [98, 40, 3.1]]), line([[105, -2, 3.1], [105, 28, 3.1]]), box(113, -2, 132, 18, 3, 5, { r: 3 }),
      box(66, 56, 112, 100, 0, 3, { r: 5 }), box(74, 62, 85, 94, 3, 5.5 + r, { r: 5, hi: 1 }), line([[93, 62, 3.1], [93, 94, 3.1]]), line([[101, 62, 3.1], [101, 84, 3.1]]),
      box(122, 58, 144, 100, 0, 3, { r: 5 }), box(127, 63, 135, 95, 3, 5.5 + r, { r: 4, hi: 1 }), line([[139.5, 64, 3.1], [139.5, 90, 3.1]]),
    ]; } },
  /* "vault": the hairline library's vault door, laid flat: the door, dial and handle face up, and three bolts draw back as it opens */
  bitgo: { label: 'A vault door lying flat on a plinth: its handle turns and its three bolts draw back.',
    cap: 'Custody, made visible: a vault that opens only when its keys turn together.',
    build(t) { const e = ease(t), C0 = 45, a0 = e * Math.PI * 2 / 3, at = (ang, r, z) => [C0 + Math.cos(ang) * r, C0 + Math.sin(ang) * r, z];
      const bolts = [Math.PI / 2 + 0.35, Math.PI / 2 + 0.35 + 2 * Math.PI / 3, Math.PI / 2 + 0.35 + 4 * Math.PI / 3].map((ang) => ({ d: Math.cos(ang) + Math.sin(ang), part: rod(at(ang, 30.5, 4.6), at(ang, 40 - 9 * e, 4.6), 2.4) }));
      const back = bolts.filter((b) => b.d <= 0), front = bolts.filter((b) => b.d > 0);
      const spokes = [0, 1, 2].map((k) => { const ang = a0 + k * 2 * Math.PI / 3 + 0.4; return { d: Math.cos(ang) + Math.sin(ang), parts: [rod(at(ang, 3.5, 12), at(ang, 16, 12), 1.3), ball(...at(ang, 17.5, 12), 2.4, { hi: k === 0 })] }; }).sort((x, y) => x.d - y.d);
      const ticks = []; for (let k = 0; k < 10; k++) { const ang = -a0 * 1.5 + k * Math.PI / 5, r0 = k ? 7.8 : 6.2; ticks.push(line([at(ang, r0, 9.6), at(ang, 9.6, 9.6)], k ? 'lo' : 'hi')); }
      return [
        box(0, 0, 90, 90, -10, 0, { r: 14 }),
        cyl(C0, C0, 42, 0, 2.2),
        ...back.map((b) => b.part),
        cyl(C0, C0, 31, 2.2, 7.5),
        ...front.map((b) => b.part),
        cyl(C0, C0, 11, 7.5, 9.5, { hi: 1 }),
        ...ticks,
        cyl(C0, C0, 3.6, 9.5, 13.5),
        ...[].concat(...spokes.map((s) => s.parts)),
      ]; } },
  unify: { label: 'A platform that slides in and carries six product tiles, three of them grey, dropped onto it one by one.',
    cap: 'One front door, then every product behind it.',
    introDur: 2.6, ownIntro: true,
    /* e: intro progress 0..1. The plate slides in from the left, then the nine tiles drop onto it in turn. */
    build(t, u, e = 1) { const rest = [2, 5, 3, 6, 2, 4, 3, 5, 2], dx = -150 * Math.pow(1 - ease(clamp(e / 0.32, 0, 1)), 2);
      const p = [box(dx, 0, 86 + dx, 86, -6, 0, { r: 11 })]; let n = 0;
      const OFF = ['2,0', '0,2', '2,2'], GREY = ['1,0', '0,1', '1,2'];
      for (let s = 0; s <= 4; s++) for (let i = 0; i < 3; i++) { const j = s - i; if (j < 0 || j > 2 || OFF.includes(i + ',' + j)) continue;
        const x = 6 + i * 27 + dx, y = 6 + j * 27, d = clamp((e - 0.34 - n * 0.09) / 0.18, 0, 1), fall = 46 * (1 - d) * (1 - d); n++;
        p.push(box(x, y, x + 20, y + 20, fall, fall + 3 + rest[i * 3 + j] + t * (5 + 3 * Math.sin(i * 2 + j)), { r: 4, op: d > 0 ? 1 : 0, grey: GREY.includes(i + ',' + j) })); }
      return p; } },
  /* "default": a single empty plane, slowly turning. Used by data-iso="default" and by any data-iso name without a drawing of its own. */
  default: { label: 'A single empty plane, turning slowly: a blank canvas the interface is drawn onto.',
    cap: 'A blank canvas. The interface is drawn when you ask for it.',
    ownIntro: true, spin: 15, /* degrees per second */
    build(t, u, e = 1, a = 0) { return [box(-42, -42, 42, 42, -5, 0, { r: 12, rot: a })]; } },
  /* "coin": the default plane as a flat cylinder, like a coin, turning slowly (a mark on its face shows the turn). */
  coin: { label: 'A flat coin-like disc: a three-part pie chart appears on its face, then it spins three times and stops.',
    ownIntro: true, spin: 1, stopAt: 5.2, /* spin used as a clock: a = seconds */
    build(t, u, e = 1, a = 0) {
      const T = 4.4, k = clamp((a - 0.6) / T, 0, 1), ease = 1 - Math.pow(1 - k, 3);
      const rot = ease * 3 * 2 * Math.PI, R = 33, z = 0.75, op = clamp(a / 0.6, 0, 1);
      const ray = (deg) => { const r = rot + deg * Math.PI / 180; return line([[0, 0, z], [R * Math.cos(r), R * Math.sin(r), z]], 'lo'); };
      const arc = (d0, d1, rr, cls) => { const pts = []; for (let i = 0; i <= 24; i++) { const r = rot + (d0 + (d1 - d0) * i / 24) * Math.PI / 180; pts.push([rr * Math.cos(r), rr * Math.sin(r), z]); } return line(pts, cls); };
      const wedge = (d0, d1, cls) => { const pts = [[0, 0, z]]; for (let i = 0; i <= 24; i++) { const r = rot + (d0 + (d1 - d0) * i / 24) * Math.PI / 180; pts.push([R * Math.cos(r), R * Math.sin(r), z]); } pts.push([0, 0, z]); return line(pts, cls); };
      const parts = [wedge(0, 150, 'pie1'), wedge(150, 250, 'pie2'), wedge(250, 360, 'pie3'), ray(0), ray(150), ray(250)];
      parts.forEach((q) => { q.op = op; });
      return [cyl(0, 0, 44, -6, 0), cyl(0, 0, 33, 0, 0.7), ...parts]; } },
  /* "connect": a whiteboard, still, with a diagram already drawn on it; three capped markers lie on it and roll
     slowly back and forth across it. Background for the home contact section. (spin is used only as a clock.) */
  connect: { label: 'A whiteboard with a network diagram drawn on it, and three capped markers rolling across it.',
    ownIntro: true, spin: 1, stopAt: 2.2,
    build(t, u, e = 1, a = 0) {
      /* the markers roll, then ease to a stop 2 s after the board comes into view */
      const sv = clamp(a / 2, 0, 1), T = 6 * (1 - (1 - sv) * (1 - sv)), L = (pts, cls = '') => line(pts.map(([x, y]) => [x, y, 0.15]), cls);
      const circle = (x, y, r, n = 18) => [...Array(n + 1).keys()].map((k) => [x + r * Math.cos(k / n * 2 * Math.PI), y + r * Math.sin(k / n * 2 * Math.PI)]);
      const p = [box(-66, -44, 66, 44, -3, 0, { r: 3 })];
      p.push(line([[-62, -40, 0.1], [62, -40, 0.1], [62, 40, 0.1], [-62, 40, 0.1], [-62, -40, 0.1]], 'lo'));
      /* the drawing: a hub and five nodes, every link drawn; a small flow of three boxes; an underline */
      const hub = [-10, 4], nodes = [[-40, -14], [-42, 22], [14, -16], [22, 16], [-8, 30]];
      p.push(L(circle(hub[0], hub[1], 8, 22)));
      nodes.forEach((n) => { const dx = n[0] - hub[0], dy = n[1] - hub[1], D = Math.hypot(dx, dy);
        p.push(L([[hub[0] + dx / D * 8, hub[1] + dy / D * 8], [n[0] - dx / D * 5, n[1] - dy / D * 5]]), L(circle(n[0], n[1], 5, 14))); });
      [[-50, -34], [-26, -34], [-2, -34]].forEach(([x, y], k) => { p.push(L([[x, y], [x + 16, y], [x + 16, y + 8], [x, y + 8], [x, y]])); if (k < 2) p.push(L([[x + 17, y + 4], [x + 23, y + 4]])); });
      p.push(L([[34, -30], [40, -36], [46, -26], [52, -34], [58, -28]], 'lo'), L([[34, 32], [58, 32]], 'hi'), L([[36, 36], [54, 36]], 'lo'));
      /* markers: body plus a slightly conical cap, lying along y, rolling along x; a stripe on the barrel shows the roll */
      const R = 3.2, front = (th) => Math.sin(th) * 0.6 + Math.cos(th) * 0.6 > 0;
      const ms = [[-30, 16, -40, 0.9, 0], [4, 22, -9, 0.6, 2.1], [36, 16, 14, 0.75, 4.2]].map(([xc, amp, y0, w, ph], k) => {
        const x = xc + amp * Math.sin(T * w * 0.35 + ph); return { k, x, y0, th: x / R }; });
      ms.sort((m, n) => m.x + m.y0 - (n.x + n.y0)).forEach((m) => {
        p.push(lie(m.x, m.y0, m.y0 + 19, R, R, R));
        const st = line([[m.x + R * Math.sin(m.th), m.y0 + 3, R + R * Math.cos(m.th)], [m.x + R * Math.sin(m.th), m.y0 + 16, R + R * Math.cos(m.th)]], 'lo');
        st.op = front(m.th) ? 1 : 0; p.push(st);
        p.push(lie(m.x, m.y0 + 18, m.y0 + 26, R, R + 0.6, R - 0.9, { hi: m.k === 1, end: true }));
      });
      return p; } },
  /* "molecule": a ball-and-stick molecule (a four-carbon chain with its hydrogens), turning slowly. Atoms and bonds
     are re-sorted back to front every frame. Radial short version, "The approach" (atomic design). */
  molecule: { label: 'A ball-and-stick molecule: four grey atoms in a chain, each holding small white atoms, turning slowly.',
    ownIntro: true, spin: 10,
    build(t, u, e = 1, a = 0) {
      const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), R = ([x, y, z]) => [x * c - y * s, x * s + y * c, z];
      const C = [[-34, 4, 34], [-10, -8, 42], [0, 6, 14], [26, 10, 10]].map(R);
      const H = [[0, [-50, 10, 30]], [0, [-34, 18, 22]], [1, [-6, -24, 52]], [1, [-14, -16, 58]], [2, [-14, 18, 4]], [2, [6, 22, 6]],
        [3, [30, 4, 30]], [3, [42, 22, 2]], [3, [24, 26, -2]], [3, [34, -6, 0]]].map(([k, p]) => [k, R(p)]);
      const atoms = C.map((p) => ({ p, R: 9, grey: 1 })).concat(H.map(([, p]) => ({ p, R: 5.5 })));
      const bonds = [[C[0], C[1]], [C[1], C[2]], [C[2], C[3]]].concat(H.map(([k, p]) => [C[k], p]));
      const depth = (p) => (p[0] * Math.SQRT1_2 + p[1] * Math.SQRT1_2) * 0.87 + p[2] * 0.5;
      const items = atoms.map((q) => ({ d: depth(q.p), part: ball(q.p[0], q.p[1], q.p[2], q.R, { grey: q.grey }) }))
        .concat(bonds.map(([m, n]) => ({ d: Math.min(depth(m), depth(n)) - 0.5, part: rod(m, n, 1.4) })));
      items.sort((m, n) => m.d - n.d);
      return items.map((i) => i.part); } },
  'unify-nav': { label: 'An app window with a navigation rail, and three people in front of it; the rail changes with the person chosen.',
    cap: 'Same product, different navigation, depending on who walks up to it.',
    rest: 0.5,
    build(t, u) { const pat = [[20, 14, 18, 10, 16], [12, 20, 8, 18, 14], [16, 8, 20, 12, 10]], v = clamp(u * 2, 0, 2), a = Math.min(1, Math.floor(v)), f = ease(v - a), pick = Math.round(v);
      const p = [box(0, 0, 72, 102, 0, 3, { r: 6 }), line([[5, 73, 3.1], [67, 73, 3.1]]), box(10, 8, 34, 66, 3, 5, { r: 3 }), box(40, 8, 62, 34, 3, 5, { r: 3 }), box(40, 40, 62, 66, 3, 5, { r: 3 })];
      for (let k = 0; k < 5; k++) p.push(box(9 + k * 11.5, 77, 15 + k * 11.5, 77 + lerp(pat[a][k], pat[a + 1][k], f), 3, 5, { r: 2 }));
      [20, 50, 80].forEach((y, i) => { const on = pick === 2 - i; p.push(cyl(90, y, 6.5, 0, 12 + (on ? 3 * t : 0), { hi: on }), cyl(90, y, 4.2, 13.5 + (on ? 3 * t : 0), 19.5 + (on ? 3 * t : 0))); });
      return p; } },
  apollo: { label: 'Three small profile cards float above one large profile card and come down onto it.',
    cap: 'Three profiles that never agreed, folded into one.',
    build(t) { const e = ease(t), S = [[-14, 18, 36], [58, -26, 46], [112, 74, 30]], p = [], pos = S.map(([x, y, z], i) => [lerp(x, 52, e), lerp(y, 55, e), lerp(z, 6 + i * 4, e)]);
      pos.forEach(([x, y, z]) => p.push(line([[x, y, z], [x, y, 0]], 'dash')));
      p.push(box(20, 10, 84, 100, 0, 3, { r: 7, hi: 1 }), cyl(36, 80, 9, 3, 6), line([[54, 20, 3.1], [54, 90, 3.1]]), line([[63, 20, 3.1], [63, 90, 3.1]]), line([[72, 20, 3.1], [72, 64, 3.1]]));
      pos.forEach(([x, y, z]) => p.push(box(x - 15, y - 22, x + 15, y + 22, z, z + 2.4, { r: 4 }), cyl(x - 6, y + 11, 4.5, z + 2.4, z + 4.4), line([[x + 5, y - 16, z + 2.5], [x + 5, y + 16, z + 2.5]])));
      return p; } },
  'apollo-platform': { label: 'A control console with four sliders; each slider is wired to one of four school buildings behind it.',
    cap: 'One console. Each school is a few settings, not a development project.',
    build(t) { const b0 = [0.2, 0.7, 0.4, 0.9], b1 = [0.9, 0.3, 0.8, 0.5], e = ease(t), val = b0.map((b, i) => lerp(b, b1[i], e)), p = [];
      val.forEach((v, i) => { const x = 4 + i * 24, h = 12 + 18 * v; p.push(box(x, -40, x + 18, -22, 0, h, { r: 3 }), box(x + 4, -36, x + 14, -26, h, h + 4, { r: 2 }), line([[x + 9, -22, 0.1], [x + 9, 0, 0.1]], 'dash')); });
      p.push(box(0, 0, 100, 52, 0, 5, { r: 9 }));
      val.forEach((v, i) => { const x = 13 + i * 24, y = 42 - v * 30; p.push(line([[x, 9, 5.1], [x, 44, 5.1]]), box(x - 5.5, y - 3.5, x + 5.5, y + 3.5, 5, 9, { r: 2, hi: i === 0 })); });
      return p; } },
  salesforce: { label: 'A web page made of separate blocks lifting off its sheet, beside a stack of spare blocks.',
    cap: 'Pages assembled from a catalog, not commissioned one at a time.',
    build(t) { const L = [5, 17, 10, 11, 12, 4].map((v) => v * ease(t)), b = (x0, y0, x1, y1, i, o) => box(x0, y0, x1, y1, 3 + L[i], 6 + L[i], o); return [
      box(18, -38, 42, -14, 0, 3, { r: 3 }), box(18, -38, 42, -14, 4.5, 7.5, { r: 3 }), box(18, -38, 42, -14, 9, 12, { r: 3 }),
      box(0, 0, 76, 104, 0, 3, { r: 7 }),
      b(6, 8, 13, 96, 0, { r: 2 }), b(17, 8, 40, 96, 1, { r: 3, hi: 1 }), b(44, 8, 58, 34, 2, { r: 3 }), b(44, 39, 58, 65, 3, { r: 3 }), b(44, 70, 58, 96, 4, { r: 3 }), b(62, 8, 70, 96, 5, { r: 2 }),
    ]; } },
  'salesforce-journey': { label: 'Six stepping stones rising in a curve from a small search box to a large platform, with a marker moving along them.',
    cap: 'Every stage of the decision gets its own stepping stone.',
    build(t) { const e = ease(t), st = [[0, 60, 2], [20, 44, 4], [40, 30, 6], [62, 18, 8], [86, 10, 10], [112, 6, 12]], at = Math.min(5, Math.floor(e * 5.99)), p = [];
      p.push(line(st.map(([x, y]) => [x + 9, y + 9, 0.1]), 'dash'));
      st.forEach(([x, y, h], i) => p.push(box(x, y, x + 18, y + 18, 0, h, { r: 4, hi: i === at })));
      const [x, y, h] = st[at]; p.push(cyl(x + 9, y + 9, 3.6, h, h + 7), cyl(x + 9, y + 9, 2.6, h + 8, h + 12));
      return p; } },
  'ai-practice': { label: 'A staircase of six steps from a stack of documents up to a finished screen, with a marker climbing it.',
    cap: 'Six gated steps, from a pile of source material to a prototype.',
    build(t) { const H = (k) => 6 + k * 6, s = clamp(t, 0, 1) * 5, k = Math.min(4, Math.floor(s)), f = s - k, p = [];
      for (let i = 0; i < 6; i++) { p.push(box(i * 18, 0, i * 18 + 18, 30, 0, H(5 - i), { r: 2 })); if (i === 0) p.push(box(6, 5, 9.5, 25, H(5), H(5) + 20, { r: 1.5 }), line([[9.6, 8, H(5) + 3], [9.6, 22, H(5) + 3], [9.6, 22, H(5) + 17], [9.6, 8, H(5) + 17], [9.6, 8, H(5) + 3]])); }
      p.push(box(114, 2, 138, 28, 0, 1.6, { r: 2 }), box(116, 4, 140, 30, 2.2, 3.8, { r: 2 }), box(113, 1, 137, 27, 4.4, 6, { r: 2 }));
      const x = 99 - s * 18, z = lerp(H(k), H(k + 1), ease(f)) + 6 * Math.sin(Math.PI * f);
      p.push(cyl(x, 15, 4.5, z, z + 6, { hi: 1 }));
      return p; } },
  aiva: { label: 'A phone standing upright with a row of sound bars in front of it and a person beside them.',
    cap: 'A sales rep, a phone, and a voice in between.',
    build(t) { const base = [10, 22, 36, 25, 14, 8], g = 0.5 + 0.7 * t, p = [box(0, 0, 92, 72, -5, 0, { r: 11 }), box(18, 16, 23.5, 50, 0, 62, { r: 2.5 }),
        line([[23.6, 19, 5], [23.6, 47, 5], [23.6, 47, 57], [23.6, 19, 57], [23.6, 19, 5]])];
      base.forEach((h, i) => p.push(box(40, 7 + i * 10, 46, 13 + i * 10, 0, h * g, { r: 2, hi: i === 2 })));
      p.push(cyl(74, 38, 7.5, 0, 16), cyl(74, 38, 5, 17.5, 25));
      return p; } },
  myinstall: { label: 'A path of twelve stages on a board; a pin moves along it and the finished stages stand taller.',
    cap: 'Twelve stages, one honest picture of where a dealer is.',
    build(t) { const s = 1 + ease(t) * 10, at = (n) => { const r = Math.floor(n / 4), c = r % 2 ? 3 - (n % 4) : n % 4; return [4 + c * 23, 4 + r * 22, c + r]; }, cen = (n) => { const [x, y] = at(n); return [x + 8.5, y + 8.5]; };
      const p = [box(-6, -6, 100, 74, -5, 0, { r: 11 })], path = []; for (let n = 0; n < 12; n++) path.push([...cen(n), 0.2]); p.push(line(path));
      [...Array(12).keys()].sort((a, b) => at(a)[2] - at(b)[2] || a - b).forEach((n) => { const [x, y] = at(n); p.push(box(x, y, x + 17, y + 17, 0, 2 + 4 * clamp(s - n, 0, 1), { r: 4 })); });
      const k = Math.min(10, Math.floor(s)), f = ease(s - k), a = cen(k), b = cen(k + 1), x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), z = 6.5 + 5 * Math.sin(Math.PI * f);
      p.push(cyl(x, y, 1.6, z, z + 11), cyl(x, y, 4.5, z + 11, z + 16, { hi: 1 }));
      return p; } },
  'aiva-nav': { label: 'Isometric line drawing of generative UI: a chat bubble beside an empty canvas. Interface cards drop into the canvas one at a time and lock into a screen. On hover, the cards burst back out.',
    cap: 'A blank canvas. The interface is drawn when you ask for it.',
    introDur: 2.4, delay: 1.2, breathe: 0,
    build(t, u, e = 1) { const p = [box(-4, -4, 120, 74, -5, 0, { r: 11 })];
      p.push(box(4, 24, 34, 46, 0, 12, { r: 5 }), box(8, 46, 14, 51, 0, 5, { r: 1.5 }),
        line([[9, 31, 12.1], [29, 31, 12.1]]), line([[9, 38, 12.1], [23, 38, 12.1]]));
      p.push(line([[34, 35, 6], [46, 35, 0.2]], 'dash'), line([[48, 4, 0.1], [116, 4, 0.1], [116, 68, 0.1], [48, 68, 0.1], [48, 4, 0.1]], 'dash'));
      const S = [[50, 6, 114, 14], [50, 18, 80, 42], [84, 18, 114, 42], [50, 46, 114, 66]], s = clamp(e, 0, 1) * (S.length + 0.4), x = ease(clamp(t, 0, 1));
      S.forEach(([x0, y0, x1, y1], i) => { const f = clamp(s - i * 1.1, 0, 1), cx = (x0 + x1) / 2 - 82, cy = (y0 + y1) / 2 - 36, k = 0.55 + 0.25 * (i % 2);
        const z = 34 * (1 - ease(f)) + x * (26 + i * 7), dx = cx * k * x, dy = cy * k * x + (i % 2 ? 6 : -6) * x;
        const q = box(x0 + dx, y0 + dy, x1 + dx, y1 + dy, z, z + 3, { r: 2.5, hi: i === S.length - 1 });
        q.op = f > 0 ? Math.min(1, f * 3) : 0; p.push(q); });
      return p; } },
  misdoc: { label: 'Four old terminals at the back, each wired into one report with a bar chart in front.',
    cap: 'Four green screens in, one report out.',
    build(t) { const hs = [8, 14, 10, 20, 12, 24], g = 0.35 + 0.65 * ease(t), p = [];
      for (let i = 0; i < 4; i++) { const x = 4 + i * 27; p.push(box(x, -46, x + 19, -28, 0, 16, { r: 3 }), line([[x + 3, -27.9, 4], [x + 16, -27.9, 4], [x + 16, -27.9, 13], [x + 3, -27.9, 13], [x + 3, -27.9, 4]]), line([[x + 9.5, -28, 0.1], [28 + i * 18, 0, 0.1]], 'dash')); }
      p.push(box(0, 0, 110, 62, 0, 3, { r: 7 }), line([[10, 12, 3.1], [100, 12, 3.1]]), line([[10, 20, 3.1], [70, 20, 3.1]]));
      hs.forEach((h, i) => p.push(box(10 + i * 16, 32, 20 + i * 16, 52, 3, 3 + h * g, { r: 2, hi: i === 5 })));
      return p; } },
  'accessibility-patent': { label: 'Isometric line drawing of the patented system: a reader bar passes over a document, and beside it an accessible copy of the document carries raised tags that slowly grow and shrink.',
    cap: 'Read the document the way a screen reader would, then hand back a tagged copy.',
    breathe: 0, spin: 18, /* the tags breathe on their own, very slowly (one cycle about 20 s) */
    build(t, u, e = 1, ang = 0) { const xs = lerp(7, 43, ease(t)), rows = [[10, 62], [18, 64], [26, 50], [34, 64], [42, 40]], p = [box(0, 0, 50, 72, 0, 3, { r: 6 })];
      rows.forEach(([x, y]) => p.push(line([[x, 8, 3.1], [x, y, 3.1]])));
      p.push(line([[xs, -3, 0.1], [xs, -3, 7]], 'dash'), line([[xs, 75, 0.1], [xs, 75, 7]], 'dash'), box(xs - 1.8, -4, xs + 1.8, 76, 7, 10, { r: 1.5, hi: 1 }));
      p.push(line([[25, 72, 0.1], [25, 86, 0.1], [91, 86, 0.1], [91, 72, 0.1]], 'dash'), box(66, 0, 116, 72, 0, 3, { r: 6 }));
      rows.forEach(([x, y]) => p.push(line([[66 + x, 8, 3.1], [66 + x, y, 3.1]])));
      [[73, 8, 79, 22], [89, 30, 95, 48], [105, 10, 111, 26]].forEach(([a, b, c, d], i) => { const br = 3.5 + 2.5 * Math.sin(ang * Math.PI / 180 + i * 2.1); p.push(box(a, b, c, d, 3, 4 + Math.max(6 * ease((t - i * 0.22) / 0.4), br), { r: 2 })); });
      return p; } },
};

/* Shared intro, the Unify sequence applied to every figure: the largest base slab slides in from the left,
   then the other parts drop onto it one at a time, already in the hover pose. e: intro progress 0..1. */
function introOf(fig) {
  if (fig.ownIntro) return fig;
  const parts = fig.build(1, fig.rest ?? 0.5), area = (q) => (q.k === 'b' ? (q.x1 - q.x0) * (q.y1 - q.y0) : q.k === 'c' ? Math.PI * q.R * q.R : 0);
  const sizes = parts.map(area), big = Math.max(...sizes), bi = sizes.indexOf(big), second = Math.max(0, ...sizes.filter((_, i) => i !== bi));
  const base = big > 1.8 * second ? bi : -1, drops = parts.map((q, i) => (i !== base && q.k !== 'l' ? i : -1)).filter((i) => i >= 0), N = drops.length;
  const slide = base >= 0 ? 0.3 : 0, step = Math.min(0.09, (0.94 - slide - 0.18) / Math.max(1, N - 1));
  return { ...fig, introDur: fig.introDur || Math.min(4.2, 1.4 + N * 0.24), build(t, u, e = 1) {
    const ps = fig.build(t, u); if (e >= 1) return ps;
    const dx = base >= 0 ? -150 * Math.pow(1 - ease(clamp(e / slide, 0, 1)), 2) : 0, on = base >= 0 ? clamp((e - slide * 0.4) / (slide * 0.6), 0, 1) : clamp(e / 0.15, 0, 1);
    return ps.map((q, i) => {
      const k = drops.indexOf(i);
      if (k < 0) { /* the slab and the lines drawn on it travel together */
        if (q.k === 'b') return { ...q, x0: q.x0 + dx, x1: q.x1 + dx };
        if (q.k === 'c') return { ...q, cx: q.cx + dx };
        return { ...q, pts: q.pts.map((p) => [p[0] + dx, p[1], p[2]]), op: on };
      }
      const d = clamp((e - slide - 0.04 - k * step) / 0.18, 0, 1), f = 46 * (1 - d) * (1 - d);
      return { ...q, z0: q.z0 + f, z1: q.z1 + f, op: d > 0 ? 1 : 0 };
    }); } };
}

function mount(stage, fig, intro, pose) {
  if (intro && !pose) fig = introOf(fig);
  const bag = disposer(); inject(document);
  stage.setAttribute('data-hairline', 'oh-' + stage.dataset.iso); stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', fig.label);
  const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage), g = mk('g', {}, svg), uRest = fig.rest ?? 0.5;
  /* fit the camera to every pose */
  const pts = [];
  for (const [t, u] of [[0, uRest], [1, 0], [1, 1], [1, uRest], [0.5, uRest]]) for (const q of [].concat(...(fig.spin ? [0, 45, 90, 135, 180, 225, 270, 315] : [0]).map((ang) => fig.build(t, u, 1, ang)))) {
    if (q.k === 'b') for (const x of [q.x0, q.x1]) for (const y of [q.y0, q.y1]) for (const z of [q.z0, q.z1]) pts.push([x, y, z]);
    else if (q.k === 'c') for (const a of [0, 1, 2, 3]) for (const z of [q.z0, q.z1]) pts.push([q.cx + q.R * Math.cos(a * Math.PI / 2), q.cy + q.R * Math.sin(a * Math.PI / 2), z]);
    else if (q.k === 's') for (const d of [-1, 1]) { pts.push([q.x + d * q.R, q.y, q.z], [q.x, q.y + d * q.R, q.z], [q.x, q.y, q.z + d * q.R]); }
    else if (q.k === 'r') pts.push(q.a, q.b);
    else if (q.k === 'h') for (const y of [q.y0, q.y1]) for (const d of [-1, 1]) pts.push([q.x + d * q.R0, y, q.zc + d * q.R0]);
    else if (q.k === 'n') for (const a of [0, 1, 2, 3]) for (const z of [q.z0, q.z1]) pts.push([q.cx + q.R0 * Math.cos(a * Math.PI / 2), q.cy + q.R0 * Math.sin(a * Math.PI / 2), z]);
    else pts.push(...q.pts);
  }
  const P1 = proj(Cam(45, 0.5, 1)), s1 = pts.map((p) => P1(p[0], p[1], p[2]));
  const w = Math.max(...s1.map((p) => p[0])) - Math.min(...s1.map((p) => p[0])), h = Math.max(...s1.map((p) => p[1])) - Math.min(...s1.map((p) => p[1]));
  const C = Cam(45, 0.5, Math.min(340 / w, 262 / h, 2.6)); fit(C, pts, 200, 160);
  const P = proj(C), front = facing(C);
  const RM0 = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; let clock = 0;
  const els = fig.build(0, uRest).map((q) => (q.k === 'l' ? mk('path', { class: 'nf ' + q.cls }, g) : solid(g)));
  let last = '';
  function draw(t, u, e = 1) {
    const ang = fig.spin && !RM0 ? (clock * fig.spin) % 360 : 0;
    const key = t.toFixed(3) + '|' + u.toFixed(3) + '|' + e.toFixed(3) + '|' + ang.toFixed(2); if (key === last) return; last = key;
    fig.build(t, u, e, ang).forEach((q, i) => { const el = els[i];
      if (el.g) el.g.style.opacity = q.op ?? 1;
      if (el.sil) el.sil.style.fill = q.grey ? 'color-mix(in srgb, var(--hl-lo) 60%, var(--hl-plate))' : '';
      if (q.k === 'l') { el.setAttribute('d', open(q.pts.map((p) => P(p[0], p[1], p[2])))); el.style.opacity = q.op ?? 1; const cl = 'nf ' + q.cls; if (el.getAttribute('class') !== cl) el.setAttribute('class', cl); return; }
      let ring, inner;
      if (q.k === 'b') [ring, inner] = rings(q.x0, q.y0, q.x1, q.y1, q.r, Math.min(1.2, (Math.min(q.x1 - q.x0, q.y1 - q.y0)) / 4));
      if (q.k === 'b' && q.rot) { const cx = q.pivot ? 0 : (q.x0 + q.x1) / 2, cy = q.pivot ? 0 : (q.y0 + q.y1) / 2, c = Math.cos(q.rot * Math.PI / 180), sn = Math.sin(q.rot * Math.PI / 180);
        const R = (rg) => rg.map((p) => ({ ...p, u: cx + (p.u - cx) * c - (p.v - cy) * sn, v: cy + (p.u - cx) * sn + (p.v - cy) * c, nu: p.nu * c - p.nv * sn, nv: p.nu * sn + p.nv * c }));
        ring = R(ring); inner = R(inner); }
      if (q.k === 's') { const c0 = P(q.x, q.y, q.z), rs = q.R * C.S, pts = [];
        for (let k = 0; k < 40; k++) { const f = k / 40 * 2 * Math.PI; pts.push([c0[0] + rs * Math.cos(f), c0[1] + rs * Math.sin(f)]); }
        const eq = run(shift(circ(q.R * 0.98, 32), q.x, q.y), front);
        put(el, { sil: poly(pts), crease: eq.length > 1 ? open(ringAt(P, eq, q.z)) : '' });
        el.sil.style.fill = q.grey ? 'color-mix(in srgb, var(--hl-lo) 60%, var(--hl-plate))' : ''; el.sil.classList.toggle('hi', q.hi); return; }
      if (q.k === 'r') { const A = P(...q.a), B = P(...q.b), rs = q.r * C.S, pts = [];
        for (let k = 0; k < 16; k++) { const f = k / 16 * 2 * Math.PI; pts.push([A[0] + rs * Math.cos(f), A[1] + rs * Math.sin(f)], [B[0] + rs * Math.cos(f), B[1] + rs * Math.sin(f)]); }
        put(el, { sil: poly(hull(pts)), crease: '' }); el.sil.classList.toggle('hi', false); return; }
      if (q.k === 'h') { const C0 = [], C1 = [];
        for (let k = 0; k < 28; k++) { const f = k / 28 * 2 * Math.PI, cs = Math.cos(f), sn = Math.sin(f);
          C0.push(P(q.x + q.R0 * sn, q.y0, q.zc + q.R0 * cs)); C1.push(P(q.x + q.R1 * sn, q.y1, q.zc + q.R1 * cs)); }
        put(el, { sil: poly(hull(C0.concat(C1))), crease: q.end ? poly(C1) : '' }); el.sil.classList.toggle('hi', q.hi); return; }
      if (q.k === 'n') { const r0 = shift(circ(q.R0, 28), q.cx, q.cy), r1 = shift(circ(q.R1, 28), q.cx, q.cy), top = ringAt(P, r1, q.z1);
        put(el, { sil: poly(hull(ringAt(P, r0, q.z0).concat(top))), crease: poly(top) }); el.sil.classList.toggle('hi', q.hi); return; }
      if (q.k === 'c') { ring = shift(circ(q.R, 28), q.cx, q.cy); inner = shift(circ(Math.max(0.4, q.R - Math.min(1.2, q.R / 3)), 28), q.cx, q.cy); }
      put(el, prism(P, front, ring, inner, q.z0, q.z1)); el.sil.classList.toggle('hi', q.hi);
    });
  }
  if (pose) { draw(pose[0], pose[1] ?? uRest); return bag.dispose; }
  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, ID = intro && fig.introDur && !RM ? fig.introDur : 0;
  const NS = fig.noSweep ?? true, BR = RM ? 0 : (fig.breathe ?? 0.25), BP = fig.breathePeriod ?? 22, ts = spring(ID && !NS ? 1 : 0), us = spring(ID && !NS ? 0.85 : uRest); let inside = false, played = !intro;
  let reps = ID && !NS ? 1 : 0; /* intro figures replay once, 2 s after the first run settles */
  const SW = 2.4, sweep = (c) => 0.12 + 0.83 * ease(clamp(c / SW, 0, 1)); /* after load, the hover pose plays on its own: a pointer-like pass from left to right */
  if (ID) clock = -(fig.delay ?? 0.5); /* start half a second after the page is ready */
  const loop = register(stage, (dt) => {
    clock += dt;
    if (inside) reps = 0;
    if (reps && played && clock - ID > SW + 2) { reps--; clock = 0; played = false; }
    const e = ID ? clamp(clock / ID, 0, 1) : 1, c2 = ID ? clock - ID : clock - 0.5;
    if (NS && !inside) { if (e >= 1 && !played) { played = true; clock = ID; } const bc = played ? clock - ID : 0; ts.t = BR * (0.5 - 0.5 * Math.cos(2 * Math.PI * bc / BP)); us.t = uRest; }
    else if (!inside) { const on = !played && c2 < SW && (ID || c2 > 0); ts.t = on ? 1 : 0; us.t = on ? (c2 > 0 ? sweep(c2) : 0.12) : uRest; if (c2 >= SW) played = true; }
    const a = stepS(ts, dt), b = stepS(us, dt); draw(clamp(ts.x, 0, 1), clamp(us.x, 0, 1), e);
    return a || b || !played || e < 1 || reps > 0 || (NS && BR > 0) || (fig.spin && !RM0 && !(fig.stopAt && clock > fig.stopAt));
  });
  bag.add(loop.unregister);
  bag.add(pointer(stage, { move([x]) { inside = true; played = true; ts.t = 1; us.t = clamp((x - 60) / 280, 0, 1); loop.wake(); }, leave() { inside = false; loop.wake(); } }));
  draw(ID && !NS ? 1 : 0, ID && !NS ? 0.85 : uRest, ID ? 0 : 1); loop.wake();
  return bag.dispose;
}

/* Every header starts on the default animation: a turning plane shown at once, which fades out
   when the header's own drawing is ready. If that drawing never arrives, the plane stays. */
const preCss = () => { if (document.getElementById('hl-pre-css')) return; const st = document.createElement('style'); st.id = 'hl-pre-css';
  st.textContent = '.hl-pre-host{position:relative}.hl-pre{position:absolute;left:0;top:0;width:100%;aspect-ratio:5/4;z-index:1;transition:opacity .6s ease;pointer-events:none}.hl-pre.out{opacity:0}' +
    '.hl-pre-host>[data-hl],.hl-pre-host>[data-iso]:not(.hl-pre){transition:opacity .6s ease}.hl-pre-host.pre-on>[data-hl],.hl-pre-host.pre-on>[data-iso]:not(.hl-pre){opacity:0!important}';
  document.head.appendChild(st); };
function pre(el) {
  /* every header now has its own drawing, so the default plane no longer plays first; opt back in with data-pre="on" */
  if (el.dataset.pre !== 'on' || el.classList.contains('hl-chip') || el.dataset.iso === 'default' || !el.parentNode) return { done() {} };
  preCss(); const host = el.parentNode; host.classList.add('hl-pre-host', 'pre-on');
  const p = document.createElement('div'); p.className = 'hl-pre'; p.setAttribute('aria-hidden', 'true'); p.dataset.iso = 'default'; p.classList.add('hl-in'); host.insertBefore(p, el);
  let kill = null; try { kill = mount(p, FIG.default, false); } catch (e) {}
  let ended = false;
  return { done(delay = 0) { if (ended) return; ended = true; setTimeout(() => { host.classList.remove('pre-on'); p.classList.add('out'); setTimeout(() => { try { kill && kill(); } catch (e) {} p.remove(); }, 700); }, delay); } };
}
const slots = [...document.querySelectorAll('[data-iso]')];
const DOC = document.documentElement, busy = () => DOC.classList.contains('pg-loading');
/* wait for the page loader to clear, so the intro plays where people can see it */
const go = (el) => { if (!el._pre) el._pre = pre(el);
  if (busy() && !el.classList.contains('hl-chip')) { const mo = new MutationObserver(() => { if (!busy()) { mo.disconnect(); go(el); } }); mo.observe(DOC, { attributes: true, attributeFilter: ['class'] }); return; }
  const fig = FIG[el.dataset.iso] || FIG.default; if (!fig || el.dataset.on) return; el.dataset.on = '1'; el._pre.done(900);
  try { mount(el, fig, !el.classList.contains('hl-chip')); if (el.classList.contains('hl-chip')) { el.setAttribute('aria-hidden', 'true'); el.removeAttribute('role'); el.removeAttribute('aria-label'); } el.classList.add('hl-in'); } catch (e) { el.hidden = true; console.error(e); } };
if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); go(e.target); } }), { rootMargin: '200px' }); slots.forEach((s) => io.observe(s)); } else slots.forEach(go);
window.OH_ISO = { FIG, mount, pre };
})();
