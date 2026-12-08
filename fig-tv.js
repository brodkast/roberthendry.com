/* TV: a late-1950s console television on a rolling stand of tubes and casters, with a dome with two antennas on top
   (hairline figure, drawn on vendor/hairline-kernel.js). Point at it and the picture warms up
   (a line opening out, as old sets did) and steps through test patterns from the 1960s to today. Mounted by hl-figures.js for <div data-hl="tv">. */
(function () {
  if (!window.HL) return;
  const { Cam, fit, proj, facing, rrect, circ, prism, poly, open, clamp, tween, tset, tval, tdone, disposer, mk, solid, put, register, pointer, inject } = HL;

  const STAND = false;   // the rolling stand of tubes and casters, off for now
  const W = 56, D = 28, Z0 = 26, Z1 = 112;  // the front is a low rectangle: 2W wide, Z1 - Z0 tall          // cabinet half width, half depth, bottom, top
  function engine({ stage, svg }) {
    const bag = disposer();
    let C = Cam(-24, 0.42, 1.36);
    const AZ0 = C.az, RR = Math.hypot(W + 2, D + 2), circ3 = (r, z) => Array.from({ length: 32 }, (_, k) => [Math.cos(k / 32 * Math.PI * 2) * r, Math.sin(k / 32 * Math.PI * 2) * r, z]);
    fit(C, [...circ3(RR, 0), ...circ3(RR, Z1), ...circ3(Math.hypot(46, 4) + 2, Z1 + 74)], 200, 160);   // room for every angle of the turn
    let P = proj(C), front = facing(C);
    const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
    const box = (u0, v0, u1, v1, r, z0, z1, b = 0.8) => prism(P, front, rrect(u0, v0, u1, v1, r), rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(0.3, r - b)), z0, z1);
    const cyl = (R, cx, cy, z0, z1, inset = 0) => prism(P, front, at(circ(R, 40), cx, cy), inset ? at(circ(R - inset, 40), cx, cy) : null, z0, z1);
    const g = mk('g', {}, svg);
    // the front face: draw on it in (x across, y down) with x in -W..W and y as height z
    const V = D, F = (x, z, dv = 0) => P(x, V + dv, z);
    const ring2 = (cx, cz, rx, rz, n = 36, dv = 0) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return F(cx + Math.cos(a) * rx, cz + Math.sin(a) * rz, dv); });
    const rr2 = (x0, z0, x1, z1, r, dv = 0, bulge = 0) => { // rounded rectangle on the face; bulge pushes the sides out like a CRT
      const pts = [], seg = (cx, cz, a0) => { for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
      seg(x1 - r, z1 - r, 0); seg(x0 + r, z1 - r, Math.PI / 2); seg(x0 + r, z0 + r, Math.PI); seg(x1 - r, z0 + r, -Math.PI / 2);
      if (bulge) { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2; pts.forEach((p) => { const nx = (p[0] - mx) / hx, nz = (p[1] - mz) / hz; p[0] += Math.sign(nx) * bulge * (1 - nz * nz); p[1] += Math.sign(nz) * bulge * 0.7 * (1 - nx * nx); }); }
      return dv === null ? pts : pts.map((p) => F(p[0], p[1], dv));
    };
    const path = (pts, cls, closed = true) => mk('path', { d: closed ? poly(pts) : open(pts), class: cls }, g);

    const SX0 = -W + 6, SX1 = W - 28, SZ0 = Z0 + 8, SZ1 = Z1 - 10, CX = W - 14;
    const TUBE = [SX0 + 5, SZ0 + 5, SX1 - 5, SZ1 - 5, 6, 0.6, 1.5];
    const CT = SZ1, CB = Math.max(SZ0, SZ1 - 58);
    const shId = 'tvsh' + Math.random().toString(36).slice(2, 6);
    { const f = mk('filter', { id: shId, x: '-30%', y: '-60%', width: '160%', height: '220%' }, mk('defs', {}, svg)); mk('feGaussianBlur', { stdDeviation: 5 }, f); }
    let glare = null, scr = null, M = null;
    // the power cord: leaves the back low down, loops out and lies loose on the floor behind the set
    const CORD = [[16, -D, Z0 + 9], [20, -D - 6, Z0 + 4], [24, -D - 12, 8], [18, -D - 17, 0.8], [4, -D - 16, 0.8], [-6, -D - 22, 0.8], [-2, -D - 29, 0.8], [-14, -D - 31, 0.8]];
    const cordPts = (() => { const out = [], n = CORD.length, q = (k) => CORD[Math.max(0, Math.min(n - 1, k))];
      for (let k = 0; k < n - 1; k++) for (let t = 0; t < 1; t += 1 / 10) { const p0 = q(k - 1), p1 = q(k), p2 = q(k + 1), p3 = q(k + 2), t2 = t * t, t3 = t2 * t;
        out.push([0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3))); }
      out.push(CORD[n - 1]); return out; })();
    const cord = () => { const d = open(cordPts.map((p) => P(...p)));          // a white cord: an ink outline with a white core
      mk('path', { d, class: 'nf', style: 'fill:none;stroke-width:4.4;stroke-linecap:round;stroke-linejoin:round' }, g);
      mk('path', { d, style: 'fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round' }, g); };
    function Mof() { const o = F(x0, z1, 0.6), ax = F(x1, z1, 0.6), ay = F(x0, z0, 0.6); return [(ax[0] - o[0]) / cw, (ax[1] - o[1]) / cw, (ay[0] - o[0]) / ch, (ay[1] - o[1]) / ch, o[0], o[1]].map((x) => +x.toFixed(4)); }
    // everything solid is drawn here, for the current angle; the picture keeps running and is slotted back in
    function draw() {
      g.replaceChildren(); P = proj(C); front = facing(C);
    // a soft shadow on the ground below, so the set seems to hover over the page
    { const sh = shId;
      const ell = Array.from({ length: 48 }, (_, k) => { const t = k / 48 * Math.PI * 2; return P(Math.cos(t) * W * 0.92, Math.sin(t) * D * 1.05, 0); });
      mk('path', { d: poly(ell), style: 'fill:rgba(20,24,30,.16);stroke:none;filter:url(#' + sh + ')' }, g);
      const core = Array.from({ length: 48 }, (_, k) => { const t = k / 48 * Math.PI * 2; return P(Math.cos(t) * W * 0.6, Math.sin(t) * D * 0.62, 0); });
      mk('path', { d: poly(core), style: 'fill:rgba(20,24,30,.12);stroke:none;filter:url(#' + sh + ')' }, g); }
    // a rolling stand: two tubes run front to back under the set, joined in the middle by a cross tube,
    // with a caster at each end and short posts up into the cabinet. Everything is drawn back to front.
    const az = C.az, sn = Math.sin(az), cs = Math.cos(az);
    const hcyl = (ax, c0, c1, r, p, q) => {                 // a cylinder lying along u (ax 'u') or v (ax 'v'); p, q are the other two coordinates
      const ring = (t) => Array.from({ length: 32 }, (_, k) => { const a = k / 32 * Math.PI * 2, o = Math.cos(a) * r, z = q + Math.sin(a) * r;
        return ax === 'u' ? P(t, p + o, z) : P(p + o, t, z); });
      path(HL.hull(ring(c0).concat(ring(c1))), 'sil');
      const nearEnd = ax === 'u' ? (sn < 0 ? c0 : c1) : (cs > 0 ? c1 : c0); path(ring(nearEnd), 'nf');
    };
    const RU = W - 12, RV = D - 5, TZ = 11, WR = 4.6;      // rail spacing, rail length, tube height, wheel radius
    const caster = (u, v) => { put(solid(g), cyl(1.3, u, v, WR, TZ)); hcyl('u', u - 1.8, u + 1.8, WR, v, WR); path(((r) => Array.from({ length: 24 }, (_, k) => { const a = k / 24 * Math.PI * 2; return P(sn < 0 ? u - 1.9 : u + 1.9, v + Math.cos(a) * r, WR + Math.sin(a) * r); }))(1.1), 'nf'); };
    const post = (u, v) => put(solid(g), cyl(1.8, u, v, TZ, Z0 + 2, 0.5));
    if (STAND) [-RU, RU].forEach((u) => { caster(u, -RV); post(u, -RV + 4); });                 // back casters and posts
    if (STAND) hcyl('u', -RU, RU, 2.2, 0, TZ);                                                  // the cross tube joining the two rails
    if (STAND) [-RU, RU].sort((a, b) => (sn < 0 ? b - a : a - b)).forEach((u) => hcyl('v', -RV, RV, 2.6, u, TZ));   // the two rails
    if (STAND) [-RU, RU].forEach((u) => { post(u, RV - 4); caster(u, RV); });                   // front posts and casters
    if (Math.cos(C.az) > 0.03) cord();                          // seen from the front, it is tucked behind
    // cabinet with a slim top lid
    put(solid(g), box(-W, -D, W, D, 3, Z0, Z1 - 4, 1.2));
    put(solid(g), box(-W - 1.5, -D - 1.5, W + 1.5, D + 1.5, 3.5, Z1 - 4, Z1, 1));

    const fv = Math.cos(C.az) > 0.03;                        // is the front turned toward us?
    if (fv) {
    // front: the picture tube on the left, the controls stacked in a column on the right
    path(rr2(SX0, SZ0, SX1, SZ1, 5), 'nf');                                    // bezel
    path(rr2(...TUBE), 'sil');                                                  // the curved picture tube
    glare = path([F(SX0 + 12, SZ1 - 14, 0.8), F(SX0 + 20, SZ1 - 10, 0.8), F(SX0 + 32, SZ1 - 9.5, 0.8)], 'nf lo', false);
    // controls: a short column at the top right, the two big knobs stacked, the three small ones under them
    path(rr2(CX - 9, CB, CX + 9, CT, 3), 'nf');
    // the knobs: short bevelled cylinders standing out from the face
    const knob = (cz, R, L, tick) => {
      const ring = (r, dv) => Array.from({ length: 40 }, (_, k) => { const a = k / 40 * Math.PI * 2; return F(CX + Math.cos(a) * r, cz + Math.sin(a) * r, dv); });
      const bevel = Math.max(0.6, R * 0.22);
      path(HL.hull(ring(R, 0).concat(ring(R, L - bevel), ring(R - bevel, L))), 'sil');   // body, chamfer included
      path(ring(R - bevel, L), 'nf');                                                       // the flat cap
      if (tick) path([F(CX, cz + (R - bevel) * 0.25, L), F(CX, cz + (R - bevel) * 0.85, L)], 'nf', false);   // pointer line
    };
    [CT - 10, CT - 25].forEach((z) => knob(z, 5.6, 4.5, true));
    [CT - 37, CT - 44, CT - 51].forEach((z) => knob(z, 2.4, 2.4, false));
      if (scr) { scr.setAttribute('transform', 'matrix(' + Mof().join(',') + ')'); g.appendChild(scr); }
      path(rr2(...TUBE), 'nf');                              // the tube's rim drawn again over the picture
    } else glare = null;
    if (!fv) cord();                                            // seen from behind, the cord lies in front of the cabinet
    // antenna: a semicircular dome with two straight antennas
    const DR = 15;
    { const pts = []; for (let i = 0; i <= 12; i++) { const el = i / 12 * Math.PI / 2, r = DR * Math.cos(el), z = Z1 + DR * Math.sin(el); for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; pts.push(P(Math.cos(a) * r, Math.sin(a) * r, z)); } }
      path(HL.hull(pts), 'sil');                                              // one smooth half-sphere
      const base = []; for (let k = 0; k <= 36; k++) { const a = k / 36 * Math.PI * 2; base.push([Math.cos(a) * (DR + 2), Math.sin(a) * (DR + 2)]); }
      const fr = base.filter(([u, v]) => u * Math.sin(C.az) + v * Math.cos(C.az) >= -0.5).map(([u, v]) => P(u, v, Z1 + 1.5));
      path(fr, 'nf lo', false); }                                             // the seam where it sits on the lid
    path([P(-3, 0, Z1 + DR - 2), P(-46, -4, Z1 + 74)], 'nf', false); path([P(3, 0, Z1 + DR - 2), P(46, -4, Z1 + 74)], 'nf', false);
    path(ring2(-46, Z1 + 74, 1.3, 1.3, 12, -D - 4), 'sil'); path(ring2(46, Z1 + 74, 1.3, 1.3, 12, -D - 4), 'sil');

    }
    // the picture: a flat canvas mapped onto the tube, clipped to its rounded corners
    const tube2 = rr2(TUBE[0], TUBE[1], TUBE[2], TUBE[3], TUBE[4], null, TUBE[6]);  // the tube outline, flat
    const x0 = Math.min(...tube2.map((p) => p[0])) - 1, x1 = Math.max(...tube2.map((p) => p[0])) + 1, z0 = Math.min(...tube2.map((p) => p[1])) - 1, z1 = Math.max(...tube2.map((p) => p[1])) + 1, cw = x1 - x0, ch = z1 - z0;
    const uid = 'tv' + Math.random().toString(36).slice(2, 7), NS = 'http://www.w3.org/2000/svg';
    const defs = mk('defs', {}, svg);
    const clip = mk('clipPath', { id: uid + 'c' }, defs); mk('path', { d: 'M' + tube2.map((p) => (p[0] - x0).toFixed(2) + ' ' + (z1 - p[1]).toFixed(2)).join('L') + 'Z' }, clip);   // mask = the exact tube shape
    const noise = mk('filter', { id: uid + 'n', x: 0, y: 0, width: 1, height: 1 }, defs);
    const turb = mk('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.9', numOctaves: 1, seed: 1 }, noise);
    mk('feColorMatrix', { type: 'saturate', values: 0 }, noise);
    const ct = mk('feComponentTransfer', {}, noise); ['R', 'G', 'B'].forEach((c) => mk('feFunc' + c, { type: 'linear', slope: 3.4, intercept: -1.25 }, ct));   // crisp black-and-white snow
    scr = mk('g', { 'clip-path': 'url(#' + uid + 'c)' }, g);
    const tube = mk('g', {}, scr);                                     // squashed to a line while it warms up
    const R = (p, x, y, w, h, fill, extra) => { const e = document.createElementNS(NS, 'rect'); e.setAttribute('x', x); e.setAttribute('y', y); e.setAttribute('width', w); e.setAttribute('height', h); e.setAttribute('style', 'fill:' + fill + ';stroke:none' + (extra || '')); p.appendChild(e); return e; };
    const E = (p, cx, cy, r, st) => { const e = document.createElementNS(NS, 'circle'); e.setAttribute('cx', cx); e.setAttribute('cy', cy); e.setAttribute('r', r); e.setAttribute('style', st); p.appendChild(e); return e; };
    const L = (p, x0, y0, x1, y1, st) => { const e = document.createElementNS(NS, 'line'); e.setAttribute('x1', x0); e.setAttribute('y1', y0); e.setAttribute('x2', x1); e.setAttribute('y2', y1); e.setAttribute('style', st); p.appendChild(e); return e; };
    const T = (p, x, y, size, txt, st) => { const e = document.createElementNS(NS, 'text'); e.setAttribute('x', x); e.setAttribute('y', y); e.setAttribute('style', 'font:700 ' + size + 'px ui-monospace,Menlo,monospace;stroke:none;' + st); e.textContent = txt; p.appendChild(e); return e; };
    const cx = cw / 2, cy = ch / 2, m = Math.min(cw, ch);
    const pat = [];
    // 1960s: a monochrome resolution chart, circles, wedges and a grey scale
    { const p = mk('g', {}, tube); R(p, 0, 0, cw, ch, '#cfcfca');
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, b = (k + 1) / 16 * Math.PI * 2, r = m * 0.2; if (k % 2) continue; const e = document.createElementNS(NS, 'path'); e.setAttribute('d', 'M' + cx + ' ' + cy + 'L' + (cx + Math.cos(a) * r) + ' ' + (cy + Math.sin(a) * r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + Math.cos(b) * r) + ' ' + (cy + Math.sin(b) * r) + 'Z'); e.setAttribute('style', 'fill:#2a2a2a;stroke:none'); p.appendChild(e); }
      [0.2, 0.32, 0.44].forEach((k) => E(p, cx, cy, m * k, 'fill:none;stroke:#2a2a2a;stroke-width:.8'));
      L(p, cx, 2, cx, ch - 2, 'stroke:#2a2a2a;stroke-width:.6'); L(p, 2, cy, cw - 2, cy, 'stroke:#2a2a2a;stroke-width:.6');
      for (let k = 0; k < 6; k++) R(p, 6 + k * (cw - 12) / 6, ch - 11, (cw - 12) / 6, 6, ['#f2f2f0', '#c4c4c0', '#97978f', '#6c6c66', '#45453f', '#1d1d1a'][k]);
      pat.push(p); }
    // 1970s: colour bars
    { const p = mk('g', {}, tube), cols = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'], w = cw / 7;
      cols.forEach((c, k) => R(p, k * w, 0, w + 0.2, ch * 0.67, c));
      ['#0000c0', '#131313', '#c000c0', '#131313', '#00c0c0', '#131313', '#c0c0c0'].forEach((c, k) => R(p, k * w, ch * 0.67, w + 0.2, ch * 0.08, c));
      ['#00214c', '#ffffff', '#32006a', '#131313', '#090909', '#131313', '#1d1d1d'].forEach((c, k) => R(p, k * w, ch * 0.75, w + 0.2, ch * 0.25, c));
      pat.push(p); }
    // 1980s: a grid test card with a ringed centre of bars and a grey wedge
    { const p = mk('g', {}, tube); R(p, 0, 0, cw, ch, '#7d7d7d');
      for (let x = 4; x < cw; x += 7) L(p, x, 0, x, ch, 'stroke:#e9e9e9;stroke-width:.5'); for (let y = 4; y < ch; y += 7) L(p, 0, y, cw, y, 'stroke:#e9e9e9;stroke-width:.5');
      const r = m * 0.42, g2 = mk('g', {}, p), cid = uid + 'r'; const cc = mk('clipPath', { id: cid }, defs); E(cc, cx, cy, r, '');
      g2.setAttribute('clip-path', 'url(#' + cid + ')'); R(g2, 0, 0, cw, ch, '#111');
      ['#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'].forEach((c, k) => R(g2, cx - r + k * 2 * r / 6, cy - r * 0.62, 2 * r / 6 + 0.2, r * 0.42, c));
      for (let k = 0; k < 8; k++) { const v = Math.round(k / 7 * 255); R(g2, cx - r + k * 2 * r / 8, cy - r * 0.16, 2 * r / 8 + 0.2, r * 0.32, 'rgb(' + v + ',' + v + ',' + v + ')'); }
      R(g2, cx - r, cy + r * 0.2, 2 * r, r * 0.26, '#f2f2f2'); L(g2, cx, cy + r * 0.2, cx, cy + r * 0.46, 'stroke:#111;stroke-width:1.2');
      E(p, cx, cy, r, 'fill:none;stroke:#f2f2f2;stroke-width:1');
      pat.push(p); }
    // 1990s: a video player's blue screen, PLAY and a running counter
    let counter;
    { const p = mk('g', {}, tube); R(p, 0, 0, cw, ch, '#1f3fd0');
      T(p, 6, 12, 6, 'PLAY ▶', 'fill:#fff'); counter = T(p, 6, ch - 8, 5.5, '00:00:00', 'fill:#fff');
      for (let k = 0; k < 3; k++) R(p, 0, ch - 20 + k * 3.2, cw, 0.8, 'rgba(255,255,255,.35)');
      pat.push(p); }
    // modern: HD bars with a ramp and stepped blacks
    { const p = mk('g', {}, tube), w = cw * 0.75 / 7, side = cw * 0.125;
      R(p, 0, 0, side, ch * 0.58, '#666'); R(p, cw - side, 0, side, ch * 0.58, '#666');
      ['#bfbfbf', '#bfbf00', '#00bfbf', '#00bf00', '#bf00bf', '#bf0000', '#0000bf'].forEach((c, k) => R(p, side + k * w, 0, w + 0.2, ch * 0.58, c));
      R(p, 0, ch * 0.58, cw, ch * 0.08, '#00ffff'); R(p, side, ch * 0.58, cw - side * 2, ch * 0.08, '#ebebeb');
      const gr = mk('linearGradient', { id: uid + 'g' }, defs); mk('stop', { offset: 0, 'stop-color': '#000' }, gr); mk('stop', { offset: 1, 'stop-color': '#fff' }, gr);
      R(p, 0, ch * 0.66, cw, ch * 0.1, 'url(#' + uid + 'g)');
      ['#262626', '#000', '#fff', '#000', '#0a0a0a', '#000', '#141414', '#262626'].forEach((c, k) => R(p, k * cw / 8, ch * 0.76, cw / 8 + 0.2, ch * 0.24, c));
      pat.push(p); }
    // analog reception: fine scanlines plus a few horizontal interference lines that drift up the picture
    const fx = mk('g', { 'pointer-events': 'none' }, scr);
    const sl = mk('pattern', { id: uid + 's', width: 4, height: 1.8, patternUnits: 'userSpaceOnUse' }, defs); R(sl, 0, 0, 4, 0.6, 'rgba(0,0,0,.22)');
    R(fx, 0, 0, cw, ch, 'url(#' + uid + 's)');
    const hum = [0.9, 1.6, 0.6].map((h) => { const g = mk('g', {}, fx); R(g, 0, -h * 2.5, cw, h * 5, 'rgba(0,0,0,.16)'); R(g, 0, -h / 2, cw, h, 'rgba(255,255,255,.55)'); return g; });
    const tear = R(fx, 0, 0, cw, 1.4, 'rgba(255,255,255,.8)');
    let glitch = 0, nextGlitch = 1.8;
    // colour patterns: the red and blue channels slip apart and are tuned back in, like someone working the dials
    const cf = mk('filter', { id: uid + 'rgb', x: '-10%', y: '-5%', width: '120%', height: '110%', 'color-interpolation-filters': 'sRGB' }, defs);
    const chan = (m, res) => mk('feColorMatrix', { in: 'SourceGraphic', type: 'matrix', values: m, result: res }, cf);
    chan('1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0', 'r'); chan('0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0', 'g'); chan('0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0', 'b');
    const offR = mk('feOffset', { in: 'r', dx: 0, dy: 0, result: 'ro' }, cf), offB = mk('feOffset', { in: 'b', dx: 0, dy: 0, result: 'bo' }, cf);
    mk('feBlend', { in: 'ro', in2: 'g', mode: 'screen', result: 'rg' }, cf); mk('feBlend', { in: 'rg', in2: 'bo', mode: 'screen' }, cf);
    [1, 4].forEach((k) => pat[k].style.filter = 'url(#' + uid + 'rgb)');
    const snow = mk('g', {}, scr); R(snow, 0, 0, cw, ch, '#6a6a6a', ';filter:url(#' + uid + 'n)');
    const band = R(snow, 0, 0, cw, ch * 0.22, 'rgba(255,255,255,.28)');   // the rolling bar of an unlocked picture
    const dark = R(scr, 0, 0, cw, ch, '#0d0d0d');
    const line = R(scr, 0, cy - 0.6, cw, 1.2, '#fff');
    draw();

    // the set: warms up as a line that opens into the picture, then steps through the decades with a burst of snow between
    const HOLD = 8.7, SNOW = 1.3, ERA = HOLD + SNOW, FADE = 0.55;
    let on = false, paused = false, warm = 0, clock = 0, frame = 0, inside = false, spin = -1;
    const SPIN = 2.6, still = typeof HL.reducedMotion === 'function' ? HL.reducedMotion() : !!HL.reducedMotion;
    function show(k) { pat.forEach((p, i) => p.style.display = i === k ? '' : 'none'); }
    function picture() {
      const w = Math.min(1, warm / 0.9), open = clamp((w - 0.35) / 0.65, 0, 1), e = 1 - Math.pow(1 - open, 3);
      dark.style.opacity = warm > 0 ? (1 - e).toFixed(2) : '0';
      line.style.opacity = warm > 0 && open < 1 ? Math.min(1, w * 3).toFixed(2) : '0';
      line.setAttribute('x', (cx - cx * Math.min(1, w * 2.8)).toFixed(2)); line.setAttribute('width', (cw * Math.min(1, w * 2.8)).toFixed(2));
      tube.setAttribute('transform', 'translate(0 ' + (cy * (1 - e)).toFixed(2) + ') scale(1 ' + Math.max(0.01, e).toFixed(3) + ')');
      scr.style.display = warm > 0 ? '' : 'none';
      // each era: the pattern holds, dissolves into static, the static boils, then clears onto the next pattern
      const lt = clock % ERA, era = Math.floor(clock / ERA) % pat.length, sm = (x) => x * x * (3 - 2 * x);
      let a = lt < HOLD - FADE ? 0 : lt < HOLD ? sm((lt - HOLD + FADE) / FADE) : lt < ERA - FADE ? 1 : 1 - sm((lt - ERA + FADE) / FADE);
      if (clock < FADE) a = 1 - sm(clock / FADE);                          // the very first picture also clears out of static
      show(lt >= ERA - FADE ? (era + 1) % pat.length : lt < HOLD ? era : -1);
      if (lt >= HOLD && lt < ERA - FADE) tube.style.opacity = '0'; else tube.style.opacity = '';
      snow.style.display = a > 0.01 && open >= 1 ? '' : 'none'; snow.style.opacity = a.toFixed(3);
      if (a > 0.01) { turb.setAttribute('seed', String(++frame % 997)); turb.setAttribute('baseFrequency', (0.75 + Math.random() * 0.35).toFixed(2));
        band.setAttribute('y', ((clock * 55) % (ch * 1.3) - ch * 0.25).toFixed(2));
      }
      // drifting interference lines, flickering; now and then the picture tears sideways for a moment
      hum.forEach((g, k) => { const sp = [9, 14, 6][k], y = ch * 1.2 - ((clock * sp + k * ch * 0.45) % (ch * 1.4));
        g.setAttribute('transform', 'translate(0 ' + y.toFixed(2) + ')'); g.style.opacity = (0.35 + Math.random() * 0.65).toFixed(2); });
      if (clock > nextGlitch) { glitch = 0.14 + Math.random() * 0.12; nextGlitch = clock + 1.2 + Math.random() * 2.6; tear.setAttribute('y', (Math.random() * ch).toFixed(2)); }
      const gl = !paused && glitch > 0; if (gl) glitch -= 1 / 60;
      tear.style.display = gl ? '' : 'none';
      const jx = gl ? (Math.random() - 0.5) * 3.2 : (Math.random() - 0.5) * 0.35, jy = a > 0.2 ? (Math.random() - 0.5) * 2.2 * a : 0;
      tube.style.translate = paused ? '' : jx.toFixed(2) + 'px ' + jy.toFixed(2) + 'px';
      if (era === 1 || era === 4) {   // out of tune on arrival, settles, drifts off mid-way, gets nudged back
        const t = lt, d = 6 * Math.exp(-t * 0.55) * Math.cos(t * 4.2) + 4.5 * Math.exp(-Math.pow(t - 5.2, 2) * 0.9) * Math.sin(t * 6) + 0.6 * Math.sin(t * 2.3);
        offR.setAttribute('dx', d.toFixed(2)); offB.setAttribute('dx', (-d * 0.8).toFixed(2));
        offR.setAttribute('dy', (d * 0.12).toFixed(2)); offB.setAttribute('dy', (-d * 0.08).toFixed(2)); }
      if (era === 3) { const s2 = Math.floor(clock % ERA * 30); counter.textContent = '00:0' + Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0'); }
      if (glare) glare.style.opacity = 1 - e * 0.7;
    }
    picture();
    const B = register(stage, (dt) => {
      if (on) { warm = Math.min(1.2, warm + dt); if (warm >= 0.9 && !paused) clock += dt; }
      else { warm = Math.max(0, warm - dt * 2.5); if (warm === 0) clock = 0; }
      if (spin >= 0) {                                       // one full turn, easing in and out
        spin = Math.min(SPIN, spin + dt); const t = spin / SPIN, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        C = { ...C, az: AZ0 + e * Math.PI * 2 }; draw(); if (spin >= SPIN) { spin = -1; C = { ...C, az: AZ0 }; draw(); } }
      picture();
      return (on && !paused) || warm < (on ? 1.2 : 0) || (!on && warm > 0) || spin >= 0;
    });
    bag.add(B.unregister);
    const set = (v) => { on = v; B.wake(); };

    // plays on its own from the start; pointing at it holds the current picture, moving away lets it carry on
    bag.add(pointer(stage, { move: () => { paused = true; if (!inside) { inside = true; if (spin < 0 && !still) spin = 0; } B.wake(); }, leave: () => { paused = false; inside = false; B.wake(); } }));
    setTimeout(() => set(true), 400);
    bag.add(() => svg.replaceChildren());
    return { on: () => set(true), destroy: bag.dispose };
  }

  const LABEL = 'A late-1950s console television, a dome with two antennas on top. It warms up and steps through test patterns from the 1960s, 1970s, 1980s, 1990s and today; point at it to turn it round once and hold the picture.';
  function tv(stage, opts) {
    opts = opts || {}; inject(document);
    stage.setAttribute('data-hairline', 'tv'); stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', LABEL);
    const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const fig = engine({ stage, svg });
    return { on: fig.on, destroy() { fig.destroy(); svg.remove(); } };
  }
  (window.OH_FIGS = window.OH_FIGS || {}).tv = tv;
})();
