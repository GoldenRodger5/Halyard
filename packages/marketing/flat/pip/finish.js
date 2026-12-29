/**
 * Surfaces for a new look: paper, dots, a hand that shakes. A look file that names finish.js gets this loaded first.
 * Call them from LOOK.before (under the drawing) or LOOK.after (over it, under the captions).
 */
/* global G, W, H, SKIN, WALL, rnd */
const tiles = {};
/** A small picture repeated over the frame. It is drawn once. */
function tile(name, size, draw) {
  if (!tiles[name]) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); tiles[name] = G.createPattern(c, 'repeat'); }
  return tiles[name];
}
/** Cover the whole frame: a colour or a tile, blended (`multiply`, `screen`, `overlay`, `color`, `saturation`, `lighten` ...). */
function cover(fill, mode = 'source-over', alpha = 1, dx = 0, dy = 0) { G.save(); G.setTransform(1, 0, 0, 1, dx, dy); G.globalCompositeOperation = mode; G.globalAlpha = alpha; G.fillStyle = fill; G.fillRect(-dx, -dy, W, H); G.restore(); }
const hop = (t, rate) => Math.floor(t * rate + 1e-6); // a number that changes `rate` times a second
/** Paper or film grain. It moves with `rate`; 0 keeps it still, like real paper under the drawing. */
function grain(t, alpha = 0.25, rate = 8, coarse = 3) {
  const f = hop(t, rate);
  cover(tile(`grain${coarse}`, 300, (c, s) => { for (let y = 0; y < s; y += coarse) for (let x = 0; x < s; x += coarse) { const v = Math.floor(256 * rnd(x * 1.7 + y * 131.3)); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, y, coarse, coarse); } }), 'overlay', alpha, 97 * rnd(f), 89 * rnd(f + 5));
}
/** Printed dots in rows turned by 45 degrees. */
const dots = (color, step = 18, size = 4, alpha = 0.3, mode = 'multiply', dx = 0) => cover(tile(`dots${color}${step}${size}`, step, (c, s) => { c.fillStyle = color; for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s], [s / 2, s / 2]]) { c.beginPath(); c.arc(x, y, size, 0, 7); c.fill(); } }), mode, alpha, dx);
/** Slanted strokes: pencil, engraving, chalk. */
const hatch = (color, step = 14, width = 3, alpha = 0.25, mode = 'multiply') => cover(tile(`hatch${color}${step}${width}`, step, (c, s) => { c.strokeStyle = color; c.lineWidth = width; for (const k of [-s, 0, s]) { c.beginPath(); c.moveTo(k, s); c.lineTo(k + s, 0); c.stroke(); } }), mode, alpha);
/** Darker, or any colour, towards the edges. */
function edge(color = '#000', alpha = 0.4, inner = 700) { const g = G.createRadialGradient(W / 2, H * 0.46, inner, W / 2, H * 0.46, 1250); g.addColorStop(0, 'transparent'); g.addColorStop(1, color); cover(g, 'source-over', alpha); }
/** Everything becomes two colours and what lies between them. */
function duotone(dark, light) { cover('#808080', 'saturation'); cover(light, 'multiply'); cover(dark, 'lighten'); }
const spare = document.createElement('canvas'); spare.width = W; spare.height = H;
const copy = () => { const c = spare.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(G.canvas, 0, 0); };
/** A line that boils, as if every picture was drawn again: thin strips slide a little, a few times a second. */
function boil(t, px = 3, rate = 8, strip = 12) { copy(); G.save(); G.setTransform(1, 0, 0, 1, 0, 0); const f = hop(t, rate); for (let y = 0, i = 0; y < H; y += strip, i++) G.drawImage(spare, 0, y, W, strip, px * Math.sin(i * 0.7 + 9 * rnd(f)) + px * 0.6 * Math.sin(i * 0.23 + 20 * rnd(f + 3)), y, W, strip); G.restore(); }
/** The second ink printed slightly beside the first. */
function misprint(dx = 7, dy = 5, alpha = 0.45, mode = 'multiply') { copy(); G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.globalCompositeOperation = mode; G.globalAlpha = alpha; G.drawImage(spare, dx, dy); G.restore(); }
/** Change every colour of the bodies and rooms at once: `repaint(([r, g, b]) => [r, g, b])`, 0 to 255. Call it in LOOK.ready. */
function repaint(fn) {
  const to = (hex) => '#' + fn([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))).map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
  for (const all of [SKIN, WALL]) for (const k in all) all[k] = all[k].map((c) => (/^#[0-9a-f]{6}$/i.test(c) ? to(c) : c));
}
