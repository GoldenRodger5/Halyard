/** Real food, drawn-on life: photographs of an egg and an onion, and everything alive about them scribbled in marker. */
/* global G, W, H, KIND, trace, clamp, mix, rnd, spring */
const WHITE = '#fffdf6', BLACK = '#17141a', PIC = {};
let boil = 0;
const img = (n, src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { PIC[n] = i; ok(); }; i.onerror = no; i.src = src; });
/** A marker line: two passes that do not quite agree, redrawn eight times a second. */
function mark(pts, w = 9, c = BLACK, closed = false) {
  for (const k of [0, 1]) {
    trace(pts.map(([x, y], i) => [x + 5 * (rnd(i * 3.1 + boil * 7 + k * 40) - 0.5), y + 5 * (rnd(i * 5.3 + boil * 3 + k * 70) - 0.5)]), closed);
    G.strokeStyle = c; G.lineWidth = w * (k ? 0.55 : 1); G.lineCap = G.lineJoin = 'round'; G.stroke();
  }
}
const ring = (x, y, a, b, n = 14) => Array.from({ length: n }, (_, i) => [x + a * Math.cos(i / n * 6.283), y + b * Math.sin(i / n * 6.283)]);
const fill = (c) => { G.fillStyle = c; G.fill(); };
/** The photograph, laid over the bending body in thin strips. `top`, `bottom`: where the body sits inside the picture. */
function skin(b, pic, top, bottom, half) {
  const n = 64, h = pic.height;
  for (let i = 0; i < n; i++) {
    const v0 = i / n, v1 = (i + 1.25) / n, a = b.at(-1, v0), c = b.at(1, v0), d = b.at(0, v0), e = b.at(0, v1);
    const y0 = mix(bottom, top, v1) * h, y1 = mix(bottom, top, v0) * h, w = Math.hypot(c[0] - a[0], c[1] - a[1]), th = Math.hypot(e[0] - d[0], e[1] - d[1]);
    G.save(); G.translate(...d); G.rotate(Math.atan2(c[1] - a[1], c[0] - a[0]));
    G.drawImage(pic, (0.5 - half) * pic.width, y0, 2 * half * pic.width, y1 - y0, -w / 2, -th, w, th + 1); G.restore();
  }
}
KIND.pip.w = 245; KIND.pip.h = 640; KIND.onion.w = 300; KIND.onion.h = 700; KIND.onion.eye = 0.40; KIND.onion.mouth = 0.215; KIND.onion.gap = 80; KIND.onion.er = 72;
const round = KIND.onion.prof;
KIND.onion.prof = (v) => round(v) * (v < 0.7 ? 1 : 0.8);

window.LOOK = {
  rate: 12,
  async load() { const at = window.PLATES; await Promise.all([['pip', 'egg.png'], ['onion', 'onion.png'], ['room0', 'room0.jpg'], ['room1', 'room1.jpg'], ['room2', 'room2.jpg'], ['linen', 'linen.jpg']].map(([n, f]) => img(n, at + f))); },
  before(t) { boil = Math.floor(t * 8); },
  set(name) { const r = PIC[{ onion: 'room0', pip: 'room1', sack: 'room1', chop: 'room0' }[name]]; G.save(); G.filter = 'saturate(1.35) contrast(1.10) brightness(1.04)'; G.drawImage(r, -260, -560, 1600, 1600 * 16 / 9); G.restore(); },
  body(b) {
    const { p, who } = b;
    if (who !== 'sack') for (const [k, a] of [[1.25, 0.16], [0.95, 0.22], [0.6, 0.30]]) { G.save(); G.filter = 'blur(16px)'; G.globalAlpha = a; G.beginPath(); G.ellipse(p.x + 24 + (p.sx || 0), (p.floor ?? p.y - (who === 'onion') * 16) + 4, b.w * k, 34 * k, 0, 0, 7); fill('#1c0d05'); G.restore(); }
    if (who === 'pip') skin(b, PIC.pip, 0.0238, 0.9762, 0.475);
    else if (who === 'onion') {
      G.save();
      if (p.cut) { const q = [b.at(-3, -0.2), b.at(-3, 1.3), b.at(0.62, 1.3), b.at(0.62, -0.2)]; G.beginPath(); q.forEach((v, i) => (i ? G.lineTo(...v) : G.moveTo(...v))); G.clip(); }
      skin(b, PIC.onion, 0.0238, 0.9762, 0.30); G.restore();
      if (p.cut) { const [x, y] = b.at(0.62, 0.36); G.save(); G.translate(x, y); G.rotate(b.turn(0.36)); for (const [s, c] of [[1, '#f6e4ee'], [0.78], [0.55], [0.3]]) { if (c) { trace(ring(0, 0, 52, 205), true); fill(c); } mark(ring(0, 0, 52 * s, 205 * s), s === 1 ? 10 : 6, s === 1 ? '#7a1f4e' : '#c0669a', true); } G.restore(); }
    } else {
      G.save(); trace(b.edge); G.clip(); const m = b.at(0, 0.5); G.translate(...m); G.rotate(b.turn(0.5)); G.drawImage(PIC.linen, -430, -430, 860, 860); G.globalCompositeOperation = 'color'; G.fillStyle = '#c79a5e'; G.fillRect(-500, -500, 1000, 1000); G.globalCompositeOperation = 'screen'; G.fillStyle = 'rgba(255,225,170,.42)'; G.fillRect(-500, -500, 1000, 1000); G.globalCompositeOperation = 'source-over';
      const g = G.createLinearGradient(-b.w, 0, b.w, 0); g.addColorStop(0, 'rgba(60,30,10,.30)'); g.addColorStop(0.35, 'rgba(255,240,210,.20)'); g.addColorStop(1, 'rgba(40,18,5,.62)'); G.globalCompositeOperation = 'source-atop'; G.fillStyle = g; G.fillRect(-500, -500, 1000, 1000); G.restore();
      mark([b.at(-0.72, 0.86), b.at(-0.3, 0.845), b.at(0.3, 0.845), b.at(0.72, 0.86)], 26, '#b3382c');
      const [x, y] = b.at(0, 0.115); G.save(); G.translate(x, y); G.rotate(b.turn(0.1)); G.font = '84px Caveat'; G.textAlign = 'center'; G.fillStyle = '#3b2a1c'; G.fillText('flour', 0, 24); G.restore();
    }
  },
  band(b) {
    const l = []; for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; l.push(b.at(u * KIND.pip.prof(0.83), 0.83 - 0.03 * (1 - u * u))); }
    const [x, y] = b.at(0.62, 0.83); mark([[x, y], [x + 60, y - 50], [x + 112, y - 44]], 24, '#e23a2c'); mark([[x, y], [x + 62, y + 8], [x + 102, y + 44]], 22, '#e23a2c'); mark(l, 38, '#e23a2c');
  },
  eye(R, p, lid, s, who) {
    trace(ring(0, 0, R, R * 1.1), true); fill(WHITE); G.save(); trace(ring(0, 0, R, R * 1.1), true); G.clip();
    const px = p.lx * R * 0.45 - s * R * 0.12, py = -p.ly * R * 0.5 + lid * R * 0.2; trace(ring(px, py, R * 0.34, R * 0.36), true); fill(BLACK); G.beginPath(); G.arc(px + 8, py - 9, R * 0.10, 0, 7); fill(WHITE);
    if (lid > 0.02) { const y = mix(-R * 1.2, R * 1.12, lid); G.save(); G.rotate(s * p.ba * 0.5); G.beginPath(); G.rect(-R * 2, -R * 3, R * 4, y + 3 * R); fill({ pip: '#b8764c', onion: '#6d2447', sack: '#b39a72' }[who]); mark([[-R * 1.2, y], [0, y + 3], [R * 1.2, y]], 10); G.restore(); }
    G.restore(); mark(ring(0, 0, R, R * 1.1), 9, BLACK, true);
    if (who === 'onion') for (const a of [0.1, 0.5]) mark([[s * R * Math.cos(a), -R * Math.sin(a)], [s * (R * Math.cos(a) + 28), -R * Math.sin(a) - 22]], 8);
  },
  brow(x, y, a, w, s, who) { G.save(); G.translate(x, y); G.rotate(a); mark([[-w * 0.6, 4], [0, -16], [w * 0.6, 4]], 17, who === 'onion' ? WHITE : BLACK); G.restore(); },
  mouth(w, open, smile, who) {
    const c = who === 'onion' ? WHITE : BLACK;
    if (open < 7) return mark([[-w * 0.62, -smile * 0.7], [0, smile * 0.7], [w * 0.62, -smile * 0.7]], 12, c);
    const m = [[-w, -smile * 0.7], [-w * 0.3, smile * 0.2 - open * 0.2], [w * 0.3, smile * 0.2 - open * 0.2], [w, -smile * 0.7], [w * 0.75, open * 0.75], [0, open * 1.12], [-w * 0.75, open * 0.75]];
    trace(m, true); fill('#3a0d18'); G.save(); trace(m, true); G.clip(); G.fillStyle = WHITE; G.fillRect(-w * 0.7, -open * 0.5 - 20, w * 1.4, open * 0.5 + 16); G.beginPath(); G.ellipse(0, open * 1.05, w * 0.5, open * 0.4, 0, 0, 7); fill('#e2555f'); G.restore(); mark(m, 10, c === WHITE ? WHITE : BLACK, true);
  },
  limb(p) { const q = []; for (let i = 0; i <= 8; i++) { const u = i / 8, k = 1 - u; q.push([0, 1].map((j) => k * k * p[0][j] + 2 * k * u * p[1][j] + u * u * p[2][j])); } mark(q, 26, WHITE); mark(q, 15, BLACK); },
  hand(g) {
    const F = g === 'open' ? [[-0.6, 74], [-0.05, 82], [0.5, 72], [-1.5, 56]] : g === 'point' ? [[-0.1, 96], [-1.4, 46]] : [[-0.7, 40]];
    for (const [a, l] of F) { mark([[8, 0], [8 + l * 0.5 * Math.cos(a), l * 0.5 * Math.sin(a)], [8 + l * Math.cos(a), l * Math.sin(a)]], 30, WHITE); mark([[8, 0], [8 + l * 0.5 * Math.cos(a), l * 0.5 * Math.sin(a)], [8 + l * Math.cos(a), l * Math.sin(a)]], 17, BLACK); }
    trace(ring(8, 0, 30, 28), true); fill(BLACK); mark(ring(8, 0, 33, 31), 7, WHITE, true);
  },
  shoe() { trace([[-24, 14], [-20, -22], [20, -20], [66, -4], [66, 14]], true); fill(BLACK); mark([[-24, 14], [-20, -22], [20, -20], [66, -4], [66, 14]], 7, WHITE, true); },
  stream(x, y, s, k, t) {
    for (let j = 0; j < 3; j++) { const q = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * Math.min(1.45, 0.3 + k * 1.1); q.push([x + s * (150 + j * 34) * u, y - (150 + 50 * j) * u * k + 320 * u * u + 6 * Math.sin(i * 2 + t * 30 + j)]); } mark(q, 15, WHITE); mark(q, 9, '#2f9be8'); }
  },
  knife(x, y, t, wob, smear) {
    G.save(); G.translate(x, y); G.rotate(wob); if (smear) { G.globalAlpha = 0.5; G.fillStyle = '#e9edf2'; G.fillRect(-44, -1500, 104, 1500); G.globalAlpha = 1; }
    const b = [[-44, -560], [60, -560], [60, -20], [24, 0], [-44, -90]], g = G.createLinearGradient(-44, 0, 60, 0); g.addColorStop(0, '#f4f6f8'); g.addColorStop(0.3, '#a9b0b8'); g.addColorStop(0.55, '#dfe3e8'); g.addColorStop(1, '#7f868f');
    G.beginPath(); b.forEach((p, i) => (i ? G.lineTo(...p) : G.moveTo(...p))); G.closePath(); G.fillStyle = g; G.fill();
    const w = G.createLinearGradient(-36, 0, 52, 0); w.addColorStop(0, '#5b3620'); w.addColorStop(0.4, '#3a2012'); w.addColorStop(1, '#1d0f08'); G.beginPath(); G.roundRect(-36, -880, 88, 330, 26); G.fillStyle = w; G.fill(); for (const q of [-800, -715, -630]) { G.beginPath(); G.arc(8, q, 10, 0, 7); fill('#c9a769'); } G.restore();
  },
  slice(b, t, q) { const k = clamp(q / 0.30); G.save(); G.translate(mix(790, 965, k), k < 1 ? 1130 - 260 * Math.sin(Math.PI * k * 0.9) : 1230); G.rotate(k * 1.55); trace(ring(0, 0, 58, 180), true); fill('#f6e4ee'); for (const s of [1, 0.74, 0.48, 0.22]) mark(ring(0, 0, 58 * s, 180 * s), s === 1 ? 10 : 6, s === 1 ? '#7a1f4e' : '#c0669a', true); G.restore(); },
  burst(x, y, q) { for (let i = 0; i < 24; i++) { const a = -1.57 + (rnd(i) - 0.5) * 2.9, v = 700 + 1000 * rnd(i + 40), X = x + Math.cos(a) * v * q, Y = y + Math.sin(a) * v * q + 1700 * q * q; mark([[X, Y], [X - Math.cos(a) * 40, Y - (Math.sin(a) * v + 3400 * q) / v * 40]], 14, i % 2 ? WHITE : '#2f9be8'); } if (q < 0.3) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; mark([[x + 170 * Math.cos(a), y + 170 * Math.sin(a)], [x + 290 * Math.cos(a), y + 290 * Math.sin(a)]], 14, WHITE); } },
  flash() {},
  words(list) {
    const txt = list.join(' '); G.save(); G.translate(W / 2, 1480); G.rotate(-0.02); G.font = '132px Caveat'; G.textAlign = 'center'; const k = Math.min(1, 940 / G.measureText(txt).width); G.scale(k, k); G.lineJoin = 'round'; G.strokeStyle = BLACK; G.lineWidth = 30; G.strokeText(txt, 0, 0); G.fillStyle = WHITE; G.fillText(txt, 0, 0); G.restore();
  },
};
