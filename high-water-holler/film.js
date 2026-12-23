// The old-film look (a Phaser filter over the whole picture) and the flood water (a Phaser shader laid over the ground).
(function (root) {
const FILM = `
#pragma phaserTemplate(shaderName)
precision highp float;
uniform sampler2D uMainSampler; uniform vec2 uRes; uniform float uFrame, uAmt, uIris, uFlash; uniform vec2 uIrisAt;
varying vec2 outTexCoord;
float h1(float n){ return fract(sin(n) * 43758.5453); }
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main () {
  float f = uFrame, px = uRes.y / 900.0; vec2 uv = outTexCoord;
  // The reel never sits quite still in the gate.
  uv += uAmt * vec2(h1(f) - 0.5, (h1(f + 7.0) - 0.5) * 1.6 + (h1(floor(f / 31.0)) > 0.93 ? (h1(f + 3.0) - 0.5) * 5.0 : 0.0)) * 1.6 / 900.0;
  vec2 o = vec2(1.1 * px) / uRes; vec3 c = texture2D(uMainSampler, uv).rgb;
  vec3 s = (texture2D(uMainSampler, uv + vec2(o.x, 0.0)).rgb + texture2D(uMainSampler, uv - vec2(o.x, 0.0)).rgb + texture2D(uMainSampler, uv + vec2(0.0, o.y)).rgb + texture2D(uMainSampler, uv - vec2(0.0, o.y)).rgb) * 0.25;
  vec3 wide = (texture2D(uMainSampler, uv + o * 5.0).rgb + texture2D(uMainSampler, uv - o * 5.0).rgb + texture2D(uMainSampler, uv + vec2(o.x, -o.y) * 5.0).rgb + texture2D(uMainSampler, uv + vec2(-o.x, o.y) * 5.0).rgb) * 0.25;
  c = mix(c, s, 0.45 * uAmt); c = mix(c, 1.0 - (1.0 - c) * (1.0 - wide * 0.55), 0.2 * uAmt);
  c.r = mix(c.r, texture2D(uMainSampler, uv + vec2(o.x * 1.3, 0.0)).r, 0.5 * uAmt);
  // Two-strip colour: a little faded, whites gone to cream, blacks to brown.
  float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, vec3(l), 0.13 * uAmt); c = mix(c, c * vec3(1.05, 0.985, 0.85) + vec3(0.035, 0.022, 0.012), uAmt);
  float g = h2(floor(outTexCoord * uRes / (1.35 * px)) + f * 17.13) - 0.5, g2 = h2(floor(outTexCoord * uRes / (3.1 * px)) + f * 5.7) - 0.5;
  c += (g * 0.115 + g2 * 0.06) * uAmt * (0.55 + 0.75 * (1.0 - abs(l * 2.0 - 1.0)));
  c *= 1.0 + (h1(f + 1.7) - 0.5) * 0.055 * uAmt;
  // Scratches and dust.
  for (int i = 0; i < 3; i++) { float k = float(i), e = floor(f / (5.0 + k * 4.0)) + k * 13.0; if (h1(e + 2.0) > 0.62) { float x = h1(e) + (h1(f + k) - 0.5) * 0.002, d = abs(outTexCoord.x - x) * uRes.x / px; float a = smoothstep(1.3, 0.2, d) * (0.4 + 0.6 * h1(floor(outTexCoord.y * 9.0) + f)); c += a * (h1(e + 5.0) > 0.4 ? 0.2 : -0.24) * uAmt; } }
  vec2 q = outTexCoord * vec2(uRes.x / uRes.y, 1.0) * 5.0, id = floor(q), w = fract(q); float r = h2(id + f * 3.1);
  if (r > 0.982) { vec2 at = vec2(h2(id + f), h2(id - f)) * 0.7 + 0.15, dv = w - at; dv.x *= 1.0 + 2.0 * h2(id * 1.7 + f); float d = length(dv) + 0.012 * sin(atan(dv.y, dv.x) * 5.0); c = mix(c, r > 0.99 ? vec3(0.96, 0.93, 0.84) : vec3(0.12, 0.08, 0.06), smoothstep(0.034, 0.02, d) * uAmt * 0.85); }
  // Lens falloff and the soft-cornered gate.
  vec2 v = outTexCoord - 0.5; float asp = uRes.x / uRes.y; float vig = smoothstep(0.36, 0.86, length(v * vec2(min(asp, 1.35) / 1.2, 1.0))); c *= 1.0 - vig * 0.62 * uAmt;
  vec2 b = abs(v) * uRes - (uRes * 0.5 - 26.0 * px); float edge = length(max(b, 0.0)); c = mix(c, vec3(0.07, 0.05, 0.045), smoothstep(23.0 * px, 26.5 * px, edge) * uAmt);
  c = mix(c, vec3(1.0, 0.95, 0.8), uFlash);
  float ir = length((outTexCoord - uIrisAt) * vec2(asp, 1.0)) + 0.004 * sin(atan(outTexCoord.y - uIrisAt.y, outTexCoord.x - uIrisAt.x) * 9.0 + f); c = mix(c, vec3(0.05, 0.035, 0.03), smoothstep(uIris - 0.006, uIris + 0.006, ir));
  gl_FragColor = vec4(c, 1.0);
}`;
const WATER = `
#pragma phaserTemplate(shaderName)
precision highp float;
uniform vec4 uShore, uNext; uniform vec3 uWob; uniform float uSize, uT, uWarn;
varying vec2 outTexCoord;
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float rim(vec2 p, vec4 S){ vec2 d = p - S.xy; float t = atan(d.y, d.x); return S.z * (1.0 + 0.045 * sin(3.0 * t + uWob.x) + 0.03 * sin(5.0 * t + uWob.y) + 0.015 * sin(11.0 * t + uWob.z)) - length(d); }
void main () {
  vec2 p = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * (uSize + 1800.0) - 900.0; float d = rim(p, uShore);
  float wash = (n2(p / 70.0 + uT * 0.12) - 0.5) * 26.0 + (n2(p / 22.0 - uT * 0.2) - 0.5) * 9.0 + sin(uT * 0.9) * 5.0; float e = d + wash; vec4 c = vec4(0.0);
  if (e > 0.0) { c = vec4(0.25, 0.17, 0.10, 1.0) * 0.34 * smoothstep(64.0, 0.0, e); if (uWarn > 0.0) { float k = abs(rim(p, uNext) + (n2(p / 30.0) - 0.5) * 8.0); vec2 dv = p - uNext.xy; float dash = step(0.42, fract(atan(dv.y, dv.x) * uNext.z / 62.0 - uT * 0.15)); float m = smoothstep(6.0, 3.6, k) * dash * uWarn; c = mix(c, vec4(0.80, 0.18, 0.12, 1.0), m); } }
  else {
    float deep = smoothstep(0.0, -420.0, e); vec3 w = mix(vec3(0.42, 0.62, 0.58), vec3(0.20, 0.36, 0.39), deep);
    float blot = n2(p / 190.0 + uT * 0.03) * 0.6 + n2(p / 60.0) * 0.4; w *= 0.88 + 0.24 * blot; w = mix(w, vec3(0.55, 0.47, 0.33), 0.32 * (1.0 - deep) * n2(p / 120.0 + 9.0));
    // Hand-inked ripples: short bowed strokes that drift.
    vec2 q = p / vec2(150.0, 62.0) + vec2(uT * 0.10, 0.0); q.x += floor(q.y) * 0.37; vec2 id = floor(q), f = fract(q) - 0.5; float r = h2(id); f.x += (r - 0.5) * 0.5; float bow = abs(f.y - 0.16 * cos(f.x * 9.0 + uT * 1.4 + r * 6.0) * 0.6); float st = smoothstep(0.036, 0.018, bow) * step(abs(f.x), 0.10 + 0.20 * r) * step(0.35, r);
    w = mix(w, r > 0.68 ? vec3(0.86, 0.93, 0.87) : vec3(0.12, 0.22, 0.23), st * 0.72);
    float foam = smoothstep(4.5, 2.5, abs(e + 15.0)) + smoothstep(3.6, 2.0, abs(e + 40.0 + 7.0 * sin(uT * 1.1))) * step(0.36, n2(p / 34.0 + 3.0)) + smoothstep(3.0, 1.6, abs(e + 74.0 + 9.0 * sin(uT * 0.8 + 1.0))) * step(0.55, n2(p / 40.0)); w = mix(w, vec3(0.95, 0.96, 0.88), min(foam, 1.0) * 0.92); if (e > -13.0) w = vec3(0.95, 0.96, 0.88);
    c = vec4(w, 1.0) * mix(0.90, 0.97, deep);
  }
  c = mix(c, vec4(0.118, 0.082, 0.07, 1.0), smoothstep(3.4, 1.8, abs(e)));
  gl_FragColor = c;
}`;

/** The projector: add it to a camera, then change amount, iris and flash. */
function film(scene) {
  const nodes = scene.sys.renderer.renderNodes;
  if (!root.__film) {
    const Base = Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader;
    root.__film = class FilterFilm extends Base { constructor(m) { super('FilterFilm', m, null, FILM); } setupUniforms(c, d) { const p = this.programManager; p.setUniform('uRes', [d.width, d.height]); p.setUniform('uFrame', c.frame); p.setUniform('uAmt', c.amount); p.setUniform('uIris', c.iris); p.setUniform('uIrisAt', [c.ix, 1 - c.iy]); p.setUniform('uFlash', c.flash); } };
  }
  if (!nodes.hasNode('FilterFilm')) nodes.addNodeConstructor('FilterFilm', root.__film);
  const cam = scene.cameras.main, c = new Phaser.Filters.Controller(cam, 'FilterFilm'); Object.assign(c, { frame: 0, amount: 1, iris: 2, ix: 0.5, iy: 0.5, flash: 0 }); cam.filters.external.add(c); return c;
}
const PAD = 900; // water painted past the map, so the camera never sees an edge
function water(scene, sim, size) {
  const u = { shore: [0, 0, 1, 0], next: [0, 0, 1, 0], t: 0, warn: 0 };
  const s = scene.add.shader({ name: 'Flood', fragmentSource: WATER, setupUniforms: set => { set('uShore', u.shore); set('uNext', u.next); set('uT', u.t); set('uWarn', u.warn); set('uWob', sim.wob); set('uSize', size); } }, size / 2, size / 2, size + 2 * PAD, size + 2 * PAD); s.u = u; return s;
}
root.Film = { film, water };
})(window);
