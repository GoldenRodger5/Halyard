/**
 * Cut paper, photographed one picture at a time.
 *
 * Every piece is snipped once (straight little cuts, a pale edge where the paper
 * is thick, fibre in the sheet), then only moved, turned and swapped, which is
 * all a real animator could do to it. Draw at twelve pictures a second.
 */
/* global W, H, rng */
/* exported sheet, piece, lay, jitter, lights */

const Fibre = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d'), r = rng(3), d = g.createImageData(512, 512);
  for (let i = 0; i < d.data.length; i += 4) { const v = 206 + r() * 49; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  g.lineWidth = 1;
  for (let i = 0; i < 900; i++) { // stray fibres
    const x = r() * 512, y = r() * 512, a = r() * 7, n = 6 + r() * 16;
    g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(90,80,70,.22)';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * n, y + Math.sin(a) * n, x + Math.cos(a + 0.7) * n * 1.6, y + Math.sin(a + 0.7) * n * 1.6); g.stroke();
  }
  return c;
})();

/** Scissors do not cut curves. They cut short straight lines that nearly meet. */
function snip(points, seed, rough = 1.6) {
  const r = rng(seed);
  return points.map(([x, y]) => [x + (r() - 0.5) * 2 * rough, y + (r() - 0.5) * 2 * rough]);
}
const outline = (g, rings) => { g.beginPath(); for (const p of rings) { p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); } };

/**
 * One cut piece. `rings` are outlines in its own coordinates, holes included.
 * `print` can draw on the sheet before it is cut, the way a pattern would be.
 */
function piece(rings, colour, { seed = 1, rough = 1.6, edge = 3, print } = {}) {
  const cut = rings.map((p, i) => snip(p, seed * 7 + i, rough));
  const all = cut.flat(), x0 = Math.min(...all.map((p) => p[0])) - 8, y0 = Math.min(...all.map((p) => p[1])) - 8;
  const w = Math.max(...all.map((p) => p[0])) - x0 + 8, h = Math.max(...all.map((p) => p[1])) - y0 + 8;
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * 1.5); c.height = Math.ceil(h * 1.5); // room for the camera to come closer
  const g = c.getContext('2d');
  g.scale(1.5, 1.5); g.translate(-x0, -y0);
  outline(g, cut);
  g.save(); g.clip('evenodd');
  g.fillStyle = colour; g.fillRect(x0, y0, w, h);
  if (print) print(g);
  g.globalCompositeOperation = 'multiply';
  const r = rng(seed + 90), pat = g.createPattern(Fibre, 'repeat');
  pat.setTransform(new DOMMatrix().translate(r() * 500, r() * 500).rotate(r() * 360));
  g.fillStyle = pat; g.fillRect(x0, y0, w, h);
  // A sheet is never quite flat
  g.globalCompositeOperation = 'soft-light';
  const a = r() * 6.28, m = Math.max(w, h) / 2, cx = x0 + w / 2, cy = y0 + h / 2;
  const lg = g.createLinearGradient(cx - Math.cos(a) * m, cy - Math.sin(a) * m, cx + Math.cos(a) * m, cy + Math.sin(a) * m);
  lg.addColorStop(0, 'rgba(255,255,255,.35)'); lg.addColorStop(0.5, 'rgba(128,128,128,0)'); lg.addColorStop(1, 'rgba(0,0,0,.28)');
  g.fillStyle = lg; g.fillRect(x0, y0, w, h);
  g.globalCompositeOperation = 'source-over';
  // The cut edge: lit above, in shade below
  g.lineWidth = edge; g.lineJoin = 'round';
  g.save(); g.translate(0, edge * 0.5); outline(g, cut); g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke(); g.restore();
  g.save(); g.translate(0, -edge * 0.5); outline(g, cut); g.strokeStyle = 'rgba(0,0,0,.20)'; g.stroke(); g.restore();
  g.restore();
  return { c, x0, y0, w, h };
}
/** A plain rectangle of paper. */
const sheet = (w, h, colour, o = {}) => piece([[[0, 0], [w / 3, 0], [w * 0.7, 0], [w, 0], [w, h / 2], [w, h], [w / 2, h], [0, h], [0, h / 2]]], colour, { rough: 3, ...o });

/**
 * Put a piece down. `lift` is how far it stands off the sheet behind, which is
 * the only thing that tells the eye this is a stack of real paper.
 */
function lay(g, p, x = 0, y = 0, { r = 0, sx = 1, sy = 1, lift = 10, dim = 0 } = {}) {
  g.save();
  g.translate(x, y); g.rotate(r); g.scale(sx, sy);
  const k = Math.hypot(g.getTransform().a, g.getTransform().b);
  if (lift) { g.shadowColor = 'rgba(12,8,30,.50)'; g.shadowBlur = lift * 1.3 * k; g.shadowOffsetX = lift * 0.55 * k; g.shadowOffsetY = lift * 0.95 * k; }
  g.drawImage(p.c, p.x0, p.y0, p.c.width / 1.5, p.c.height / 1.5);
  g.restore();
  if (dim) { g.save(); g.globalAlpha = dim; g.fillStyle = '#0a0820'; g.fillRect(-4000, -4000, 9000, 9000); g.restore(); }
}
/** Nobody puts a piece back exactly where it was. */
function jitter(t, seed, amount = 1) {
  const r = rng(Math.round(t * 12) * 131 + seed);
  return { x: (r() - 0.5) * 2.4 * amount, y: (r() - 0.5) * 2.4 * amount, r: (r() - 0.5) * 0.007 * amount };
}
/** A lamp above the table that breathes a little, and the lens. Goes on last. */
function lights(g, t) {
  const f = 1 + (rng(Math.round(t * 12) + 5)() - 0.5) * 0.05;
  const v = g.createRadialGradient(W * 0.42, H * 0.36, 200, W * 0.5, H * 0.48, 1240);
  v.addColorStop(0, `rgba(255,236,200,${0.13 * f})`); v.addColorStop(0.55, 'rgba(255,220,180,0)'); v.addColorStop(1, `rgba(6,2,26,${0.55 * f})`);
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}
