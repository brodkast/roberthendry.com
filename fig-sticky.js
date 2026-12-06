/* Sticky: one sticky note on an upright board, seen isometrically (hairline figure, vendor/hairline-kernel.js).
   The note presses onto the board; point at it and its bottom edge lifts off as if a breath of air caught it.
   Mounted by hl-figures.js for <div data-hl="sticky">. */
(function () {
  if (!window.HL) return;
  const { Cam, fit, proj, facing, rrect, prism, poly, hull, open, clamp, tween, tset, tval, tdone, disposer, mk, solid, put, register, pointer, tour, inject } = HL;

  function engine({ stage, svg }) {
    const bag = disposer();
    const C = Cam(-35, 0.42, 1.75);
    fit(C, [[-80, -6, 0], [80, 16, 0], [-80, 0, 108], [80, 0, 108]], 200, 160);
    const P = proj(C), front = facing(C);
    const box = (u0, v0, u1, v1, r, z0, z1, b = 0.8) => prism(P, front, rrect(u0, v0, u1, v1, r), rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(0.3, r - b)), z0, z1);
    const g = mk('g', {}, svg);
    // the board stands on its own bottom edge: a frame, a recessed face and a marker tray
    const Z = -34;
    put(solid(g), box(-76, -4, 76, 4, 2.4, 34 + Z, 140 + Z, 1.4));
    put(solid(g), box(-71, 3.2, 71, 4.6, 1, 40 + Z, 135 + Z, 0.4));
    put(solid(g), box(-60, 4, 60, 14, 2, 38 + Z, 41 + Z, 1));
    // the markers from the contact board: a barrel with a stripe, and a slightly flared then tapered cap
    const hcyl = (u0, u1, v, zc, R0, R1) => {
      const ring = (u, R) => Array.from({ length: 24 }, (_, k) => { const th = k / 24 * Math.PI * 2; return P(u, v + R * Math.cos(th), zc + R * Math.sin(th)); });
      const e0 = ring(u0, R0), e1 = ring(u1, R1);
      return { sil: poly(hull(e0.concat(e1))), crease: poly(e1) };
    };
    const MR = 3.4, MZ = 41 + Z + MR;
    [[-54, 8.2, false], [-16, 10.4, true], [22, 8.4, false]].forEach(([u, v, hi]) => {
      const body = solid(g), cap = solid(g);
      put(body, hcyl(u, u + 21, v, MZ, MR, MR));
      put(cap, hcyl(u + 20, u + 29, v, MZ, MR + 0.6, MR - 1));
      if (hi) cap.sil.classList.add('hi');
      mk('path', { class: 'nf lo', d: open([P(u + 3, v + MR * 0.7, MZ + MR * 0.7), P(u + 17, v + MR * 0.7, MZ + MR * 0.7)]) }, g);
    });
    // the note: a thin square with its glue strip; the loose part peels forward
    const top = solid(g), flap = solid(g), lines = mk('path', { class: 'nf lo' }, g), strip = mk('path', { class: 'nf hi' }, g);
    top.sil.classList.add('hi'); flap.sil.classList.add('hi');
    const U0 = -16, U1 = 24, Z0 = 72 + Z, Z1 = 112 + Z, V = 4.6, TH = 1.1, GL = 10;
    function draw(p) {
      put(top, box(U0, V, U1, V + TH, 0.6, Z1 - GL, Z1, 0.2));
      // the flap hinges at the bottom of the glue strip and swings out toward the viewer
      const ang = p * 0.55, L = Z1 - GL - Z0, dv = Math.sin(ang) * L, dz = Math.cos(ang) * L, h = Z1 - GL;
      const q = [[U0, V, h], [U1, V, h], [U1, V + dv, h - dz], [U0, V + dv, h - dz]].map((a) => P(...a));
      const q2 = [[U0, V + TH, h], [U1, V + TH, h], [U1, V + TH + dv, h - dz], [U0, V + TH + dv, h - dz]].map((a) => P(...a));
      flap.sil.setAttribute('d', poly(hull(q.concat(q2))));
      flap.cr.setAttribute('d', open([q2[2], q2[3]]));
      const ln = [];
      for (let k = 1; k <= 3; k++) { const t = 0.2 + k * 0.17, a = [U0 + 6, V + TH + dv * t, h - dz * t], b = [U1 - (k === 3 ? 16 : 6), V + TH + dv * t, h - dz * t]; ln.push(open([P(...a), P(...b)])); }
      lines.setAttribute('d', ln.join(''));
      strip.setAttribute('d', open([P(U0, V + TH, h), P(U1, V + TH, h)]));
    }
    let cur = -1;
    const lift = tween(0, 700);
    const B = register(stage, (_dt, now) => { const v = tval(lift, now); if (v !== cur) { cur = v; draw(v); } return !tdone(lift, now); });
    bag.add(B.unregister);
    const set = (on) => { tset(lift, on ? 1 : 0, performance.now(), 0); B.wake(); };
    draw(0);
    bag.add(() => svg.replaceChildren());
    return { once: () => set(true), destroy: bag.dispose };
  }

  const LABEL = 'A single sticky note on an upright board; its loose edge lifts away from the board.';
  function sticky(stage, opts) {
    opts = opts || {}; inject(document);
    stage.setAttribute('data-hairline', 'sticky'); stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', LABEL);
    const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const fig = engine({ stage, svg });
    /* plays once: the note lifts a moment after it appears, and stays lifted */
    let tm = 0, mo = null;
    const go = () => { tm = setTimeout(() => fig.once(), 700); };
    const row = stage.closest && stage.closest('.svlock .st-row');
    if (opts.play) {
      if (row && matchMedia('(min-width:901px) and (prefers-reduced-motion:no-preference)').matches && !row.classList.contains('on')) {
        mo = new MutationObserver(() => { if (row.classList.contains('on')) { mo.disconnect(); mo = null; go(); } });
        mo.observe(row, { attributes: true, attributeFilter: ['class'] });
      } else go();
    }
    return { destroy() { clearTimeout(tm); mo && mo.disconnect(); fig.destroy(); svg.remove(); } };
  }
  (window.OH_FIGS = window.OH_FIGS || {}).sticky = sticky;
})();
