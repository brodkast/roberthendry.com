/* Silos: five separate silos on a plate, then one larger silo rises among them and pipes join it to every one
   (hairline figure, drawn on vendor/hairline-kernel.js). It plays on its own: apart, joined, hold, apart again.
   Pointing at it joins them and holds. Mounted by hl-figures.js for <div data-hl="silos">. */
(function () {
  if (!window.HL) return;
  const { Cam, fit, proj, facing, rrect, circ, prism, poly, ringAt, run, open, clamp, lerp, disposer, mk, solid, put, register, pointer, inject } = HL;

  const N = 5, RAD = 66, SR = 12, SH = 44, CR = 21, CH = 74, PZ = 26, PW = 2.6;
  function engine({ stage, svg }) {
    const bag = disposer();
    const C = Cam(-30, 0.5, 1.45);
    fit(C, [[-90, -90, 0], [90, 90, 0], [-90, 90, 0], [90, -90, 0], [0, 0, CH + CR * 0.8]], 200, 162);
    const P = proj(C), front = facing(C);
    const s = Math.sin(C.az), c = Math.cos(C.az), depth = (u, v) => u * s + v * c;
    const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
    const cyl = (R, cx, cy, z0, z1, inset = 0) => prism(P, front, at(circ(R, 64), cx, cy), inset ? at(circ(R - inset, 64), cx, cy) : null, z0, z1);
    // a silo: barrel, a band, and a dome of shrinking rings
    function silo(sl, R, cx, cy, H) {
      put(sl[0], cyl(R, cx, cy, 0, H));
      const fr = run(at(circ(R, 64), cx, cy), front), hb = H * 0.32; put(sl[1], { sil: '', crease: open(ringAt(P, fr, hb)) + open(ringAt(P, fr, hb + 3)) });
      const steps = [[0.86, 0.14], [0.62, 0.26], [0.34, 0.34]];
      let z = H;
      steps.forEach(([k, dz], i) => { const z1 = H + R * dz * 1.6; put(sl[2 + i], cyl(R * k + 0.6, cx, cy, z, z1)); z = z1; });
    }
    const silParts = () => Array.from({ length: 5 }, () => null);
    // a pipe as a narrow box running from radius r0 to r1 along angle a
    function pipe(a, r0, r1, z) {
      const du = Math.cos(a), dv = Math.sin(a), nu = -dv, nv = du;
      const pts = [[r0, -PW], [r1, -PW], [r1, PW], [r0, PW]].map(([r, w]) => ({ u: du * r + nu * w, v: dv * r + nv * w }));
      const norms = [[-nu, -nv], [du, dv], [nu, nv], [-du, -dv]];
      const ring = pts.map((p, i) => ({ ...p, nu: norms[i][0], nv: norms[i][1] }));
      return prism(P, front, ring, null, z - PW, z + PW);
    }

    const g = mk('g', {}, svg);
    const items = [];
    const ang = Array.from({ length: N }, (_, i) => -Math.PI / 2 + i * 2 * Math.PI / N + 0.3);
    ang.forEach((a, i) => { const u = Math.cos(a) * RAD, v = Math.sin(a) * RAD; items.push({ kind: 'silo', i, u, v, d: depth(u, v) }); items.push({ kind: 'pipe', i, a, d: depth(Math.cos(a) * RAD * 0.5, Math.sin(a) * RAD * 0.5) }); });
    items.push({ kind: 'hub', d: 0.01 });
    items.sort((x, y) => x.d - y.d);
    items.forEach((it) => {
      it.g = mk('g', {}, g);
      it.sl = it.kind === 'pipe' ? [solid(it.g)] : Array.from({ length: 5 }, () => solid(it.g));
      if (it.kind === 'pipe' || it.kind === 'hub') it.sl.forEach((x) => x.sil.classList.add('hi'));
    });
    items.filter((it) => it.kind === 'silo').forEach((it) => silo(it.sl, SR, it.u, it.v, SH));

    let t = 0, target = 0, held = false, clock = 0;
    function draw() {
      const rise = clamp(t / 0.55, 0, 1), reach = clamp((t - 0.5) / 0.5, 0, 1);
      items.forEach((it) => {
        if (it.kind === 'hub') {
          it.g.style.display = rise < 0.02 ? 'none' : '';
          if (rise >= 0.02) silo(it.sl, CR, 0, 0, CH * (0.25 + 0.75 * rise));
        } else if (it.kind === 'pipe') {
          it.g.style.display = reach < 0.02 ? 'none' : '';
          if (reach >= 0.02) put(it.sl[0], pipe(it.a, CR - 1, lerp(CR - 1, RAD - SR + 0.5, reach), PZ));
        }
      });
    }
    draw();
    // the story loops: apart (2.2 s) -> join -> hold (4.5 s) -> apart
    const B = register(stage, (dt) => {
      clock += dt;
      if (HL.reducedMotion && HL.reducedMotion()) { if (t !== 1) { t = 1; draw(); } return false; }
      if (!held) { const cyc = clock % 9.4; target = cyc > 2.2 && cyc < 8.2 ? 1 : 0; }
      const nt = t + clamp(target - t, -dt / 1.1, dt / 1.6);
      if (nt !== t) { t = nt; draw(); }
      return true;
    });
    bag.add(B.unregister);
    bag.add(pointer(stage, { move: () => { held = true; target = 1; B.wake(); }, leave: () => { held = false; clock = 2.3; B.wake(); } }));
    bag.add(() => svg.replaceChildren());
    return { destroy: bag.dispose };
  }

  const LABEL = 'Five separate silos stand apart; then one larger silo rises among them and pipes join it to all five.';
  function silos(stage) {
    inject(document);
    stage.setAttribute('data-hairline', 'silos'); stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', LABEL);
    const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const fig = engine({ stage, svg });
    return { destroy() { fig.destroy(); svg.remove(); } };
  }
  (window.OH_FIGS = window.OH_FIGS || {}).silos = silos;
})();
