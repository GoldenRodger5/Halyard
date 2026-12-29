/**
 * Shadow puppets: black card on rods between a lamp and a cotton sheet. The light comes from behind,
 * so nothing here is shaded: a shape is card, a face is holes, and colour is gel in a hole.
 *
 *   sheet(t, 1)                              the lamp in the open; 0 is a blue night
 *   cast(0.0, (c) => { ... })                near the sheet: sharp, true size
 *   cast(0.8, (c) => { ... })                near the lamp: big, pale, soft
 *   card(c, points)  hole(c, draw, gel)  dot()  cutText()  arm()  hand()  rod()
 *
 * Pose twelve times a second (`held(t, 12)`), give each puppet its own `bob`, and swing pieces on pins; never bend one.
 * Loaded by film.html as the style: film.html?shadow&NAME&NAME.timing.js
 */
/* global W, H, clamp, lerp, rng, held */
/* exported sheet, cast, cutText, rod, bob, arm, hand, box */

const CARD = '#120c0e', LAMP = '#F4CB69', HOT = '#FFF1C4', BOARD = 1215; // BOARD: the top of the wooden board at the foot of the sheet
const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };
const P = canvas();

// ── the sheet: cotton, once ──
const COTTON = (() => {
  const g = canvas(270, 480), r = rng(5), d = g.createImageData(270, 480);
  for (let y = 0; y < 480; y++) for (let x = 0; x < 270; x++) { const i = (y * 270 + x) * 4, v = 225 + r() * 22 + (x % 2 ? 5 : 0) + (y % 2 ? 5 : 0); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  for (let k = 0; k < 7; k++) { const x = r() * 270; const l = g.createLinearGradient(x - 14, 0, x + 14, 0); l.addColorStop(0, 'rgba(90,50,10,0)'); l.addColorStop(0.45, 'rgba(90,50,10,.16)'); l.addColorStop(0.6, 'rgba(255,255,240,.22)'); l.addColorStop(1, 'rgba(90,50,10,0)'); g.save(); g.transform(1, 0, (r() - 0.5) * 0.12, 1, 0, 0); g.fillStyle = l; g.fillRect(-40, 0, 360, 480); g.restore(); }
  return g.canvas;
})();
/** `day` 1 is the lamp in the open, 0 is the blue night. */
function sheet(t, day, x = 520, y = 640, warm = 0) {
  const g = window.G, f = 1 + (rng(Math.round(t * 12) + 5)() - 0.5) * 0.06;
  const put = (a, stops, r) => { const l = g.createRadialGradient(x, y, 30, x, y, r * f); stops.forEach(([k, c]) => l.addColorStop(k, c)); g.globalAlpha = a; g.fillStyle = l; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
  put(1, [[0, '#6f86a8'], [0.45, '#46587c'], [1, '#1a1f33']], 1050);
  if (day > 0) put(day, [[0, '#FFF6D8'], [0.3, HOT], [0.62, LAMP], [1, '#a5602a']], 1250);
  if (warm > 0) put(warm, [[0, '#FFF1C4'], [0.25, LAMP], [0.6, 'rgba(182,75,49,.75)'], [1, 'rgba(38,43,61,0)']], 900);
  g.globalCompositeOperation = 'multiply'; g.drawImage(COTTON, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
}

// ── card ──
const path = (c, p, closed = true) => { // a curve through the points; a point with a third value is a sharp corner
  const n = p.length, at = (i) => p[(i + n) % n];
  c.beginPath(); c.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2), k = 1 / 6;
    c.bezierCurveTo(b[2] ? b[0] : b[0] + (d[0] - a[0]) * k, b[2] ? b[1] : b[1] + (d[1] - a[1]) * k, d[2] ? d[0] : d[0] - (e[0] - b[0]) * k, d[2] ? d[1] : d[1] - (e[1] - b[1]) * k, d[0], d[1]);
  }
};
const card = (c, p) => { path(c, p); c.fillStyle = CARD; c.fill(); };
const box = (c, x, y, w, h, r = 10) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = CARD; c.fill(); };
/** Punch a hole. With a gel in it the light comes out coloured. */
const hole = (c, draw, gel, a = 0.8) => { c.save(); c.beginPath(); draw(c); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill(); if (gel) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = a; c.fillStyle = gel; c.fill(); } c.restore(); };
const dot = (c, x, y, r, gel, a) => hole(c, (q) => q.arc(x, y, r, 0, 7), gel, a);
const cutText = (c, s, x, y, size, gel, a = 0.9) => { c.save(); c.font = `${size}px Lilita`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalCompositeOperation = 'destination-out'; c.fillText(s, x, y); if (gel) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = a; c.fillStyle = gel; c.fillText(s, x, y); } c.restore(); };
/** Throw one layer on the sheet. `far` 0 touches the cotton; 1 is halfway to the lamp: soft, pale, bigger. */
function cast(far, draw, { dark = 1, x = 520, y = 640 } = {}) {
  P.setTransform(1, 0, 0, 1, 0, 0); P.globalAlpha = 1; P.globalCompositeOperation = 'source-over'; P.clearRect(0, 0, W, H);
  P.save(); const s = 1 + far * 0.5; P.translate(x, y); P.scale(s, s); P.translate(-x, -y); draw(P); P.restore();
  window.G.save();
  window.G.globalAlpha = 0.30 * dark; window.G.filter = `blur(${9 + far * 26}px)`; window.G.drawImage(P.canvas, 0, 0);
  window.G.globalAlpha = (1 - far * 0.45) * dark; window.G.filter = `blur(${(0.9 + far * 16).toFixed(1)}px)`; window.G.drawImage(P.canvas, 0, 0);
  window.G.restore();
}
const rod = (c, x, y, x2 = x + 30) => { c.save(); c.globalAlpha = 0.55; c.strokeStyle = CARD; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, BOARD + 120); c.stroke(); c.restore(); };
const bob = (t, k, a = 1) => { const r = rng(Math.round(t * 12) * 17 + k); return [(r() - 0.5) * 3 * a, (r() - 0.5) * 3 * a + 4 * a * Math.sin(t * 3 + k), (r() - 0.5) * 0.008 * a]; };

// ── limbs: pieces of card on brass pins ──
const joint = (c, a, b, w1, w2) => { const n = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, x = Math.cos(n), y = Math.sin(n); c.fillStyle = CARD; c.beginPath(); c.moveTo(a[0] + x * w1, a[1] + y * w1); c.lineTo(b[0] + x * w2, b[1] + y * w2); c.arc(b[0], b[1], w2, n, n + Math.PI, true); c.lineTo(a[0] - x * w1, a[1] - y * w1); c.arc(a[0], a[1], w1, n + Math.PI, n, true); c.fill(); };
function arm(c, from, to, bend = 1, l1 = 235, l2 = 225) {
  const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 2), a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const e = [from[0] + Math.cos(a + bend * k) * l1, from[1] + Math.sin(a + bend * k) * l1];
  joint(c, from, e, 52, 40); joint(c, e, to, 38, 26);
  for (let i = 1; i < 5; i++) dot(c, lerp(from[0], e[0], i / 5), lerp(from[1], e[1], i / 5), 4);
  dot(c, e[0], e[1], 7, HOT);
  return Math.atan2(to[1] - e[1], to[0] - e[0]);
}
/** A mitten: palm, four fingers in one, and a thumb. `r` is where the wrist points. */
const hand = (c, x, y, r, s = 1) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); card(c, [[-22, -26], [20, -34], [62, -30], [92, -14], [94, 4], [60, 10], [70, 30], [52, 40], [18, 30], [-22, 26]]); for (const k of [-16, -4]) hole(c, (q) => q.roundRect(52, k, 34, 3.5, 2)); c.restore(); };
