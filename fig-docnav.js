/* Docnav: loose squares fly in from every direction and lock together into the rectangles of one navigation
   structure (a header bar, a sidebar of application sections and a content area): many separate apps becoming
   sections of one platform. Hairline figure on vendor/hairline-kernel.js; plays once. Mounted by hl-figures.js
   for <div data-hl="docnav">. */
(function () {
  if (!window.HL) return;
  const { Cam, fit, proj, facing, rrect, prism, clamp, lerp, disposer, mk, solid, put, register, inject } = HL;

  const TH = 4;                                   // slab thickness of every rectangle and square
  // the navigation structure, in plan: [u0, v0, u1, v1, highlighted?]
  const RECTS = [
    [-80, -62, 80, -50, false],                   // header bar
    [-80, -44, -40, -28, true],                   // sidebar: one section per application group
    [-80, -24, -40, -8, false],
    [-80, -4, -40, 12, false],
    [-80, 16, -40, 32, false],
    [-80, 36, -40, 52, false],
    [-34, -44, 80, 4, false],                     // content area: two panels
    [-34, 10, 80, 52, false],
  ];
  const GAP = 1.4;
  function tilesFor(r, ri) {                       // split a rectangle into near-square tiles
    const [u0, v0, u1, v1] = r, w = u1 - u0, h = v1 - v0;
    const cols = Math.max(1, Math.round(w / 16)), rows = Math.max(1, Math.round(h / 16));
    const out = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const a = u0 + (w * i) / cols, b = v0 + (h * j) / rows;
      out.push({ ri, u0: a + GAP / 2, v0: b + GAP / 2, u1: a + w / cols - GAP / 2, v1: b + h / rows - GAP / 2 });
    }
    return out;
  }

  function engine({ stage, svg }) {
    const bag = disposer();
    const C = Cam(-32, 0.52, 1.5);
    fit(C, [[-92, -74, 0], [92, 64, 0], [-92, 64, 0], [92, -74, 0], [0, 0, 40]], 200, 160);
    const P = proj(C), front = facing(C);
    const s = Math.sin(C.az), c = Math.cos(C.az), depth = (u, v) => u * s + v * c;
    const slab = (u0, v0, u1, v1, z0) => prism(P, front, rrect(u0, v0, u1, v1, 1.6), null, z0, z0 + TH);

    const g = mk('g', {}, svg);
    // the plate everything settles on
    const plate = solid(g); put(plate, prism(P, front, rrect(-90, -72, 90, 62, 5), null, -3, 0));

    // every tile gets a start point somewhere around the scene, high or low, and a stagger
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const tiles = [];
    RECTS.forEach((r, ri) => tilesFor(r, ri).forEach((t) => {
      const a = rnd() * Math.PI * 2, R = 170 + rnd() * 70;
      tiles.push({ ...t, su: Math.cos(a) * R, sv: Math.sin(a) * R, sz: 10 + rnd() * 90, delay: rnd() * 1.4 });
    }));
    const rects = RECTS.map((r, ri) => ({ r, ri, tiles: tiles.filter((t) => t.ri === ri) }));
    const items = tiles.map((t) => ({ kind: 't', t })).concat(rects.map((x) => ({ kind: 'r', x })));
    items.forEach((it) => { it.sl = solid(g); if (it.kind === 'r' && it.x.r[4]) it.sl.sil.classList.add('hi'); });

    const FLY = 1.15, SETTLE = 0.35;
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    const lastLand = (x) => Math.max(...x.tiles.map((t) => t.delay)) + FLY;
    const END = Math.max(...rects.map(lastLand)) + SETTLE + 0.1;

    function draw(clock) {
      const vis = [];
      rects.forEach((x) => {
        const fused = clamp((clock - lastLand(x)) / SETTLE, 0, 1);
        x.fused = fused;
        if (fused > 0) vis.push({ it: items.find((i) => i.x === x), d: depth((x.r[0] + x.r[2]) / 2, (x.r[1] + x.r[3]) / 2), z: 0,
          shape: slab(x.r[0], x.r[1], x.r[2], x.r[3], 0), op: fused });
      });
      tiles.forEach((t) => {
        const it = items.find((i) => i.t === t), x = rects[t.ri];
        const k = ease(clamp((clock - t.delay) / FLY, 0, 1));
        if (k <= 0 || x.fused >= 1) { it.sl.g.style.display = 'none'; return; }
        const cu = (t.u0 + t.u1) / 2, cv = (t.v0 + t.v1) / 2, hw = (t.u1 - t.u0) / 2, hh = (t.v1 - t.v0) / 2;
        const u = lerp(t.su, cu, k), v = lerp(t.sv, cv, k), z = lerp(t.sz, 0, k) + Math.sin(k * Math.PI) * 14 * (1 - k);
        vis.push({ it, d: depth(u, v), z, shape: slab(u - hw, v - hh, u + hw, v + hh, z), op: 1 - x.fused });
      });
      items.forEach((it) => { it.sl.g.style.display = 'none'; });
      vis.sort((a, b) => a.d - b.d || a.z - b.z).forEach((o) => {
        put(o.it.sl, o.shape); o.it.sl.g.style.display = ''; o.it.sl.g.style.opacity = o.op.toFixed(3); g.appendChild(o.it.sl.g);
      });
    }

    let clock = 0, started = false;
    draw(0);
    const B = register(stage, (dt) => {
      if (HL.reducedMotion && HL.reducedMotion()) { draw(END); return false; }
      if (!started) return false;
      clock = Math.min(END, clock + dt); draw(clock);
      return clock < END;
    });
    bag.add(B.unregister);
    bag.add(() => svg.replaceChildren());
    return { play: () => { started = true; B.wake(); }, destroy: bag.dispose };
  }

  const LABEL = 'Loose squares fly in from every direction and lock together into one navigation structure: a header bar, a sidebar of application sections and a content area.';
  function docnav(stage) {
    inject(document);
    stage.setAttribute('data-hairline', 'docnav'); stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', LABEL);
    const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const fig = engine({ stage, svg });
    const tm = setTimeout(() => fig.play(), 400);
    return { destroy() { clearTimeout(tm); fig.destroy(); svg.remove(); } };
  }
  (window.OH_FIGS = window.OH_FIGS || {}).docnav = docnav;
})();
