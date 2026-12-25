/** Bold cartoon: a fat uneven outline, flat color, one hard shadow, a new wall color for every shot. */
/* global G, W, H, KIND, trace, clamp, mix, ease, rnd, spring, mouthOf */
const INK = '#1d1029', LINE = 13;
const SKIN = { pip: ['#f0a765', '#d97f45', '#ffd3a0'], onion: ['#b0246b', '#7d1257', '#f05c9a'], sack: ['#efe0bf', '#d2b88d', '#fff6de'], bruno: ['#b5683a', '#8f4a28', '#dc9462'] };
const WALL = { onion: ['#ffc53d', '#ffb01f', '#e88a12'], pip: ['#23b5a6', '#189a90', '#0d6f70'], sack: ['#ff7a59', '#f5633f', '#c9432a'], chop: ['#ff4d6d', '#e8325a', '#b01c48'], love: ['#ff8fb8', '#ff79a8', '#d94f86'], cold: ['#8fd8ff', '#74c8f7', '#3c93cf'], dark: ['#2b1650', '#241145', '#180a30'], night: ['#27306f', '#202860', '#141a45'], dawn: ['#ffd98a', '#ffcb66', '#f0a050'] };
const PLAIN = ['sack', 'love', 'dark', 'cold'];
let set = 'onion';
const line = (w = LINE, c = INK) => { G.strokeStyle = c; G.lineWidth = w; G.lineJoin = G.lineCap = 'round'; G.stroke(); };
const oval = (x, y, a, b, r = 0) => { G.beginPath(); G.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b), r, 0, 7); };
const poly = (pts, c) => { G.beginPath(); pts.forEach((p, i) => (i ? G.lineTo(...p) : G.moveTo(...p))); G.closePath(); G.fillStyle = c; G.fill(); };

window.LOOK = {
  inside: {}, over: {},
  rate: 24,
  set(name, t, q) {
    set = name;
    const [a, b, d] = WALL[name], X = -400;
    poly([[-800, -800], [1900, -800], [1900, 2400], [-800, 2400]], a); // far past the frame, for the widest shots
    // Slanted light, a window, a shelf: shapes, not things
    poly([[-800, -800], [580, -800], [-60, 1200], [-800, 1200]], b);
    poly([[1013, -800], [1900, -800], [1900, 780], [560, 1200]], b);
    if (name === 'chop') { // speed: everything points at the blade
      for (let i = 0; i < 26; i++) { const an = i / 26 * 6.283 + 0.1, w = 0.05 + 0.05 * rnd(i + Math.floor(t * 12)); poly([[700, 700], [700 + 2000 * Math.cos(an), 700 + 2000 * Math.sin(an)], [700 + 2000 * Math.cos(an + w), 700 + 2000 * Math.sin(an + w)]], i % 2 ? d : '#ffd84d'); }
    } else if (!PLAIN.includes(name)) {
      G.save(); G.translate(name === 'pip' ? 30 : 0, 0);
      poly([[-300, 432], [470, 418], [470, 452], [-300, 470]], d);
      for (const [x, h, c] of [[60, 150, '#fff3d6'], [190, 205, SKIN.onion[2]], [330, 120, '#5a3bd1']]) { G.beginPath(); G.roundRect(x, 424 - h, 96, h, 16); G.fillStyle = c; G.fill(); G.beginPath(); G.roundRect(x + 10, 404 - h, 76, 28, 8); G.fillStyle = d; G.fill(); }
      G.restore();
      G.save(); G.translate(820, 210); G.rotate(0.03); G.fillStyle = '#fff3d6'; G.fillRect(0, 0, 270, 330); G.fillStyle = name === 'night' ? '#0d1236' : name === 'dawn' ? '#fff0b8' : d; G.fillRect(18, 18, 234, 294); if (name === 'night') { G.fillStyle = '#ffe9a8'; G.beginPath(); G.arc(75, 95, 38, 0, 7); G.fill(); } G.fillStyle = '#fff3d6'; G.fillRect(126, 0, 18, 330); G.fillRect(0, 150, 270, 18); G.restore();
    }
    poly([[X, 1130], [1500, 1096], [1500, 2400], [X, 2400]], '#5b2a86');
    poly([[X, 1130], [1500, 1096], [1500, 1136], [X, 1172]], '#8a4bc0');
    poly([[X, 1700], [1500, 1500], [1500, 2400], [X, 2400]], '#4a1f72');
    if (name === 'sack') { poly([[150, 1215], [940, 1190], [980, 1300], [110, 1330]], '#ffd84d'); poly([[110, 1330], [980, 1300], [980, 1372], [110, 1404]], '#e88a12'); }
  },
  body(b) {
    const [c, dark, light] = SKIN[b.who], { at, k, p } = b;
    // Shadow on the counter
    if (b.who !== 'sack') { G.save(); G.globalAlpha = 0.35; oval(p.x + 30 + (p.sx || 0), (p.floor ?? p.y) + 12, b.w * 1.15, 34); G.fillStyle = INK; G.fill(); G.restore(); }
    if (b.who === 'onion') for (const [a, l] of [[-0.5, 80], [-0.15, 125], [0.2, 110], [0.55, 70]]) {
      const [x, y] = at(a * 0.12, 0.97), r = b.turn(1) + a; G.beginPath(); G.moveTo(x, y + 14); G.quadraticCurveTo(x + Math.sin(r) * l * 0.4, y - l * 0.6, x + Math.sin(r) * l, y - Math.cos(r) * l); line(26); line(9, '#e7b25a');
    }
    trace(b.edge); G.fillStyle = c; G.fill();
    G.save(); trace(b.edge); G.clip();
    const sh = []; for (let i = 0; i <= 20; i++) sh.push(at(0.52 + 0.20 * Math.sin(i / 20 * 3.1), i / 20)); for (let i = 20; i >= 0; i--) sh.push(at(1.6, i / 20)); // the hard shadow
    trace(sh); G.fillStyle = dark; G.fill();
    if (b.who === 'onion') for (const u of [-0.80, -0.48, 0.46, 0.80]) { const q = []; for (let i = 0; i <= 12; i++) { const v = i / 12; q.push(at(u * k.prof(v) * (v < 0.7 ? 1 : 0.7), v)); } trace(q, false); line(6, u < 0 ? light : '#5d0b45'); }
    if (b.who === 'sack') { const [x, y] = at(0, 0.115); G.save(); G.translate(x, y); G.rotate(b.turn(0.1)); G.fillStyle = dark; G.font = '76px Lilita'; G.textAlign = 'center'; G.fillText('FLOUR', 0, 26); G.restore(); }
    const [hx, hy] = at(-0.56, b.who === 'onion' ? 0.52 : 0.74); oval(hx, hy, 20, 52, b.turn(0.6) + 0.45); G.fillStyle = light; G.fill();
    if (b.who === 'bruno') { const q = []; for (let i = 0; i <= 10; i++) { const u = -1 + i / 5; q.push(at(u, 0.20 + 0.03 * (1 - u * u))); } trace([...q, at(1.4, -0.1), at(-1.4, -0.1)]); G.fillStyle = '#fff'; G.fill(); line(LINE); }
    this.inside?.[b.who]?.(b); // a film's own characters: labels and stripes
    G.restore();
    trace(b.edge); line(LINE + 3);
    if (b.who === 'sack') { const l = [at(-0.70, 0.86), at(0, 0.845), at(0.70, 0.86)]; trace(l, false); line(40); trace(l, false); line(20, '#e8403a'); }
    if (p.cut) { // the clean face the knife left
      const [x, y] = at(p.cut, 0.35), r = b.turn(0.35), tall = 0.36 * b.h * Math.sqrt(1 - p.cut ** 2) + 12;
      for (const [s, f] of [[1, '#ffe3f0'], [0.76, null], [0.52, null], [0.26, '#ff9cc4']]) { oval(x, y, 58 * s, tall * s, r); if (f) { G.fillStyle = f; G.fill(); } line(s === 1 ? LINE + 1 : 7, s === 1 ? INK : '#d9488b'); }
    }
  },
  band(b) {
    const l = []; for (let i = 0; i <= 10; i++) { const u = -1 + i / 5; l.push(b.at(u * KIND.pip.prof(0.83) * 1.02, 0.83 - 0.035 * (1 - u * u))); }
    const [x, y] = b.at(0.64, 0.83), w = 12 * Math.sin(performance.now() * 0);
    for (const [a, e] of [[-0.55, 118], [0.05, 104]]) { const q = [[x, y], [x + 60, y + a * 60 - 14 + w], [x + e, y + a * 110], [x + e - 34, y + a * 110 + 40], [x + 40, y + a * 40 + 34]]; trace(q); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 2); }
    trace(l, false); line(62); trace(l, false); line(38, '#e8403a');
  },
  eye(R, p, lid, s, who) {
    oval(0, 0, R, R * 1.12); G.fillStyle = '#fff'; G.fill();
    G.save(); oval(0, 0, R, R * 1.12); G.clip();
    const wet = p.tear > 0 ? 6 * Math.sin(performance.now() * 0) : 0, r = R * 0.33;
    oval(p.lx * R * 0.46 - s * R * 0.16, -p.ly * R * 0.5 + wet + lid * R * 0.18, r, r * 1.12); G.fillStyle = INK; G.fill();
    oval(p.lx * R * 0.46 - s * R * 0.16 + r * 0.35, -p.ly * R * 0.5 + lid * R * 0.18 - r * 0.42, r * 0.30, r * 0.30); G.fillStyle = '#fff'; G.fill();
    if (p.tear > 0) { oval(0, R * 1.25, R * 1.1, R * 0.55); G.fillStyle = '#7fdcff'; G.fill(); }
    if (lid > 0.02) { const y = mix(-R * 1.2, R * 1.15, lid); G.save(); G.rotate(s * p.ba * 0.5); G.beginPath(); G.rect(-R * 2, -R * 3, R * 4, y + R * 3); G.fillStyle = SKIN[who][1]; G.fill(); line(LINE); G.restore(); }
    G.restore();
    oval(0, 0, R, R * 1.12); line(LINE);
    if (who === 'onion' || KIND[who].lash) for (const a of [0.15, 0.5]) { G.beginPath(); const e = [s * R * Math.cos(a), -R * 1.12 * Math.sin(a) * (lid > 0.6 ? 0.1 : 1)]; G.moveTo(...e); G.lineTo(e[0] + s * 26, e[1] - 20); line(LINE - 2); }
  },
  brow(x, y, a, w, s, who) { G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); G.moveTo(-w * 0.62, 5); G.quadraticCurveTo(0, -20, w * 0.62, 5); line(who === 'bruno' ? 36 : 25); G.restore(); },
  mouth(w, open, smile, who) {
    if (open < 7) { G.beginPath(); G.moveTo(-w * 0.62, -smile * 0.7); G.quadraticCurveTo(0, smile * 1.5, w * 0.62, -smile * 0.7); line(LINE); return; }
    const shape = () => { G.beginPath(); G.moveTo(-w, -smile * 0.8); G.quadraticCurveTo(0, smile * 0.5 - open * 0.25, w, -smile * 0.8); G.bezierCurveTo(w * 0.95, open * 1.35 + 8, -w * 0.95, open * 1.35 + 8, -w, -smile * 0.8); G.closePath(); };
    shape(); G.fillStyle = '#5a0b2c'; G.fill(); G.save(); shape(); G.clip();
    oval(w * 0.1, open * 1.12, w * 0.62, open * 0.55); G.fillStyle = '#ff5d73'; G.fill();
    G.beginPath(); G.roundRect(-w * 0.72, -open * 0.45 - smile * 0.3, w * 1.44, open * 0.55 + smile * 0.12, 10); G.fillStyle = '#fff'; G.fill(); G.restore(); shape(); line(LINE);
  },
  limb(pts) { G.beginPath(); G.moveTo(...pts[0]); G.quadraticCurveTo(...pts[1], ...pts[2]); line(27); },
  hand(g) {
    const f = (x, y, a, l, w = 25) => { G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); G.moveTo(0, 0); G.lineTo(l, 0); line(w + 22); G.restore(); };
    const F = g === 'open' ? [[24, -20, -0.55, 40], [30, 0, -0.05, 48], [24, 20, 0.45, 40], [0, -26, -1.5, 32]] : g === 'point' ? [[22, -23, -0.02, 72], [-8, -26, -1.7, 26]] : [[6, -26, -0.6, 14]];
    F.forEach((a) => f(...a)); oval(8, 0, 42, 40); line(22); 
    F.forEach(([x, y, a, l]) => { G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); G.moveTo(-12, 0); G.lineTo(l, 0); line(25, '#fff'); G.restore(); });
    oval(8, 0, 40, 38); G.fillStyle = '#fff'; G.fill();
    if (g === 'point') for (const y of [0, 14, 27]) { G.beginPath(); G.moveTo(26, y); G.quadraticCurveTo(46, y - 2, 46, y + 6); line(7); }
    else if (g !== 'open') for (const y of [-6, 12]) { G.beginPath(); G.moveTo(30, y); G.lineTo(48, y); line(7); }
  },
  shoe() { G.beginPath(); G.moveTo(-30, 14); G.quadraticCurveTo(-30, -30, 14, -24); G.quadraticCurveTo(74, -18, 74, 14); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE); },
  stream(x, y, s, k, t) {
    const n = 14, pts = [], out = [], reach = Math.min(1.45, 0.30 + k * 1.1);
    for (let i = 0; i <= n; i++) { // up, out and over, like a garden hose
      const u = i / n * reach, w = 15 + 13 * u + 5 * Math.sin(i * 1.4 - t * 34), X = x + s * 175 * u, Y = y - 210 * u * k + 330 * u * u, a = Math.atan2(-210 * k + 660 * u, s * 175);
      pts.push([X - Math.sin(a) * w, Y + Math.cos(a) * w]); out.unshift([X + Math.sin(a) * w, Y - Math.cos(a) * w]);
    }
    trace([...pts, ...out]); G.fillStyle = '#7fdcff'; G.fill(); line(LINE - 2);
    for (let i = 0; i < 3 * k; i++) { const u = (t * 2.1 + rnd(i + s * 9)) % 1; const X = x + s * (120 + 190 * u), Y = y - 60 + 420 * u * u; G.beginPath(); G.moveTo(X, Y - 24); G.quadraticCurveTo(X + 22, Y + 12, X, Y + 16); G.quadraticCurveTo(X - 22, Y + 12, X, Y - 24); G.fillStyle = '#d6f6ff'; G.fill(); line(8); }
  },
  knife(x, y, t, wob, smear) {
    G.save(); G.translate(x, y); G.rotate(wob);
    if (smear) { poly([[-46, -1500], [66, -1500], [66, 0], [-30, 0]], '#eef3ff'); G.globalAlpha = 0.7; }
    G.beginPath(); G.moveTo(-44, -560); G.lineTo(60, -560); G.lineTo(60, -20); G.quadraticCurveTo(50, 6, 24, 0); G.lineTo(-44, -90); G.closePath(); G.fillStyle = '#dfe8f5'; G.fill(); line(LINE + 2);
    poly([[-34, -550], [-4, -550], [-4, -62], [-34, -96]], '#fff');
    G.beginPath(); G.roundRect(-36, -880, 88, 330, 30); G.fillStyle = '#e8403a'; G.fill(); line(LINE + 2);
    for (const q of [-800, -715, -630]) { oval(8, q, 13, 13); G.fillStyle = '#ffd84d'; G.fill(); line(7); }
    G.restore();
  },
  slice(b, t, q) {
    const k = clamp(q / 0.30), x = mix(800, 965, k), y = 1190 - 60 - 260 * Math.sin(Math.PI * Math.min(1, k * 0.9)) * (k < 1) + (k >= 1 ? 40 : 0);
    G.save(); G.translate(x, y); G.rotate(k * 1.55 + 0); oval(0, 0, 60, 168); G.fillStyle = '#ffe3f0'; G.fill(); line(LINE + 2, INK);
    for (const s of [0.72, 0.44, 0.18]) { oval(0, 0, 60 * s, 168 * s); line(7, '#d9488b'); } G.restore();
  },
  burst(x, y, q) {
    for (let i = 0; i < 26; i++) { const a = -1.57 + (rnd(i) - 0.5) * 2.9, v = 700 + 1000 * rnd(i + 40), X = x + Math.cos(a) * v * q, Y = y + Math.sin(a) * v * q + 1700 * q * q, r = (13 + 22 * rnd(i + 80)) * clamp(1.25 - q); oval(X, Y, r * 0.8, r * 1.2, Math.atan2(Math.sin(a) * v + 3400 * q, Math.cos(a) * v) - 1.57); G.fillStyle = i % 3 ? '#7fdcff' : '#e9ffd0'; G.fill(); line(8); }
  },
  flash(q) { G.fillStyle = q < 0.04 ? '#fff' : INK; G.globalCompositeOperation = q < 0.04 ? 'source-over' : 'difference'; if (q < 0.04) { G.globalAlpha = 0.85; G.fillRect(0, 0, W, H); } G.globalAlpha = 1; G.globalCompositeOperation = 'source-over'; },
  words(list, q) { // between x 90 and 890: past that the app crops them or lays its buttons over them
    const pop = 1 + 0.14 * Math.exp(-16 * q) * Math.cos(20 * q); G.save(); G.translate(490, 1470); G.rotate(-0.025); G.font = '118px Lilita'; G.textAlign = 'center'; G.lineJoin = 'round';
    const up = list.map((w) => w.toUpperCase()), wide = (l) => G.measureText(l.join(' ')).width;
    let rows = [up]; // a long one goes on two lines instead of getting too small to read
    if (up.length > 1 && wide(up) > 920) rows = up.slice(1).map((_, i) => [up.slice(0, i + 1), up.slice(i + 1)]).sort((x, y) => Math.max(...x.map(wide)) - Math.max(...y.map(wide)))[0];
    const w = Math.max(...rows.map(wide)), k = Math.min(pop * Math.min(rows.length > 1 ? 0.86 : 1, 740 / w), 760 / w); G.scale(k, k); if (rows.length > 1) G.translate(0, 30);
    const each = (f) => rows.forEach((r, i) => f(r.join(' '), (i - rows.length + 1) * 122));
    G.fillStyle = INK; G.strokeStyle = INK; G.lineWidth = 44; each((r, y) => { G.strokeText(r, 8, y + 14); G.strokeText(r, 0, y); }); G.fillStyle = '#ffd84d'; each((r, y) => G.fillText(r, 0, y)); G.restore();
  },
};
