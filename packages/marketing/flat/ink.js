/**
 * Brush and ink on cream paper, the way cartoons moved in 1930: rubber limbs,
 * everybody bouncing in time, and a line that is drawn again for every picture,
 * so it never quite holds still. Draw at twelve pictures a second.
 */
/* global W, H, rng */
/* exported Pen, paperPage, wash, projector, spline, oval, hose */
const BLACK = '#17130f', PAGE = '#f3e8d0', RED = '#c9281f';

/** A smooth curve through a few points. */
function spline(pts, closed = false, per = 9) {
  const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < per; k++) {
      const u = k / per, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
const oval = (cx, cy, rx, ry, a = 0, n = 9) => Array.from({ length: n }, (_, i) => { const k = (i / n) * 2 * Math.PI, x = rx * Math.cos(k), y = ry * Math.sin(k); return [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]; });

/** One hand holding one brush. `redraw` changes every time the picture is drawn again. */
class Pen {
  constructor(g, redraw) { this.g = g; this.redraw = redraw; this.n = 0; this.ink = BLACK; this.page = PAGE; }
  /** Small slow wander, different in each drawing. */
  shaky(pts, by) {
    const r = rng(this.redraw * 977 + this.n++ * 31), a = r() * 7, b = r() * 7, c = r() * 7;
    return pts.map(([x, y], i) => [x + by * (Math.sin(i * 0.31 + a) + 0.5 * Math.sin(i * 0.83 + b)), y + by * (Math.cos(i * 0.27 + b) + 0.5 * Math.sin(i * 0.71 + c))]);
  }
  /** A brush line: thin where it lands, fat in the middle, thin where it leaves. */
  line(pts, width = 13, { closed = false, taper = 0.75, by = 1.5, colour = this.ink } = {}) {
    const p = this.shaky(spline(pts, closed), by), n = p.length, g = this.g, r = rng(this.redraw * 13 + this.n), f = r() * 7, l = [], q = [];
    for (let i = 0; i < n; i++) {
      const a = p[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = i / (n - 1);
      // A closed shape is thicker underneath, where the brush leans
      const w = (width / 2) * (closed ? 0.86 + 0.34 * ((b[0] - a[0]) / d) * -1 : 1 - taper + taper * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.08)) ** 0.7) * (1 + 0.09 * Math.sin(i * 0.5 + f));
      const x = (-(b[1] - a[1]) / d) * w, y = ((b[0] - a[0]) / d) * w;
      l.push([p[i][0] + x, p[i][1] + y]); q.push([p[i][0] - x, p[i][1] - y]);
    }
    g.fillStyle = colour; g.beginPath();
    if (closed) { for (const s of [l, q.reverse()]) { s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); } } else [...l, ...q.reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.fill();
    if (!closed) for (const [i, e] of [[0, 0], [n - 1, 1]]) { g.beginPath(); g.arc(p[i][0], p[i][1], (width / 2) * (1 - taper + (e ? 0.05 : 0.1)), 0, 7); g.fill(); }
  }
  /** A filled shape with its own outline. */
  shape(pts, fill = this.page, width = 13, by = 1.5) {
    const g = this.g, n = this.n, p = this.shaky(spline(pts, true), by);
    g.fillStyle = fill; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill();
    this.n = n;
    if (width) this.line(pts, width, { closed: true, by });
  }
}
/** An arm or a leg with no elbow. */
function hose(pen, a, b, bend, width = 24) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  pen.line([a, [mx - (dy / d) * bend, my + (dx / d) * bend], b], width, { taper: 0, by: 1 });
}
const Grain = (() => {
  const c = document.createElement('canvas'); c.width = 540; c.height = 960;
  const g = c.getContext('2d'), d = g.createImageData(540, 960), r = rng(12);
  let slow = 0;
  for (let i = 0; i < d.data.length; i += 4) { slow = slow * 0.93 + (r() - 0.5) * 0.9; const v = 246 + slow * 3 + (r() - 0.5) * 18; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  return c;
})();
function paperPage(g, dark) { g.fillStyle = dark ? BLACK : PAGE; g.fillRect(-300, -300, W + 600, H + 600); }
/** Watered ink. It pools at its own edge as it dries. */
function wash(pen, pts, tone, by = 2) {
  const g = pen.g, p = pen.shaky(spline(pts, true), by);
  g.save(); g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = `rgba(52,42,36,${tone})`; g.fill(); g.clip(); g.lineWidth = 16; g.strokeStyle = `rgba(52,42,36,${tone * 0.45})`; g.stroke(); g.restore();
}
/** Grain, dust, a hair in the gate, and corners the lamp did not reach. */
function projector(g, t, dark) {
  const r = rng(Math.round(t * 12) * 7 + 1);
  g.save(); g.globalCompositeOperation = 'multiply'; g.translate(r() < 0.5 ? 0 : W, 0); g.scale(g.getTransform().e ? -2 : 2, 2); g.drawImage(Grain, 0, 0); g.restore();
  g.fillStyle = g.strokeStyle = dark ? 'rgba(243,232,208,.55)' : 'rgba(30,20,10,.5)';
  for (let i = 0; i < 5; i++) if (r() < 0.6) { g.beginPath(); g.arc(r() * W, r() * H, 1 + r() * 3.5, 0, 7); g.fill(); }
  if (r() < 0.16) { const x = r() * W, y = r() * H; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 60, y - 50, x - 40, y + 90, x + 50, y + 110); g.stroke(); }
  if (r() < 0.25) { g.globalAlpha = 0.25; g.fillRect(r() * W, 0, 2, H); g.globalAlpha = 1; }
  const v = g.createRadialGradient(W / 2, H * 0.47, 520, W / 2, H * 0.47, 1230), f = 0.36 + 0.06 * (r() - 0.5);
  v.addColorStop(0, 'rgba(40,20,0,0)'); v.addColorStop(1, `rgba(36,18,4,${f})`);
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}
