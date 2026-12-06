/* Heat: a desktop monitor showing a page with a colourised eye-tracking heat map over it (hairline figure,
   drawn on vendor/hairline-kernel.js). The page is a quiet wireframe; once the figure is on screen the heat
   blooms in where people looked, hottest first, and then holds. Mounted by hl-figures.js for <div data-hl="heat">. */
(function () {
  if (!window.HL) return;
  const { Cam, fit, proj, facing, rrect, prism, open, mk, solid, put, register, disposer, inject } = HL;

  function engine({ stage, svg }) {
    const bag = disposer();
    const C = Cam(-32, 0.42, 1.62);
    fit(C, [[-84, -18, 0], [84, 18, 0], [-84, 0, 134], [84, 0, 134], [-30, 20, 0], [30, 20, 0]], 200, 160);
    const P = proj(C), front = facing(C);
    const box = (u0, v0, u1, v1, r, z0, z1, b = 0.8) => prism(P, front, rrect(u0, v0, u1, v1, r), rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(0.3, r - b)), z0, z1);
    const g = mk('g', {}, svg);
    // stand: foot, neck, then the display (bezel slab and the recessed screen)
    put(solid(g), box(-34, -16, 34, 18, 6, 0, 3, 1.4));
    put(solid(g), box(-5, -3, 5, 4, 2, 3, 36));
    put(solid(g), box(-80, -4, 80, 3, 3, 30, 132, 1.4));
    const U0 = -74, U1 = 74, Z0 = 36, Z1 = 126, V = 3.6;
    put(solid(g), box(U0, 2.6, U1, V, 1, Z0, Z1, 0.3));

    // the screen face as a flat, affinely mapped 100 x 60 canvas
    const o = P(U0, V, Z1), ax = P(U1, V, Z1), ay = P(U0, V, Z0);
    const W = 100, H = 60, m = [(ax[0] - o[0]) / W, (ax[1] - o[1]) / W, (ay[0] - o[0]) / H, (ay[1] - o[1]) / H, o[0], o[1]];
    const defs = mk('defs', {}, svg);
    const cp = mk('clipPath', { id: 'hl-heat-clip' }, defs); mk('rect', { x: 0, y: 0, width: W, height: H }, cp);
    const stops = [['#e5342a', .85], ['#f5a524', .6], ['#f7e24a', .38], ['#4fbf6a', .2], ['#3b7fd9', 0]];
    const grad = mk('radialGradient', { id: 'hl-heat-g' }, defs);
    stops.forEach(([c, a], i) => mk('stop', { offset: (i / (stops.length - 1)).toFixed(2), 'stop-color': c, 'stop-opacity': a }, grad));
    const face = mk('g', { transform: 'matrix(' + m.map((x) => x.toFixed(4)).join(',') + ')', 'clip-path': 'url(#hl-heat-clip)' }, g);
    // a page in wireframe: header bar, hero, three cards, text lines
    const ln = (x0, y0, x1, y1, cls = 'nf lo') => mk('path', { d: open([[x0, y0], [x1, y1]]), class: cls, 'vector-effect': 'non-scaling-stroke' }, face);
    const rc = (x, y, w, h) => mk('rect', { x, y, width: w, height: h, rx: 1.2, class: 'nf lo', 'vector-effect': 'non-scaling-stroke' }, face);
    rc(3, 3, 94, 6); ln(6, 6, 16, 6, 'nf'); ln(60, 6, 68, 6); ln(71, 6, 79, 6); ln(82, 6, 92, 6);
    rc(3, 12, 94, 20); ln(8, 18, 46, 18, 'nf'); ln(8, 22, 40, 22); ln(8, 25, 36, 25); rc(8, 27, 14, 3);
    [3, 35, 67].forEach((x) => { rc(x, 35, 30, 14); ln(x + 3, 52, x + 25, 52); ln(x + 3, 55, x + 19, 55); });
    // the heat: blobs that bloom in where eyes landed, hottest first
    const spots = [[14, 19, 15], [24, 28, 9], [74, 6, 8], [18, 42, 10], [50, 42, 8], [82, 42, 7], [34, 21, 8], [12, 6, 6]];
    const blobs = spots.map(([cx, cy, r], i) => ({ el: mk('ellipse', { cx, cy, rx: 0, ry: 0, style: 'fill:url(#hl-heat-g);stroke:none;mix-blend-mode:multiply' }, face), r, d: i * 0.22 }));
    let t = 0, started = false;
    const ease = (x) => 1 - Math.pow(1 - x, 3), END = 0.22 * spots.length + 1.2;
    function draw(c) { blobs.forEach((b) => { const k = ease(Math.min(1, Math.max(0, (c - b.d) / 1.1))); b.el.setAttribute('rx', (b.r * k).toFixed(2)); b.el.setAttribute('ry', (b.r * 0.82 * k).toFixed(2)); }); }
    draw(0);
    const B = register(stage, (dt) => {
      if (HL.reducedMotion && HL.reducedMotion()) { draw(END); return false; }
      if (!started) return false;
      t = Math.min(END, t + dt); draw(t); return t < END;
    });
    bag.add(B.unregister);
    bag.add(() => svg.replaceChildren());
    return { play: () => { started = true; B.wake(); }, destroy: bag.dispose };
  }

  const LABEL = 'A desktop monitor showing a web page with an eye-tracking heat map blooming over it: hottest on the hero headline, cooling over the cards.';
  function heat(stage) {
    inject(document);
    stage.setAttribute('data-hairline', 'heat'); stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', LABEL);
    const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const fig = engine({ stage, svg });
    const tm = setTimeout(() => fig.play(), 600);
    return { destroy() { clearTimeout(tm); fig.destroy(); svg.remove(); } };
  }
  (window.OH_FIGS = window.OH_FIGS || {}).heat = heat;
})();
