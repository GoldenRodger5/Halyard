/**
 * Pip, the Onion and the flour sack as drawings: one performance that any look can draw.
 * A look (cartoon.js, ink.js, photo.js) supplies `LOOK`; the acting below stays the same,
 * so two looks can be compared with nothing else changed.
 */
/* global LOOK, T, CUT, SHOTS, END */
const W = 1080, H = 1920;
const G = document.querySelector('canvas').getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
let ZOOM = 1; // under 1 a film stands further back in every shot
let PACE = 1; // a film can ask for softer moves: 0.6 takes five frames to arrive where 1 takes three
const snap = (q) => (q <= 0 ? 0 : 1 - Math.exp(-24 * PACE * q) * Math.cos(26 * PACE * q)); // there in three frames, a little too far, back
const spring = (q, amp, rate = 24, damp = 8) => (q <= 0 ? 0 : amp * Math.exp(-damp * q) * Math.sin(rate * q));
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ── The voices ────────────────────────────────────────────────────────────
function mouthOf(t, who) {
  for (const l of T.lines) if (l.who === who && t >= l.at && t < l.at + l.m.length / 24) return l.m[Math.floor((t - l.at) * 24)] || 0;
  return 0;
}
/** Every strong syllable gives the body a hit. */
const HITS = T.lines.flatMap((l) => l.m.flatMap((v, i) => (i && v > 0.4 && v >= l.m[i - 1] && v > (l.m[i + 1] ?? 0) ? [{ who: l.who, at: l.at + i / 24 - 0.05, v }] : [])));
const hit = (t, who, amp) => HITS.reduce((s, h) => (h.who === who && t > h.at && t < h.at + 0.5 ? s + spring(t - h.at, h.v * amp, 18, 10) : s), 0);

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
  pip: { w: 235, h: 610, prof: (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) * (1.10 - 0.36 * v) * 1.06, eye: 0.565, er: 78, gap: 76, mouth: 0.30, feet: 1 },
  bruno: { w: 268, h: 650, prof: (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) * (1.10 - 0.36 * v) * 1.06, eye: 0.60, er: 74, gap: 74, mouth: 0.36, feet: 1 },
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
  const edge = [], N = 34, flat = p.cut || 9; // where a knife left this side flat
  for (let i = 0; i <= N; i++) edge.push(at(Math.min(flat, k.prof(0.5 - 0.5 * Math.cos(Math.PI * i / N))), 0.5 - 0.5 * Math.cos(Math.PI * i / N)));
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
/** `grab: { l: [x, y], r: [x, y] }` puts a hand on a spot in the scene instead of a spot on the body. */
function reach(b, side) {
  const p = b.p, [u, v] = side < 0 ? p.lh : p.rh, g = side < 0 ? p.lg : p.rg, sv = b.who === 'onion' ? 0.32 : 0.40;
  const from = b.at(side * Math.min(side > 0 && p.cut || 9, b.k.prof(sv)) * 0.93, sv), to = (side < 0 ? p.grab?.l : p.grab?.r) ?? b.at(u, v), dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1;
  const sag = Math.max(20, 250 - len) * 0.55, el = [(from[0] + to[0]) / 2 + side * sag * 0.8 - dy / len * 10 * side, (from[1] + to[1]) / 2 + sag * 0.7];
  return { from, el, to, g, side, a: Math.atan2(to[1] - el[1], to[0] - el[0]) + (side < 0 ? p.la : p.ra) };
}
const handOf = (r, t) => { G.save(); G.translate(...r.to); G.rotate(r.a); if (r.side < 0) G.scale(1, -1); LOOK.hand(r.g, t); G.restore(); };
function arm(b, side, t) { const r = reach(b, side); LOOK.limb([r.from, r.el, r.to], t, side); handOf(r, t); }
/**
 * Both arms and what they hold. `held(b, left, right)` draws the prop at the hands' own places, over the
 * arms and under the fingers. Never draw a second LOOK.hand over a prop: that is a third hand.
 */
function arms(b, t) {
  if (!b.p.held) { arm(b, -1, t); arm(b, 1, t); return; }
  const l = reach(b, -1), r = reach(b, 1);
  for (const x of [l, r]) LOOK.limb([x.from, x.el, x.to], t, x.side);
  b.p.held(b, l.to, r.to);
  handOf(l, t); handOf(r, t);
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
  p.sq += hit(t, who, 0.10); p.ly += hit(t, who, 0.6); p.bh += 1.2 * Math.max(0, hit(t, who, 0.8));
  p.rot += 0.012 * Math.sin(t * 5 + who.length) + (talking ? 0 : 0);
  p.lh = [p.lh[0], p.lh[1] + hit(t, who, 0.11)]; p.rh = [p.rh[0], p.rh[1] + hit(t, who, 0.11)];
  if (p.shake) { p.x += 0.3 * p.shake * Math.sin(t * 71); }
  const b = body(who, p);
  if (KIND[who].feet && !p.seated) legs(b, t);
  if (p.armsBack) arms(b, t);
  LOOK.body(b, t);
  if (who === 'pip') LOOK.band(b, t);
  face(b, t);
  LOOK.over?.[who]?.(b, t); // what a film dresses them in
  fountains(b, t, p.tear);
  if (!p.armsBack) arms(b, t);
  return b;
}

// ── The scene ─────────────────────────────────────────────────────────────
/** A camera: zoom about a point, with a push. `shake` is for the one or two big hits in a film: it is over in a quarter of a second, so nobody reads a caption through it. */
function camera(z, x, y, draw, shake = 0, t = 0) {
  const age = t - (CUT.findLast((c) => t >= c - 1e-6) ?? 0), a = shake < 8 ? 0 : Math.min(shake, 14) * 0.5 * Math.exp(-10 * age);
  G.save(); G.translate(W / 2 + a * Math.sin(t * 90), H * 0.46 + a * Math.cos(t * 77)); G.scale(z * ZOOM, z * ZOOM); G.translate(-x, -y); draw(); G.restore();
}
/** Words, in the look's lettering, clear of the buttons TikTok lays over the bottom. */
function words(t) {
  const c = T.caps.find(([a, b]) => t >= a && t < b), left = c && CUT.some((k) => k <= t && k > c[0] + 0.25 && k > c[1] - 0.42); // said, and the picture has moved on
  if (c && !left) LOOK.words(c[2], t - c[0], t);
}
/**
 * TikTok's safe area, measured on the owner's iPhone (Dec 24, 2026). The app crops 56 px off each side and covers the
 * top 225 px (search bar), the right side past x 908 from y 1015 down (buttons), and everything under y 1560 (name, caption).
 * So every shot is drawn a little smaller and lower, and the words sit between x 90 and 890.
 */
const SAFE = { k: 0.94, dy: 92 };
const fill = G.fillRect.bind(G);
G.fillRect = (x, y, w, h) => (x <= 0 && y <= 0 && x + w >= W && y + h >= H ? fill(x - 300, y - 300, w + 600, h + 600) : fill(x, y, w, h)); // a full wall still reaches the edges
function frame(t) {
  const u = Math.floor(t * LOOK.rate + 1e-6) / LOOK.rate, i = CUT.findLastIndex((c) => t >= c - 1e-6), end = CUT[i + 1] ?? END;
  G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.clearRect(0, 0, W, H);
  G.save(); G.setTransform(SAFE.k, 0, 0, SAFE.k, (W * (1 - SAFE.k)) / 2, SAFE.dy);
  LOOK.before?.(t);
  SHOTS[i](Math.max(u, CUT[i]), (t - CUT[i]) / (end - CUT[i]));
  LOOK.after?.(t);
  G.restore();
  words(t);
}
