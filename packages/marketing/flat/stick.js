/**
 * Two stick-figure styles. The rant: one talks at a table, the other only looks. The presenter: a little
 * host under a board where the thing being named slides in, gets its label, and is ringed by hand.
 * Lines are smooth and even. A pose changes on a phrase: eyes first, then the head, the back, the hands, each a
 * little later than the one before; a small move the other way, past the mark, and back.
 */
/* global G, W, H, clamp, lerp, ease, back, voice, wordAt, rng */
/* exported Stick, sun, dart, topic, oneWord, twoWords, tag, ring, sparks, slide, poseAt, eyesShut */
const LINE = '#14110f';
const eyesShut = (t, seed = 0) => { const k = (t * 0.31 + seed) % 1; return k < 0.035; };
/** [swings a second, damping, how late]. A back is slow and a hand is late. */
const HOW = { eyes: [9, 1, 0], lid: [9, 1, 0], brow: [6, 0.6, 0.02], anger: [6, 0.7, 0.02], mood: [6, 0.9, 0.04], turn: [4.2, 0.62, 0.05], nod: [3.4, 0.5, 0.06], lean: [2.7, 0.5, 0.05], bend: [2.4, 0.45, 0.07], up: [3.4, 0.45, 0.04], l: [3.6, 0.5, 0.10], r: [3.6, 0.5, 0.10], el: [3, 0.45, 0.04] };
/** From 0 to 1: a dip the wrong way first, then past it, and still. */
function arrive(q, [hz, damp, late]) { q -= late; if (q <= 0) return 0; const w = 2 * Math.PI * hz, wind = -0.10 * Math.sin(clamp(q / 0.11) * Math.PI), p = q - 0.07; if (p <= 0) return damp >= 1 ? 1 - Math.exp(-w * q) * (1 + w * q) : wind; if (damp >= 1) return 1 - Math.exp(-w * q) * (1 + w * q); const d = w * Math.sqrt(1 - damp * damp); return wind + 1 - Math.exp(-damp * w * p) * (Math.cos(d * p) + damp * w / d * Math.sin(d * p)); }
/** poses: [[time, {...}], ...]. Every number and pair travels in its own way (HOW), and one move may start before the last has settled. */
function poseAt(t, poses) {
  const out = { ...poses[0][1] }, now = { ...poses[0][1] };
  for (const [at, p] of poses.slice(1)) { if (at > t) break; for (const n in p) { const how = HOW[n] ?? [6, 0.9, 0], k = arrive(t - at, how), was = now[n] ?? (Array.isArray(p[n]) ? p[n].map(() => 0) : 0); if (typeof p[n] === 'number') out[n] = (out[n] ?? 0) + (p[n] - was) * k; else if (Array.isArray(p[n])) out[n] = (out[n] ?? was).map((v, j) => v + (p[n][j] - was[j]) * k); else out[n] = p[n]; now[n] = p[n]; } }
  return out;
}
/** Eyes that wander: a new small place every half second or so. */
const dart = (t, seed = 0, much = 0.8) => { const n = Math.floor(t / 0.6 + seed), h = (q) => { const x = Math.sin(q * 127.1 + seed * 31.7) * 43758.5453; return x - Math.floor(x); }; return [(h(n) - 0.5) * 2 * much, (h(n + 50) - 0.5) * much]; };
/** Where the light stands, for the shade on every figure and the shadow it throws. x: -1 left to 1 right. */
const sun = { x: -0.7, y: -0.8, shade: 'rgba(30,24,70,.26)', rim: null, wall: null };
/** One figure. `front: 1` brings the arms before the body, for hands that hold something. x, y is the seat or the hip; s is its size. hands are from the shoulder, in head-heights. */
function Stick(x, y, s, look, p) {
  const g = G, o = { fill: '#efeae2', line: LINE, hat: null, shirt: null, legs: 'sit', ...look }, e = { bend: 0, up: 0, lean: 0, turn: 0, nod: 0, open: 0, mood: 0, eyes: [0, 0], lid: 0, brow: 0, l: [-0.35, 1.0], r: [0.35, 1.0], ...p };
  const u = 100 * s, w = 9 * s, stroke = (c = o.line, q = w) => { g.lineWidth = q; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
  g.save(); g.translate(x, y);
  const top = [e.lean * u, (-2.05 - e.up * 0.10) * u], path = (pts) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); };
  if (o.legs === 'sit') for (const [k, d] of [[-0.14, -0.55], [0.14, -0.15]]) { path([[k * u, 0], [(k + d) * u, 0.18 * u], [(k + d - 0.12) * u, 1.25 * u], [(k + d - 0.42) * u, 1.30 * u]]); stroke(); }
  else for (const k of [-1, 1]) { path([[k * 0.17 * u, -0.05 * u], [k * 0.19 * u, 1.05 * u]]); stroke(); g.beginPath(); g.ellipse(k * 0.27 * u, 1.10 * u, 0.24 * u, 0.12 * u, 0, 0, 7); g.fillStyle = o.shoes ?? '#5d6470'; g.fill(); stroke(o.line, w * 0.7); }
  /** Shade inside whatever path was just filled: the side away from the lamp, softly. */
  const shaded = (cx, cy, rad) => { g.save(); g.clip(); const q = g.createRadialGradient(cx + sun.x * rad * 0.55, cy + sun.y * rad * 0.55, rad * 0.55, cx + sun.x * rad * 0.35, cy + sun.y * rad * 0.35, rad * 1.75); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.45, 'rgba(0,0,0,0)'); q.addColorStop(1, sun.shade); g.fillStyle = q; g.fillRect(cx - rad * 3, cy - rad * 4, rad * 6, rad * 8); if (sun.rim) { const z = g.createRadialGradient(cx + sun.rim[0] * rad * -0.35, cy, rad * 0.86, cx + sun.rim[0] * rad * -0.35, cy, rad * 1.36); z.addColorStop(0, 'rgba(0,0,0,0)'); z.addColorStop(1, sun.rim[1]); g.fillStyle = z; g.fillRect(cx - rad * 3, cy - rad * 4, rad * 6, rad * 8); } g.restore(); };
  const arm = ([a, b], side, front) => { const sx = top[0] + side * (o.shirt ? 0.30 : 0.14) * u, sy = top[1] + 0.30 * u, hx = sx + a * u, hy = sy + b * u, d = Math.hypot(hx - sx, hy - sy), L1 = 0.62 * u, h = Math.sqrt(Math.max(0, L1 * L1 - d * d / 4)), nx = (hy - sy) / (d || 1), ny = -(hx - sx) / (d || 1), q = Math.sign(nx || side) === side ? 1 : -1, ex = (sx + hx) / 2 + nx * h * q, ey = (sy + hy) / 2 + ny * h * q;
    g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(ex, ey, hx, hy); stroke(); const an = Math.atan2(hy - ey, hx - ex); for (const f of [-0.55, 0, 0.5]) { g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(an + f) * 0.17 * u, hy + Math.sin(an + f) * 0.17 * u); stroke(o.line, w * 0.9); } void front; };
  arm(e.l, -1); arm(e.r, 1);
  if (o.shirt) { g.beginPath(); g.moveTo(-0.44 * u, 0.08 * u); g.quadraticCurveTo(top[0] - 0.46 * u, -1.4 * u, top[0] - 0.26 * u, top[1] + 0.04 * u); g.quadraticCurveTo(top[0], top[1] - 0.10 * u, top[0] + 0.26 * u, top[1] + 0.04 * u); g.quadraticCurveTo(top[0] + 0.46 * u, -1.4 * u, 0.44 * u, 0.08 * u); g.quadraticCurveTo(0, 0.20 * u, -0.44 * u, 0.08 * u); g.fillStyle = o.shirt; g.fill(); { const again = new Path2D(); again.moveTo(-0.44 * u, 0.08 * u); again.quadraticCurveTo(top[0] - 0.46 * u, -1.4 * u, top[0] - 0.26 * u, top[1] + 0.04 * u); again.quadraticCurveTo(top[0], top[1] - 0.10 * u, top[0] + 0.26 * u, top[1] + 0.04 * u); again.quadraticCurveTo(top[0] + 0.46 * u, -1.4 * u, 0.44 * u, 0.08 * u); again.quadraticCurveTo(0, 0.20 * u, -0.44 * u, 0.08 * u); shaded(0, -1.0 * u, 0.85 * u); g.lineWidth = w; g.strokeStyle = o.line; g.lineCap = g.lineJoin = 'round'; g.stroke(again); } }
  else { const m = [(top[0] / 2 + e.bend * u), top[1] * 0.52], side = (k, a, b) => { g[a === 0 ? 'moveTo' : 'lineTo'](a ? top[0] + k * 0.12 * u : k * 0.17 * u, a ? top[1] : 0.02 * u); g.quadraticCurveTo(m[0] + k * 0.17 * u, m[1], b ? top[0] + k * 0.12 * u : k * 0.17 * u, b ? top[1] : 0.02 * u); }; g.beginPath(); side(-1, 0, 1); side(1, 1, 0); g.closePath(); g.fillStyle = o.fill; g.fill(); shaded(m[0], m[1], 0.5 * u); g.beginPath(); side(-1, 0, 1); side(1, 1, 0); g.closePath(); stroke(); }
  if (e.front) { arm(e.l, -1); arm(e.r, 1); }
  g.translate(top[0], top[1] - 0.72 * u); g.rotate(e.nod * 0.2 + e.lean * 0.25 + (e.tip ?? 0)); g.scale(1 - e.open * 0.02, 1 + e.open * 0.035); const hx = 0.72 * u, hy = 0.86 * u;
  g.beginPath(); g.ellipse(0, 0, hx, hy, 0, 0, 7); g.fillStyle = o.fill; g.fill(); shaded(0, 0, 0.80 * u); if (e.anger > 0.3) { g.save(); g.beginPath(); g.ellipse(0, 0, hx, hy, 0, 0, 7); g.clip(); const q = g.createLinearGradient(0, -hy, 0, hy * 0.4); q.addColorStop(0, `rgba(226,60,48,${0.55 * Math.min(1, e.anger)})`); q.addColorStop(1, 'rgba(226,60,48,0)'); g.fillStyle = q; g.fillRect(-hx, -hy, hx * 2, hy * 2); g.restore(); } g.beginPath(); g.ellipse(0, 0, hx, hy, 0, 0, 7); stroke();
  const f = e.turn * 0.26 * u; // the face slides round the head
  for (const k of [-1, 1]) { const ex = f + k * 0.27 * u * (1 - Math.abs(e.turn) * 0.12), ey = -0.02 * u, lid = Math.max(0, Math.min(1, e.lid)); if (lid > 0.92) { g.beginPath(); g.moveTo(ex - 0.12 * u, ey); g.quadraticCurveTo(ex, ey + 0.06 * u, ex + 0.12 * u, ey); stroke(o.line, w * 0.75); } else { g.save(); g.beginPath(); g.rect(ex - 0.2 * u, ey - 0.19 * u + lid * 0.36 * u, 0.4 * u, 0.6 * u); g.clip(); g.beginPath(); g.ellipse(ex + e.eyes[0] * 0.045 * u, ey + e.eyes[1] * 0.04 * u, 0.095 * u, 0.15 * u, 0, 0, 7); g.fillStyle = o.line; g.fill(); g.beginPath(); g.ellipse(ex + e.eyes[0] * 0.05 * u + sun.x * 0.035 * u, ey + e.eyes[1] * 0.04 * u - 0.06 * u, 0.026 * u, 0.036 * u, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.92)'; g.fill(); g.restore(); if (lid > 0.2) { g.beginPath(); g.moveTo(ex - 0.14 * u, ey - 0.17 * u + lid * 0.36 * u); g.lineTo(ex + 0.14 * u, ey - 0.17 * u + lid * 0.36 * u); stroke(o.line, w * 0.75); } }
    g.beginPath(); const by = ey - (0.30 + e.brow * 0.10) * u; g.moveTo(ex - 0.12 * u, by + (e.anger ?? 0) * k * -0.05 * u); g.quadraticCurveTo(ex, by - 0.05 * u, ex + 0.12 * u, by + (e.anger ?? 0) * k * 0.05 * u); stroke(o.line, w * 0.6); }
  const my = 0.38 * u, mw = 0.17 * u; g.beginPath();
  if (e.open < 0.12) { g.moveTo(f - mw, my - e.mood * 0.04 * u); g.quadraticCurveTo(f, my + e.mood * 0.10 * u, f + mw, my - e.mood * 0.04 * u); stroke(o.line, w * 0.8); }
  else { const h = (0.07 + e.open * 0.17) * u; g.ellipse(f, my + h * 0.25, mw * (1.05 - e.open * 0.2), h, 0, 0, 7); g.fillStyle = '#4a1719'; g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(f - mw * 1.2, my - h, mw * 2.4, h * 0.62); g.fillStyle = '#d9606a'; g.beginPath(); g.ellipse(f, my + h * 1.15, mw * 0.7, h * 0.5, 0, 0, 7); g.fill(); g.restore(); g.beginPath(); g.ellipse(f, my + h * 0.25, mw * (1.05 - e.open * 0.2), h, 0, 0, 7); stroke(o.line, w * 0.7); }
  o.hat?.(g, u, f, stroke); g.restore();
}
/** The subject in a white bubble at the top, there from the first picture to the last. Lines are broken by hand. */
function topic(lines, y = 300, size = 50) {
  const g = G; g.save(); g.font = `${size}px Caveat`; g.textAlign = 'center'; const h = size * 1.36; lines.forEach((l, i) => { const w = g.measureText(l).width + 56; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(W / 2 - 30 - w / 2, y + i * h, w, h + 8, 20); g.fill(); }); g.fillStyle = '#17131f'; lines.forEach((l, i) => g.fillText(l, W / 2 - 30, y + i * h + size * 1.02)); g.restore();
}
const lettering = (text, x, y, size, fill, edge, k = 1, wide = 14) => { const g = G; g.save(); g.font = `${size}px Lilita`; g.textAlign = 'center'; const m = Math.min(1, 780 / g.measureText(text).width); g.translate(x, y); g.scale(k * m, k * m); g.lineJoin = 'round'; g.lineWidth = wide; g.strokeStyle = edge; g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore(); };
/** The rant shows the one word being said. */
function oneWord(t, y = 1420) { const c = wordAt(t); if (c && c.n) lettering(c.line.words[c.n - 1].text.replace(/[.,"“”]/g, ''), W / 2 - 30, y, 78, '#fff', '#17131f'); }
/** The presenter shows two or three words, over the head. */
function twoWords(t, y, fill = '#ffd21f') { const c = wordAt(t); if (!c || !c.n) return; const w = c.line.words, i = Math.floor((c.n - 1) / 2) * 2; lettering(w.slice(i, i + 2).map((q) => q.text).join(' ').toUpperCase(), W / 2 - 30, y, 70, fill, '#17131f', 0.92 + 0.08 * ease(t, w[i].at, w[i].at + 0.1), 18); }
/** A label that drops in and lands. k: 0 to 1, how far in it is. */
function tag(text, x, y, color, t, at, { ink = '#17131f', size = 64, dim = false } = {}) { if (t < at) return 0; const g = G, k = back(t, at, at + 0.22, 2.2); g.save(); g.font = `${size}px Lilita`; const w = g.measureText(text).width + 52, h = size * 1.4; g.translate(x, y - (1 - k) * 70); g.globalAlpha = clamp((t - at) / 0.08) * (dim ? 0.45 : 1); g.fillStyle = '#17131f'; g.beginPath(); g.roundRect(-w / 2, -h / 2 + 8, w, h, 16); g.fill(); g.fillStyle = color; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 16); g.fill(); g.lineWidth = 6; g.strokeStyle = '#17131f'; g.stroke(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 4); g.restore(); return w; }
/** A ring drawn by hand round whatever was just named. */
function ring(x, y, rx, ry, t, at, color = '#ffb400') { const k = ease(t, at, at + 0.32); if (k <= 0) return; const g = G; g.beginPath(); for (let i = 0; i <= 60 * k; i++) { const a = -2.2 + i / 60 * 6.9, q = 1 + 0.035 * Math.sin(a * 2.3) + i * 0.0009; g.lineTo(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q); } g.lineWidth = 9; g.strokeStyle = color; g.lineCap = 'round'; g.stroke(); }
function sparks(x, y, rx, ry, t, at) { const k = clamp((t - at) / 0.4); if (k <= 0 || k >= 1) return; const g = G; for (let i = 0; i < 4; i++) { const a = -0.8 + i * 1.57, d = 1 + 0.35 * k; g.save(); g.translate(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d); g.scale(1 - k, 1 - k); g.fillStyle = '#17131f'; g.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? 6 : 24, b = j * Math.PI / 4; g.lineTo(Math.cos(b) * r, Math.sin(b) * r); } g.fill(); g.restore(); } }
/** Where a thing is while it comes in from the right at `on` and leaves to the left at `off`. */
const slide = (t, on, off, home = 0) => home + (1 - ease(t, on, on + 0.24)) * 1100 - ease(t, off - 0.02, off + 0.22) * 1100;
