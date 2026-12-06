/* Second brain: Oscar's map of work, tools and play as a hairline figure — a plinth in four plots
   (work, AI and motion, scripts and tools, life) round a center, wired like a circuit. It turns on its own
   and tours each plot, lighting a path back to the center. Mounted for <div data-brain> (contact background).
   Drawn on vendor/hairline-kernel.js. Interactive version: the Second Brain artifact. */
(() => {
if (!window.HL) return;
const { proj, facing, rings, circ, prism, run, open, seg, rad, r2, spring, stepS, tween, tset, tval, mk, register, inject, reducedMotion, put } = HL;
inject(document);
function mountBrain(stage) {
/* ---------- the map: edit here to add nodes or packages ---------- */
const QUADS = [
  { id: "work", key: "1", name: "Work", blurb: "The day job, kept general: how products get structured, systematized and taught.", dir: [-1, -1], shape: "cube", leaves: [
    ["arch", "UX architecture", "Structure first: flows, navigation and the models under the screens."],
    ["sys", "Design systems", "Tokens, components and the rules that keep many teams consistent."],
    ["enable", "AI enablement", "Helping a design team work well with AI: playbooks, office hours, shared context."],
    ["research", "Research synthesis", "Personas, jobs to be done and pain points turned into reusable context."],
    ["proto", "Prototyping", "Working prototypes over static mocks when an idea needs to be felt."],
    ["mentor", "Mentoring", "Growing designers through critique, pairing and clean handoffs."],
    ["measure", "Measuring UX", "Showing design's effect in numbers people already track."] ] },
  { id: "ai", key: "2", name: "AI × motion", blurb: "Where generative tools meet animation and real-time 3D.", dir: [1, -1], shape: "sphere", leaves: [
    ["genui", "Generative UI", "Interfaces that assemble themselves around the task at hand."],
    ["three", "Three.js scenes", "Real-time 3D in the browser; where this map goes next."],
    ["shader", "Shaders", "Light, grain and noise written as code."],
    ["motion", "Motion studies", "Timing, easing and springs: how things ought to move."],
    ["hose", "Rubber-hose loops", "1940s cartoon cycles, redrawn with modern tools."],
    ["agents", "Agent workflows", "Multi-step AI that plans, acts and checks its own work."],
    ["prompt", "Context craft", "What to tell a model, and in what order."] ] },
  { id: "scripts", key: "3", name: "Scripts & tools", blurb: "The small machines that build, test and publish everything else.", dir: [-1, 1], shape: "slab", leaves: [
    ["pw", "Playwright checks", "Headless screenshots and tests before anything ships."],
    ["gha", "GitHub Actions", "Push to publish: pages build and deploy themselves."],
    ["mcp", "MCP connectors", "Wiring AI to the tools that already hold the data."],
    ["skills", "Skill files", "Reusable markdown that teaches an agent a job."],
    ["svg", "SVG kernels", "Hairline, and the line-art library growing past it."],
    ["pub", "Publishing pipeline", "From a local draft to a live page in one step."] ] },
  { id: "life", key: "4", name: "Life", blurb: "Everything outside work that keeps the rest interesting.", dir: [1, 1], shape: "disc", leaves: [
    ["reddit", "Reddit", "Rabbit holes, side projects, and the 3D second-brain threads that started this map."],
    ["toons", "1940s cartoons", "Fleischer and Warner Bros. rubber-hose animation."],
    ["chars", "Character design", "Inventing characters and small games for fun."],
    ["bocce", "Bocce", "Long afternoons and small arguments about distance."],
    ["family", "Family", "Kids, home, and time together."],
    ["home", "Home projects", "The house and its endless list."] ] },
];
const CROSS = [["ai.hose", "life.toons"], ["ai.motion", "life.chars"], ["scripts.svg", "work.sys"], ["scripts.pw", "work.proto"],
  ["scripts.skills", "work.enable"], ["life.reddit", "ai.three"], ["ai.agents", "scripts.mcp"], ["ai.prompt", "work.research"]];
const TOUR = { work: ["sys", "enable", "proto"], ai: ["three", "hose", "agents"], scripts: ["svg", "pw", "mcp"], life: ["reddit", "toons", "bocce"] };

/* ---------- build ---------- */
const nodes = [], byId = {}, links = [];
const add = (n) => { n.rise = tween(0, 4000); n.lift = spring(0, { k: 4, c: 4 }); nodes.push(n); byId[n.id] = n; return n; };
const core = add({ id: "core", kind: "core", name: "Oscar", note: "The center: one person, four territories, and the links between them.", q: null, h: 11 });
QUADS.forEach((q, qi) => {
  q.cx = q.dir[0] * 70; q.cy = q.dir[1] * 70; q.qi = qi;
  q.open = spring(0, { k: 1.5, c: 2.45 }); q.raise = spring(0, { k: 1.5, c: 2.45 });
  q.hub = add({ id: q.id, kind: "hub", name: q.name, note: q.blurb, q, qi, h: 7.5 });
  links.push({ a: core, b: q.hub, kind: "trunk" });
  const n = q.leaves.length, base = Math.atan2(-q.dir[1], -q.dir[0]) + Math.PI / n;
  q.kids = q.leaves.map(([lid, name, note], i) => {
    const leaf = add({ id: q.id + "." + lid, kind: "leaf", name, note, q, qi, i, h: 5, shape: q.shape,
      a: base + (i / n) * Math.PI * 2, z0: 20 + ((i * 3 + qi * 2) % 5) * 9 });
    links.push({ a: q.hub, b: leaf, kind: "branch" });
    return leaf;
  });
});
CROSS.forEach(([a, b]) => links.push({ a: byId[a], b: byId[b], kind: "cross" }));
nodes.forEach((n) => { n.links = links.filter((l) => l.a === n || l.b === n); });

/* ---------- stage ---------- */
const svg = mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, stage);
const gFloor = mk("g", {}, svg), gLinks = mk("g", {}, svg), gNodes = mk("g", {}, svg);
const solidIn = (parent) => { const g = mk("g", {}, parent); return { g, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) }; };
const ballIn = (parent) => { const g = mk("g", {}, parent); return { g, sil: mk("ellipse", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) }; };
const plinth = solidIn(gFloor);
QUADS.forEach((q) => { q.tile = solidIn(gFloor); });
links.forEach((l) => { l.el = mk("path", { class: l.kind === "cross" ? "nf dash lo" : "nf" }, gLinks); });
nodes.forEach((n) => {
  if (n.kind === "leaf") { n.drop = mk("path", { class: "nf dash lo" }, gLinks); n.foot = mk("ellipse", { class: "dot off" }, gLinks); }
  if (n.kind === "core") { const g = mk("g", {}, gNodes); n.el = { g }; n.ped = solidIn(g); n.ball = ballIn(g); }
  else if (n.shape === "sphere") n.el = ballIn(gNodes);
  else n.el = solidIn(gNodes);
});
const pulses = Array.from({ length: 14 }, () => ({ el: mk("ellipse", { class: "dot m", rx: 2, ry: 2, opacity: 0 }, gLinks), l: null, t0: 0 }));

const PL = circ(176, 128), PLin = circ(170, 128);
const at = (ring, cx, cy, s = 1) => ring.map((p) => ({ ...p, u: p.u * s + cx, v: p.v * s + cy }));
const UNIT = circ(1, 40), DISC = circ(1, 32);


/* ---------- camera: a fixed 400 x 320 stage, like every hairline figure ---------- */
const W = 400, H = 320, S0 = 1.0;
let board = null;
const wake = () => board && board.wake();
const SLOW = { k: 0.8, c: 1.8 }; /* a crawl: the camera takes about ten seconds to settle */
const cam = { az: spring(45, SLOW), S: spring(S0, SLOW), cx: spring(0, SLOW), cy: spring(0, SLOW), cz: spring(16, SLOW) };
const C = { az: 0, k: 0.5, S: S0, ox: 0, oy: 0 };
let focusQ = null, hoverN = null, selN = null;
const wrap = (d) => ((d + 540) % 360) - 180;
function aim() {
  const t = focusQ ? { cx: focusQ.cx * 0.72, cy: focusQ.cy * 0.72, cz: 24, S: S0 * 1.45 } : { cx: 0, cy: 0, cz: 16, S: S0 };
  for (const k of ["cx", "cy", "cz", "S"]) cam[k].t = t[k];
  if (focusQ) { const want = (Math.atan2(focusQ.cx, focusQ.cy) * 180) / Math.PI + 28; cam.az.t = cam.az.x + wrap(want - cam.az.x); }
}
function focus(q) { focusQ = q; QUADS.forEach((o) => { o.open.t = o === q ? 1 : 0; o.raise.t = o === q ? 1 : 0; }); aim(); wake(); }

/* ---------- the tour: overview, then each plot and three of its nodes ---------- */
const steps = [["ov", null, 24000]];
QUADS.forEach((q) => { steps.push(["q", q, 14000]); TOUR[q.id].forEach((k) => steps.push(["n", byId[q.id + "." + k], 9000])); });
const tour = { i: 0, until: 0 };
function tourTick(now) {
  if (now < tour.until) return;
  tour.i = (tour.i + 1) % steps.length; const s = steps[tour.i];
  if (s[0] === "ov") { focus(null); selN = null; } else if (s[0] === "q") { focus(s[1]); selN = s[1].hub; } else selN = s[1];
  tour.until = now + s[2];
}

function place3(n, now) {
  const rise = tval(n.rise, now), bob = reducedMotion() ? 0 : Math.sin(now / 6000 + (n.i || 0) * 1.7 + (n.qi || 0)) * 1.2;
  const lift = n.lift.x;
  if (n.kind === "core") return [0, 0, 34 * rise + lift + 4];
  const q = n.q, tileTop = 2.5 + q.raise.x * 3;
  if (n.kind === "hub") return [q.cx, q.cy, tileTop + (30 - tileTop) * rise + lift];
  const o = q.open.x, r = 38 + 9 * o;
  return [q.cx + Math.cos(n.a) * r, q.cy + Math.sin(n.a) * r, tileTop + (n.z0 + 14 * o) * rise + bob * rise + lift];
}

let order = "";
const cls = (el, c) => { if (el.__c !== c) { el.setAttribute("class", c); el.__c = c; } };
const dAttr = (el, d) => { if (el.__d !== d) { el.setAttribute("d", d); el.__d = d; } };

function ball(el, P, x, y, z, R) {
  const c = P(x, y, z);
  el.sil.setAttribute("cx", r2(c[0])); el.sil.setAttribute("cy", r2(c[1]));
  el.sil.setAttribute("rx", r2(R * C.S)); el.sil.setAttribute("ry", r2(R * C.S));
  const front = facing(C);
  dAttr(el.cr, open(run(UNIT, front).map((q) => P(x + q.u * R, y + q.v * R, z))));
}

function frame(dt, now) {
  const rm = reducedMotion();
  const idle = !focusQ && !rm;
  if (idle) cam.az.t += dt * 0.6;
  let moving = false;
  for (const k in cam) moving = stepS(cam[k], dt) || moving;
  QUADS.forEach((q) => { moving = stepS(q.open, dt) || moving; moving = stepS(q.raise, dt) || moving; });
  const active = hoverN || selN;
  const litN = new Set(), litL = new Set();
  if (active) {
    litN.add(active);
    if (active.kind === "leaf") { litN.add(active.q.hub); litN.add(core); }
    if (active.kind === "hub") litN.add(core);
    active.links.forEach((l) => { if (active.kind !== "hub" || l.kind === "trunk" || l.kind === "branch") litL.add(l); });
    if (active.kind === "leaf") links.forEach((l) => { if (l.kind === "trunk" && l.b === active.q.hub) litL.add(l); });
  }
  nodes.forEach((n) => { n.lift.t = n === active ? 7 : 0; moving = stepS(n.lift, dt) || moving; });

  C.az = rad(cam.az.x); C.S = cam.S.x; C.ox = 0; C.oy = 0;
  let P = proj(C); const c0 = P(cam.cx.x, cam.cy.x, cam.cz.x);
  C.ox = W / 2 - c0[0]; C.oy = H * 0.5 - c0[1]; P = proj(C);
  const front = facing(C), sa = Math.sin(C.az), ca = Math.cos(C.az);
  const depth = (x, y) => x * sa + y * ca;

  // floor
  put(plinth, prism(P, front, PL, PLin, -7, 0));
  QUADS.forEach((q) => {
    const x0 = q.dir[0] < 0 ? -122 : 12, x1 = q.dir[0] < 0 ? -12 : 122, y0 = q.dir[1] < 0 ? -122 : 12, y1 = q.dir[1] < 0 ? -12 : 122;
    const [r, i] = rings(x0, y0, x1, y1, 12, 2.4);
    put(q.tile, prism(P, front, r, i, 0, 2.5 + q.raise.x * 3));
    cls(q.tile.g, focusQ && focusQ !== q ? "dim" : "");
  });
  const tileOrder = QUADS.slice().sort((a, b) => depth(a.cx, a.cy) - depth(b.cx, b.cy));
  tileOrder.forEach((q) => gFloor.appendChild(q.tile.g));

  // nodes
  nodes.forEach((n) => { n.p = place3(n, now); n.d = depth(n.p[0], n.p[1]) + n.p[2] * 0.002; n.s = P(n.p[0], n.p[1], n.p[2]); });
  nodes.forEach((n) => {
    const [x, y, z] = n.p, h = n.h, lit = litN.has(n);
    const far = focusQ && n.q !== focusQ && !lit;
    if (n.kind === "core") {
      const [r, i] = [at(UNIT, 0, 0, 13), at(UNIT, 0, 0, 11.4)];
      put(n.ped, prism(P, front, r, i, 0, Math.max(0.5, z - 14)));
      ball(n.ball, P, x, y, z, 11);
      cls(n.ball.sil, !active || active === n ? "hi" : "sil");
      cls(n.el.g, far ? "dim" : "");
    } else if (n.kind === "hub") {
      const q = n.q, tileTop = 2.5 + q.raise.x * 3;
      put(n.el, prism(P, front, at(UNIT, x, y, h), at(UNIT, x, y, h - 1.3), tileTop, z));
      cls(n.el.sil, n === active ? "hi" : "sil");
      cls(n.el.g, far ? "dim" : "");
    } else {
      if (n.shape === "sphere") ball(n.el, P, x, y, z, h * 1.15);
      else if (n.shape === "cube") { const [r, i] = rings(x - h, y - h, x + h, y + h, 1.8, 1); put(n.el, prism(P, front, r, i, z - h, z + h)); }
      else if (n.shape === "slab") { const [r, i] = rings(x - h * 1.5, y - h, x + h * 1.5, y + h, 1.6, 0.9); put(n.el, prism(P, front, r, i, z - h * 0.45, z + h * 0.45)); }
      else put(n.el, prism(P, front, at(DISC, x, y, h * 1.25), at(DISC, x, y, h * 1.25 - 1), z - h * 0.55, z + h * 0.55));
      cls(n.el.sil, n === active ? "hi" : "sil");
      cls(n.el.g, far ? "dim" : "");
      const tileTop = 2.5 + n.q.raise.x * 3, bottom = z - (n.shape === "slab" ? h * 0.45 : n.shape === "disc" ? h * 0.55 : h * 1.1);
      dAttr(n.drop, seg(P(x, y, tileTop), P(x, y, Math.max(tileTop, bottom))));
      cls(n.drop, far ? "nf dash lo dim" : lit ? "nf dash" : "nf dash lo");
      const f = P(x, y, tileTop); n.foot.setAttribute("cx", r2(f[0])); n.foot.setAttribute("cy", r2(f[1]));
      n.foot.setAttribute("rx", r2(1.6 * C.S)); n.foot.setAttribute("ry", r2(0.8 * C.S));
    }
  });
  const sorted = nodes.slice().sort((a, b) => a.d - b.d), key = sorted.map((n) => n.id).join();
  if (key !== order) { order = key; sorted.forEach((n) => gNodes.appendChild(n.el.g)); }

  // links
  const top = (n) => n.kind === "hub" ? n.p : n.p;
  links.forEach((l) => {
    dAttr(l.el, seg(P(...top(l.a)), P(...top(l.b))));
    const lit = litL.has(l), far = focusQ && !lit && (l.a.q !== focusQ || l.b.q !== focusQ) && !(l.kind === "trunk" && l.b.q === focusQ);
    cls(l.el, l.kind === "cross" ? (lit ? "nf dash hi" : far ? "nf dash lo dim" : "nf dash lo") : lit ? "nf hi" : far ? "nf dim" : "nf");
  });

  // pulses: signals running outward along the tree
  if (!rm) {
    for (const p of pulses) {
      if (!p.l && Math.random() < dt * 0.12) {
        const pool = links.filter((l) => l.kind !== "cross" && (!focusQ || l.b.q === focusQ || Math.random() < 0.15));
        p.l = pool[(Math.random() * pool.length) | 0]; p.t0 = now; p.dur = 6000 + Math.random() * 3000;
      }
    }
  }
  for (const p of pulses) {
    if (!p.l) continue;
    const t = (now - p.t0) / p.dur;
    if (t >= 1 || rm) { p.l = null; p.el.setAttribute("opacity", 0); continue; }
    const a = p.l.a.p, b = p.l.b.p, q = P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
    p.el.setAttribute("cx", r2(q[0])); p.el.setAttribute("cy", r2(q[1]));
    p.el.setAttribute("opacity", r2(Math.sin(t * Math.PI)));
    cls(p.el, litL.has(p.l) ? "dot" : "dot m");
  }

  tourTick(now);
  return true;
}


const t0 = performance.now() + 150;
tset(core.rise, 1, t0, 0);
QUADS.forEach((q) => { tset(q.hub.rise, 1, t0, 200 + q.qi * 110); q.kids.forEach((k) => tset(k.rise, 1, t0, 520 + q.qi * 140 + k.i * 70)); });
tour.until = t0 + 24000;
board = register(stage, frame);
return () => { board.unregister(); svg.remove(); };
}
const slots = [...document.querySelectorAll("[data-brain]")];
const go = (el) => { if (el.dataset.on) return; el.dataset.on = "1"; try { mountBrain(el); } catch (e) { el.hidden = true; console.error(e); } };
if ("IntersectionObserver" in window) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); go(e.target); } }), { rootMargin: "200px" }); slots.forEach((s) => io.observe(s)); } else slots.forEach(go);
})();
