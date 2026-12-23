/** "The Pan": one shot, no cuts, and its last picture is its first. Beats are of the song, 128 a minute. */
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { Studio, THREE, INK, V, W, H, paint, colour, mesh, many, put, limb, lathe, ball, slab, solid, clamp, mix, smooth, rnd, spring, ring, track, glide } from './engine.js';
import { pip, pan, onion, creature, EGG, SKIN, FACE } from './cast.js';

export const B = 60 / 128, T = 36 * B;
const RUN = 6.6, PIN = 12.6, BUTTER = 18.3, TOAST = 37, BOX = 48.5, LAND = 53.8, L = LAND + (T - 31 * B) * RUN; // where things stand along the counter
const tButter = 6 * B, tHit = 10 * B, tSlot = 11 * B, tBite = 14 * B, tSlow = 15 * B, tFast = 22 * B, tSnap = 23 * B, tBox = 25 * B, tHop = 30 * B, tDown = 31 * B, tPan = 32 * B;
const TALL = 2.1, wrap = (z, near) => z + L * Math.round((near - z) / L), lap = (z, near) => Math.round((near - z) / L);

// ── What is said ──────────────────────────────────────────────────────────
let LINES = [];
/** Where each line starts; `chunks` are the words as they appear, with the share of the line they start at. */
export const SAID = [
  { who: 'pip', at: 0.02, chunks: [[0, "I'M NOT"], [0.42, 'BREAKFAST!']] }, { who: 'onion', at: 3.12, chunks: [[0, 'MISS ME?']] }, { who: 'pip', at: 3.92, chunks: [[0, 'NOT NOW!']] },
  { who: 'pip', at: 5.04, chunks: [[0, 'BAD IDEA.'], [0.52, 'BAD IDEA.']] }, { who: 'pip', at: 8.05, big: 1, chunks: [] }, { who: 'pip', at: 12.32, chunks: [[0, 'SAFE.']] }, { who: 'pearl', at: 13.22, chunks: [[0, 'AGAIN?']] },
];
const mouth = (t, who) => { for (const [i, s] of SAID.entries()) if (s.who === who) { const m = LINES[i] ?? [], k = (t - s.at) * 24; if (k >= 0 && k < m.length - 1) return mix(m[Math.floor(k)], m[Math.floor(k) + 1], k % 1); } return 0; };

// ── Where everybody is ────────────────────────────────────────────────────
function heroAt(t) {
  let x = 0, y = 0, z = 0;
  if (t < tButter) { z = mix(0, BUTTER, t / tButter); y = arc(t, 1.70, 2.24, 1.0) + arc(t, tButter - 0.36, tButter, 0.75); if (t > tButter - 0.18) y = Math.max(y, 0.34); x = 0.25 * Math.sin(t * 2.4) * smooth(t, 0, 0.5) * (1 - smooth(t, 2.2, 2.7)); }
  else if (t < tHit) { z = mix(BUTTER, TOAST - 2.35, (t - tButter) / (tHit - tButter)); y = 0.34; x = 0.55 * Math.sin((t - tButter) / (tHit - tButter) * Math.PI * 2); }
  else if (t < tSlot) { const k = (t - tHit) / (tSlot - tHit); z = mix(TOAST - 2.35, TOAST, k); y = mix(0.34, 0.95, k) + 4 * 2.3 * k * (1 - k); }
  else if (t < tBite) { z = TOAST; y = 0.95 - 0.35 * ring(t - tSlot, 3, 6) + 0.5 * spring(t - 5.05, 2.4, 0.5) - 0.62 * smooth(t, 6.12, 6.42); }
  else if (t < tSlow) { const k = (t - tBite) / (tSlow - tBite); z = TOAST + 1.2 * k; y = 0.83 + 5.4 * (1 - (1 - k) ** 1.7); }
  else if (t < tFast) { const k = (t - tSlow) / (tFast - tSlow); z = TOAST + 1.2 + 1.3 * k; y = 6.23 + 1.15 * Math.sin(k * Math.PI * 0.62); }
  else if (t < tBox) { const k = (t - tFast) / (tBox - tFast); z = mix(TOAST + 2.5, BOX, k ** 1.15); y = 7.30 - 0.35 * bump(t, tFast, tFast + 0.2) + 4 * 1.15 * k * (1 - k) - 6.98 * k ** 2.1; }
  else if (t < tHop) { z = BOX; y = 0.32 - 0.22 * ring(t - tBox, 3.4, 7) - 0.20 * smooth(t, tHop - 0.26, tHop - 0.05); }
  else if (t < tDown) { const k = (t - tHop) / (tDown - tHop); z = mix(BOX, LAND, k); y = mix(0.12, 0, k) + 4 * 1.75 * k * (1 - k); }
  else z = LAND + (t - tDown) * RUN;
  return V(x, y, z);
}
const arc = (t, a, b, h) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : 4 * h * k * (1 - k); };
const bump = (t, a, b) => { const k = clamp((t - a) / (b - a)); return Math.sin(Math.PI * k); };
/** The Pan bounds along on the beat: it lands and bites at the same moment. */
function panAt(t, hero) {
  const f = (t / B) % 1, i = Math.floor(t / B), gap = track(t, [[0, 4.35], [1.6, 3.95], [2.4, 4.5], [4.6, 5.2]]);
  const bound = { x: 0.35 * Math.sin(t * 1.7) * smooth(t, 0, 1) * (1 - smooth(t, 14, T)), y: 4 * 0.62 * f * (1 - f), z: hero.z - gap, pitch: mix(0.10, -0.20, Math.sin(Math.PI * f)), roll: (i % 2 ? 1 : -1) * 0.10 * Math.sin(Math.PI * f), open: 0.10 + 0.56 * track(f, [[0, 0], [0.12, 0.05], [0.62, 1, 'out'], [0.80, 1], [1, 0, 'in3']]), sq: -0.20 * Math.exp(-f * 16) + 0.05 * Math.sin(Math.PI * f), lash: Math.sin(Math.PI * f), anger: 0.6, lid: 0.32 };
  if (t < tHit) return bound;
  const p = { x: 0, y: 0, z: 0, pitch: 0, roll: 0, open: 0.3, sq: 0, lash: 0.3, anger: 0.65, lid: 0.30 };
  if (t < tBite) { // it prowls up to the toaster, then coils
    p.z = track(t, [[tHit, TOAST - 7.6], [5.05, TOAST - 6.4, 'out'], [6.18, TOAST - 4.4], [6.42, TOAST - 5.0], [tBite, TOAST - 1.35, 'in']]); p.open = track(t, [[tHit, 0.3], [5.1, 0.35], [6.2, 0.42], [6.42, 0.35], [6.51, 0.75], [tBite + 0.02, 0.5, 'in']]); p.pitch = track(t, [[5, 0.04], [6.42, 0.12], [6.52, -0.2]]); p.sq = -0.16 * bump(t, 6.2, 6.56); p.roll = 0.05 * Math.sin(t * 9) * (1 - smooth(t, 6.1, 6.3)); p.lash = 0.6; p.lid = track(t, [[5, 0.2], [6.2, 0.5]]); p.y = 0.9 * bump(t, 6.42, 6.7); return p;
  }
  if (t < tFast) { const k = clamp((t - tSlow) / (tFast - tSlow)), q = smooth(t, tBite, tSlow); p.y = mix(0.35, 1.5, q) + 1.25 * k; p.z = mix(TOAST - 1.35, TOAST + 0.35, q) + 1.2 * k; p.pitch = mix(-0.1, -0.42, q) - 0.06 * k; p.open = mix(0.5, 0.80, q) + 0.04 * Math.sin(t * 2.2); p.roll = 0.10 * Math.sin(k * 3); p.lash = 1; p.lid = 0.12; p.anger = 0.5; return p; }
  if (t < tSnap) { const k = (t - tFast) / (tSnap - tFast); p.y = mix(2.75, 4.9, 1 - (1 - k) ** 2); p.z = TOAST + mix(1.55, 2.6, k); p.pitch = mix(-0.48, -0.35, k); p.open = mix(0.84, 0.06, k ** 5); p.lash = 1; p.lid = 0.1; return p; }
  const back = 11.95, zc = BOX - 5.1;
  if (t < back) { const k = (t - tSnap) / (back - tSnap); p.y = mix(4.9, 0, k ** 1.9) + 0.5 * k * (1 - k); p.z = mix(TOAST + 2.6, zc, k); p.x = 1.7 * k; p.pitch = -0.35 + 0.35 * k - 6.2832 * 0 * k; p.open = 0.05; p.lid = 0.5; p.roll = 0.5 * Math.sin(k * 5); return p; }
  if (t < tDown) { const c = t - back; p.y = 0.5 * Math.max(0, ring(c, 1.6, 4)); const loom = smooth(t, 13.35, 13.95); p.z = zc + 0.9 * loom; p.x = 1.7 * (1 - loom); p.y += 0.9 * loom - 0.8 * smooth(t, 14.15, 14.45); p.pitch = -0.22 * loom; p.sq = -0.24 * Math.exp(-c * 9) - 0.18 * smooth(t, 14.1, 14.45); p.open = 0.05 + 0.20 * Math.max(0, Math.sin((t - 12.1) * 14)) * (t > 12.15 && t < 13.05 ? 1 : 0) + 0.30 * smooth(t, 13.5, 14.0); p.lid = t < 13.12 ? 0.62 : track(t, [[13.12, 0.62], [13.3, -0.25, 'back'], [13.7, 0.32]]); p.anger = track(t, [[13.05, 0.0], [13.3, 0.0], [13.7, 0.65]]); p.roll = 0.05 * Math.sin((t - 12.1) * 14) * (t < 13.05 ? 1 : 0); return p; }
  if (t < tPan) { const k = (t - tDown) / (tPan - tDown), q = heroAt(tPan).z - 4.35; p.z = mix(zc + 0.9, q, k); p.y = 0.1 * (1 - k) + 4 * 2.9 * k * (1 - k); p.pitch = mix(-0.5, 0.35, k); p.open = 0.15 + 0.6 * Math.sin(Math.PI * k); p.lash = 1; return p; }
  return { ...bound, z: hero.z - 4.35 };
}

// ── What Pip's face and hands do ──────────────────────────────────────────
const REST = { turn: 0, ...FACE, lh: [-1.25, 0.3, 0.2], rh: [1.25, 0.3, 0.2], lg: 'open', rg: 'open' };
function keyed(t, keys) { // pose to pose: a quick arrival with a little overshoot, as in the drawn films
  let from = { ...REST, ...keys[0][1] }, out = from, sq = 0;
  for (const [at, ch] of keys.slice(1)) { if (t < at) break; const to = { ...from, ...ch }, s = t - at, k = spring(s, 4.6, 0.62); out = {}; for (const n in to) out[n] = typeof to[n] === 'number' ? mix(from[n], to[n], k) : Array.isArray(to[n]) ? to[n].map((v, i) => mix(from[n][i], v, k)) : s > 0.05 ? to[n] : from[n]; sq = 0.05 * ring(s, 3.4, 8); from = to; }
  const next = keys.find(([a]) => a > t); if (next && next[0] - t < 0.11) sq -= 0.05 * (1 - (next[0] - t) / 0.11);
  return { ...out, sq };
}
const PANIC = { ba: 0.42, bh: 0.55, lid: 0, smile: -0.35, lx: 0, ly: 0.1, pup: 0.72, mw: 1.15 };
const ACT = [
  [0, { ...PANIC, turn: 0 }], [1.42, { lx: 1, ly: 0.5, turn: 0.95, smile: -0.6 }], [1.66, { lx: 0, ly: -0.7, turn: 0, bh: 0.8 }], [2.28, { ...PANIC, ly: 0, ba: 0.2 }],
  [tButter - 0.02, { ba: 0.1, bh: 1.0, smile: 0.5, ly: -0.2, lh: [-1.55, 0.72, 0.1], rh: [1.6, 0.52, 0.1], turn: 0.55, lx: 0.4 }], [3.36, { lx: -0.9, ly: 0.1, turn: 0.05, bh: 0.2, ba: 0, lid: 0.12, smile: -0.2 }], [3.86, { ba: -0.42, bh: -0.1, lid: 0.22, turn: 0.10, smile: -0.4, lx: -0.7, rh: [1.35, 0.85, 0.5], rg: 'point' }], [4.30, { ...PANIC, turn: 0.35, lx: 0.4, rh: [1.4, 1.02, 0.2], lh: [-1.4, 1.02, 0.2], rg: 'open' }],
  [tSlot, { turn: 0, lx: 0, ly: 0.9, ba: 0.1, bh: 0.3, lid: 0.0, smile: -0.2, lh: [-1.12, 0.36, 0.62], rh: [1.12, 0.36, 0.62], pup: 0.85 }], [5.10, { ly: 0, lx: 0.95, ba: 0.4, bh: 0.6 }], [5.72, { lx: -0.95 }], [6.10, { lx: 0, ly: 0.35, bh: 0.9, ba: 0.55, pup: 0.5 }], [6.30, { lid: 0.3, ba: 0.6, smile: -0.8, lh: [-0.62, 0.52, 0.95], rh: [0.62, 0.52, 0.95] }],
  [tBite, { ...PANIC, bh: 1.0, pup: 0.42, lh: [-1.5, 1.05, 0], rh: [1.5, 1.05, 0], ly: 0.3 }], [7.72, { ly: -0.95, lx: 0, pup: 0.62, ba: 0.3, lh: [-1.55, 0.62, 0.1], rh: [1.55, 0.62, 0.1], smile: -0.2 }], [8.0, { ly: 0.0, lx: 0, lid: 0.46, ba: -0.10, bh: 0.0, smile: -0.15, pup: 1, mw: 0.8, lh: [-1.18, 0.30, 0.35], rh: [1.18, 0.30, 0.35], lg: 'fist', rg: 'fist' }],
  [9.62, { ly: -0.9, lid: 0.30, ba: -0.35, lx: 0 }], [tFast, { ...PANIC, ba: -0.4, lid: 0.1, smile: -0.5, mw: 1, pup: 0.8, ly: 0.3, lh: [-1.45, 0.95, 0], rh: [1.45, 0.95, 0], lg: 'open', rg: 'open' }], [10.75, { ...PANIC, ly: -0.8, lh: [-1.55, 0.9, 0], rh: [1.55, 0.9, 0] }],
  [tBox, { lid: 1, ba: 0.1, bh: 0, smile: -0.5, ly: 0, pup: 1, lh: [-0.85, 0.42, 0.75], rh: [0.85, 0.42, 0.75] }], [12.14, { lid: 0.42, ba: 0.05, bh: 0.2, smile: 0.55 }], [12.86, { lid: 0.35, smile: 0.8, lx: 0 }], [13.46, { lid: 0.15, lx: -0.95, ly: 0.35, smile: -0.1, bh: 0.4 }], [13.72, { lid: 0, lx: 0, ly: 0.8, ba: 0.45, bh: 0.9, pup: 0.5, smile: -0.5 }],
  [tHop, { ...PANIC, bh: 0.8, lh: [-1.45, 1.0, 0], rh: [1.45, 1.0, 0] }], [tDown + 0.1, { ...PANIC }],
];
/** Everything `pip().set` needs at time t. */
function pipPose(t, h, S) {
  const p = keyed(t, ACT), open = mouth(t, 'pip'), run = t < tButter - 0.36 || t > tDown, out = { ...p, x: h.x, y: h.y, z: h.z, wind: V(0, 0.05, -1), face: p, mouth: open, lf: [-0.23, 0, 0], rf: [0.23, 0, 0], eye: S.cam.position };
  const u = (t / B * 1.5) % 1; // one and a half strides a beat: his legs are short
  const step = (ph) => { const f = (((u + ph) % 1) + 1) % 1, st = 0.36, reach = RUN * B / 1.5 * st / 2; if (f < st) return [mix(reach, -reach, f / st), 0, 0]; const k = (f - st) / (1 - st); return [mix(-reach, reach, k * k * (3 - 2 * k)) - 0.22 * Math.sin(Math.PI * k), 0.62 * Math.sin(Math.PI * k) ** 0.8, 1.1 * Math.sin(Math.PI * (1 - k)) * (1 - k)]; };
  const jump = arc(t, 1.70, 2.24, 1) + arc(t, tButter - 0.36, tButter, 1);
  if (run) {
    const a = step(0), b = step(0.5); if (jump > 0) { out.lf = [-0.26, 0.10 + 0.25 * jump, 0.45 * jump, -0.4]; out.rf = [0.26, 0.02 + 0.15 * jump, -0.45 * jump, 0.7]; out.sq += 0.10; } else { out.lf = [-0.21, a[1], a[0], a[2]]; out.rf = [0.21, b[1], b[0], b[2]]; }
    const bob = Math.sin(u * 4 * Math.PI - 0.6); out.y += jump > 0 ? 0 : 0.05 + 0.055 * bob; out.sq += 0.055 * Math.sin(u * 4 * Math.PI - 1.3); out.pitch = 0.17; out.roll = 0.10 * Math.sin(u * 2 * Math.PI);
    const fl = Math.sin(t * 41), up = smooth(open, 0.05, 0.35); const calm = [[-1.32, 0.42 + 0.20 * Math.sin(u * 6.283), 0.5 + 0.7 * Math.sin(u * 6.283)], [1.32, 0.42 - 0.20 * Math.sin(u * 6.283), 0.5 - 0.7 * Math.sin(u * 6.283)]], wild = [[-1.22 + 0.10 * fl, 1.0 + 0.05 * Math.sin(t * 33), 0.1], [1.22 + 0.10 * Math.sin(t * 37 + 1), 1.0 + 0.05 * fl, 0.1]], w = Math.max(up, track(t, [[0, 1], [1.25, 1], [1.5, 0], [2.3, 0]]), smooth(t, tDown, tDown + 0.1)); out.lh = calm[0].map((v, i) => mix(v, wild[0][i], w)); out.rh = calm[1].map((v, i) => mix(v, wild[1][i], w)); out.lg = out.rg = w > 0.5 ? 'open' : 'fist';
  } else if (t < tHit) { // surfing the butter
    const s = t - tButter; if (s < 0) { out.lf = [-0.3, 0.2, 0.1]; out.rf = [0.3, 0.1, -0.1]; out.pitch = -0.1; } else { out.yaw = 0.85 * smooth(s, 0, 0.25); out.lf = [-0.34, 0, 0.12]; out.rf = [0.34, 0, -0.10]; out.roll = -0.16 * Math.sin(s * 3.35) - 0.10 + 0.18 * ring(s, 2.6, 5) - 0.20 * smooth(t, tHit - 0.25, tHit); out.sq += -0.26 * Math.exp(-s * 10) * (s < 1 ? 1 : 0) + 0.02 * Math.sin(s * 13); out.hip = 0.86; out.lh = [out.lh[0], out.lh[1] + 0.05 * Math.sin(s * 9), out.lh[2]]; out.rh = [out.rh[0], out.rh[1] + 0.05 * Math.sin(s * 8 + 1), out.rh[2]]; }
  } else if (t < tBite) { const k = clamp((t - tHit) / (tSlot - tHit)); out.air = 1; out.yaw = 0.85 * (1 - k) - 6.2832 * (k < 1 ? k * k * (3 - 2 * k) : 1); out.lf = [-0.25, -0.12, 0.1, 0.3]; out.rf = [0.25, -0.12, 0.1, 0.3]; out.sq += k < 1 ? 0.12 * Math.sin(Math.PI * k) : -0.16 * ring(t - tSlot, 3, 6); out.roll = 0.02 * Math.sin((t - tSlot) * 26) * smooth(t, 5.9, 6.2) * (1 - smooth(t, 6.35, 6.5)); if (k < 1) { out.lh = [-1.4, 0.95, 0]; out.rh = [1.4, 0.95, 0]; } }
  else if (t < tBox) { // up, and everything stops
    const q = t - tBite, k = clamp((t - tSlow) / (tFast - tSlow)); out.air = 1; out.wind = V(0.25, mix(-0.9, 0.25, smooth(t, tBite, 7.4)) + (t > tFast ? 0.9 * smooth(t, tFast + 0.3, 11) : 0), -0.75).normalize(); out.sq += t < tSlow ? 0.30 * Math.exp(-q * 3.5) : 0; out.roll = track(t, [[tBite, 0], [tSlow, 0.26], [8.0, -0.03], [9.6, 0.05], [tFast, 0]]); out.pitch = track(t, [[tBite, 0], [7.6, 0.24], [8.05, 0], [9.6, 0.1], [tFast, 0]]);
    const d = 0.05 * Math.sin(t * 2.6); out.lf = [-0.30, -0.12 + d, 0.22, 0.5]; out.rf = [0.30, -0.06 - d, -0.20, 0.8];
    if (t > tFast) { const s = t - tFast; out.sq += -0.22 * bump(t, tFast - 0.02, tFast + 0.18) + 0.22 * bump(t, tFast + 0.18, tFast + 0.6); out.pitch = -6.2832 * track(t, [[tFast + 0.2, 0], [tBox - 0.18, 1]]); out.lf = [-0.28, mix(-0.12, 0.10, smooth(s, 0.2, 0.4)), 0.3, 0.2]; out.rf = [0.28, mix(-0.12, 0.10, smooth(s, 0.2, 0.4)), 0.3, 0.2]; }
  } else { // the carton, then out again
    const s = t - tBox; out.air = 1; out.lf = [-0.25, -0.1, 0.1]; out.rf = [0.25, -0.1, 0.1]; out.wind = V(0.55, -0.75, -0.35).normalize(); out.sq += -0.34 * Math.exp(-s * 9) * Math.cos(s * 17) + 0.035 * Math.sin((t - 12.1) * 5) * smooth(t, 12.1, 12.3) * (1 - smooth(t, 13, 13.3)) - 0.20 * bump(t, tHop - 0.30, tHop + 0.02);
    if (t > tHop) { const k = (t - tHop) / (tDown - tHop); out.lf = [-0.28, 0.02, 0.45 * Math.sin(k * 9), -0.2]; out.rf = [0.28, 0.02, -0.45 * Math.sin(k * 9), 0.5]; out.sq += 0.16 * Math.sin(Math.PI * k); out.wind = V(0, 0.1, -1); out.pitch = 0.25 * k; } }
  const land = Math.min(...[2.24, tDown].map((a) => (t >= a ? t - a : 9))); out.sq += -0.24 * Math.exp(-land * 14);
  out.sq += 0.07 * open; out.palms = smooth(t, tBox + 0.1, tBox + 0.3) * (1 - smooth(t, tHop - 0.2, tHop)) + smooth(t, tSlot, tSlot + 0.15) * (1 - smooth(t, 6.2, 6.35)) * 0.6; return out;
}

// ── The kitchen ───────────────────────────────────────────────────────────
const ZONES = [[0, '#23b5a6', '#189a90', '#0d6f70'], [15, '#ffc53d', '#ffb01f', '#d9860f'], [31, '#ff5d73', '#ef4663', '#b01c48'], [43, '#4b6cf0', '#3b59dc', '#233d9b'], [57, '#23b5a6', '#189a90', '#0d6f70']];
const glv = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const zone = (col, slant) => `{ float q = mod(vP.z + ${slant}, ${L.toFixed(4)}); ${ZONES.map(([z, ...c], i) => `${i ? `if (q > ${z}.)` : ''} { base = ${glv(c[col])}; dark = ${glv(c[Math.min(2, col + 1)])}; }`).join(' ')} }`;
function kitchen(scene) {
  const props = [], add = (z, make) => { const g = new THREE.Group(); scene.add(g); props.push({ z, g, move: make(g) }); };
  const near = {}; // things that slide along with the camera and paint themselves by place
  const wallMat = (sh) => paint('#23b5a6', '#189a90', null, { line: 9, thr: -9, matte: 1, code: `${zone(0, 'vP.y * .55')} float st = fract((vP.z - vP.y * .8) / 11.); if (st < .42) base = mix(base, dark, .55); dark = mix(base, dark, .8);${sh}` });
  const planes = [mesh(new THREE.PlaneGeometry(110, 26).rotateY(Math.PI / 2).translate(-7, 8, 0), wallMat(''), scene, { shadow: false }), mesh(new THREE.PlaneGeometry(110, 26).rotateY(-Math.PI / 2).translate(12, 8, 0), wallMat('base = mix(base, dark, .5);'), scene, { shadow: false })];
  const top = paint('#5b2a86', '#3b1862', '#8a4bc0', { line: 11, matte: 1, code: `float q = mod(vP.z, ${L.toFixed(4)}); if (vON.y > .5) { float e = 3.55 - abs(vP.x); if (e < .22) { base = vec3(.54, .30, .75); } else if (fract(vP.z / 4.) < .5) base = vec3(.325, .145, .485);
    if (q > 3.6 && q < 11. && abs(vP.x) < 2.7) { vec2 g = floor(vec2(vP.x + 9., q) / .9); float m = mod(g.x + g.y, 2.); base = m < .5 ? vec3(1., .96, .88) : vec3(.91, .25, .23); dark = base * vec3(.72, .60, .80); if (abs(vP.x) > 2.5 || q < 3.8 || q > 10.8) base = vec3(1., .96, .88); }
    if (q > 43. && q < 54.6 && abs(vP.x) < 2.9) { base = fract((vP.x + q) * .42) < .5 ? vec3(1., .77, .24) : vec3(1., .85, .42); dark = base * vec3(.72, .60, .80); if (abs(vP.x) > 2.65) base = vec3(1., .96, .88); } }
    else { base = vec3(.29, .12, .45); dark = vec3(.20, .08, .33); }` });
  planes.push(mesh(new THREE.BoxGeometry(7.1, 1.2, 110).translate(0, -0.6, 0), top, scene));
  planes.push(mesh(new THREE.BoxGeometry(1.5, 0.22, 110).translate(-6.3, 5.7, 0), paint('#fff3d6', '#d8bfa0', null, { line: 9, matte: 1, crease: 1 }), scene));
  near.show = (v) => planes.forEach((p) => { p.visible = v; }); near.follow = (z) => planes.forEach((p) => { p.position.z = z - 12; });

  const cream = ['#fff3d6', '#dcc4ae', '#ffffff'], tones = [['#ffd84d', '#e0a01e', '#fff2ad'], ['#ff5d9a', '#c9356f', '#ffb6d3'], ['#5a7bff', '#3a50c8', '#b4c4ff'], ['#2fc4a0', '#1a8e74', '#a6f2dd'], ['#ff8a3d', '#d0601c', '#ffcfa3'], cream];
  const jarG = lathe([[0.001, 0], [0.50, 0], [0.56, 0.06], [0.56, 0.95], [0.44, 1.12], [0.44, 1.2]], 30), capG = lathe([[0.5, 1.16], [0.5, 1.42], [0.44, 1.47], [0.001, 1.47]], 30), tones3 = tones.map((c) => paint(...c)), capM = paint('#7b3fc0', '#54258a', '#c394f5'), label = paint(...cream, { line: 6, matte: 1 }), labG = lathe([[0.57, 0.3], [0.585, 0.3], [0.585, 0.75], [0.57, 0.75]], 30);
  const jump = (g, x, y0, seed, near0) => (t, h, pz, age) => { const c = age, y = c > 0 && c < 1.2 ? Math.abs(ring(c, 1.7, 3.2)) * (0.9 + 0.5 * rnd(seed)) : 0; g.position.x = x; g.position.y = y0 + y; g.rotation.set(0.35 * ring(c, 1.9, 3), rnd(seed) * 2, 0.4 * (rnd(seed + 5) - 0.5) * ring(c, 2.2, 2.6)); };
  const jar = (z, x, s, c, y0 = 0) => add(z, (g) => { const k = new THREE.Group(); g.add(k); k.scale.set(s, s * (0.9 + 0.5 * rnd(z)), s); mesh(jarG, tones3[c], k); mesh(capG, rnd(z + 3) > 0.5 ? capM : tones3[(c + 2) % 6], k); if (rnd(z + 8) > 0.4) mesh(labG, label, k); const mv = jump(k, x, y0, z, 0); return y0 > 1 ? (t) => { k.position.set(x, y0, 0); } : mv; });
  const crock = (z, x) => add(z, (g) => { const k = new THREE.Group(); g.add(k); mesh(lathe([[0.001, 0], [0.55, 0], [0.68, 0.2], [0.62, 1.3], [0.70, 1.42], [0.60, 1.42]], 30), tones3[3], k); const wood = paint('#d99a5b', '#a9683a', '#ffd9a4'); for (const [a, b, h] of [[-0.3, 0.1, 1.5], [0.25, 0.15, 1.9], [0.0, -0.2, 1.2]]) { const s = new THREE.Group(); k.add(s); s.position.set(a * 0.6, 0.9, b); s.rotation.z = -a; mesh(new THREE.CylinderGeometry(0.06, 0.07, h, 10).translate(0, h / 2, 0), wood, s); mesh(ball(0.24, 16).scale(1, 1.35, 0.5).translate(0, h + 0.2, 0), wood, s); } return jump(k, x, 0, z, 0); });
  const milk = (z, x) => add(z, (g) => { const k = new THREE.Group(); g.add(k); const s = new THREE.Shape(); [[-0.6, 0], [0.6, 0], [0.6, 1.6], [0.08, 2.1], [0.08, 2.35], [-0.08, 2.35], [-0.08, 2.1], [-0.6, 1.6]].forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); mesh(solid(s, 1.2, 0.03).translate(0, 0, -0.6), paint('#f6f9ff', '#c5d3ee', null, { crease: 1, matte: 1, code: 'if (vO.y < .55) { base = vec3(.25, .55, 1.); dark = vec3(.16, .36, .78); }' }), k); return jump(k, x, 0, z, 0); });
  const side = [[1.5, -2.95, 0.95, 1], [4.0, 3.0, 0.8, 0], [6.4, -3.0, 0.7, 2], [8.2, 3.05, 0.9, 4], [10.9, -2.95, 1.0, 3], [13.4, 3.0, 0.75, 5], [15.4, -3.0, 0.8, 1], [18.4, -2.9, 0.95, 2], [20.4, -3.0, 0.7, 4], [31.4, -2.95, 0.9, 0], [33.6, -3.0, 0.75, 3], [42.4, 3.0, 0.8, 1], [54.8, -3.0, 0.85, 4], [57.4, 3.0, 0.95, 2], [61.3, -2.95, 0.9, 0], [63.6, 3.05, 0.7, 1]];
  side.forEach(([z, x, s, c]) => jar(z, x, s, c)); crock(3.4, -2.9); crock(29.4, -2.8); crock(59.4, -2.9); milk(12.9, -2.8); milk(41.6, -2.7); milk(65.2, 2.85); milk(22.8, -2.85);
  for (let z = 1; z < L - 1; z += 2.05) if (rnd(z * 3) > 0.22 && !(z % 14 > 9.2)) jar(z, -6.3, 0.9 + 0.3 * rnd(z + 1), Math.floor(rnd(z + 2) * 6), 5.81);
  // Windows, and lamps that go by overhead
  for (const z of [7, 24, 38, 52, 64]) add(z, (g) => { mesh(slab(4.4, 0.3, 3.6, 0.2).rotateZ(Math.PI / 2).rotateX(0).translate(-6.85, 0, 0).rotateX(Math.PI / 2), paint(...cream, { matte: 1 }), g).position.y = 2.6; const gl = paint('#fff0b8', '#fff0b8', null, { flat: 1, line: 7, code: 'if (fract((vP.y - vP.z * .6) * .32) < .28) base = vec3(1.);' }); for (const [a, b] of [[-0.95, 1.55], [0.95, 1.55], [-0.95, 3.65], [0.95, 3.65]]) mesh(new THREE.BoxGeometry(0.1, 1.85, 1.6), gl, g).position.set(-6.6, b, a); });
  for (const z of [4, 13.6, 23.2, 50.5, 59]) add(z, (g) => { const s = new THREE.Group(); g.add(s); s.position.set(rnd(z) > 0.5 ? 1.9 : -2.1, 13, 0); limb(s, INK, 0.05, 0.05, { line: 3 }).bend(V(s.position.x, 7.0, 0), V(s.position.x, 9, 0), V(s.position.x, 13, 0)); const c = tones[Math.floor(rnd(z + 4) * 5)]; mesh(lathe([[0.16, 0.75], [0.25, 0.62], [0.95, 0.0], [0.88, 0.0], [0.1, 0.6]], 32), paint(...c, { side: THREE.DoubleSide }), s); mesh(ball(0.3, 16).translate(0, 0.05, 0), paint('#fff6c9', '#fff6c9', null, { flat: 1, line: 6 }), s); return () => { s.position.y = -6.1 + 12.4; s.children[0].bend(V(s.position.x, 6.95, g.position.z), V(s.position.x, 9, g.position.z), V(s.position.x, 14, g.position.z)); }; });
  // The rolling pin in the way
  add(PIN, (g) => { const k = new THREE.Group(); g.add(k); const wood = paint('#e9b070', '#b9783f', '#ffe0b0'), red = tones3[1]; mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.9, 28).rotateZ(Math.PI / 2), wood, k); for (const s of [-1, 1]) mesh(new THREE.CapsuleGeometry(0.17, 0.5, 6, 14).rotateZ(Math.PI / 2).translate(s * 1.9, 0, 0), red, k); return (t, h, pz, age) => { const a = Math.max(0, age - 0.02), fly = a > 0 && a < 1.1; k.position.set(-3.2 * clamp(a * 1.6), 0.32 + (fly ? 4 * 1.9 * (a / 1.1) * (1 - a / 1.1) : 0), 2.6 * clamp(a / 1.1)); k.rotation.set(a * 9, 0.9 * clamp(a), 1.6 * clamp(a)); k.visible = a < 1.1; }; });
  return { near, props };
}

function toaster(scene) {
  const g = new THREE.Group(), b = new THREE.Group(); scene.add(g); g.add(b); const c = paint('#35c9b0', '#1f8f86', '#b8fff0', { line: 12, crease: 0, spec: 0.85 }), dk = paint('#2b1640', '#2b1640', null, { flat: 1, line: 8 }), cr = paint('#fff3d6', '#d8bfa0', '#ffffff', { line: 9 });
  mesh(slab(4.0, TALL, 2.7, 0.75, 0.22), c, b); mesh(slab(4.1, 0.28, 2.8, 0.75, 0.08), cr, b); for (const z of [-0.62, 0.62]) mesh(slab(3.1, 0.06, 0.86, 0.3, 0.02).translate(0, TALL - 0.03, z), dk, b);
  mesh(slab(0.9, 0.08, 0.9, 0.4, 0.02).rotateX(Math.PI / 2).translate(0, 1.05, 1.32), cr, b); const dial = mesh(slab(0.1, 0.06, 0.44, 0.05, 0.02).rotateX(Math.PI / 2).translate(0, 0, 0), dk, b); dial.position.set(0, 1.05, 1.42);
  const lever = mesh(slab(0.32, 0.22, 0.62, 0.1, 0.05), paint('#e8403a', '#a81f33', '#ff9a86'), b), slot = mesh(slab(0.06, 1.2, 0.16, 0.03, 0.01).translate(2.0, 0.55, 0.6), dk, b);
  return (t, near) => { g.visible = !(t > tSlow + 0.29 && t < tFast - 0.06); g.position.set(0, 0, wrap(TOAST, near)); const s = t - tBite, sq = -0.16 * ring(t - tHit, 4, 9) - 0.10 * ring(t - tSlot, 4, 8) + (s > 0 ? -0.34 * ring(s, 3.2, 5) : -0.05 * smooth(t, tSlot, 6.4)); b.scale.set(1 / Math.sqrt(1 + sq), 1 + sq, 1 / Math.sqrt(1 + sq)); b.rotation.z = 0.10 * ring(s, 2.4, 4) + (s < 0 ? 0.012 * Math.sin(t * 60) * smooth(t, 5.9, 6.5) : 0); b.position.z = 0.5 * clamp(s * 6) * (s > 0 ? 1 : 0) + 0.12 * ring(t - tHit, 5, 8); lever.position.set(2.12, s > 0 ? 1.55 + 0.2 * ring(s, 5, 6) : track(t, [[tSlot - 0.05, 1.5], [tSlot + 0.08, 0.6]]), 0.6); };
}
const crumb = (scene, n, mat, r) => { const m = many(new THREE.IcosahedronGeometry(r, 1), mat, n, scene); return m; };

// ── The film ──────────────────────────────────────────────────────────────
export async function build(canvas, scale, lips, fontUrl) {
  LINES = lips; const S = new Studio(canvas, scale), { scene, cam } = S;
  const font = new FontLoader().parse(new TTFLoader().parse(await (await fetch(fontUrl)).arrayBuffer()));
  const hero = pip(scene), beast = pan(scene), ex = onion(scene), K = kitchen(scene), toast0 = toaster(scene);
  // Butter: a pat to surf on, and the stripe it leaves
  const bm = ['#ffe36b', '#f0b92c', '#fffbd0'], pat = mesh(slab(1.75, 0.34, 1.35, 0.14, 0.06), paint(...bm, { line: 10 }), scene), trail = mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), paint('#ffe36b', '#e6b340', null, { line: 6, matte: 1 }), scene, { shadow: false }), dish = mesh(lathe([[0.001, 0.0], [1.0, 0.0], [1.35, 0.14], [1.28, 0.16], [0.001, 0.05]], 40).scale(1, 1, 0.8), paint('#ffffff', '#c9bfe6', null, { line: 8 }), scene), drops = crumb(scene, 26, paint(...bm, { line: 7, layer: 0 }), 1);
  // Two slices of toast
  const ts = new THREE.Shape(); ts.moveTo(-0.92, -0.85); ts.lineTo(0.92, -0.85); ts.quadraticCurveTo(1.02, -0.85, 1.02, -0.72); ts.lineTo(0.98, 0.25); ts.bezierCurveTo(1.42, 0.55, 1.15, 1.12, 0.5, 1.10); ts.lineTo(-0.5, 1.10); ts.bezierCurveTo(-1.15, 1.12, -1.42, 0.55, -0.98, 0.25); ts.lineTo(-1.02, -0.72); ts.quadraticCurveTo(-1.02, -0.85, -0.92, -0.85);
  const crust = paint('#d98d43', '#a8602b', '#f7c078', { layer: 1, line: 10, matte: 1, thr: -0.1, code: 'if (abs(vON.z) > .7) { base = vec3(1., .84, .55); dark = vec3(.86, .62, .38); vec2 k = vO.xy * vec2(1., 1.) - vec2(0., .1); if (length(max(abs(k) - vec2(.35, .30), 0.)) < .30) { base = vec3(.96, .72, .40); } }' }), slices = [0, 1].map(() => mesh(solid(ts, 0.40, 0.06).translate(0, 0, -0.20).scale(0.82, 0.82, 0.82), crust, scene)), crumbs = crumb(scene, 46, paint('#e9a65a', '#b87231', null, { layer: 1, line: 6 }), 1);
  // The carton and who lives there
  const box = new THREE.Group(); scene.add(box); const card = paint('#b7a6d8', '#8772b4', '#ddd0f5', { line: 11, matte: 1 }), cup = lathe([[0.45, 0.0], [0.60, 0.05], [0.92, 0.78], [0.86, 0.80], [0.5, 0.1]], 28); card.side = THREE.DoubleSide;
  const cups = [[-1.9, 0.0], [0, 0.0], [1.9, 0.0], [-1.9, -1.75], [0, -1.75], [1.9, -1.75]]; for (const [x, z] of cups) mesh(cup, card, box).position.set(x, 0, z); mesh(slab(5.75, 0.16, 3.65, 0.5, 0.05).translate(0, 0.66, -0.87), card, box);
  const lidBox = mesh(slab(5.75, 0.45, 1.7, 0.5, 0.12).rotateX(Math.PI / 2).translate(0, 0.85, 0), card, box); lidBox.position.set(0, 0.62, -2.95); lidBox.rotation.x = -0.9;
  const friends = [['pearl', -1.72, 0.0, { ...EGG, lash: 1, h: 590 }], ['blue', 1.9, 0.0, EGG], ['speck', -1.9, -1.75, EGG], ['blue', 0, -1.75, EGG], ['pearl', 1.9, -1.75, EGG]].map(([s, x, z, k], i) => { const c = creature(k, SKIN[s]); box.add(c.g); c.g.position.set(x, 0.18, z); c.i = i; c.x = x; return c; });
  // Dust, sparks, sweat, steam
  const dust = crumb(scene, 24, paint('#f3e6ff', '#c9aee6', null, { line: 7, matte: 1 }), 1), sweat = crumb(scene, 10, paint('#7fdcff', '#4fb4e6', '#ffffff', { line: 6, layer: 1 }), 1), star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28319 + Math.PI / 2, r = i % 2 ? 0.42 : 1; i ? star.lineTo(r * Math.cos(a), r * Math.sin(a)) : star.moveTo(r * Math.cos(a), r * Math.sin(a)); } const sparks = many(solid(star, 0.3, 0.05), paint('#ffd84d', '#f0a81e', null, { layer: 1, line: 7, matte: 1 }), 20, scene);

  // Letters you could trip over
  const face = (a, b) => paint(a, b, null, { layer: 1, line: 15, front: 1, thr: -0.4, matte: 1, code: 'if (abs(vON.z) < .6) { base = vec3(.93, .45, .13); dark = vec3(.72, .27, .12); }' }), yellow = face('#ffd84d', '#ffc02e'), solidY = paint('#ffd84d', '#eea41f', null, { layer: 1, line: 16, thr: -0.25, matte: 1, code: 'if (abs(vON.z) < .6) { base = vec3(.93, .36, .20); dark = vec3(.62, .13, .22); }' });
  const words = (text, size, mat, depth = 0.22, track0 = 0.03) => { const g = new THREE.Group(), list = []; let x = 0; for (const ch of text) { const s = font.generateShapes(ch, size), adv = font.data.glyphs[ch].ha / font.data.resolution * size; if (ch !== ' ') { const geo = new THREE.ExtrudeGeometry(s, { depth: depth, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8 }); const m = mesh(geo.translate(-adv / 2, -size * 0.35, -depth / 2), mat, g); m.x = x + adv / 2; list.push(m); } x += adv + track0; } for (const m of list) { m.x -= x / 2; m.position.set(m.x, 0, 0); } return { g, list, w: x }; };
  const caps = SAID.flatMap((s, i) => s.chunks.map(([f, text], j) => { const len = (lips[i]?.length ?? 24) / 24, c = words(text, 0.62, yellow); c.a = s.at + f * len; c.b = s.chunks[j + 1] ? s.at + s.chunks[j + 1][0] * len - 0.02 : s.at + len + 0.32; scene.add(c.g); return c; })); caps.forEach((c, i) => { if (c.a < tBite) c.b = Math.min(c.b, tBite - 0.02); if (caps[i + 1]) c.b = Math.min(c.b, caps[i + 1].a - 0.12); });
  const big = [words('ABSOLUTELY', 1.02, solidY, 0.5, 0.05), words('NOT.', 2.3, solidY, 0.7, 0.08)]; big.forEach((b) => scene.add(b.g));

  // ── The camera ──
  const AZ = [[0, 7], [1.5, -13], [2.75, 22], [3.7, 63], [4.55, 50], [5.35, 10], [6.45, -4], [7.1, 22], [8.05, 235], [8.9, 343], [10.0, 361], [11.2, 352], [12.6, 357], [14.0, 362], [15.2, 374]], EL = [[0, 5], [1.6, 8], [2.4, 8], [3.8, 10], [4.7, 14], [5.5, 13], [6.4, 9], [7.05, -4], [8.0, 12], [9.0, 17], [10.1, 15], [10.9, 2], [11.9, 13], [13.3, 12], [14.4, 8], [15.6, 5]], DI = [[0, 7.5], [1.7, 7.3], [2.8, 7.6], [3.8, 8.4], [4.7, 8.8], [5.6, 7.7], [6.35, 7.0], [7.0, 7.6], [8.0, 8.6], [9.0, 8.9], [10.2, 8.6], [11.0, 9.6], [12.0, 8.6], [13.3, 8.3], [14.3, 9.4], [15.4, 8.0]], TY = [[0, 1.12], [1.7, 1.2], [2.8, 0.95], [4.7, 1.35], [5.5, 0.95], [6.4, 1.1], [7.1, 0.7], [8.2, 0.35], [9.8, 0.35], [11.0, 0.2], [12.0, 1.0], [13.4, 1.05], [14.4, 1.3], [15.6, 1.15]], TZ = [[0, -0.7], [2.8, 0.1], [3.4, 0.6], [4.1, -0.5], [4.8, 0.4], [5.6, -0.5], [7.1, -0.4], [8.6, -0.2], [10.2, 0.2], [12.0, -0.6], [13.5, -0.8], [14.5, -1.0], [15.6, -0.8]];
  const focusY = (t) => track(t, [[tHit, 0], [tSlot, 1.1], [tBite, 1.0], [tSlow, 5.6], [8.4, 6.9], [tFast, 7.2], [tFast + 0.5, 7.0], [tBox + 0.06, 0.25, 'in'], [12.3, 0.1], [14, 0]]);
  const heroZ = (t) => { let s = 0; for (let i = -3; i <= 3; i++) { let q = t + i * 0.055, k = 0; if (q < 0) { q += T; k = -1; } if (q >= T) { q -= T; k = 1; } s += heroAt(q).z + k * L; } return s / 7; };
  function pose(t0) {
    const k0 = Math.floor(t0 / T), t = t0 - k0 * T, h = heroAt(t), fz = heroZ(t);
    const frozen = t > tSlow + 0.29 && t < tFast - 0.06; K.near.show(!frozen); const g = (K1, turn = 0) => glide(t, K1, T, turn), az = g(AZ, 360) * Math.PI / 180, el = g(EL) * Math.PI / 180, d = g(DI), tx = h.x * 0.35 - 0.62 * smooth(t, 12.85, 13.25) * (1 - smooth(t, 13.7, 14.1));
    const aim = V(tx, focusY(t) + g(TY), fz + g(TZ)), jolt = Math.max(0, ring(t - tBite, 9, 11), ring(t - tBox, 9, 12) * 0.8) * 0.16;
    cam.fov = 46; cam.position.set(aim.x + d * Math.sin(az) * Math.cos(el), aim.y + d * Math.sin(el) + jolt, aim.z + d * Math.cos(az) * Math.cos(el)); cam.position.y = Math.max(0.42, cam.position.y); cam.lookAt(aim.x, aim.y + jolt, aim.z); cam.rotateZ(track(t, [[0, 0], [1.4, 0.03], [2.8, -0.03], [3.8, -0.06], [5.2, 0], [6.5, 0], [7.4, 0.09], [8.6, 0], [10.3, 0], [10.9, -0.06], [12, 0]])); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    S.focus = V(0, Math.max(0, h.y - 2), h.z - 1.5); K.near.follow(fz);

    const P = pipPose(t, h, S); hero.c.face(P.face, P.mouth); hero.set(P, t);
    const b = panAt(t, h), eyeOn = track(t, [[13.1, 0], [13.3, 1]]), chew = t > 12 && t < 13.3; beast.set({ ...b, look: chew ? V(0.4, 4, h.z + 9).lerp(V(h.x, 1.4, h.z), eyeOn) : V(h.x, h.y + 1.1, h.z) }, t);

    for (const p of K.props) { const n = lap(p.z, fz); p.g.position.z = p.z + n * L; p.g.visible = Math.abs(p.g.position.z - fz) < 36 && !frozen; let when = p.when ??= passing(p.z); p.move?.(t, h, p.g.position.z, t - when - n * T); }
    // The onion, who picks his moments
    { const z = wrap(24.2, fz), m = mouth(t, 'onion'), n = lap(24.2, fz), gone = t - n * T - passing(24.2); ex.c.face({ lid: gone > 0 && gone < 0.5 ? 0 : 0.5, ba: -0.05, bh: gone > 0 && gone < 0.5 ? 1 : 0.25, br: 0.9, smile: gone > 0 ? -0.5 : 0.75, lx: clamp((h.z - z) * -0.12, -1, 1), ly: 0 }, m); ex.c.turn(0); ex.show(!frozen); const j = gone > 0 && gone < 1 ? Math.abs(ring(gone, 1.7, 4)) : 0; ex.place(-2.45, j * 0.9, z, 0.85, [-1.15, 0.75, 0.7], [1.0 + 0.05 * Math.sin(t * 9), 1.75 + 0.05 * Math.sin(t * 7), 0.55], 0.06 * Math.sin(t * 5) + 0.05 * m + 0.2 * ring(gone, 2, 3)); const o = 0; void o; }

    toast0(t, fz);
    // Butter
    const on = t >= tButter && t < tHit, pz = t < tButter ? BUTTER + 0.0 : on ? h.z : TOAST - 2.35; pat.position.set(on ? h.x : 0, 0.02, wrap(BUTTER, fz) !== BUTTER ? wrap(BUTTER, fz) : pz); pat.rotation.set(0, on ? 0.25 * Math.cos((t - tButter) * 3.35) : 0, 0); const bs = t > tHit ? 0.25 * ring(t - tHit, 3, 6) : t > tButter ? -0.3 * ring(t - tButter, 4, 8) : 0; pat.scale.set(1 + bs * 0.6, 1 - bs, 1 - bs * 0.4); pat.visible = !frozen && t < tBite + 0.5 || t > 9;
    dish.visible = !frozen; dish.position.set(0, 0, wrap(BUTTER, fz)); const tl = clamp((t < 9 ? pz : BUTTER) - BUTTER, 0.001, 99); trail.position.set(0, 0.012, BUTTER + tl / 2 + 0.4); trail.scale.set(1.05, 1, tl); trail.visible = !frozen && t > tButter + 0.05 && t < 9;
    for (let i = 0; i < 26; i++) { const hitT = i < 16 ? tButter + 0.12 * i : tHit, s = t - hitT, a = rnd(i) * 6.28, v = 1.5 + 2.2 * rnd(i + 9), o = heroAt(Math.min(hitT, tHit - 0.01)), life = 0.65; if (s > 0 && s < life) put(drops, i, o.x + Math.cos(a) * v * s * 0.8 + (i < 16 ? 0 : 0), 0.2 + (2.6 + rnd(i + 4) * 2.4) * s - 8 * s * s, o.z + (i < 16 ? -0.6 : 0.6) + Math.sin(a) * v * s, 0.13 * (1 - (s / life) ** 3) * (0.6 + rnd(i + 2))); else put(drops, i, 0, -50, 0, 0.001); }

    // Toast: up with him, one to kick off, one to miss
    { const [A, C] = slices, slot = t < tBite, k = clamp((t - tBite) / (tSlow - tBite)), q = clamp((t - tSlow) / (tFast - tSlow)); A.visible = t > tHit - 3 && t < tSnap + 0.02 && Math.abs(fz - TOAST) < 36; C.visible = Math.abs(fz - TOAST) < 36 && t > 1 && t < 12.2;
      if (slot) { A.position.set(-0.35, 1.55, TOAST - 0.62); A.rotation.set(0, 0, 0); C.visible = false; } else { const y = 0.6 + 5.3 * (1 - (1 - k) ** 1.7), s = Math.max(0, t - tFast);
        A.position.set(mix(-0.35, -2.0, k) + 0.3 * q, y - 0.9 - 0.3 * Math.sin(q * 3), TOAST - 0.6 + 1.6 * k + 0.4 * q); A.rotation.set(0.5 * k + 0.6 * q, 0.3 + 1.9 * q, -0.45 * k - 0.5 * q);
        if (t > tFast - 0.35) { const j = smooth(t, tFast - 0.35, tFast); A.position.lerp(V(0, heroAt(tFast).y - 0.02 - 2.6 * s * (s > 0 ? 1 : 0), TOAST + 2.55), j); A.rotation.set(mix(A.rotation.x, -1.5708, j), mix(A.rotation.y, 0, j), mix(A.rotation.z, 0.1, j)); }
        C.position.set(mix(0.3, 2.3, k) + s * 1.4, 2.4 + 2.1 * k + y * 0.93 + 1.5 * q - 6 * s * s + 1.5 * s, TOAST - 0.6 + 0.4 * k - 0.5 * q); C.rotation.set(-0.4 * k - 0.8 * q - s * 5, -0.7 - 1.4 * q, 0.5 * k + 0.6 * q); } }
    for (let i = 0; i < 46; i++) { const late = i >= 30, t1 = late ? tSnap : tBite, s = late ? t - t1 : t < tSlow ? t - t1 : t < tFast ? tSlow - t1 + (t - tSlow) * 0.075 : tSlow - t1 + (tFast - tSlow) * 0.075 + t - tFast, a = rnd(i) * 6.28, v = 0.8 + 2.4 * rnd(i + 50), o = late ? V(0, 6.0, TOAST + 4.2) : V(0, 1.9, TOAST + 0.2); if (s > 0 && s < 1.6) put(crumbs, i, o.x + Math.cos(a) * v * s * 1.7, o.y + (late ? 3 * rnd(i + 3) : 9 + 6 * rnd(i + 3)) * s - 7 * s * s, o.z + Math.sin(a) * v * s * 1.7, 0.055 + 0.085 * rnd(i + 7), undefined, undefined, a + s * 4, a, 0); else put(crumbs, i, 0, -50, 0, 0.001); }

    // The carton
    { const z = wrap(BOX, fz), n = lap(BOX, fz), s = t - tBox, tt = t - n * T; box.visible = !frozen; box.position.set(0, 0.0 + 0.16 * Math.max(0, ring(tt - tBox, 4, 7)), z); box.scale.set(1 + 0.05 * ring(tt - tBox, 4, 7), 1 - 0.14 * ring(tt - tBox, 4, 7), 1); lidBox.rotation.x = -0.9 - 0.18 * ring(tt - tBox, 2.4, 4) - 0.1 * ring(tt - 11.95, 3, 5);
      for (const f of friends) { const d0 = 0.03 * f.i, hop = Math.abs(ring(tt - tBox - d0, 2.1, 5)) * 0.55 + Math.abs(ring(tt - 11.95 - d0, 2.4, 7)) * 0.25, m = f.i === 0 ? mouth(t, 'pearl') : 0, inn = f.x < 0 ? 1 : f.x > 0 ? -1 : 0; const duck = smooth(tt, 14.25 + d0, 14.45) * (1 - smooth(tt, 15.3, 15.8)); f.g.position.y = 0.18 + hop - 0.42 * duck; f.g.scale.y = 1 + 0.06 * m - 0.05 * ring(tt - tBox, 3, 6); f.g.rotation.z = -0.05 * inn * smooth(tt, tBox, tBox + 0.4);
        const look = tt > tBox - 1.0 && tt < tBox; let fc = { lid: 0.12, lx: 0, ly: look ? 1 : 0, bh: look ? 0.8 : 0.1, ba: 0.05, smile: 0.1 }; if (tt >= tBox && tt < 13.5) fc = f.i === 0 ? { lid: tt < tBox + 0.35 ? 0 : 0.5, lx: 0.95, ly: 0.1, ba: -0.12, bh: tt < tBox + 0.35 ? 0.8 : 0.1, br: 0.7, smile: -0.25 } : { lid: tt < tBox + 0.5 ? 0 : 0.15, lx: inn * 0.95, ly: 0, bh: 0.6, ba: 0.15, smile: -0.1 }; else if (tt >= 13.5) fc = { lid: f.i === 0 ? 0.35 : 0, lx: inn * 0.3, ly: 0.7, bh: 0.9, ba: 0.4, smile: -0.5, pup: 0.7 };
        const bl = (tt + f.i * 0.7) % 2.3; if (bl < 0.10) fc.lid = 1; f.face(fc, m); f.turn(tt >= tBox && tt < 14 ? inn * 0.5 * smooth(tt, tBox, tBox + 0.25) : 0); } void s; }

    // Dust at his heels, sweat off his brow, stars where the jaw shuts
    const running = (q) => (q < tButter - 0.4 && q > 0) || q > tDown;
    for (let i = 0; i < 24; i++) { const every = B / 3, j = Math.floor(t0 / every) - i, at = j * every, s = t0 - at, a = ((at % T) + T) % T, o = heroAt(a), zz = o.z + Math.floor(at / T + 1e-9) * L - k0 * L, big1 = Math.abs(a - tDown) < 0.08; if (running(a) && o.y < 0.1 && s < 0.62) { const q = s / 0.62, r = (0.15 + 0.17 * rnd(j)) * Math.sin(Math.PI * Math.min(1, 0.25 + q * 0.75)) * (big1 ? 1.5 : 1); put(dust, i, (j % 2 ? 0.25 : -0.25) + 0.5 * (rnd(j + 5) - 0.5) + o.x, 0.12 + 0.55 * q, zz - 0.35 - 0.5 * q, r); } else put(dust, i, 0, -50, 0, 0.001); }
    for (let i = 0; i < 10; i++) { const f = (t * 2.1333 + i / 10) % 1, w = running(t) || (t > 5.6 && t < tBite) ? 1 : 0, sd = i % 2 ? 1 : -1, o = 0.55 + 1.0 * f; if (w) put(sweat, i, h.x + sd * o, h.y + 2.0 + 0.8 * f - 1.3 * f * f + 0.25 * rnd(i), h.z - 0.2 - (running(t) ? 1.6 * f : 0), 0.075 * Math.sin(Math.PI * Math.min(1, f * 1.4)) + 0.001, 0.12 * Math.sin(Math.PI * Math.min(1, f * 1.4)) + 0.001, undefined, 0, 0, sd * -0.8); else put(sweat, i, 0, -50, 0, 0.001); }
    const bites = [...Array(37).keys()].map((i) => i * B).filter((a) => a <= tHit + 0.01 || Math.abs(a - tBite) < 0.01 || Math.abs(a - tSnap) < 0.01 || a >= tPan - 0.01), last = bites.findLast((a) => a <= t) ?? 0, s = t - last, bp = panAt(Math.max(0, last - 0.001), heroAt(Math.max(0, last - 0.001)));
    for (let i = 0; i < 20; i++) { const hard = Math.abs(last - tBite) < 0.01 || Math.abs(last - tSnap) < 0.01, sd = i % 2 ? 1 : -1, a = 0.1 + 1.2 * rnd(i + last * 7), v = (hard ? 6 : 3.4) * (0.6 + rnd(i + 3)), life = 0.34; if (s < life && i < (hard ? 20 : 8)) { const q = s / life; put(sparks, i, bp.x + sd * (1.9 + Math.cos(a) * v * s), bp.y + 0.75 + Math.sin(a) * v * s, bp.z + (h.z * 0 + (t < tHit || t > tPan ? (t - last) * RUN : 0)) + 0.8 * rnd(i), 0.20 * (1 - q * q) * (hard ? 1.5 : 1) + 0.001, undefined, undefined, 0, az * 1, s * 9 * sd); } else put(sparks, i, 0, -50, 0, 0.001); }

    // Words, pinned to the lens, low enough to leave his face alone
    for (const c of caps) { const on1 = t >= c.a - 0.03 && t < c.b + 0.14; c.g.visible = on1; if (!on1) continue; const fit = Math.min(0.80, 2.05 / c.w); c.g.position.set(0, -1.14, -5).applyMatrix4(cam.matrixWorld); c.g.quaternion.copy(cam.quaternion); c.g.rotateX(-0.12); c.g.rotateZ(0.03); c.g.scale.setScalar(fit); c.list.forEach((m, i) => { const q = spring(t - c.a - i * 0.018, 4.2, 0.45), o = Math.max(0, t - c.b), dir = (m.x / c.w) * 5; m.position.set(m.x + dir * o * 1.2, (q - 1) * 0.7 - o * 1.2, 0); m.rotation.set(-1.0 * (1 - q), 0, (rnd(i * 3 + c.a) - 0.5) * 0.10); m.scale.setScalar(Math.max(0.001, q * (1 - (o / 0.14) ** 2))); }); }
    { const s0 = SAID[4], len = (lips[4]?.length ?? 36) / 24, a = s0.at, out = tFast - 0.10; big.forEach((c, j) => { const st = a + (j ? len * 0.70 : 0), on2 = t > st - 0.05 && t < out + 0.5; c.g.visible = on2; if (!on2) return; const oz = heroAt(Math.min(t, out)).z; if (j) c.g.position.set(0, 5.35, TOAST + 3.3); else c.g.position.set(-1.9 * Math.sin(az), 9.75, oz - 1.9 * Math.cos(az)); c.g.rotation.set(j ? -0.25 : 0.05, j ? 0 : 0.85 * Math.atan2(Math.sin(az), Math.cos(az)), j ? 0.04 : 0.03); const fit = (j ? 3.1 : 4.1) / c.w; c.g.scale.setScalar(fit); const o = Math.max(0, t - out); c.list.forEach((m, i) => { const q = spring(t - st - i * (j ? 0.05 : 0.045), 3.0, 0.45); m.position.set(m.x * (1 + o * 1.5), (1 - q) * (j ? 1.5 : -1.5) - 14 * o * o + 3 * o * rnd(i), (1 - q) * -2 + o * 5 * (rnd(i + 2) - 0.3)); m.rotation.set(o * 6 * (rnd(i) - 0.5), (1 - q) * 2, o * 8 * (rnd(i + 4) - 0.5) + 0.02 * Math.sin(t * 3 + i)); m.scale.setScalar(Math.max(0.001, q)); }); }); }

    // Time stops: the kitchen is swallowed by a circle that starts at him
    const sc = V(h.x, h.y + 1.3, h.z).project(cam); S.u.uWipe.value.set(sc.x / 2 + 0.5, sc.y / 2 + 0.5, 1.75 * track(t, [[tSlow - 0.13, 0], [tSlow + 0.28, 1, 'out'], [tFast - 0.05, 1], [tFast + 0.22, 0, 'in']]), 1); S.u.uRay.value = t * 0.02 + az * 0.35; S.u.uGlow.value = smooth(t, tSlow, 8);
    const zc = ((fz - 22) % L + L) % L, zi = ZONES.findLastIndex(([z]) => z <= zc); S.sky('uSky', ZONES[zi][1]); S.sky('uSky2', ZONES[zi][2]);
  }
  /** When the Pan goes by a place. */
  function passing(z) { for (let q = 0; q < T; q += 0.02) if (panAt(q, heroAt(q)).z > z - 0.9) return q; return -9; }
  return { S, pose, T };
}
