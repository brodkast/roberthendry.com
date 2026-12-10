/* Horse: the same ten studded bricks as the Bricks figure, with no base plate. They lie scattered
   across the page, then fly in, bottom row first, and stack into a rough horse; it holds, scatters,
   and builds again. Drawn on vendor/hairline-kernel.js. Mounted by hl-figures.js for <div data-hl="horse">.
   With reduced motion it simply shows the horse. */
(function () {
  if (!window.HL) return;
  const { Cam, fit, proj, facing, rings, circ, prism, disposer, mk, solid, put, register, inject, EASE_LIFT } = HL;

  const U = 9, D = 2, H = 11.5, SR = 2.7, SH = 2.4;
  // the horse, bottom row first: [row, first stud, length]; the same bricks as the Bricks wall
  const HORSE = [
    [0, 0, 2], [0, 7, 2],            // hooves
    [1, 0, 3], [1, 6, 3],            // legs
    [2, 0, 5], [2, 5, 4],            // belly
    [3, 1, 4], [3, 5, 4],            // back
    [4, 8, 3],                       // neck
    [5, 9, 4],                       // head
  ];
  const STUD = circ(SR, 14), STUD_IN = circ(SR - 0.7, 14);
  const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
  function block(P, front, x0, y0, x1, y1, z0, z1) { const [r, i] = rings(x0, y0, x1, y1, 2.2, 1.2); return prism(P, front, r, i, z0, z1); }

  // seeded scatter, so every visit lays the bricks out the same way
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const SCATTER = HORSE.map(() => [-45 + rnd() * 190, -70 + rnd() * 120, rnd() * 40]);

  function engine(stage, svg, play) {
    const bag = disposer();
    const bricks = HORSE.map(([row, s, len], i) => ({
      i, len, home: [s * U, 0, row * H], away: SCATTER[i], cur: [0, 0, 0],
    }));
    const C = Cam(18, 0.5, 1.55);
    fit(C, [[-45, -70, 0], [180, -70, 0], [-45, 68, 0], [180, 68, 0], [0, 0, 6 * H + SH], [117, 0, 6 * H + SH], [-45, -70, 55], [180, -70, 55]], 200, 160);
    const SA = Math.sin(C.az), CA = Math.cos(C.az), dep = (x, y) => x * SA + y * CA;
    const P = proj(C), front = facing(C);
    const g = mk('g', {}, svg);
    bricks.forEach((b) => { b.g = mk('g', {}, g); b.body = solid(b.g); b.studs = Array.from({ length: b.len * D }, () => solid(b.g)); });

    function draw(b) {
      const [x, y, z] = b.cur, x1 = x + b.len * U, y1 = y + D * U, z1 = z + H;
      put(b.body, block(P, front, x + 0.15, y + 0.15, x1 - 0.15, y1 - 0.15, z, z1));
      const st = [];
      for (let i = 0; i < b.len; i++) for (let j = 0; j < D; j++) st.push([x + (i + 0.5) * U, y + (j + 0.5) * U]);
      st.sort((a, c) => dep(a[0], a[1]) - dep(c[0], c[1]));
      st.forEach(([sx, sy], k) => put(b.studs[k], prism(P, front, at(STUD, sx, sy), at(STUD_IN, sx, sy), z1, z1 + SH)));
    }
    const overlap = (a, b) => a.cur[0] < b.cur[0] + b.len * U - 0.1 && b.cur[0] < a.cur[0] + a.len * U - 0.1 && a.cur[1] < b.cur[1] + D * U - 0.1 && b.cur[1] < a.cur[1] + D * U - 0.1;
    function order() {
      const list = bricks.slice();
      for (let a = 1; a < list.length; a++) for (let k = a; k > 0; k--) {
        const p = list[k - 1], q = list[k];
        const swap = overlap(p, q) ? p.cur[2] > q.cur[2] : dep(p.cur[0] + p.len * U / 2, p.cur[1] + D * U / 2) > dep(q.cur[0] + q.len * U / 2, q.cur[1] + D * U / 2);
        if (swap) { list[k - 1] = q; list[k] = p; } else break;
      }
      list.forEach((b) => g.appendChild(b.g));
    }
    // one cycle: scattered, build (bottom row first), hold the horse, scatter again
    const HOLD0 = 1800, FLY = 1100, STAG = 160, HOLD1 = 3600, BACK = 1300, CYCLE = HOLD0 + FLY + STAG * 9 + HOLD1 + BACK + 400;
    const head = bricks[bricks.length - 1];
    function pose(t) {
      bricks.forEach((b) => {
        let k;
        if (!play) k = 1;
        else if (t < HOLD0) k = 0;
        else if (t < HOLD0 + FLY + STAG * 9 + HOLD1) k = EASE_LIFT(Math.min(1, Math.max(0, (t - HOLD0 - b.i * STAG) / FLY)));
        else k = 1 - EASE_LIFT(Math.min(1, (t - HOLD0 - FLY - STAG * 9 - HOLD1 - (9 - b.i) * 40) / BACK));
        const arc = Math.sin(Math.PI * k) * 14;   // each brick hops up a little on its way
        b.cur = [0, 1, 2].map((n) => b.away[n] + (b.home[n] - b.away[n]) * k);
        b.cur[2] += arc;
        b.k = k;
      });
      const built = bricks.every((b) => b.k > 0.999);
      bricks.forEach((b) => { const hi = b === head && built; b.body.sil.classList.toggle('hi', hi); b.studs.forEach((s) => s.sil.classList.toggle('hi', hi)); });
      bricks.forEach(draw); order();
    }
    const t0 = performance.now();
    pose(0);
    const B = register(stage, (_dt, now) => { if (!play) return false; pose((now - t0) % CYCLE); return true; });
    bag.add(B.unregister);
    bag.add(() => svg.replaceChildren());
    return { destroy: bag.dispose };
  }

  const LABEL = 'Ten studded bricks scattered across the page fly in and stack into a simple horse, then scatter and build again.';
  function horse(stage, opts) {
    opts = opts || {}; inject(document);
    stage.setAttribute('data-hairline', 'horse'); stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', LABEL);
    const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const fig = engine(stage, svg, !!opts.play);
    return { destroy() { fig.destroy(); svg.remove(); } };
  }
  (window.OH_FIGS = window.OH_FIGS || {}).horse = horse;
})();
