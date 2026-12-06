/* Mic: a 1940s broadcast microphone on a desk stand (hairline figure, drawn on vendor/hairline-kernel.js).
   The ribbed capsule sits in a yoke on a weighted base. Point at it (or let the tour pass) and it picks up:
   the ribs ripple up the capsule and sound arcs travel out in front of it.
   Mounted by hl-figures.js for <div data-hl="mic">. */
(function () {
  if (!window.HL) return;
  const { Cam, fit, proj, facing, rrect, circ, prism, open, r2, clamp, disposer, mk, solid, put, register, pointer, tour, inject } = HL;

  const Z0 = 66, Z1 = 150, N = 15, ZC = (Z0 + Z1) / 2, HH = (Z1 - Z0) / 2;   // capsule span and slice count
  const W = 22, DP = 14;                                                       // capsule half width / half depth
  const BAND = 7;                                                              // the nameplate slice

  function engine({ stage, svg }) {
    const bag = disposer();
    const C = Cam(-32, 0.42, 1.9);
    fit(C, [[-34, -34, 0], [34, 34, 0], [-34, 34, 0], [34, -34, 0], [0, 0, Z1 + 2]], 200, 160);
    const P = proj(C), front = facing(C);
    const s = Math.sin(C.az), c = Math.cos(C.az), depth = (u, v) => u * s + v * c;
    const g = mk('g', {}, svg);
    const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
    const cyl = (R, cx, cy, z0, z1, n = 48, inset = 0) => prism(P, front, at(circ(R, n), cx, cy), inset ? at(circ(R - inset, n), cx, cy) : null, z0, z1);
    const box = (u0, v0, u1, v1, r, z0, z1, b = 0) => prism(P, front, rrect(u0, v0, u1, v1, r), b ? rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(0.3, r - b)) : null, z0, z1);

    // cable on the desk, running out from behind the base
    const cab = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40, a = -2.2 + t * 2.9, rr = 30 + t * 34;
      cab.push(P(-6 + Math.cos(a) * rr * 1.25, 18 + Math.sin(a) * rr * 0.9 + t * 20, 0));
    }
    mk('path', { d: open(cab), class: 'nf lo' }, g);

    // weighted base, step, stem and collar
    put(solid(g), cyl(34, 0, 0, 0, 6, 72, 3));
    put(solid(g), cyl(19, 0, 0, 6, 10, 56, 2));
    put(solid(g), cyl(3.2, 0, 0, 10, 54, 24));
    put(solid(g), cyl(6, 0, 0, 50, 56, 32, 1));
    put(solid(g), box(-31, -3.2, 31, 3.2, 3, 56, 60, 1));

    // the yoke posts and their knobs: the far one behind the capsule, the near one in front
    const sideFar = depth(-1, 0) < depth(1, 0) ? -1 : 1;
    const post = (side) => { const sg = mk('g', {}, null); return sg; };
    const backG = mk('g', {}, g), capG = mk('g', {}, g), frontG = mk('g', {}, g), waveG = mk('g', {}, g);
    [[sideFar, backG], [-sideFar, frontG]].forEach(([side, gg]) => {
      put(solid(gg), box(side > 0 ? 25 : -31, -3.2, side > 0 ? 31 : -25, 3.2, 2.2, 60, 112));
      put(solid(gg), cyl(5.2, side * 34, 0, 100, 106, 32, 1.4));
    });

    // capsule: stacked slices, each one's lower front edge reads as a grille rib
    const prof = (z) => { const t = clamp((z - ZC) / HH, -1, 1), q = 2.8; return Math.pow(1 - Math.pow(Math.abs(t), q), 1 / q); };
    const slices = Array.from({ length: N }, (_, i) => { const sl = solid(capG); if (i === BAND) { sl.sil.classList.add('hi'); } return sl; });
    const top = solid(capG);
    const dz = (Z1 - Z0) / N;
    function drawCapsule(phase, amp) {
      for (let i = 0; i < N; i++) {
        const z0 = Z0 + i * dz + Math.sin(phase - i * 0.75) * amp * (i ? 1 : 0), z1 = Z0 + (i + 1) * dz + Math.sin(phase - (i + 1) * 0.75) * amp;
        const k = Math.max(0.18, prof(z0 + dz * 0.5)), w = W * k + (i === BAND ? 1.2 : 0), d = DP * k + (i === BAND ? 0.8 : 0);
        put(slices[i], box(-w, -d, w, d, Math.min(w, d) * 0.92, z0, z1));
      }
      const k = Math.max(0.18, prof(Z1 - 2)), w = W * k * 0.8, d = DP * k * 0.8;
      put(top, box(-w, -d, w, d, Math.min(w, d) * 0.9, Z1 - 1 + Math.sin(phase - N * 0.75) * amp, Z1 + 1 + Math.sin(phase - N * 0.75) * amp, 1.2));
    }

    // sound arcs travelling out in front of the capsule
    const fa = Math.atan2(c, s), ARCS = 3;
    const arcs = Array.from({ length: ARCS }, () => mk('path', { class: 'nf hi' }, waveG));
    function drawArcs(t, on) {
      for (let j = 0; j < ARCS; j++) {
        const p = ((t + j / ARCS) % 1), R = 28 + p * 46, pts = [];
        for (let k = 0; k <= 24; k++) { const a = fa - 0.75 + 1.5 * k / 24; pts.push(P(Math.cos(a) * R, Math.sin(a) * R, ZC + 8)); }
        arcs[j].setAttribute('d', open(pts));
        arcs[j].style.opacity = r2(on * Math.sin(Math.PI * p) * 0.95);
      }
    }

    let amp = 0, target = 0, phase = 0, wt = 0;
    drawCapsule(0, 0); drawArcs(0, 0);
    const B = register(stage, (dt) => {
      amp += (target - amp) * Math.min(1, dt * 5);
      if (amp < 0.004 && target === 0) { amp = 0; drawCapsule(0, 0); drawArcs(0, 0); return false; }
      phase += dt * 9; wt = (wt + dt * 0.55) % 1;
      drawCapsule(phase, amp * 1.6); drawArcs(wt, clamp(amp, 0, 1));
      return true;
    });
    bag.add(B.unregister);
    const on = (v) => { target = v; B.wake(); };
    bag.add(pointer(stage, { move: (p) => on(clamp(1.25 - Math.hypot(p[0] - 200, p[1] - 130) / 190, 0.35, 1)), leave: () => on(0) }));
    bag.add(() => svg.replaceChildren());
    return { destroy: bag.dispose };
  }

  const LABEL = 'A 1940s broadcast microphone on a desk stand. Point at it and the capsule picks up: its ribs ripple and sound travels out in front.';
  function mic(stage, opts) {
    opts = opts || {}; inject(document);
    stage.setAttribute('data-hairline', 'mic'); stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', LABEL);
    const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const fig = engine({ stage, svg });
    const t = opts.play && tour ? tour(stage, [[200, 120], [230, 150], null]) : null;
    return { destroy() { t && t.stop && t.stop(); fig.destroy(); svg.remove(); } };
  }
  (window.OH_FIGS = window.OH_FIGS || {}).mic = mic;
})();
