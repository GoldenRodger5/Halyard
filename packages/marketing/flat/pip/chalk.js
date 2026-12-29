/** Coloured chalk on a school blackboard: the scene is drawn as chalk pressure on black, then rubbed over the grain of a real board. Every drawing leaves its ghost. Stands on cartoon.js and finish.js. */
/* global G, W, H, LOOK, SHOTS, CUT, END, SKIN, WALL, PLAIN, INK:writable, LINE:writable, line, oval, poly, trace, mix, clamp, rnd, KIND, say */
INK = '#fffaf0'; LINE = 9;
const BLACK = '#000', drawn = { ...LOOK };
const press = (hex, p, sat = 1.05) => { // the same hue as chalk: brightness is how hard the hand presses
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), m = Math.max(...c, 1);
  return '#' + c.map((v) => Math.round(255 * p * clamp(1 - (1 - v / m) * sat, 0.2, 1)).toString(16).padStart(2, '0')).join('');
};
const white = (p) => press('#fffaf0', p, 1);
const N = W * H, RATE = 12;
let tooth, strokes, wob, board, shotNo = -1, fresh = 0;
const pad = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const small = document.createElement('canvas'); small.width = W / 4; small.height = H / 4;
const ghost = pad(), kept = pad(), soft = pad(), blurry = pad();

/** Smooth noise between 0 and 1, sampled on the fly. */
function field(seed, sx, sy = sx, reach = 0) {
  const gw = Math.ceil(Math.max(W, reach) / sx) + 3, gh = Math.ceil(Math.max(H, reach) / sy) + 3, g = new Float32Array(gw * gh).map((_, i) => rnd(i * 1.31 + seed * 77.7));
  return (x, y) => { const X = Math.max(0, Math.min(gw - 2.01, x / sx)), Y = Math.max(0, Math.min(gh - 2.01, y / sy)), i = X | 0, j = Y | 0; let a = X - i, b = Y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const k = j * gw + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + gw] * (1 - a) + g[k + gw + 1] * a) * b; };
}
function makeBoard() {
  const f1 = field(1, 2.6), f2 = field(2, 6, 5), f3 = field(3, 60, 45);
  tooth = new Float32Array(N); let r = 12345;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { r = (r * 1103515245 + 12345) & 0x7fffffff; tooth[i] = clamp(0.5 + 2.1 * (0.34 * (r / 0x7fffffff) + 0.42 * f1(x, y) + 0.16 * f2(x, y) + 0.08 * f3(x, y) - 0.5)); }
  strokes = [0, 1, 2].map((s) => { // the side of the chalk, back and forth on a slant: long, uneven streaks and not stripes
    const c = Math.cos(0.92 + 0.07 * s), n = Math.sin(0.92 + 0.07 * s), bend = field(20 + s, 210, 170);
    const thin = field(30 + s, 5, 130, 2700), mid = field(33 + s, 15, 210, 2700), big = field(36 + s, 70, 90), out = new Float32Array(N);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const k = 46 * bend(x, y), u = x * c + y * n * 0.75 + k, v = 1000 - x * n + y * c + k; out[i] = clamp(0.5 + 1.75 * (0.42 * thin(u, v) + 0.36 * mid(u, v) + 0.22 * big(x, y) - 0.5)); }
    return out;
  });
  wob = [0, 1, 2, 3].map((s) => { const a = field(40 + s, 85), b = field(50 + s, 85), c = field(60 + s, 13), out = new Int32Array(N); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const X = clamp(Math.round(x + 11 * (a(x, y) - 0.5) + 3 * (c(x, y) - 0.5)), 0, W - 1), Y = clamp(Math.round(y + 11 * (b(x, y) - 0.5) + 3 * (c(y * 0.56, x) - 0.5)), 0, H - 1); out[i] = Y * W + X; } return out; });
  // The board itself: slate, window light from the upper left, old wipes that never came off
  const c = pad(), g = c.getContext('2d');
  g.fillStyle = '#23302c'; g.fillRect(0, 0, W, H);
  const lit = g.createRadialGradient(230, 260, 60, 420, 700, 1500); lit.addColorStop(0, 'rgba(150,178,160,.30)'); lit.addColorStop(0.5, 'rgba(90,110,100,.10)'); lit.addColorStop(1, 'rgba(0,6,8,.55)'); g.fillStyle = lit; g.fillRect(0, 0, W, H);
  g.filter = 'blur(9px)'; g.lineCap = 'butt';
  for (let i = 0; i < 26; i++) { const x = W * rnd(i + 3), y = H * rnd(i + 31), R = 260 + 420 * rnd(i + 7), a = -2.6 + 1.2 * rnd(i + 11), wide = 60 + 90 * rnd(i + 17); for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(214,226,214,${0.008 + 0.032 * rnd(i * 9 + k)})`; g.lineWidth = wide / 7; g.beginPath(); g.ellipse(x, y + R * 0.5, R + k * wide / 7, (R + k * wide / 7) * 0.7, 0.2, a, a + 0.9 + 0.9 * rnd(i + 23)); g.stroke(); } }
  g.filter = 'none';
  board = g.getImageData(0, 0, W, H).data;
  for (let i = 0; i < N; i++) { const v = (tooth[i] - 0.5) * 15; for (let k = 0; k < 3; k++) board[i * 4 + k] += v; }
}
/** Rub what is on the canvas over the board. `under` is chalk already smeared there; `out` gets board and all, or only the chalk. */
function rub(s, onlyChalk, under) {
  const sc = blurry.getContext('2d'); sc.globalCompositeOperation = 'copy'; sc.filter = 'blur(1.7px)'; sc.drawImage(G.canvas, 0, 0); sc.filter = 'none'; // soft edges, so the grain eats into them
  const src = sc.getImageData(0, 0, W, H).data, U = under && under.getContext('2d').getImageData(0, 0, W, H).data, pic = G.createImageData(W, H), o = pic.data, w = wob[s % 4], st = strokes[(s >> 1) % 3];
  for (let i = 0; i < N; i++) {
    const j = w[i] * 4, r = src[j], g = src[j + 1], b = src[j + 2], m = r > g ? (r > b ? r : b) : (g > b ? g : b), I = i * 4;
    let a = 0;
    if (m > 12) {
      const p = m / 255, hard = p > 0.72 ? Math.min(1, (p - 0.72) / 0.16) : 0;
      a = (p * (1.02 - 0.08 * hard) + 0.02 - (tooth[i] * (0.5 + 0.47 * hard) + st[i] * 0.48 * (1 - hard))) / 0.24 + 0.5;
      a = a < 0 ? 0 : a > 1 ? 1 : a; a *= 0.80 + 0.16 * hard; a = Math.max(a, 0.16 * p * (1 - hard)); // a film of dust between the strokes
    }
    if (onlyChalk) { if (m) { o[I] = 255 * r / m; o[I + 1] = 255 * g / m; o[I + 2] = 255 * b / m; } o[I + 3] = 255 * a; continue; }
    const grit = 0.45 + 0.9 * (1 - tooth[i]);
    for (let k = 0; k < 3; k++) { let v = board[I + k]; if (U) v += (255 - v) * Math.min(0.75, U[I + k] / 255 * grit); o[I + k] = m ? v + (255 * src[j + k] / m - v) * a : v; }
    o[I + 3] = 255;
  }
  return pic;
}
/** One earlier drawing, wiped: small, soft, dragged by the hand. */
function smear(i, t, alpha, blur, drag, first) {
  const end = CUT[i + 1] ?? END; shotNo = i; fresh = 9;
  G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.globalCompositeOperation = 'source-over'; G.fillStyle = BLACK; G.fillRect(0, 0, W, H);
  SHOTS[i](t, (t - CUT[i]) / (end - CUT[i])); G.setTransform(1, 0, 0, 1, 0, 0);
  pile(alpha, blur, drag, first);
}
function pile(alpha, blur, [dx, dy], first) {
  const c = small.getContext('2d'), g = ghost.getContext('2d');
  c.globalCompositeOperation = 'copy'; c.drawImage(G.canvas, 0, 0, W / 4, H / 4);
  if (first) { g.globalCompositeOperation = 'copy'; g.fillStyle = BLACK; g.globalAlpha = 1; g.fillRect(0, 0, W, H); }
  g.globalCompositeOperation = 'lighter'; g.filter = `blur(${blur}px)`;
  for (let k = 0; k < 5; k++) { g.globalAlpha = alpha * (1 - k * 0.17) / 2.6; g.drawImage(small, dx * k, dy * k, W, H); }
  g.filter = 'none'; g.globalAlpha = 1;
}
/** Uneven pressure of the felt: the wipe takes more in some stripes than others. */
function wiped(k) {
  const g = ghost.getContext('2d'); g.globalCompositeOperation = 'multiply'; g.filter = 'blur(5px)';
  for (let i = 0; i < 15; i++) { const v = Math.floor(255 * (1 - k * rnd(i * 3 + 5))); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 34 + 60 * rnd(i + 90); g.beginPath(); g.ellipse(-200, 2300, 700 + i * 118, 600 + i * 128, 0, -1.6, 0.1); g.stroke(); }
  g.filter = 'none';
}
let lastKey = '';
Object.assign(LOOK, {
  rate: RATE,
  ready() {
    for (const k in SKIN) SKIN[k] = SKIN[k].map((c, i) => press(c, [0.62, 0.38, 0.95][i], [1.12, 1.25, 0.8][i]));
    makeBoard();
    if (typeof rays === 'function') rays = (x, y, t, a) => { for (let i = 0; i < 22; i++) { const an = i / 22 * 6.283 + 0.1 * rnd(i) + 0.07 * Math.floor(t * 4), r0 = 560 + 110 * rnd(i + 4), r1 = r0 + 260 + 420 * rnd(i + 9); G.beginPath(); G.moveTo(x + r0 * Math.cos(an), y + r0 * Math.sin(an)); G.lineTo(x + r1 * Math.cos(an), y + r1 * Math.sin(an)); line(i % 2 ? 26 : 12, press(a, 0.78, 1)); } }; // eslint-disable-line no-global-assign
  },
  before() { G.fillStyle = BLACK; G.fillRect(0, 0, W, H); },
  set(name) {
    if (!shotNo && fresh > 90) return;
    const [a] = WALL[name] ?? WALL.night, tint = (p) => press(a, p, 1);
    G.fillStyle = BLACK; G.fillRect(0, 0, W, H);
    // The colour of the place, scrubbed on with the flat of the chalk, and left open at the edges
    const cloud = []; for (let i = 0; i < 26; i++) { const an = i / 26 * 6.283, k = 0.86 + 0.26 * rnd(i + a.charCodeAt(2)); cloud.push([540 + 560 * k * Math.cos(an), 760 + 470 * k * Math.sin(an)]); }
    trace(cloud); G.fillStyle = tint(0.27); G.fill();
    if (!PLAIN.includes(name)) {
      G.beginPath(); G.moveTo(-10, 440); G.lineTo(452, 428); line(8, white(0.62));
      for (const [x, h] of [[70, 130], [196, 180], [322, 104]]) { G.beginPath(); G.roundRect(x, 430 - h, 92, h, 14); G.fillStyle = BLACK; G.fill(); G.fillStyle = tint(0.38); G.fill(); line(6, white(0.62)); G.beginPath(); G.moveTo(x + 8, 420 - h); G.lineTo(x + 84, 418 - h); line(12, white(0.62)); }
      G.save(); G.translate(812, 216); G.rotate(0.03); G.fillStyle = BLACK; G.fillRect(0, 0, 250, 310); G.fillStyle = tint(0.30); G.fillRect(0, 0, 250, 310); G.beginPath(); G.rect(0, 0, 250, 310); G.moveTo(125, 0); G.lineTo(125, 310); G.moveTo(0, 150); G.lineTo(250, 154); line(8, white(0.62)); G.restore();
      if (name === 'night') { oval(880, 296, 36, 36); G.fillStyle = '#ffe58a'; G.fill(); }
    }
    G.fillStyle = BLACK; poly([[-10, 1168], [1090, 1142], [1090, 1920], [-10, 1920]], BLACK);
    G.beginPath(); G.moveTo(-10, 1168); G.quadraticCurveTo(500, 1150, 1090, 1142); line(9, white(0.8));
    for (let i = 0; i < 9; i++) { const y = 1236 + i * 24 + 10 * rnd(i), x = 40 + 260 * rnd(i + 5); G.beginPath(); G.moveTo(x, y); G.lineTo(x + 420 + 380 * rnd(i + 8), y - 12); line(15, tint(0.36 - 0.02 * i)); }
  },
  body(b, t) {
    const { p } = b, y = (p.floor ?? p.y) + 12;
    if (!p.seated) for (let i = 0; i < 5; i++) { const u = 1 - i * 0.13; G.beginPath(); G.moveTo(p.x - b.w * u, y + i * 15); G.lineTo(p.x + b.w * (u + 0.28), y + i * 15 - 8); line(11, press('#8fb4e8', 0.5)); }
    trace(b.edge); line(LINE + 30, BLACK); G.fillStyle = BLACK; G.fill(); // rubbed clean first
    drawn.body.call(LOOK, { ...b, p: { ...p, floor: 9e4 } }, t);
    G.save(); G.translate(5, -4); trace(b.edge); line(4, press(SKIN[b.who][2], 0.9, 1)); G.restore(); // gone over twice
  },
  eye(R, p, lid, s, who) {
    const r = R * 0.36, x = p.lx * R * 0.46 - s * R * 0.16, y = -p.ly * R * 0.5 + lid * R * 0.18;
    oval(0, 0, R + 8, R * 1.12 + 8); G.fillStyle = BLACK; G.fill(); oval(0, 0, R, R * 1.12); G.fillStyle = '#fff'; G.fill();
    G.save(); oval(0, 0, R, R * 1.12); G.clip();
    oval(x, y, r, r * 1.12); G.fillStyle = BLACK; G.fill(); oval(x + r * 0.35, y - r * 0.42, r * 0.32, r * 0.32); G.fillStyle = '#fff'; G.fill();
    if (p.tear > 0) { oval(0, R * 1.25, R * 1.1, R * 0.55); G.fillStyle = '#7fdcff'; G.fill(); }
    if (lid > 0.02) { G.rotate(s * p.ba * 0.5); G.beginPath(); G.rect(-R * 2, -R * 3, R * 4, mix(-R * 1.2, R * 1.15, lid) + R * 3); G.fillStyle = BLACK; G.fill(); G.fillStyle = SKIN[who][0]; G.fill(); line(LINE + 9, BLACK); line(LINE - 1); }
    G.restore();
    if (KIND[who].lash) for (const a of [0.15, 0.5]) { const e = [s * R * Math.cos(a), -R * 1.12 * Math.sin(a)]; G.beginPath(); G.moveTo(...e); G.lineTo(e[0] + s * 26, e[1] - 20); line(LINE - 1); }
  },
  brow(x, y, a, w) { G.save(); G.translate(x, y); G.rotate(a); const l = () => { G.beginPath(); G.moveTo(-w * 0.62, 5); G.quadraticCurveTo(0, -20, w * 0.62, 5); }; l(); line(38, BLACK); l(); line(20); G.restore(); },
  mouth(w, open, smile, who) {
    if (open < 7) { const l = () => { G.beginPath(); G.moveTo(-w * 0.62, -smile * 0.7); G.quadraticCurveTo(0, smile * 1.5, w * 0.62, -smile * 0.7); }; l(); line(LINE + 14, BLACK); l(); line(LINE + 2); return; }
    const shape = () => { G.beginPath(); G.moveTo(-w, -smile * 0.8); G.quadraticCurveTo(0, smile * 0.5 - open * 0.25, w, -smile * 0.8); G.bezierCurveTo(w * 0.95, open * 1.35 + 8, -w * 0.95, open * 1.35 + 8, -w, -smile * 0.8); G.closePath(); };
    shape(); line(LINE + 14, BLACK); shape(); G.fillStyle = BLACK; G.fill(); G.save(); shape(); G.clip();
    oval(w * 0.1, open * 1.12, w * 0.62, open * 0.5); G.fillStyle = '#ff6f8f'; G.fill();
    G.beginPath(); G.roundRect(-w * 0.72, -open * 0.45 - smile * 0.3, w * 1.44, open * 0.5 + smile * 0.12, 10); G.fillStyle = '#fff'; G.fill(); G.restore(); shape(); line(LINE);
  },
  limb(pts) { const l = () => { G.beginPath(); G.moveTo(...pts[0]); G.quadraticCurveTo(...pts[1], ...pts[2]); }; l(); line(34, BLACK); l(); line(15); },
  hand(g) {
    const F = g === 'open' ? [[24, -20, -0.55, 40], [30, 0, -0.05, 48], [24, 20, 0.45, 40], [0, -26, -1.5, 32]] : g === 'point' ? [[22, -23, -0.02, 72], [-8, -26, -1.7, 26]] : [[6, -26, -0.6, 14]];
    const all = (w, c, r) => { F.forEach(([x, y, a, l]) => { G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); G.moveTo(-12, 0); G.lineTo(l, 0); line(w, c); G.restore(); }); oval(8, 0, 40 + r, 38 + r); G.fillStyle = c; G.fill(); };
    all(59, BLACK, 17); all(43, INK, 9); all(25, BLACK, 0); all(25, white(0.66), 0);
    if (g !== 'open') for (const y of g === 'point' ? [0, 14, 27] : [-6, 12]) { G.beginPath(); G.moveTo(26, y); G.quadraticCurveTo(44, y - 2, 46, y + 4); line(6); }
  },
  after(t) {
    G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.globalCompositeOperation = 'source-over';
    const i = CUT.findLastIndex((c) => t >= c - 1e-6), n = Math.floor(t * RATE + 1e-6), key = `${i}/${n}`, k = kept.getContext('2d');
    if (key !== lastKey) {
      lastKey = key;
      const s = soft.getContext('2d'), u = Math.max(n / RATE, CUT[i]), age = Math.round((u - CUT[i]) * RATE);
      if (i && age < 2) { G.globalCompositeOperation = 'multiply'; G.fillStyle = age ? '#d8d8d8' : '#b0b0b0'; G.fillRect(0, 0, W, H); G.globalCompositeOperation = 'source-over'; } // a new drawing is pressed harder with each pass
      s.globalCompositeOperation = 'copy'; s.drawImage(G.canvas, 0, 0);
      pile(0.15, 8, [9, 4], true); // the side of the hand, over what is there now
      if (i) smear(i - 1, CUT[i] - 0.06, 0.20 + 0.6 * Math.exp(-age / 2.2), 7, [-13, 8]); // what stood here before
      wiped(0.8);
      for (const [d, a] of [[2, 0.34], [5, 0.24]]) if (u - d / RATE >= CUT[i]) smear(i, u - d / RATE, a, 4, [4, 2]); // the last poses, not quite gone
      G.drawImage(soft, 0, 0);
      k.putImageData(rub(Math.floor(n / 2), false, ghost), 0, 0);
    }
    G.globalCompositeOperation = 'copy'; G.drawImage(kept, 0, 0); G.globalCompositeOperation = 'source-over';
  },
  words(list, q, t = 0) {
    const s = soft.getContext('2d'); s.globalCompositeOperation = 'copy'; s.drawImage(G.canvas, 0, 0);
    G.fillStyle = BLACK; G.fillRect(0, 0, W, H);
    G.save(); G.translate(490, 1440); G.rotate(-0.025); G.font = '124px Lilita'; G.textAlign = 'center';
    const txt = list.join(' ').toUpperCase(), k = Math.min(1, 770 / G.measureText(txt).width); G.scale(k, k); G.fillStyle = '#ffe27a'; G.fillText(txt, 0, 0);
    const w = G.measureText(txt).width / 2; G.beginPath(); G.moveTo(-w * 0.96, 44); G.quadraticCurveTo(0, 30, w * 0.98 * clamp(0.3 + q * 5), 40); line(9, '#ffe27a'); G.restore();
    const pic = rub(Math.floor(t * 6), true); const c = small2.getContext('2d'); c.putImageData(pic, 0, 0);
    G.globalCompositeOperation = 'copy'; G.drawImage(soft, 0, 0); G.globalCompositeOperation = 'source-over';
    G.save(); G.globalAlpha = 0.5; G.filter = 'blur(26px)'; G.fillStyle = '#16201d'; G.fillRect(490 - w * k - 20, 1340, 2 * w * k + 40, 130); G.restore();
    G.drawImage(small2, 0, 0);
  },
});
const small2 = pad();
