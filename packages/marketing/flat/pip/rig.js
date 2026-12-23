/**
 * Pip, the Onion and the flour sack as drawings: one performance that any look can draw.
 * A look (cartoon.js, ink.js, photo.js) supplies `LOOK`; the acting below stays the same,
 * so two looks can be compared with nothing else changed.
 */
/* global LOOK, T */
const W = 1080, H = 1920;
const G = document.querySelector('canvas').getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const snap = (q) => (q <= 0 ? 0 : 1 - Math.exp(-24 * q) * Math.cos(26 * q)); // there in three frames, a little too far, back
const spring = (q, amp, rate = 24, damp = 8) => (q <= 0 ? 0 : amp * Math.exp(-damp * q) * Math.sin(rate * q));
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ── The voices ────────────────────────────────────────────────────────────
function mouthOf(t, who) {
  for (const l of T.lines) if (l.who === who && t >= l.at && t < l.at + l.m.length / 24) return l.m[Math.floor((t - l.at) * 24)] || 0;
  return 0;
}
/** Every strong syllable gives the body a hit. */
const HITS = T.lines.flatMap((l) => l.m.flatMap((v, i) => (i && v > 0.4 && v >= l.m[i - 1] && v > (l.m[i + 1] ?? 0) ? [{ who: l.who, at: l.at + i / 24 - 0.05, v }] : [])));
const hit = (t, who, amp) => HITS.reduce((s, h) => (h.who === who && t > h.at && t < h.at + 0.5 ? s + spring(t - h.at, h.v * amp, 22, 9) : s), 0);

// ── Poses ─────────────────────────────────────────────────────────────────
const REST = { x: 0, y: 0, rot: 0, bend: 0, sq: 0, lx: 0, ly: 0, lid: 0, lidB: 0, ba: 0, bh: 0, br: 0, smile: 0.3, mw: 1, wide: 1, tear: 0, sx: 0, lh: [-1.25, 0.3], rh: [1.25, 0.3], lg: 'open', rg: 'open', la: 0, ra: 0 };
/** Pose to pose: hold, then arrive in three frames and overshoot. keys = [[time, {changes}], ...] */
function pose(t, keys) {
  let from = { ...REST, ...keys[0][1] }, out = from;
  for (const [at, change] of keys.slice(1)) {
    if (t < at) break;
    const to = { ...from, ...change }, k = snap(t - at), sw = t - at > 0.05;
    out = {};
    for (const n in to) out[n] = typeof to[n] === 'number' ? mix(from[n], to[n], k) : Array.isArray(to[n]) ? to[n].map((v, i) => mix(from[n][i], v, k)) : sw ? to[n] : from[n];
    out.sq += spring(t - at, 0.10, 20, 8);
    from = to;
  }
  // A small dip just before the next pose
  const next = keys.find(([at]) => at > t);
  if (next && next[0] - t < 0.10) out = { ...out, sq: out.sq - 0.07 * (1 - (next[0] - t) / 0.10) };
  return { ...out };
}

// ── Bodies: a shape that bends, with places on it to pin a face ───────────
const KIND = {
  pip: { w: 235, h: 610, prof: (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) * (1.10 - 0.36 * v) * 1.06, eye: 0.565, er: 78, gap: 76, mouth: 0.30 },
  onion: { w: 330, h: 640, prof: (v) => (v < 0.70 ? Math.pow(Math.max(0, 1 - Math.abs(v / 0.35 - 1) ** 2.3), 0.52) * (1 - 0.10 * v) + 0.0 : 0) || neck(v), eye: 0.445, er: 82, gap: 88, mouth: 0.20 },
  sack: { w: 255, h: 620, prof: (v) => (v < 0.80 ? 1 - 0.10 * Math.sin(v * 3.6) - 0.35 * Math.max(0, 0.05 - v) / 0.05 : v < 0.86 ? mix(0.98, 0.62, (v - 0.80) / 0.06) : mix(0.62, 0.92, (v - 0.86) / 0.14)), eye: 0.55, er: 72, gap: 72, mouth: 0.33 },
};
function neck(v) { return v < 0.78 ? mix(0.40, 0.21, (v - 0.70) / 0.08) : mix(0.21, 0.15, (v - 0.78) / 0.22); }
KIND.onion.prof = (v) => { const bulb = Math.sqrt(Math.max(0, 1 - ((v - 0.35) / 0.36) ** 2)); return Math.max(v < 0.70 ? bulb : 0, v > 0.62 ? mix(0.42, 0.17, ease(v, 0.62, 0.80)) : 0); };

function body(who, p) {
  const k = KIND[who], sq = clamp(p.sq, -0.32, 0.36), h = k.h * (1 + sq), w = k.w * (1 - 0.62 * sq) * p.wide, c = Math.cos(p.rot), s = Math.sin(p.rot);
  const at = (u, v) => { // u: -1..1 across, v: 0..1 up
    const a = p.bend * v, r = u * w * (k.solid ? 1 : 1), bx = Math.sin(p.bend * v * 0.5) * h * v + r * Math.cos(a), by = -h * v * Math.cos(p.bend * v * 0.35) + r * Math.sin(a);
    return [p.x + bx * c - by * s, p.y + bx * s + by * c];
  };
  const edge = [], N = 34;
  for (let i = 0; i <= N; i++) edge.push(at(k.prof(0.5 - 0.5 * Math.cos(Math.PI * i / N)), 0.5 - 0.5 * Math.cos(Math.PI * i / N)));
  for (let i = N; i >= 0; i--) edge.push(at(-k.prof(0.5 - 0.5 * Math.cos(Math.PI * i / N)), 0.5 - 0.5 * Math.cos(Math.PI * i / N)));
  return { at, edge, k, p, who, w, h, turn: (v) => p.rot + p.bend * v };
}
function trace(pts, closed = true) {
  G.beginPath();
  const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (closed) { G.moveTo(...m(pts[n - 1], pts[0])); for (let i = 0; i < n; i++) G.quadraticCurveTo(...pts[i], ...m(pts[i], pts[(i + 1) % n])); G.closePath(); }
  else { G.moveTo(...pts[0]); for (let i = 1; i < n - 1; i++) G.quadraticCurveTo(...pts[i], ...m(pts[i], pts[i + 1])); G.lineTo(...pts[n - 1]); }
}

// ── Faces and limbs, drawn in the look's own line ─────────────────────────
function face(b, t) {
  const { k, p, who } = b, [ex, ey] = b.at(0.13 * p.lx, k.eye + 0.02 * p.ly), a = b.turn(k.eye), look = LOOK;
  const flat = 1 - 0.25 * Math.max(0, -p.sq), R = k.er;
  G.save(); G.translate(ex, ey); G.rotate(a);
  for (const s of [-1, 1]) {
    const lid = clamp(s < 0 ? p.lid : p.lid + p.lidB), near = 1 + 0.10 * s * -p.lx * -1;
    G.save(); G.translate(s * k.gap * (1 - 0.06 * Math.abs(p.lx)), 0); G.scale(near, near * flat * (1 + 0.5 * Math.max(0, p.sq)));
    look.eye(R, p, lid, s, who, t);
    G.restore();
    look.brow(s * k.gap, -R * (1.32 + 0.45 * p.bh + (s > 0 ? 0.45 * p.br : 0)), s * p.ba + (s > 0 ? -0.10 * p.br : 0), R * 0.92, s, who, t);
  }
  G.restore();
  const [mx, my] = b.at(0.11 * p.lx, k.mouth), open = clamp(1.25 * mouthOf(t, who) * (p.loud || 1));
  G.save(); G.translate(mx, my); G.rotate(b.turn(k.mouth));
  look.mouth(R * (0.80 + 0.35 * Math.sin(t * 21)* open) * p.mw, open * R * 1.15, p.smile * R * 0.5, who, t);
  G.restore();
}
function arm(b, side, t) {
  const p = b.p, [u, v] = side < 0 ? p.lh : p.rh, g = side < 0 ? p.lg : p.rg, sv = b.who === 'onion' ? 0.32 : 0.40;
  const from = b.at(side * b.k.prof(sv) * 0.93, sv), to = b.at(u, v), dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1;
  const sag = Math.max(20, 250 - len) * 0.55, el = [(from[0] + to[0]) / 2 + side * sag * 0.8 - dy / len * 10 * side, (from[1] + to[1]) / 2 + sag * 0.7];
  LOOK.limb([from, el, to], t, side);
  G.save(); G.translate(...to); G.rotate(Math.atan2(to[1] - el[1], to[0] - el[0]) + (side < 0 ? p.la : p.ra)); if (side < 0) G.scale(1, -1);
  LOOK.hand(g, t); G.restore();
}
function legs(b, t) {
  for (const s of [-1, 1]) {
    const from = b.at(s * 0.34, 0.03), foot = [b.p.x + s * 62, (b.p.floor ?? b.p.y + 105)];
    LOOK.limb([from, [(from[0] + foot[0]) / 2 + s * 14, (from[1] + foot[1]) / 2], foot], t, s);
    G.save(); G.translate(...foot); G.scale(s, 1); LOOK.shoe(t); G.restore();
  }
}
/** Two arcs of tears that never stop. */
function fountains(b, t, amount) {
  if (amount <= 0) return;
  for (const s of [-1, 1]) {
    const [x, y] = b.at(s * (b.k.gap + b.k.er * 0.55) / b.w, b.k.eye - 0.01);
    LOOK.stream(x, y, s, amount, t, b);
  }
}
function actor(who, t, keys, opt = {}) {
  const p = { ...pose(t, keys), ...opt }, talking = mouthOf(t, who) > 0.05;
  p.sq += hit(t, who, 0.13); p.ly += hit(t, who, 0.6); p.bh += 1.2 * Math.max(0, hit(t, who, 0.8));
  p.rot += 0.012 * Math.sin(t * 5 + who.length) + (talking ? 0 : 0);
  p.lh = [p.lh[0], p.lh[1] + hit(t, who, 0.16)]; p.rh = [p.rh[0], p.rh[1] + hit(t, who, 0.16)];
  if (p.shake) { p.x += p.shake * Math.sin(t * 71); }
  const b = body(who, p);
  if (who === 'pip') legs(b, t);
  if (p.armsBack) { arm(b, -1, t); arm(b, 1, t); }
  LOOK.body(b, t);
  if (who === 'pip') LOOK.band(b, t);
  face(b, t);
  fountains(b, t, p.tear);
  if (!p.armsBack) { arm(b, -1, t); arm(b, 1, t); }
  return b;
}

// ── The scene ─────────────────────────────────────────────────────────────
/** A camera: zoom about a point, with a push and a shake. */
function camera(z, x, y, draw, shake = 0, t = 0) {
  G.save(); G.translate(W / 2 + shake * Math.sin(t * 90), H * 0.46 + shake * Math.cos(t * 77)); G.scale(z, z); G.translate(-x, -y); draw(); G.restore();
}
const CUT = [0, 1.375, 2.375, 4.0834, 5.4168, 7.2917, 9.6]; // where the 3D film cuts, on the frame
const POP = 4.8742;

const SHOTS = [
  function dontCry(t, q) {
    camera(1.12 + 0.05 * ease(t, 0, 1.4), 540, 850, () => {
      LOOK.set('onion', t, q);
      actor('onion', t, [
        [0, { x: 540, y: 1190, lid: 0.95, smile: 0.5, rot: 0.10, sq: -0.05, lh: [-0.98, 0.05], rh: [0.95, 0.08] }],
        [0.17, { lid: 0.42, lidB: -0.05, br: 1.0, rot: -0.10, bend: -0.10, lx: 0.2, smile: 0.9, rh: [0.72, 0.52], rg: 'point', ra: -0.6, lh: [-1.0, 0.12], lg: 'hip' }],
        [0.66, { rot: 0.09, bend: 0.12, lid: 0.50, lidB: 0.5, lx: -0.2, rh: [1.16, 0.58], ra: -0.4, br: 0.4, smile: 1.2 }],
      ]);
    });
  },
  function notCrying(t, q) {
    camera(1.18, 540, 880, () => {
      LOOK.set('pip', t, q);
      actor('pip', t, [
        [1.3, { x: 540, y: 1120, floor: 1240, lid: 0.05, ba: -0.45, bh: 0.6, smile: -0.7, sq: -0.13, mw: 0.7, lh: [-0.75, 0.14], rh: [0.75, 0.14], lg: 'fist', rg: 'fist', lx: -0.15, ly: -0.3 }],
        [1.44, { sq: 0.12, rot: -0.06, ba: 0.42, bh: 0, lid: 0.0, smile: -0.4, mw: 1.35, loud: 1.3, lh: [-1.45, 0.20], rh: [1.45, 0.20], tear: 0.25 }],
        [1.80, { sq: 0.04, rot: 0.08, bend: -0.10, lid: 0.12, lh: [-1.55, 0.72], rh: [1.55, 0.72], lg: 'open', rg: 'open', tear: 0.6 }],
        [2.10, { sq: -0.08, rot: -0.03, lid: 0.0, lh: [-1.30, 0.05], rh: [1.30, 0.05], lg: 'fist', rg: 'fist', lx: 0.5, tear: 1 }],
      ]);
    }, 5 * (mouthOf(t, 'pip') > 0.5), t);
  },
  function lastTime(t, q) {
    camera(1.10 + 0.04 * q, 540, 860, () => {
      LOOK.set('onion', t, q);
      actor('onion', t, [
        [2.3, { x: 520, y: 1190, lid: 0.45, br: 0.8, smile: 0.7, rot: 0.06, lx: 0.5, lh: [-1.0, 0.12], rh: [1.0, 0.12], lg: 'hip', rg: 'hip' }],
        [2.42, { rot: -0.13, bend: -0.08, lx: 0.65, rh: [1.30, 0.45], rg: 'open', ra: 0.3 }],
        [2.95, { rot: 0.10, bend: 0.12, lx: -0.5, lid: 0.98, smile: 1.0, rh: [1.05, 0.62], ra: -1.0 }],
        [3.42, { rot: -0.06, bend: 0, lx: 0.7, lid: 0.40, lidB: 0.18, br: 1.2, smile: 1.1, rh: [0.55, 0.05], rg: 'point', lh: [-1.02, 0.30], lg: 'open' }],
        [3.95, { lx: 0, ly: 1, lid: 0, br: 0, bh: 0.3, smile: 0.1 }],
      ]);
    });
  },
  function chop(t, q) {
    const after = t - POP, cut = after > 0;
    camera(1.02 + (cut ? 0.10 * Math.exp(-9 * after) : 0), 540, 830, () => {
      LOOK.set('chop', t, q);
      const b = actor('onion', t, [
        [4.0, { x: 500, y: 1190, ly: 1, lid: 0, bh: 0.5, smile: 0.1, lh: [-1.0, 0.1], rh: [0.98, 0.1], armsBack: true }],
        [4.35, { sq: -0.07, rot: -0.03, smile: -0.1 }],
        [POP, { sq: 0.0, rot: -0.07, ly: 0, lx: 0.8, lid: 0.45, smile: 0.6 }],
        [5.12, { lx: 0, lid: 0.45, br: 1, smile: 1.1 }],
      ], { cut: cut ? 1 : 0 });
      const y = cut ? 1200 : mix(-150, 560, ease(t, 4.02, 4.25)) + 14 * Math.sin(t * 46) * (t > 4.25);
      if (cut) LOOK.slice(b, t, after);
      LOOK.knife(790, y, t, cut ? spring(after, 0.10, 40, 7) : 0, after > -0.09 && after < 0.02);
      if (cut) LOOK.burst(770, 760, after, t);
    }, cut ? 26 * Math.exp(-8 * after) : 0, t);
    if (after > -0.001 && after < 0.07) LOOK.flash(after);
  },
  function whyThis(t, q) {
    camera(1.12 + 0.05 * q, 560, 880, () => {
      LOOK.set('pip', t, q);
      G.save(); G.translate(150, 210); G.scale(0.62, 0.62);
      actor('sack', t, [[5, { x: 90, y: 1130, ba: -0.5, bh: 0.5, smile: -0.8, tear: 0.8, lid: 0.25, lx: 0.4, lh: [-0.9, 0.2], rh: [0.6, 0.55], shake: 5 }]]);
      G.restore();
      actor('pip', t, [
        [5.4, { x: 600, y: 1120, floor: 1240, lid: 0.55, ba: -0.55, bh: 0.5, smile: -0.9, tear: 1, sq: -0.10, lh: [-0.85, 0.30], rh: [0.85, 0.30] }],
        [5.55, { sq: 0.12, bend: -0.15, lid: 0.05, mw: 1.3, loud: 1.25, lh: [-1.35, 1.0], rh: [1.35, 1.0], ly: 0.6 }],
        [6.10, { sq: -0.03, rot: 0.10, bend: 0.12, lx: -0.8, ly: 0, ba: 0.35, lh: [-1.75, 0.55], lg: 'point', rh: [0.95, 0.10], rg: 'fist' }],
        [6.62, { sq: 0.12, rot: -0.05, bend: -0.05, lx: 0, ba: -0.6, lid: 0.0, lh: [-1.5, 0.85], rh: [1.5, 0.85], lg: 'open', rg: 'open' }],
        [7.05, { sq: -0.16, lid: 0.9, lh: [-0.55, 0.52], rh: [0.55, 0.52], smile: -1 }],
      ]);
    }, 4 * (mouthOf(t, 'pip') > 0.5), t);
  },
  function lyingHere(t, q) {
    const lie = snap(t - 8.18);
    camera(1.08 + 0.05 * ease(t, 8.2, 9.6), 540, 860, () => {
      LOOK.set('onion', t, q);
      LOOK.knife(955, 1200, t, 0.02, false);
      actor('onion', t, [
        [7.2, { x: 440, y: 1190, lid: 0.45, smile: 0.4, lx: 0.4, cut: 1, lh: [-1.0, 0.1], rh: [0.9, 0.1] }],
        [7.33, { lid: 0, bh: 0.8, smile: 0.1, sq: 0.06, lx: 0.1, lh: [-1.25, 0.42], rh: [0.98, 0.42] }],
        [7.72, { lid: 0.98 }], [7.82, { lid: 0 }],
        [8.18, { x: 760, sx: -190, y: 1120, rot: -0.98, sq: 0, lid: 0.48, lidB: 0.05, br: 1, bh: 0, smile: 1.1, lx: -0.1, lh: [-0.62, 0.62], lg: 'open', la: -0.4, rh: [0.85, -0.02], rg: 'hip' }],
        [8.85, { rot: -1.10, br: 1.4, lidB: 0.5, smile: 1.3, rh: [1.12, 0.30], rg: 'open' }],
      ], { cut: 1, y: mix(1190, 1030, lie) });
    });
  },
  function allergies(t, q) {
    camera(1.16 + 0.04 * q, 540, 880, () => {
      LOOK.set('sack', t, q);
      actor('sack', t, [
        [9.5, { x: 540, y: 1200, smile: -0.7, ba: -0.5, bh: 0.4, lid: 0.3, tear: 0.9, sq: -0.08, lh: [-0.7, 0.35], rh: [0.7, 0.35] }],
        [9.66, { sq: 0.10, ba: 0.30, lid: 0, smile: 0.5, mw: 1.4, loud: 1.3, lh: [-1.35, 0.55], rh: [1.35, 0.55], tear: 1, lx: 0.2 }],
        [10.28, { sq: 0.02, rot: 0.09, ba: -0.4, lx: -0.7, smile: -0.2, rh: [0.25, 0.42], rg: 'fist', lh: [-1.30, 0.30], tear: 1.2 }],
        [10.72, { rot: -0.08, sq: 0.08, lx: 0.6, lh: [-1.4, 0.8], rh: [1.3, 0.2] }],
      ], { shake: 5 });
    });
  },
];

/** Words, in the look's lettering, clear of the buttons TikTok lays over the bottom. */
function words(t) {
  const c = T.caps.find(([a, b]) => t >= a && t < b);
  if (c) LOOK.words(c[2], t - c[0], t);
}
function frame(t) {
  const u = Math.floor(t * LOOK.rate + 1e-6) / LOOK.rate, i = CUT.findLastIndex((c) => t >= c - 1e-6), end = CUT[i + 1] ?? 11.2;
  G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.clearRect(0, 0, W, H);
  LOOK.before?.(t);
  SHOTS[i](Math.max(u, CUT[i]), (t - CUT[i]) / (end - CUT[i]));
  LOOK.after?.(t);
  words(t);
}
