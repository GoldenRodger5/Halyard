/**
 * Two stick-figure styles. The rant: one talks at a table, the other only looks. The presenter: a little
 * host under a board where the thing being named slides in, gets its label, and is ringed by hand.
 * Lines are smooth and even. Poses change on a phrase, in a tenth of a second, and then hold.
 */
/* global G, W, H, clamp, lerp, ease, back, voice, wordAt, rng */
/* exported Stick, topic, oneWord, twoWords, tag, ring, sparks, slide, poseAt, eyesShut */
const LINE = '#14110f';
const eyesShut = (t, seed = 0) => { const k = (t * 0.31 + seed) % 1; return k < 0.035; };
/** poses: [[time, {...}], ...]; numbers and pairs glide for a tenth of a second, everything else switches. */
function poseAt(t, poses) {
  const i = Math.max(0, poses.findLastIndex(([a]) => a <= t)), [at, now] = poses[i], was = i ? { ...poses[0][1], ...poses[i - 1][1] } : now, k = back(t, at, at + 0.16, 1.4), out = { ...poses[0][1], ...now };
  for (const n in out) { const a = was[n], b = out[n]; if (typeof b === 'number' && typeof a === 'number') out[n] = lerp(a, b, k); else if (Array.isArray(b) && Array.isArray(a)) out[n] = b.map((v, j) => lerp(a[j], v, k)); }
  return out;
}
/** One figure. x, y is the seat or the hip; s is its size. hands are from the shoulder, in head-heights. */
function Stick(x, y, s, look, p) {
  const g = G, o = { fill: '#efeae2', line: LINE, hat: null, shirt: null, legs: 'sit', ...look }, e = { lean: 0, turn: 0, nod: 0, open: 0, mood: 0, eyes: [0, 0], lid: 0, brow: 0, l: [-0.35, 1.0], r: [0.35, 1.0], ...p };
  const u = 100 * s, w = 9 * s, stroke = (c = o.line, q = w) => { g.lineWidth = q; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
  g.save(); g.translate(x, y);
  const top = [e.lean * u, -2.05 * u], path = (pts) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); };
  if (o.legs === 'sit') for (const [k, d] of [[-0.14, -0.55], [0.14, -0.15]]) { path([[k * u, 0], [(k + d) * u, 0.18 * u], [(k + d - 0.12) * u, 1.25 * u], [(k + d - 0.42) * u, 1.30 * u]]); stroke(); }
  else for (const k of [-1, 1]) { path([[k * 0.17 * u, -0.05 * u], [k * 0.19 * u, 1.05 * u]]); stroke(); g.beginPath(); g.ellipse(k * 0.27 * u, 1.10 * u, 0.24 * u, 0.12 * u, 0, 0, 7); g.fillStyle = o.shoes ?? '#5d6470'; g.fill(); stroke(o.line, w * 0.7); }
  const arm = ([a, b], side, front) => { const sx = top[0] + side * (o.shirt ? 0.30 : 0.14) * u, sy = top[1] + 0.30 * u, hx = sx + a * u, hy = sy + b * u, d = Math.hypot(hx - sx, hy - sy), L1 = 0.62 * u, h = Math.sqrt(Math.max(0, L1 * L1 - d * d / 4)), nx = (hy - sy) / (d || 1), ny = -(hx - sx) / (d || 1), q = Math.sign(nx || side) === side ? 1 : -1, ex = (sx + hx) / 2 + nx * h * q, ey = (sy + hy) / 2 + ny * h * q;
    g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(ex, ey, hx, hy); stroke(); const an = Math.atan2(hy - ey, hx - ex); for (const f of [-0.55, 0, 0.5]) { g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(an + f) * 0.17 * u, hy + Math.sin(an + f) * 0.17 * u); stroke(o.line, w * 0.9); } void front; };
  arm(e.l, -1); arm(e.r, 1);
  if (o.shirt) { g.beginPath(); g.moveTo(-0.44 * u, 0.08 * u); g.quadraticCurveTo(top[0] - 0.46 * u, -1.4 * u, top[0] - 0.26 * u, top[1] + 0.04 * u); g.quadraticCurveTo(top[0], top[1] - 0.10 * u, top[0] + 0.26 * u, top[1] + 0.04 * u); g.quadraticCurveTo(top[0] + 0.46 * u, -1.4 * u, 0.44 * u, 0.08 * u); g.quadraticCurveTo(0, 0.20 * u, -0.44 * u, 0.08 * u); g.fillStyle = o.shirt; g.fill(); stroke(); }
  else { path([[-0.17 * u, 0.02 * u], [top[0] - 0.12 * u, top[1]], [top[0] + 0.12 * u, top[1]], [0.17 * u, 0.02 * u]]); g.closePath(); g.fillStyle = o.fill; g.fill(); stroke(); }
  g.translate(top[0], top[1] - 0.72 * u); g.rotate(e.nod * 0.2 + e.lean * 0.25); const hx = 0.72 * u, hy = 0.86 * u;
  g.beginPath(); g.ellipse(0, 0, hx, hy, 0, 0, 7); g.fillStyle = o.fill; g.fill(); stroke();
  const f = e.turn * 0.26 * u; // the face slides round the head
  for (const k of [-1, 1]) { const ex = f + k * 0.27 * u * (1 - Math.abs(e.turn) * 0.12), ey = -0.02 * u, lid = Math.max(0, Math.min(1, e.lid)); if (lid > 0.92) { g.beginPath(); g.moveTo(ex - 0.12 * u, ey); g.quadraticCurveTo(ex, ey + 0.06 * u, ex + 0.12 * u, ey); stroke(o.line, w * 0.75); } else { g.save(); g.beginPath(); g.rect(ex - 0.2 * u, ey - 0.19 * u + lid * 0.36 * u, 0.4 * u, 0.6 * u); g.clip(); g.beginPath(); g.ellipse(ex + e.eyes[0] * 0.03 * u, ey + e.eyes[1] * 0.03 * u, 0.095 * u, 0.15 * u, 0, 0, 7); g.fillStyle = o.line; g.fill(); g.restore(); if (lid > 0.2) { g.beginPath(); g.moveTo(ex - 0.14 * u, ey - 0.17 * u + lid * 0.36 * u); g.lineTo(ex + 0.14 * u, ey - 0.17 * u + lid * 0.36 * u); stroke(o.line, w * 0.75); } }
    g.beginPath(); const by = ey - (0.30 + e.brow * 0.10) * u; g.moveTo(ex - 0.12 * u, by + (e.anger ?? 0) * k * -0.05 * u); g.quadraticCurveTo(ex, by - 0.05 * u, ex + 0.12 * u, by + (e.anger ?? 0) * k * 0.05 * u); stroke(o.line, w * 0.6); }
  const my = 0.38 * u, mw = 0.17 * u; g.beginPath();
  if (e.open < 0.12) { g.moveTo(f - mw, my - e.mood * 0.04 * u); g.quadraticCurveTo(f, my + e.mood * 0.10 * u, f + mw, my - e.mood * 0.04 * u); stroke(o.line, w * 0.8); }
  else { const h = (0.07 + e.open * 0.17) * u; g.ellipse(f, my + h * 0.25, mw * (1.05 - e.open * 0.2), h, 0, 0, 7); g.fillStyle = '#4a1719'; g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(f - mw * 1.2, my - h, mw * 2.4, h * 0.62); g.restore(); g.beginPath(); g.ellipse(f, my + h * 0.25, mw * (1.05 - e.open * 0.2), h, 0, 0, 7); stroke(o.line, w * 0.7); }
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
