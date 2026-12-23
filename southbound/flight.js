// Realistic flight for Southbound. The page loads this file only when Realistic flight is chosen.
// Rapier (rapier.js, Apache 2.0) moves one body, the craft, and works out its collisions with the solid things near it.
// The forces on that body are worked out here: thrust, gravity and drag for the drone; lift, drag, gravity and wingbeats for the goose.
// Lengths are metres, times seconds, angles radians. Forward is -z, up is +y, and a positive turn or bank is to the left.
import RAPIER from './rapier.js';

const G0 = 9.8, R = .85, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ----- drone -----
// A racing drone pushes about five times its own weight, so a level hover sits near a fifth of full throttle.
// The drag is that of a slim speed-record frame: flat out it nears 120 m/s, and 92 m/s when it levels itself.
const DRONE = { thrust: 5 * G0, drag: .0035, levelSpeed: 92, levelPush: 42, coast: 12, camera: .38 };
// ----- goose -----
// Twice as fast as a real goose, and strong enough to turn at that speed. Best glide 13 to 1 at 34 m/s. Below the stall speed the wings cannot carry the bird, and it sinks.
const GOOSE = { best: 34, ratio: 13, stall: 13, maxLift: 6.5 * G0, bank: 1.3, push: 16, top: 63 };
const K0 = G0 / (2 * GOOSE.ratio * GOOSE.best ** 2), K1 = GOOSE.best ** 2 / (2 * GOOSE.ratio * G0);

// Stick to turn rate, in the shape FPV pilots know: gentle around the middle, fast at the edge.
// rate = centre rate * stick / (1 - |stick| * super), with expo flattening the middle. Full stick is about 660 degrees a second.
export function stickRate(x, { rc = 1, sup = .7, expo = .2 } = {}) {
  const a = Math.min(1, Math.abs(x)), soft = x * (1 - expo + expo * a ** 3);
  return 200 * rc * soft / (1 - a * sup) * Math.PI / 180;
}
const ROLL = { rc: 1, sup: .7, expo: .2 }, YAW = { rc: 1, sup: .55, expo: .1 };
// The stick springs back to the middle, so the middle is hover, up is everything the motors have and down is none.
export const throttle = t => t >= 0 ? .2 + .8 * Math.pow(t, 1.3) : .2 * (1 + t);

export async function makeFlight(T, api) {
  await RAPIER.init();
  const { P } = api, world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setCanSleep(false));
  body.setEnabledRotations(true, true, true, true);
  world.createCollider(RAPIER.ColliderDesc.ball(R).setMass(1).setRestitution(.35).setFriction(.4), body);

  const v = new T.Vector3(), a = new T.Vector3(), up = new T.Vector3(), fwd = new T.Vector3(), rt = new T.Vector3(), want = new T.Vector3(), t1 = new T.Vector3();
  const q = new T.Quaternion(), qt = new T.Quaternion(), m4 = new T.Matrix4(), eu = new T.Euler(0, 0, 0, 'YXZ');
  // what this file last wrote to P; anything different at the next step was changed by the game (a bump, a lift-off, a new place)
  const last = { x: 0, y: 0, z: 0, vy: 0, spd: 0, h: 0 };
  let live = false, dy = 0, bank = 0, thr = .2, still = 0, kind = -1, stallT = 0, manual = false;
  const rates = new T.Vector3();

  // ----- solid things near the craft -----
  const near = new Map(); let cx = 1e9, cz = 1e9, age = 0;
  function prism(o) {
    const pts = []; for (let i = 0; i < o.r.length; i += 2) pts.push(new T.Vector2(o.r[i], o.r[i + 1]));
    const holes = (o.hs || []).map(h => { const p = []; if (typeof h[0] === 'number') for (let i = 0; i < h.length; i += 2) p.push(new T.Vector2(h[i], h[i + 1])); else for (const c of h) p.push(new T.Vector2(c[0], c[1])); return p });
    const V = [], I = [], loops = [pts, ...holes]; let n = 0;
    for (const l of loops) { for (const p of l) V.push(p.x, o.bot, p.y, p.x, o.top, p.y); for (let i = 0; i < l.length; i++) { const j = (i + 1) % l.length, A = n + 2 * i, B = n + 2 * j; I.push(A, B, A + 1, B, B + 1, A + 1) } n += 2 * l.length }
    for (const f of T.ShapeUtils.triangulateShape(pts, holes)) I.push(2 * f[0] + 1, 2 * f[1] + 1, 2 * f[2] + 1, 2 * f[0], 2 * f[1], 2 * f[2]);
    return RAPIER.ColliderDesc.trimesh(new Float32Array(V), new Uint32Array(I));
  }
  function gather(y) {
    const x = P.x, z = P.z, reach = 35 + v.length() * .6, seen = new Set();
    for (const [o, name] of api.solids(x, z, reach)) {
      seen.add(o); if (near.has(o)) continue;
      let d = null;
      try {
        if (o.r && o.r.length) d = prism(o);
        else { const b = o.bot || 0, h = Math.max(.1, (o.top - b) / 2); d = RAPIER.ColliderDesc.cuboid(o.rx, h, o.rz).setTranslation(o.x, b + h, o.z) }
      } catch (e) { }
      if (!d) continue;
      const c = world.createCollider(d.setFriction(.4).setRestitution(.35)); c.nameOf = name; near.set(o, c);
    }
    for (const [o, c] of near) if (!seen.has(o)) { world.removeCollider(c, false); near.delete(o) }
    cx = x; cz = z; age = 0;
  }
  const nearestName = y => { const p = world.projectPoint({ x: P.x, y, z: P.z }, true, undefined, undefined, undefined, body); if (p) for (const c of near.values()) if (c.handle === p.collider.handle) return c.nameOf; return 'a wall' };

  // ----- starting, stopping and following what the game does to the craft -----
  const dirOf = h => fwd.set(-Math.sin(h), 0, -Math.cos(h));
  function start() {
    dirOf(P.h); v.set(fwd.x * P.spd, P.vy, fwd.z * P.spd);
    q.setFromEuler(eu.set(0, P.h, 0)); body.setTranslation({ x: P.x, y: P.y + dy, z: P.z }, true); body.setRotation(q, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    bank = 0; thr = .2; still = 0; stallT = 0; rates.set(0, 0, 0); kind = P.kind; gather();
  }
  function follow() {
    const p = body.translation(), l = body.linvel(); v.set(l.x, l.y, l.z);
    const ex = P.x - last.x, ey = P.y - last.y, ez = P.z - last.z;
    if (Math.abs(ex) + Math.abs(ey) + Math.abs(ez) > 1e-6) { body.setTranslation({ x: p.x + ex, y: p.y + ey, z: p.z + ez }, true); if (Math.abs(ex) + Math.abs(ez) > 20) gather() }
    if (P.vy !== last.vy) v.y = P.vy;
    if (P.h !== last.h) {
      const s = P.spd; dirOf(P.h); v.x = fwd.x * s; v.z = fwd.z * s;
      const d = P.h - last.h; q.copy(body.rotation()).premultiply(qt.setFromAxisAngle(t1.set(0, 1, 0), d)); body.setRotation(q, true);
    } else if (P.spd !== last.spd) { if (Math.abs(last.spd) > .5) { const k = clamp(P.spd / last.spd, 0, 3); v.x *= k; v.z *= k } else { dirOf(P.h); v.x = fwd.x * P.spd; v.z = fwd.z * P.spd } }
  }

  // ----- the drone -----
  function droneManual(c, dt) {
    // sticks set how fast it turns, not where it ends up; nothing levels it for you
    const k = 1 - Math.exp(-dt * 28);
    rates.x += (stickRate(c.pitch, ROLL) - rates.x) * k; rates.y += (-stickRate(c.yaw, YAW) - rates.y) * k; rates.z += (-stickRate(c.roll, ROLL) - rates.z) * k;
    t1.copy(rates).applyQuaternion(q); body.setAngvel({ x: t1.x, y: t1.y, z: t1.z }, true);
    thr += ((c.cut ? 0 : c.boost ? 1 : throttle(c.throttle)) - thr) * (1 - Math.exp(-dt * 22));
    up.set(0, 1, 0).applyQuaternion(q); a.addScaledVector(up, thr * DRONE.thrust * (c.boost ? 1.3 : 1));
    if (P.lift) a.y += (P.lift - v.y) * .6;
  }
  function droneLevel(c, dt, high) {
    // Points the thrust wherever it has to push to reach the speed asked for, and holds height by itself.
    P.h += c.turn * 3.2 * dt; dirOf(P.h);
    const top = DRONE.levelSpeed * (c.boost ? 1.35 : 1) * (P.sus > 0 ? 1.12 : 1), side = P.sus > 0 ? 44 : 34, idle = !c.go && !c.side && !c.back && !c.brake;
    want.set(fwd.x * top * (c.go - c.back) + fwd.z * side * c.side, 0, fwd.z * top * (c.go - c.back) - fwd.x * side * c.side);
    if (c.ride) want.addScaledVector(fwd, 68); want.x -= v.x; want.z -= v.z; want.multiplyScalar(1.6); if (!idle || c.ride) { const k = DRONE.drag * v.length(); want.x += v.x * k; want.z += v.z * k }
    const cap = c.boost ? 56 : idle && !c.ride ? DRONE.coast : DRONE.levelPush, l = want.length(); if (l > cap) want.multiplyScalar(cap / l);
    let vy = c.climb * (c.climb > 0 ? 15 : 24) + P.lift; if (c.cut) vy = -26; vy = Math.max(vy, -(2.5 + Math.max(0, high) * 1.3)); if (!c.cut) vy = Math.max(vy, c.climb < 0 ? c.rise - 3.4 : c.rise);
    want.y = clamp((vy - v.y) * 4.5, -G0, 26); t1.set(want.x, want.y + G0, want.z);
    // enough push is kept back to stay up
    const full = DRONE.thrust * (c.boost ? 1.3 : 1); if (t1.length() > full) { const hk = Math.sqrt(Math.max(0, full * full - t1.y * t1.y) / Math.max(1e-6, t1.x * t1.x + t1.z * t1.z)); t1.x *= hk; t1.z *= hk }
    const need = t1.length(); up.copy(t1).divideScalar(need || 1); if (need < 1) up.set(0, 1, 0);
    // attitude: up along the thrust, nose along the heading
    rt.crossVectors(fwd, up).normalize(); t1.crossVectors(up, rt); m4.makeBasis(rt, up, t1.negate()); qt.setFromRotationMatrix(m4);
    q.slerp(qt, 1 - Math.exp(-dt * 13)); body.setRotation(q, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    want.y += G0; up.set(0, 1, 0).applyQuaternion(q); const push = clamp(want.dot(up), 0, full); thr = push / DRONE.thrust; a.addScaledVector(up, push);
  }

  // ----- the goose -----
  let slope = 0;
  function gooseFly(c, dt, high) {
    let s = v.length(); if (s < .5) { dirOf(P.h); v.addScaledVector(fwd, .5 - s); s = v.length() }
    const steer = clamp(c.turn + c.side, -1, 1);
    // at a crawl the wings cannot bank it round, so it paddles round instead
    if (s < 16) { const r = steer * 2 * (1 - s / 16) * dt, x = v.x, z = v.z, C = Math.cos(r), S = Math.sin(r); v.x = x * C + z * S; v.z = z * C - x * S }
    bank += (steer * GOOSE.bank - bank) * (1 - Math.exp(-dt * 5));
    const dir = t1.copy(v).divideScalar(s), g = Math.asin(clamp(dir.y, -1, 1)); rt.set(-dir.z, 0, dir.x); if (rt.lengthSq() < 1e-4) { dirOf(P.h); rt.set(-fwd.z, 0, fwd.x) } rt.normalize(); up.crossVectors(rt, dir);
    const slow = s < 19 && !c.brake && !c.cut, beat = c.cut ? 0 : Math.max(c.go, c.climb, c.ride ? .9 : 0, slow ? .7 : 0);
    // where it points: up to climb, down to dive, a shallow glide when nothing is held
    let want2 = c.cut ? -1.3 : c.climb > 0 ? .34 * c.climb : c.climb < 0 ? .5 * c.climb : beat ? 0 : -.075;
    if (P.lift && !c.cut) want2 = Math.asin(clamp(P.lift / Math.max(s, 8) + Math.sin(want2), -.9, .9));
    const lowest = -(2.2 + Math.max(0, high) * 1.3) / Math.max(s, 3); want2 = Math.max(want2, Math.asin(clamp(lowest, -1, 0))); { const r = c.climb < 0 ? c.rise - 3.4 : c.rise; if (r > 0 && !c.cut) want2 = Math.max(want2, Math.asin(clamp(r / Math.max(s, 6), 0, .8))) }
    const most = Math.min(GOOSE.maxLift, G0 * (s / GOOSE.stall) ** 2), cb = Math.cos(bank);
    const lift = clamp((G0 * Math.cos(g) + s * clamp((want2 - g) * 3.5, -1.8, 1.8)) / Math.max(cb, .35), -.6 * most, most);
    let drag = K0 * s * s + K1 * lift * lift / Math.max(s * s, 25); if (c.brake) drag += .02 * s * s + 1; if (c.cut) drag *= .5;
    const top = GOOSE.top * (P.sus > 0 ? 1.12 : 1), push = beat * GOOSE.push * Math.max(0, 1 - (s / top) ** 2) + (c.boost ? 26 * Math.max(0, 1 - (s / 104) ** 2) : 0);
    a.addScaledVector(up, lift * cb).addScaledVector(rt, -lift * Math.sin(bank)).addScaledVector(dir, push - drag);
    // hard wingbeats hold a slow goose up, as they do at take-off
    if (beat && s < 20) a.y += G0 * 1.15 * beat * (1 - s / 20) * (v.y < 4 + 6 * Math.max(0, c.climb) ? 1 : 0);
    if (P.lift) a.y += (P.lift - v.y) * .8;
    if (c.cut && high < v.y * v.y / 36 + 1 && v.y < -3) a.y += 30;
    slope = g; stallT = most < G0 * Math.cos(g) * .8 && !beat && high > 4 && !c.brake ? stallT + dt : 0; if (stallT > .5) { stallT = -9; api.stall() }
    if (beat && P.ft >= 1) P.ft = 0;
  }

  // One frame. c holds what the player asks for, from any device.
  function step(dt, c) {
    if (!live || kind !== P.kind) start(); else follow();
    live = true; manual = !!c.manual && !!P.kind;
    if ((age += dt) > .5 || Math.hypot(P.x - cx, P.z - cz) > 12) gather();
    const n = Math.max(1, Math.ceil(dt * 120 - 1e-6)), h = dt / n; let hit = 0, hitAt = 0; world.timestep = h;
    for (let i = 0; i < n; i++) {
      const tr = body.translation(), high = tr.y - dy - c.ground - .6; q.copy(body.rotation()); a.set(c.wind, -G0, 0);
      if (P.fall) { a.y = -20; a.addScaledVector(v, -.25) }
      else if (!P.kind) gooseFly(c, h, high);
      else { if (manual) droneManual(c, h); else droneLevel(c, h, high); a.addScaledVector(v, -DRONE.drag * v.length()) }
      v.addScaledVector(a, h); const s = v.length(); if (s > 160) v.multiplyScalar(160 / s);
      body.setLinvel({ x: v.x, y: v.y, z: v.z }, true); world.step();
      const l = body.linvel(), d = Math.hypot(l.x - v.x, l.y - v.y, l.z - v.z) / 1.35; if (d > hit) { hit = d; hitAt = s } v.set(l.x, l.y, l.z);
    }
    if (!isFinite(v.x + v.y + v.z)) { v.set(0, 0, 0); live = false }
    const tr = body.translation(); if (live && isFinite(tr.x + tr.y + tr.z)) { P.x = tr.x; P.y = tr.y - dy; P.z = tr.z }
    q.copy(body.rotation());
    if (hit > 1.5 && !P.fall) {
      const name = nearestName(tr.y);
      if (P.inv <= 0 && (hit > 9 && hit > .35 * hitAt || hit > 22)) { v.multiplyScalar(.6); body.setAngvel({ x: 7 * Math.sin(P.x), y: 3, z: 8 * Math.cos(P.z) }, true); body.setLinvel({ x: v.x, y: v.y, z: v.z }, true); api.crash(name) } else api.soft(name, hit);
    }
    // a fall that ends on a roof instead of the ground
    if (P.fall) { still = v.length() < 1.2 ? still + dt : 0; if (still > .8) { still = 0; P.fall = 0; v.set(0, 6, 0); P.y += .3; q.setFromEuler(eu.set(0, P.h, 0)); body.setRotation(q, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true); body.setLinvel({ x: 0, y: 6, z: 0 }, true); body.setTranslation({ x: P.x, y: P.y + dy, z: P.z }, true) } }
    else if (!P.kind) { if (Math.hypot(v.x, v.z) > 1) P.h = nearer(Math.atan2(-v.x, -v.z)); q.setFromEuler(eu.set(slope * .85 + .04, P.h, bank)) ; body.setRotation(q, true) }
    else if (manual) { up.set(0, 1, 0).applyQuaternion(q); fwd.set(0, 0, -1).applyQuaternion(q); if (up.y > 0 && Math.hypot(fwd.x, fwd.z) > .3) P.h = nearer(Math.atan2(-fwd.x, -fwd.z)) }
    const flat = Math.hypot(v.x, v.z); P.vy = v.y; P.spd = P.kind && v.x * -Math.sin(P.h) + v.z * -Math.cos(P.h) < -1 ? -flat : flat; P.turn = P.kind ? c.turn : bank / GOOSE.bank;
    remember(); return v;
  }
  const nearer = h => P.h + (((h - P.h + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  function remember() { last.x = P.x; last.y = P.y; last.z = P.z; last.vy = P.vy; last.spd = P.spd; last.h = P.h }

  return {
    step, stickRate,
    stop() { live = false },
    // The game's flying level follows the hills. The craft itself does not, so its height is counted again from the new level.
    level(DY) { if (live) { P.y += dy - DY; last.y += dy - DY } dy = DY },
    has: o => near.has(o),
    pose(craft, flip) { craft.quaternion.copy(q); if (flip) craft.rotateZ(flip) },
    // how hard it meets the ground, straight into the slope
    ground(nx, ny, nz) { up.set(0, 1, 0).applyQuaternion(q); const into = -(v.x * nx + v.y * ny + v.z * nz); return manual && up.y < .35 && v.length() > 3 ? 99 : into },
    // the camera on a real racing drone is tilted up, so that the way ahead is in the picture at speed; when it levels itself, the picture is kept near level
    tilt() { fwd.set(0, 0, -1).applyQuaternion(q); return manual ? DRONE.camera : clamp(-Math.asin(clamp(fwd.y, -1, 1)) * .85, -1.2, 1.2) },
    manual: () => manual, throttle: () => thr,
    get live() { return live }, get count() { return near.size }
  };
}
