// All sound is made on the spot: an original rag for a small string band, and cartoon noises. Everything goes through one old speaker.
(function (root) {
let A, out, dry, musicBus, sfxBus, noise, on = true, timer = 0, step = 0, nextT = 0, tempo = 1, playing = false; const last = {}, pluckBuf = {};
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function start() {
  if (A) { if (A.state === 'suspended') A.resume(); return; }
  const C = root.AudioContext || root.webkitAudioContext; if (!C) return; try { A = new C(); } catch (e) { return; }
  dry = A.createGain(); dry.gain.value = on ? 0.8 : 0; const hp = A.createBiquadFilter(), lp = A.createBiquadFilter(), mid = A.createBiquadFilter(), sh = A.createWaveShaper(), cp = A.createDynamicsCompressor(); hp.type = 'highpass'; hp.frequency.value = 170; lp.type = 'lowpass'; lp.frequency.value = 5200; mid.type = 'peaking'; mid.frequency.value = 1500; mid.gain.value = 4;
  const cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 1.7) / Math.tanh(1.7); } sh.curve = cv; out = A.createGain(); out.connect(hp); hp.connect(mid); mid.connect(lp); lp.connect(sh); sh.connect(cp); cp.connect(dry); dry.connect(A.destination);
  musicBus = A.createGain(); musicBus.gain.value = 0.42; musicBus.connect(out); sfxBus = A.createGain(); sfxBus.gain.value = 0.75; sfxBus.connect(out);
  noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Needle crackle.
  const cb = A.createBuffer(1, A.sampleRate * 4, A.sampleRate), c = cb.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * 0.012 + (Math.random() < 0.00016 ? (Math.random() * 2 - 1) * 0.7 : 0); const cs = A.createBufferSource(); cs.buffer = cb; cs.loop = true; const cg = A.createGain(); cg.gain.value = 0.35; cs.connect(cg); cg.connect(out); cs.start();
}
function setOn(v) { on = v; if (A) dry.gain.setTargetAtTime(v ? 0.8 : 0, A.currentTime, 0.02); }
/** Plucked string, worked out once per note. */
function pluck(m, bright) {
  const key = m + (bright ? 'b' : ''); if (pluckBuf[key]) return pluckBuf[key]; const sr = A.sampleRate, n = Math.round(sr / hz(m)), len = sr * 0.7 | 0, b = A.createBuffer(1, len, sr), d = b.getChannelData(0), ring = new Float32Array(n); for (let i = 0; i < n; i++) ring[i] = (Math.random() * 2 - 1) * (bright ? 1 : 0.8); let p = 0; const k = bright ? 0.991 : 0.985; for (let i = 0; i < len; i++) { const q = (p + 1) % n; ring[p] = (ring[p] * (bright ? 0.62 : 0.5) + ring[q] * (bright ? 0.38 : 0.5)) * k; d[i] = ring[p] * Math.min(1, (len - i) / 2000); p = q; } return pluckBuf[key] = b;
}
function note(buf, t, g, rate = 1, bus = musicBus) { const s = A.createBufferSource(), v = A.createGain(); s.buffer = buf; s.playbackRate.value = rate; v.gain.value = g; s.connect(v); v.connect(bus); s.start(t); }
function tone(type, f0, f1, t, dur, g, bus = sfxBus, o = {}) { const s = A.createOscillator(), v = A.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + (o.a || 0.008)); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); let n = s; if (o.bp) { const b = A.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(o.bp, t); if (o.bp1) b.frequency.exponentialRampToValueAtTime(o.bp1, t + dur); b.Q.value = o.q || 3; s.connect(b); n = b; } if (o.vib) { const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vd || f0 * 0.03; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + dur + 0.05); } n.connect(v); v.connect(bus); s.start(t); s.stop(t + dur + 0.05); }
function hiss(t, dur, f0, f1, g, type = 'lowpass', bus = sfxBus, q = 0.8) { const s = A.createBufferSource(), b = A.createBiquadFilter(), v = A.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(v); v.connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.02); }

// "Rising Creek Rag", 16 bars in G. Two eighths to a beat, swung.
const CH = { G: [43, 50, [59, 62, 67]], C: [48, 43, [60, 64, 67]], D: [50, 45, [60, 62, 66]], E: [40, 47, [59, 62, 68]], A: [45, 40, [61, 64, 67]], Cm: [48, 43, [60, 63, 67]] };
const BARS = ['G', 'G', 'C', 'G', 'G', 'E', 'A', 'D', 'G', 'G', 'C', 'Cm', 'G', 'D', 'G', 'G'];
const TUNE = [
  [74, 0, 71, 72, 74, 0, 79, 0], [78, 76, 0, 74, 0, 71, 67, 0], [76, 0, 72, 74, 76, 0, 81, 79], [0, 76, 74, 0, 71, 0, 0, 0],
  [74, 0, 71, 72, 74, 0, 79, 0], [80, 0, 76, 0, 74, 71, 68, 0], [73, 0, 76, 79, 0, 78, 76, 73], [74, 0, 78, 0, 81, 0, 0, 74],
  [83, 0, 82, 83, 0, 79, 0, 76], [74, 76, 79, 0, 74, 0, 71, 0], [72, 74, 76, 0, 79, 0, 84, 0], [82, 0, 79, 75, 0, 72, 0, 0],
  [74, 0, 79, 83, 0, 81, 79, 76], [78, 0, 74, 72, 0, 69, 66, 69], [67, 0, 71, 74, 79, 0, 74, 0], [79, 0, 0, 67, 79, 0, 0, 0]];
function tick() {
  if (!A || !playing) return; while (nextT < A.currentTime + 0.18) {
    const e = 0.262 / tempo, bar = (step / 8 | 0) % 16, i = step % 8, pass = (step / 128 | 0) % 3, t = nextT + (i % 2 ? e * 0.22 : 0), ch = CH[BARS[bar]];
    if (i === 0 || i === 4) { const m = ch[i ? 1 : 0]; tone('triangle', hz(m), hz(m) * 0.985, t, 0.34, 0.5, musicBus, { a: 0.02 }); tone('sawtooth', hz(m), hz(m) * 0.98, t, 0.2, 0.09, musicBus, { bp: 300 }); }
    if (i === 2 || i === 6) { for (const m of ch[2]) note(pluck(m, false), t + Math.random() * 0.012, 0.24); hiss(t, 0.05, 5000, 2500, 0.1, 'highpass', musicBus); }
    const m = TUNE[bar][i]; if (m) { if (pass !== 1) note(pluck(m, true), t, 0.5); else tone('square', hz(m), hz(m), t, 0.22, 0.1, musicBus, { bp: 1300, q: 0.8, vib: 6, a: 0.02 }); if (pass === 2) tone('sine', hz(m + 12) * 0.97, hz(m + 12), t, 0.2, 0.07, musicBus, { vib: 7, vd: 14 }); }
    if (pass !== 1 && i % 2 && !m) note(pluck(ch[2][(step >> 1) % 3], true), t, 0.17); step++; nextT += e;
  }
}
function music(v) { if (!A) return; if (v && !playing) { playing = true; step = 0; nextT = A.currentTime + 0.1; clearInterval(timer); timer = setInterval(tick, 50); } if (!v) { playing = false; clearInterval(timer); } }

const S = {
  musket(t, g) { hiss(t, 0.34, 2600, 160, 0.8 * g); tone('sine', 170, 46, t, 0.2, 0.7 * g); }, shotgun(t, g) { hiss(t, 0.3, 1900, 120, 0.95 * g); tone('square', 120, 38, t, 0.16, 0.3 * g); }, double(t, g) { S.shotgun(t, g); S.shotgun(t + 0.06, g); },
  revolver(t, g) { hiss(t, 0.11, 4200, 700, 0.5 * g); tone('square', 330, 90, t, 0.06, 0.16 * g); }, rifle(t, g) { hiss(t, 0.5, 5200, 200, 0.85 * g); tone('sine', 420, 50, t, 0.26, 0.5 * g); },
  bow(t, g) { note(pluck(52, true), t, 0.55 * g, 1.5, sfxBus); hiss(t, 0.13, 1200, 3600, 0.16 * g, 'bandpass'); }, slingshot(t, g) { note(pluck(64, true), t, 0.6 * g, 1.7, sfxBus); tone('sine', 520, 900, t, 0.08, 0.12 * g); }, dynamite(t, g) { hiss(t, 0.6, 5000, 3000, 0.12 * g, 'highpass'); }, beehive(t, g) { tone('sine', 300, 620, t, 0.2, 0.2 * g); },
  boom(t, g) { hiss(t, 0.95, 900, 50, 1.3 * g); tone('sine', 110, 26, t, 0.6, 1.1 * g); }, hive(t, g) { tone('sawtooth', 210, 190, t, 1.6, 0.2 * g, sfxBus, { bp: 900, vib: 26, vd: 30 }); },
  hit(t, g) { tone('triangle', 300, 120, t, 0.06, 0.2 * g); }, good(t, g) { tone('triangle', 640, 320, t, 0.07, 0.24 * g); }, bonk(t, g) { tone('sine', 780, 300, t, 0.13, 0.5 * g); tone('square', 390, 200, t, 0.05, 0.12 * g); }, thud(t, g) { hiss(t, 0.05, 900, 200, 0.24 * g); },
  ko(t, g) { tone('sine', 1250, 240, t, 0.42, 0.26 * g, sfxBus, { vib: 9, vd: 24 }); }, splash(t, g) { hiss(t, 0.34, 2600, 500, 0.3 * g, 'bandpass'); }, smash(t, g) { hiss(t, 0.16, 2400, 500, 0.5 * g); tone('square', 190, 80, t, 0.08, 0.2 * g); tone('square', 260, 110, t + 0.05, 0.07, 0.14 * g); },
  corn(t, g, n = 0) { const f = hz(79 + [0, 2, 4, 7, 9, 12][n % 6]); tone('triangle', f, f * 0.98, t, 0.09, 0.26 * g); }, heal(t, g) { tone('sine', 520, 1040, t, 0.14, 0.2 * g); }, gun(t, g) { hiss(t, 0.04, 3000, 1500, 0.4 * g); hiss(t + 0.11, 0.05, 2000, 900, 0.5 * g); note(pluck(67, true), t + 0.2, 0.4 * g, 1, sfxBus); },
  chest(t, g) { hiss(t, 0.14, 700, 1700, 0.3 * g, 'bandpass'); [67, 71, 74, 79, 83].forEach((m, i) => note(pluck(m, true), t + 0.08 + i * 0.06, 0.55 * g, 1, sfxBus)); }, pick(t, g) { tone('sine', 280, 760, t, 0.16, 0.3 * g); }, click(t, g) { tone('square', 900, 500, t, 0.04, 0.16 * g); }, no(t, g) { tone('square', 170, 130, t, 0.14, 0.18 * g); },
  sprint(t, g) { hiss(t, 0.3, 500, 2400, 0.22 * g, 'bandpass'); }, whistle(t, g) { tone('sine', 2100, 2500, t, 0.14, 0.2 * g); tone('sine', 2500, 1900, t + 0.17, 0.26, 0.2 * g); },
  chicken(t, g) { for (let i = 0; i < 4; i++) tone('sawtooth', 520, i === 3 ? 980 : 660, t + i * 0.1, i === 3 ? 0.3 : 0.07, 0.4 * g, sfxBus, { bp: 1300, bp1: i === 3 ? 2100 : 1500, q: 4 }); }, pig(t, g) { for (const d of [0, 0.17, 0.32]) { tone('sawtooth', 115, 82, t + d, 0.13, 0.8 * g, sfxBus, { bp: 520, q: 5 }); hiss(t + d, 0.12, 700, 420, 0.4 * g, 'bandpass', sfxBus, 4); } }, squirrel(t, g) { for (let i = 0; i < 6; i++) tone('square', 1500 + (i % 2) * 420, 1900, t + i * 0.05, 0.035, 0.12 * g); }, fox(t, g) { tone('sawtooth', 620, 1250, t, 0.09, 0.4 * g, sfxBus, { bp: 1500, q: 3 }); tone('sawtooth', 720, 1000, t + 0.13, 0.13, 0.36 * g, sfxBus, { bp: 1500, q: 3 }); hiss(t, 0.35, 700, 3000, 0.2 * g, 'bandpass'); },
  flood(t, g) { for (let i = 0; i < 3; i++) { tone('triangle', hz(74), hz(73.8), t + i * 0.36, 0.34, 0.45 * g); tone('sine', hz(86.1), hz(86), t + i * 0.36, 0.5, 0.2 * g); } hiss(t, 1.8, 300, 1100, 0.3 * g, 'bandpass'); }, count(t, g) { note(pluck(67, true), t, 0.9 * g, 1, sfxBus); }, go(t, g) { for (const m of [67, 71, 74, 79]) note(pluck(m, true), t, 0.6 * g, 1, sfxBus); },
  out(t, g) { [74, 70, 67].forEach((m, i) => tone('sawtooth', hz(m - 12), hz(m - 12) * 0.97, t + i * 0.12, 0.16, 0.24 * g, sfxBus, { bp: 900, q: 1 })); },
  win(t, g) { [67, 71, 74, 79, 0, 74, 79, 83].forEach((m, i) => { if (m) { tone('sawtooth', hz(m), hz(m), t + i * 0.13, i === 7 ? 0.9 : 0.16, 0.26 * g, sfxBus, { bp: 1500, q: 0.8, vib: 6 }); note(pluck(m, true), t + i * 0.13, 0.5 * g, 1, sfxBus); } }); }, lose(t, g) { [62, 61, 60, 59].forEach((m, i) => tone('sawtooth', hz(m), hz(m) * (i === 3 ? 0.9 : 0.985), t + i * 0.34, i === 3 ? 1.2 : 0.3, 0.42 * g, sfxBus, { bp: 420, bp1: 900, q: 2, vib: i === 3 ? 6 : 0, vd: 9 })); },
};
const GAP = { musket: 0.045, shotgun: 0.06, revolver: 0.04, bow: 0.045, hit: 0.035, good: 0.05, thud: 0.06, ko: 0.09, corn: 0.05, splash: 0.12, heal: 0.08 };
/** Play one noise. far: 0 next to the player, 1 out of earshot. */
function play(name, far = 0, x) { if (!A || !on || far >= 1 || !S[name]) return; const t = A.currentTime; if (t - (last[name] || -1) < (GAP[name] || 0.02)) return; last[name] = t; try { S[name](t, (1 - far) * (1 - far), x); } catch (e) { /* a missed noise is not worth stopping the game for */ } }
root.Sound = { start, play, music, setOn, get on() { return on; }, tempo(v) { tempo = v; }, duck(v) { if (A) musicBus.gain.setTargetAtTime(v ? 0.16 : 0.42, A.currentTime, 0.2); }, suspend(v) { if (A) v ? A.suspend() : A.resume(); } };
})(window);
