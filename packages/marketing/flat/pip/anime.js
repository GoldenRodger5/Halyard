/** Overdramatic anime: thin line, lit edges, eyes the size of plates, and a backdrop that feels what the character feels. */
/* global G, W, H, KIND, trace, clamp, mix, ease, rnd, spring, hit */
const INK = '#2a1030', LINE = 7;
const SKIN = { pip: ['#ffcf9e', '#d98a63', '#fff0d2', '#8a3f2a'], onion: ['#c23a86', '#74195f', '#ff9ccb', '#3f7d2e'], sack: ['#f6ead0', '#bfa184', '#ffffff', '#37508c'] };
let now = 0, scene = 'onion';
const cutAt = 0;
KIND.pip.er = 92; KIND.pip.gap = 88; KIND.pip.eye = 0.53; KIND.pip.mouth = 0.255;
KIND.onion.er = 94; KIND.onion.gap = 98; KIND.onion.eye = 0.43; KIND.onion.mouth = 0.17;
KIND.sack.er = 86; KIND.sack.gap = 84; KIND.sack.mouth = 0.29;
const line = (w = LINE, c = INK) => { G.strokeStyle = c; G.lineWidth = w; G.lineJoin = G.lineCap = 'round'; G.stroke(); };
const oval = (x, y, a, b, r = 0) => { G.beginPath(); G.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b), r, 0, 7); };
const fall = (x0, y0, x1, y1, ...c) => { const g = G.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
const glow = (x, y, r, a, b) => { const g = G.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
function star(x, y, r, a = 1) { G.save(); G.translate(x, y); G.globalAlpha *= a; G.beginPath(); for (let i = 0; i < 8; i++) { const k = i % 2 ? r * 0.12 : r, q = i / 8 * 6.283; G.lineTo(k * Math.cos(q), k * Math.sin(q)); } G.closePath(); G.fillStyle = '#fff'; G.shadowColor = '#fff'; G.shadowBlur = 24; G.fill(); G.restore(); }
/** Lines that all run at whoever is shouting. */
function focus(x, y, inner, c, n = 90) {
  const f = Math.floor(now * 12);
  G.fillStyle = c;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(i + f * 17) * 0.05, w = 0.006 + 0.018 * rnd(i * 3 + f), r = inner * (0.85 + 0.5 * rnd(i * 7 + f * 3)); G.beginPath(); G.moveTo(x + r * Math.cos(a), y + 1.25 * r * Math.sin(a)); G.lineTo(x + 1900 * Math.cos(a - w), y + 1900 * Math.sin(a - w)); G.lineTo(x + 1900 * Math.cos(a + w), y + 1900 * Math.sin(a + w)); G.fill(); }
}
function petals(t, n, c) { // onion skin, falling like cherry blossom
  for (let i = 0; i < n; i++) { const s = 0.6 + rnd(i + 5), x = ((rnd(i) * 1500 + t * 170 * s) % 1500) - 200, y = ((rnd(i + 9) * 2300 + t * 330 * s) % 2300) - 200; G.save(); G.translate(x, y); G.rotate(t * 2 * s + i); G.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 3 * s + i))); G.beginPath(); G.moveTo(0, -30 * s); G.bezierCurveTo(30 * s, -18 * s, 24 * s, 22 * s, 0, 32 * s); G.bezierCurveTo(-22 * s, 18 * s, -26 * s, -14 * s, 0, -30 * s); G.fillStyle = c; G.globalAlpha = 0.85; G.fill(); G.restore(); }
}

window.LOOK = {
  rate: 12,
  before(t) { now = t; },
  set(name, t) {
    scene = name; const X = -400, Y = -500, w = 1900, h = 2900, B = (g) => { G.fillStyle = g; G.fillRect(X, Y, w, h); };
    const table = (a, b) => { G.fillStyle = fall(0, 1120, 0, 1700, a, b); G.fillRect(X, 1120, w, 1600); G.fillStyle = 'rgba(255,255,255,.55)'; G.fillRect(X, 1116, w, 7); };
    if (name === 'onion') {
      const late = t > 7.2;
      B(late ? fall(0, -200, 0, 1200, '#2b1a6b', '#d64a8a', '#ffc46b') : fall(0, -200, 0, 1200, '#4a1a78', '#c43e9b', '#ffb0c8'));
      G.fillStyle = glow(late ? 800 : 300, late ? 760 : 300, 800, late ? 'rgba(255,240,170,.95)' : 'rgba(255,220,245,.75)', 'rgba(255,200,220,0)'); G.fillRect(X, Y, w, h);
      for (let i = 0; i < 16; i++) { const r = 30 + 90 * rnd(i + 3); oval(rnd(i) * 1300 - 100, rnd(i + 30) * 1100 - 80 - t * 14, r, r); G.fillStyle = `rgba(255,235,250,${0.06 + 0.13 * rnd(i + 60)})`; G.fill(); }
      table(late ? '#8d3a6d' : '#7a2f80', '#2a1147'); petals(t, 22, late ? '#ffd0dd' : '#ff8fc4');
      for (let i = 0; i < 9; i++) star(100 + 900 * rnd(i + 70), 120 + 780 * rnd(i + 90), 26 + 40 * rnd(i), Math.max(0, Math.sin(t * 5 + i * 2)));
    } else if (name === 'pip') {
      const storm = t > 5.2; B(storm ? fall(0, -200, 0, 1200, '#0c1030', '#23327a', '#6f86d8') : fall(0, -200, 0, 1200, '#123a7a', '#2f8fd0', '#c8f1ff'));
      if (storm) { if (Math.sin(t * 9) > 0.55) { G.beginPath(); let x = 240; G.moveTo(x, -300); for (let i = 0; i < 9; i++) { x += 150 * (rnd(i + Math.floor(t * 3)) - 0.5); G.lineTo(x, -300 + i * 150); } line(24, 'rgba(190,210,255,.5)'); line(9, '#fff'); } G.strokeStyle = 'rgba(200,220,255,.5)'; G.lineWidth = 4; for (let i = 0; i < 60; i++) { const x = rnd(i) * 1700 - 300, y = ((rnd(i + 40) * 2200 + t * 3600) % 2200) - 400; G.beginPath(); G.moveTo(x, y); G.lineTo(x - 26, y + 130); G.stroke(); } }
      focus(560, 830, 560, storm ? 'rgba(220,230,255,.75)' : 'rgba(255,255,255,.9)'); table(storm ? '#26306e' : '#1d5d94', '#0b1638');
    } else if (name === 'sack') { B(fall(0, -200, 0, 1200, '#ff5f4a', '#ff9d5c', '#ffe9a8')); focus(540, 860, 540, 'rgba(255,255,255,.92)', 110); table('#c2503c', '#4e1530'); } else {
      B('#0a0612'); G.save(); G.translate(700, 700); G.rotate(-1.15); for (let i = 0; i < 60; i++) { const y = (rnd(i) - 0.5) * 2600, l = 500 + 1500 * rnd(i + 5), x = ((rnd(i + 8) * 3600 + t * 9000) % 3600) - 1800; G.fillStyle = i % 5 ? 'rgba(255,255,255,.55)' : '#ff2f5e'; G.fillRect(x, y, l, 3 + 9 * rnd(i + 2)); } G.restore(); table('#3a0f2c', '#0a0612');
    }
  },
  body(b) {
    const [c, dark, light] = SKIN[b.who], { at, k, p } = b, y1 = at(0, 1)[1], y0 = at(0, 0)[1];
    if (b.who !== 'sack') { oval(p.x + 10 + (p.sx || 0), (p.floor ?? p.y) + 10, b.w * 1.2, 30); G.fillStyle = 'rgba(20,5,40,.45)'; G.fill(); }
    if (b.who === 'onion') for (const [a, l] of [[-0.75, 95], [-0.35, 150], [0.05, 175], [0.42, 140], [0.8, 88]]) { const [x, y] = at(a * 0.10, 0.98), r = b.turn(1) + a + 0.05 * Math.sin(now * 4 + a * 5); G.beginPath(); G.moveTo(x - 9, y + 8); G.quadraticCurveTo(x + Math.sin(r) * l * 0.3 - 6, y - l * 0.6, x + Math.sin(r) * l, y - Math.cos(r) * l); G.quadraticCurveTo(x + Math.sin(r) * l * 0.4 + 14, y - l * 0.5, x + 11, y + 8); G.fillStyle = fall(x, y, x, y - l, '#a8713c', '#ffe3a0'); G.fill(); line(5); }
    trace(b.edge); G.fillStyle = fall(0, y1, 0, y0, light, c, c); G.fill();
    G.save(); trace(b.edge); G.clip();
    const sh = []; for (let i = 0; i <= 20; i++) sh.push(at(0.38 + 0.42 * Math.sin(i / 20 * 3.1), i / 20)); for (let i = 20; i >= 0; i--) sh.push(at(1.7, i / 20)); trace(sh); G.fillStyle = dark; G.globalAlpha = 0.62; G.fill(); G.globalAlpha = 1;
    const lo = [at(-1.6, 0.10), at(-0.5, 0.045), at(0.5, 0.075), at(1.6, 0.16), at(1.6, -0.2), at(-1.6, -0.2)]; trace(lo); G.fillStyle = dark; G.globalAlpha = 0.5; G.fill(); G.globalAlpha = 1;
    if (b.who === 'onion') for (const u of [-0.85, -0.62, -0.34, 0.34, 0.62, 0.85]) { const q = []; for (let i = 0; i <= 12; i++) q.push(at(u * k.prof(i / 12), i / 12)); trace(q, false); line(3, 'rgba(70,8,70,.45)'); }
    if (b.who === 'sack') { const [x, y] = at(0, 0.10); G.save(); G.translate(x, y); G.rotate(b.turn(0.1)); G.fillStyle = 'rgba(120,85,60,.75)'; G.font = '62px Lilita'; G.textAlign = 'center'; G.fillText('FLOUR', 0, 24); G.restore(); }
    // The light behind them catches the edge
    trace(b.edge); G.shadowColor = '#fff'; G.shadowBlur = 26; line(20, scene === 'chop' ? '#ff5f86' : 'rgba(255,250,235,.85)'); G.shadowBlur = 0; G.restore();
    const [hx, hy] = at(-0.50, b.who === 'onion' ? 0.56 : 0.76); G.save(); oval(hx, hy, 16, 46, b.turn(0.6) + 0.5); G.fillStyle = 'rgba(255,255,255,.9)'; G.fill(); G.restore();
    trace(b.edge); line(LINE + 1);
    if (b.who === 'sack') { const l = [at(-0.70, 0.86), at(0, 0.845), at(0.70, 0.86)]; trace(l, false); line(34); trace(l, false); line(23, '#e2384a'); }
    if (p.cut) { const [x, y] = at(0.80, 0.35), r = b.turn(0.35); for (const s of [1, 0.78, 0.56, 0.32]) { oval(x, y, 60 * s, 196 * s, r); if (s === 1) { G.fillStyle = fall(x, y - 190, x, y + 190, '#fff', '#ffd3ea'); G.fill(); } line(s === 1 ? LINE : 4, s === 1 ? INK : '#d469a8'); } }
    for (const s of [-1, 1]) { const [x, y] = at(s * (k.gap + k.er * 0.75) / b.w, k.eye - 0.135); G.save(); G.translate(x, y); G.rotate(b.turn(0.4)); oval(0, 0, 46, 22); G.fillStyle = 'rgba(255,70,110,.42)'; G.fill(); for (const d of [-18, 0, 18]) { G.beginPath(); G.moveTo(d + 6, -11); G.lineTo(d - 6, 11); line(4, 'rgba(200,30,80,.7)'); } G.restore(); }
  },
  band(b, t) {
    const l = []; for (let i = 0; i <= 10; i++) { const u = -1 + i / 5; l.push(b.at(u * KIND.pip.prof(0.83) * 1.01, 0.83 - 0.035 * (1 - u * u))); }
    const [x, y] = b.at(0.62, 0.83); // long tails, always in a wind nobody else can feel
    for (const [o, n] of [[0, 330], [46, 270]]) { const up = [], dn = []; for (let i = 0; i <= 9; i++) { const u = i / 9, yy = y - 60 * u + o * u + 30 * Math.sin(t * 9 - u * 5 + o) * u; up.push([x + n * u, yy - 17]); dn.unshift([x + n * u - 6, yy + 17]); } trace([...up, ...dn]); G.fillStyle = o ? '#b51f38' : '#f0354c'; G.fill(); line(LINE - 1); }
    trace(l, false); line(58); trace(l, false); line(45, '#f0354c');
  },
  eye(R, p, lid, s, who) {
    const h = R * 1.28, w = R * 0.86, iris = SKIN[who][3], shape = () => { G.beginPath(); G.moveTo(-w, 0); G.bezierCurveTo(-w, -h * 1.15, w, -h * 1.15, w, 0); G.bezierCurveTo(w * 0.95, h * 1.05, -w * 0.95, h * 1.05, -w, 0); G.closePath(); };
    const cut = mix(-h * 0.95, h * 0.82, lid), wet = p.tear > 0;
    if (lid > 0.9) { G.beginPath(); G.moveTo(-w, 0); G.quadraticCurveTo(0, p.smile > 0 && who === 'onion' ? h * 0.55 : h * 0.5, w, 0); line(15); for (const a of [0.75, 1]) { G.beginPath(); G.moveTo(s * w * a, 8); G.lineTo(s * (w * a + 26), 26); line(9); } return; }
    shape(); G.fillStyle = fall(0, -h, 0, h, '#d9d2ee', '#fff', '#fff'); G.fill(); G.save(); shape(); G.clip();
    const x = p.lx * R * 0.34 - s * 5, y = -p.ly * R * 0.35 + 4 + lid * 14, a = w * 0.76, bb = h * 0.76, j = wet ? 4 * Math.sin(now * 40) : 0;
    oval(x, y, a, bb); G.fillStyle = fall(0, y - bb, 0, y + bb, '#170a22', iris, iris, '#fff3b8'); G.fill(); line(5, '#170a22');
    oval(x, y - 6, a * 0.44, bb * 0.46); G.fillStyle = '#14081c'; G.fill();
    oval(x + a * 0.34 + j, y - bb * 0.46, a * 0.34, bb * 0.27, 0.3); G.fillStyle = '#fff'; G.fill(); oval(x - a * 0.38 - j, y + bb * 0.42, a * 0.20, bb * 0.14); G.fill(); oval(x + a * 0.36, y + bb * 0.40 + j, a * 0.10, a * 0.10); G.fill();
    if (wet) { G.beginPath(); G.moveTo(-w * 1.2, h * 0.52); for (let i = 0; i <= 8; i++) G.lineTo(-w * 1.2 + i * w * 0.3, h * (0.50 + 0.06 * Math.sin(i * 2 + now * 24))); G.lineTo(w * 1.2, h * 2); G.lineTo(-w * 1.2, h * 2); G.fillStyle = 'rgba(170,230,255,.85)'; G.fill(); }
    G.save(); G.rotate(s * p.ba * 0.45); G.beginPath(); G.rect(-R * 2, -R * 4, R * 4, cut + R * 4); G.fillStyle = SKIN[who][0]; G.fill(); G.fillStyle = 'rgba(40,10,60,.20)'; G.fillRect(-R * 2, cut, R * 4, 16); G.restore();
    G.restore();
    // One heavy lash on top, almost nothing below
    G.save(); shape(); G.clip(); G.rotate(s * p.ba * 0.45); G.beginPath(); G.moveTo(-w * 1.3, cut); G.quadraticCurveTo(0, cut - (lid > 0.2 ? 4 : 0), w * 1.3, cut); if (lid > 0.1) line(20, '#1c0a26'); G.restore();
    G.save(); G.beginPath(); G.rect(-R * 2, Math.max(-h * 1.3, cut - 14), R * 4, h * 0.95); G.clip(); G.beginPath(); G.moveTo(-w, 6); G.bezierCurveTo(-w, -h * 1.15, w, -h * 1.15, w, 6); line(17, '#1c0a26'); G.restore();
    G.beginPath(); G.moveTo(-w * 0.55, h * 0.72); G.quadraticCurveTo(0, h * 0.86, w * 0.55, h * 0.72); line(5);
    if (who === 'onion') for (const q of [0, 1, 2]) { const yy = Math.max(cut, -h * 0.55) + q * 13; G.beginPath(); G.moveTo(s * w * 0.92, yy); G.quadraticCurveTo(s * (w + 18), yy - 10, s * (w + 42 - q * 6), yy - 36 + q * 12); line(9, '#1c0a26'); }
  },
  brow(x, y, a, w, s) { G.save(); G.translate(x, y - 26); G.rotate(a); G.beginPath(); G.moveTo(-w * 0.55, 6); G.quadraticCurveTo(0, -17, w * 0.6, 4); G.quadraticCurveTo(0, -4, -w * 0.55, 6); G.fillStyle = '#1c0a26'; G.fill(); line(9, '#1c0a26'); G.restore(); },
  mouth(w, open, smile) {
    w *= 0.72;
    if (open < 9) { G.beginPath(); G.moveTo(-w * 0.5, -smile * 0.6); G.quadraticCurveTo(0, smile * 0.8, w * 0.5, -smile * 0.6); line(8); return; }
    const o = Math.min(open * 1.35, w * 1.25), m = () => { G.beginPath(); G.moveTo(-w, -smile * 0.5 - o * 0.1); G.quadraticCurveTo(0, -o * 0.35, w, -smile * 0.5 - o * 0.1); G.quadraticCurveTo(w * 0.75, o * 1.25, 0, o * 1.2); G.quadraticCurveTo(-w * 0.75, o * 1.25, -w, -smile * 0.5 - o * 0.1); G.closePath(); };
    m(); G.fillStyle = '#7a1433'; G.fill(); G.save(); m(); G.clip(); oval(0, o * 1.05, w * 0.6, o * 0.5); G.fillStyle = '#ff7f8f'; G.fill(); G.fillStyle = '#fff'; G.fillRect(-w, -o * 0.4 - 10, w * 2, o * 0.32 + 4); G.restore(); m(); line(LINE);
  },
  limb(p) { G.beginPath(); G.moveTo(...p[0]); G.quadraticCurveTo(...p[1], ...p[2]); line(25); line(13, '#5b3560'); },
  hand(g) {
    const F = g === 'open' ? [[22, -20, -0.5, 52], [30, -4, -0.12, 62], [28, 14, 0.25, 56], [0, -24, -1.4, 40]] : g === 'point' ? [[26, -12, -0.08, 78], [0, -24, -1.2, 28]] : [[6, -24, -0.6, 16]];
    const each = (w, c) => F.forEach(([x, y, a, l]) => { G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); G.moveTo(-10, 0); G.lineTo(l, 0); line(w, c); G.restore(); });
    each(33, INK); oval(8, 0, 40, 36); line(14); each(21, '#fff'); oval(8, 0, 38, 34); G.fillStyle = fall(0, -34, 0, 34, '#fff', '#fff', '#c9bfe6'); G.fill(); if (g !== 'open') for (const y of [-8, 8]) { G.beginPath(); G.moveTo(28, y); G.lineTo(44, y); line(4); }
  },
  shoe() { G.beginPath(); G.moveTo(-28, 14); G.quadraticCurveTo(-28, -28, 14, -22); G.quadraticCurveTo(70, -16, 70, 14); G.closePath(); G.fillStyle = fall(0, -28, 0, 14, '#ff6b7d', '#b51f38'); G.fill(); line(LINE); },
  stream(x, y, s, k, t) {
    const n = 16, L = Math.min(1.5, 0.35 + k * 1.1);
    for (const [ww, c] of [[30, 'rgba(120,205,255,.95)'], [15, 'rgba(235,252,255,.95)']]) { const a = [], b = []; for (let i = 0; i <= n; i++) { const u = i / n * L, w = ww * (0.45 + 0.6 * u) + 5 * Math.sin(i * 1.6 - t * 40), X = x + s * 190 * u, Y = y - 190 * u * k + 330 * u * u, q = Math.atan2(-190 * k + 660 * u, s * 190); a.push([X - Math.sin(q) * w, Y + Math.cos(q) * w]); b.unshift([X + Math.sin(q) * w, Y - Math.cos(q) * w]); } trace([...a, ...b]); G.fillStyle = c; G.fill(); if (ww === 30) line(5, '#2b62b5'); }
    for (let i = 0; i < 5; i++) { const u = (t * 1.9 + rnd(i + s * 9)) % 1; star(x + s * (120 + 240 * u), y - 40 + 420 * u * u, 26 * (1 - u) + 6, 0.9); }
  },
  knife(x, y, t, wob, smear) {
    G.save(); G.translate(x, y); G.rotate(wob); if (smear) { G.fillStyle = fall(0, -1500, 0, 0, 'rgba(255,255,255,0)', '#fff'); G.fillRect(-60, -1500, 140, 1500); }
    G.beginPath(); G.moveTo(-44, -560); G.lineTo(60, -560); G.lineTo(60, -20); G.quadraticCurveTo(50, 6, 24, 0); G.lineTo(-44, -90); G.closePath(); G.fillStyle = fall(-44, -560, 60, 0, '#fdfdff', '#8fa3cf', '#eef3ff', '#5a6a9c'); G.fill(); line(LINE);
    G.beginPath(); G.moveTo(-8, -550); G.lineTo(-8, -60); line(4, 'rgba(60,70,120,.6)'); G.beginPath(); G.roundRect(-36, -880, 88, 330, 26); G.fillStyle = fall(-36, 0, 52, 0, '#5b2440', '#2a0f22'); G.fill(); line(LINE); for (const q of [-800, -715, -630]) { oval(8, q, 10, 10); G.fillStyle = '#ffe08a'; G.fill(); }
    G.restore(); const g = (t * 0.9) % 1; star(x - 10, y - 540 + 500 * g, 70 * Math.sin(g * 3.14), 1);
  },
  slice(b, t, q) { const k = clamp(q / 0.30); G.save(); G.translate(mix(800, 965, k), k < 1 ? 1130 - 260 * Math.sin(Math.PI * k * 0.9) : 1230); G.rotate(k * 1.55); for (const s of [1, 0.74, 0.48, 0.22]) { oval(0, 0, 60 * s, 170 * s); if (s === 1) { G.fillStyle = '#fff0f8'; G.fill(); } line(s === 1 ? LINE : 4, s === 1 ? INK : '#d469a8'); } G.restore(); },
  burst(x, y, q) { for (let i = 0; i < 34; i++) { const a = -1.57 + (rnd(i) - 0.5) * 2.9, v = 700 + 1100 * rnd(i + 40); star(x + Math.cos(a) * v * q, y + Math.sin(a) * v * q + 1500 * q * q, 20 + 50 * rnd(i + 8), clamp(1.3 - 2 * q)); } },
  flash(q) { // two impact pictures: black on white, then one red slash
    G.fillStyle = q < 0.035 ? '#fff' : '#ff1f4b'; G.fillRect(0, 0, W, H); G.fillStyle = '#0a0612'; G.beginPath(); G.moveTo(900, -50); G.lineTo(1010, -50); G.lineTo(130, 1970); G.lineTo(90, 1970); G.fill();
  },
  after() { // bloom, and the frame a cinema would give it
    const s = this.small ||= Object.assign(document.createElement('canvas'), { width: 135, height: 240 }), g = s.getContext('2d'); g.filter = 'blur(3px) brightness(0.9)'; g.drawImage(G.canvas, 0, 0, 135, 240); G.save(); G.globalCompositeOperation = 'screen'; G.globalAlpha = 0.34; G.imageSmoothingQuality = 'high'; G.drawImage(s, 0, 0, W, H); G.restore();
  },
  words(list) { const txt = list.join(' '); G.save(); G.translate(W / 2, 1500); G.transform(1, 0, -0.16, 1, 0, 0); G.font = '900 92px "DejaVu Sans", sans-serif'; G.textAlign = 'center'; const k = Math.min(1, 960 / G.measureText(txt).width); G.scale(k, k); G.lineJoin = 'round'; G.strokeStyle = '#14081c'; G.lineWidth = 26; G.strokeText(txt, 0, 0); G.fillStyle = '#fff27a'; G.fillText(txt, 0, 0); G.restore(); },
};
