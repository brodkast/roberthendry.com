/* Bricks: a running-bond wall of studded building bricks on a base plate (hairline figure, drawn on
   vendor/hairline-kernel.js). The pointer picks a brick; it lifts, and every brick resting on it rides up
   with it, showing the studs that held it. Mounted by hl-figures.js for <div data-hl="bricks">. */
(function () {
  if (!window.HL) return;
  const {
    Cam, fit, proj, facing, rings, circ, prism, ringAt, hull, clamp,
    tween, tset, tval, tdone, disposer, mk, solid, put, register, pointer, tour, inject,
  } = HL;

  const U = 9, D = 2, H = 11.5;          // stud pitch, brick depth in studs, brick height
  const SR = 2.7, SH = 2.4;              // stud radius and height
  // the wall, bottom row first: [row, first stud, length in studs]
  const WALL = [
    [0, 0, 4], [0, 4, 4], [0, 8, 4],
    [1, 1, 5], [1, 6, 4],
    [2, 2, 3], [2, 5, 3], [2, 8, 2],
    [3, 3, 3], [3, 6, 2],
  ];
  const REST_LIFT = [0, 0, 0, 0, 0, 0, 0, 0, 0, 5];  // the last brick is still being set down: the rest mark

  const STUD = circ(SR, 14), STUD_IN = circ(SR - 0.7, 14);
  const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
  const cylinder = (P, front, cx, cy, z0, z1) => prism(P, front, at(STUD, cx, cy), at(STUD_IN, cx, cy), z0, z1);
  function block(P, front, x0, y0, x1, y1, z0, z1, r = 2.2, b = 1.2) {
    const [ring, inner] = rings(x0, y0, x1, y1, r, b);
    return prism(P, front, ring, inner, z0, z1);
  }
  function brickPaths(P, front, br, z0) {
    const z1 = z0 + H, studs = [];
    for (let i = 0; i < br.len; i++) for (let j = 0; j < D; j++) studs.push([br.x0 + (i + 0.5) * U, (j + 0.5) * U]);
    studs.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
    return { body: block(P, front, br.x0 + 0.15, 0.15, br.x1 - 0.15, D * U - 0.15, z0, z1), studs: studs.map(([x, y]) => cylinder(P, front, x, y, z1, z1 + SH)) };
  }

  function engine({ stage, svg, read }, value) {
    const bag = disposer();
    let lift = value;
    const bricks = WALL.map(([row, s, len], i) => ({ i, row, len, x0: s * U, x1: (s + len) * U, base: row * H, rest: REST_LIFT[i], z: tween(REST_LIFT[i]) }));
    const over = (a, b) => a.x0 < b.x1 - 0.1 && b.x0 < a.x1 - 0.1;
    bricks.forEach((a) => { a.on = bricks.filter((b) => b.row === a.row + 1 && over(a, b)); });
    const cone = (a) => [a, ...a.on.flatMap(cone)].filter((b, k, all) => all.indexOf(b) === k);

    const C = Cam(45, 0.5, 2.25);
    fit(C, [[-8, -6, -3], [116, 24, -3], [-8, 24, -3], [116, -6, -3], [27, 0, 4 * H + SH + 30], [72, 0, 4 * H + SH + 30]], 200, 168);
    const P = proj(C), front = facing(C);
    const g = mk('g', {}, svg);
    put(solid(g), block(P, front, -8, -6, 116, D * U + 6, -3, 0, 5, 1.6));
    bricks.forEach((br) => { br.g = mk('g', {}, g); br.body = solid(br.g); br.studs = Array.from({ length: br.len * D }, () => solid(br.g)); });

    const zOf = (b) => b.base + b.cur;
    function order() {
      const list = bricks.slice();
      for (let a = 1; a < list.length; a++) for (let k = a; k > 0; k--) {
        const p = list[k - 1], q = list[k];
        const swap = over(p, q) ? zOf(p) > zOf(q) : p.x0 > q.x0;
        if (swap) { list[k - 1] = q; list[k] = p; } else break;
      }
      list.forEach((b) => g.appendChild(b.g));
    }
    function draw(br) { const q = brickPaths(P, front, br, br.base + br.cur); put(br.body, q.body); q.studs.forEach((s, k) => put(br.studs[k], s)); }
    bricks.forEach((br) => { br.cur = br.rest; draw(br); });
    order();

    const B = register(stage, (_dt, now) => {
      let moving = false, changed = false;
      bricks.forEach((br) => {
        const v = tval(br.z, now);
        if (v !== br.cur) { br.cur = v; draw(br); changed = true; }
        if (!tdone(br.z, now)) moving = true;
      });
      if (changed) order();
      return moving;
    });
    bag.add(B.unregister);

    const restHull = bricks.map((br) => {
      const [ring] = rings(br.x0, 0, br.x1, D * U, 2.2, 1.2), z0 = br.base + br.rest;
      return hull(ringAt(P, ring, z0).concat(ringAt(P, ring, z0 + H + SH)));
    });
    const inside = (pt, poly) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const front2back = bricks.slice().sort((a, b) => b.base - a.base || b.x0 - a.x0);
    const hit = (pt) => { for (const br of front2back) if (inside(pt, restHull[br.i])) return br.i; return -1; };

    let act = -2;
    function setActive(a) {
      if (a === act) return;
      act = a;
      const now = performance.now(), ride = a >= 0 ? cone(bricks[a]) : [];
      bricks.forEach((br) => {
        const up = ride.includes(br);
        tset(br.z, a < 0 ? br.rest : up ? lift : 0, now, 0);
        const bright = a < 0 ? br.rest > 0 : br.i === a;
        br.body.sil.classList.toggle('hi', bright);
        br.studs.forEach((s) => s.sil.classList.toggle('hi', bright));
      });
      read.textContent = a < 0 ? 'rest' : `${D}×${bricks[a].len} · ${ride.length > 1 ? '+' + (ride.length - 1) : 'free'}`;
      B.wake();
    }
    setActive(-1);
    bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
    bag.add(() => svg.replaceChildren());
    return { set: (v) => { lift = clamp(v, 0, 30); const a = act; act = -2; setActive(a); }, destroy: bag.dispose };
  }

  /* the site's mount: same shape as the hairline library's figures, so hl-figures.js can call it */
  const LABEL = 'A wall of studded bricks: lift one and everything resting on it rides up, showing the studs that held it.';
  function bricks(stage, opts) {
    opts = opts || {}; inject(document);
    stage.setAttribute('data-hairline', 'bricks'); stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', LABEL);
    const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const read = { textContent: '' };
    const fig = engine({ stage, svg, read }, 18);
    const t = opts.play && tour ? tour(stage, [[150, 215], [215, 160], [270, 205], null]) : null;
    return { destroy() { t && t.stop && t.stop(); fig.destroy(); svg.remove(); } };
  }
  (window.OH_FIGS = window.OH_FIGS || {}).bricks = bricks;
})();
