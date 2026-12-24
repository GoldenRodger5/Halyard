/**
 * The Spot, in the bold cartoon. Cheddar has something on him. Everybody is very calm about it.
 * Needs props.js, and xmas.js for the lights. Words and silences are in scene3d/toon_spot.lines.json, facts in facts/pip-n5-spot.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, L, over, part, box, say, place, pin, wrap, note, rays, PIP, HIP, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = () => true; // the Christmas lights come down after January 6

// ── The cheeses ───────────────────────────────────────────────────────────
const block = (v) => (v < 0.04 ? 0.93 : v > 0.96 ? 0.93 : 1), wheel = (v) => 0.80 + 0.20 * Math.sqrt(Math.max(0, 1 - ((v - 0.5) / 0.5) ** 2)), chunk = (v) => mix(1, 0.80, v) * (v > 0.95 ? 0.94 : 1);
Object.assign(KIND, { cheddar: { w: 225, h: 610, prof: block, eye: 0.62, er: 76, gap: 80, mouth: 0.36 }, brie: { w: 300, h: 440, prof: wheel, eye: 0.62, er: 70, gap: 74, mouth: 0.30, lash: 1 }, bluecheese: { w: 270, h: 560, prof: chunk, eye: 0.62, er: 78, gap: 82, mouth: 0.36 } });
Object.assign(SKIN, { cheddar: ['#ff9f2e', '#e07a12', '#ffc873'], brie: ['#fff6e2', '#e6d3ae', '#ffffff'], bluecheese: ['#f3f1e4', '#cfcdb9', '#ffffff'] });
const fuzz = (x, y, r, t = 0, c = '#8fa39a', c2 = '#64796f') => { G.beginPath(); for (let i = 0; i <= 22; i++) { const a = i / 22 * 6.283, q = r * (1 + 0.14 * (i % 2) + 0.03 * Math.sin(t * 5 + i)); G[i ? 'lineTo' : 'moveTo'](x + q * Math.cos(a), y + q * 0.9 * Math.sin(a)); } G.closePath(); G.fillStyle = c; G.fill(); line(LINE - 5); oval(x - r * 0.2, y + r * 0.05, r * 0.42, r * 0.36); G.fillStyle = c2; G.fill(); };
LOOK.inside.cheddar = (b, t) => { wrap(b, -0.1, 0.12, '#e8403a'); if (b.p.snipped) { const q = [b.at(1.4, 0.98), b.at(0.42, 0.98), b.at(0.42, 0.76), b.at(1.4, 0.76)]; trace(q); G.fillStyle = b.p.wall || '#8fd8ff'; G.fill(); line(LINE); } else { const [x, y] = b.at(0.70, 0.87); fuzz(x, y, 46, t); } };
LOOK.inside.brie = (b, t) => { for (const [u, v] of [[-0.6, 0.14], [0.5, 0.10], [-0.75, 0.55], [0.1, 0.92]]) { const [x, y] = b.at(u, v); oval(x, y, 20, 9); G.fillStyle = '#e6d3ae'; G.fill(); } if (!b.p.clean) { const [x, y] = b.at(0.66, 0.36); fuzz(x, y, 60, t); } };
LOOK.over.brie = (b) => { const d = b.p.shades || 0; if (d > 1.5) return; pin(b, 0.10 * b.p.lx, KIND.brie.eye - 0.02 + 0.30 * d, () => { for (const s of [-1, 1]) { oval(s * 74, 0, 82, 66); G.fillStyle = '#2b1c33'; G.fill(); line(LINE); poly([[s * 74 - 34, -34], [s * 74 - 6, -38], [s * 74 - 38, 32], [s * 74 - 56, 22]], '#7a5ab0'); } G.beginPath(); G.moveTo(-10, -12); G.lineTo(10, -12); line(LINE); }); pin(b, 0, 0.17, () => { for (let i = -5; i <= 5; i++) { oval(i * 44, 20 - i * i * 1.6, 25, 25); G.fillStyle = '#e8325a'; G.fill(); line(7); } }); };
LOOK.inside.bluecheese = (b, t) => { [[-0.62, 0.86, 44], [0.55, 0.88, 34], [0.78, 0.55, 40], [-0.82, 0.45, 36], [-0.45, 0.16, 48], [0.35, 0.13, 40], [0.05, 0.93, 26]].forEach(([u, v, r]) => { const [x, y] = b.at(u, v); fuzz(x, y, r, t, '#4f8fe0', '#2d5fb0'); }); };
LOOK.over.pearl = (b) => { pin(b, 0, 0.09, () => { for (let i = -4; i <= 4; i++) { oval(i * 40, 26 - i * i * 2.4, 22, 22); G.fillStyle = '#fff'; G.fill(); line(7); } }); if (b.p.jam) { const [x, y] = b.at(0.55, 0.36); oval(x, y, 24, 20); G.fillStyle = '#c81f3c'; G.fill(); line(7); oval(x - 7, y - 6, 6, 5); G.fillStyle = '#ff9fb0'; G.fill(); } };
const cap = (b) => { if (!b.p.doc) return; wrap(b, 0.70, 0.76, '#dfe6f2'); pin(b, 0, 0.735, () => { oval(0, 0, 54, 54); G.fillStyle = '#fff'; G.fill(); line(LINE - 1); oval(0, 0, 26, 26); G.fillStyle = '#9fd4f7'; G.fill(); line(7); }); };
const pipOver = LOOK.over.pip; LOOK.over.pip = (b, t) => { if (pipOver) pipOver(b, t); cap(b); };
Object.assign(WALL, { ward: ['#bfeee6', '#aee4db', '#6fb8ac'], hush: ['#4a4a86', '#4a4a86', '#2d2d5c'] });
PLAIN.push('ward', 'hush');

const lamp = (t) => { LOOK.set('ward', t); poly([[330, 150], [750, 150], [1050, 1240], [30, 1240]], '#e6fffb'); box(500, -300, 80, 330, 0, '#9fb0cf', LINE); G.beginPath(); G.moveTo(300, 150); G.quadraticCurveTo(540, -110, 780, 150); G.closePath(); G.fillStyle = '#dfe6f2'; G.fill(); line(LINE + 3); oval(540, 150, 240, 34); G.fillStyle = '#fff7c2'; G.fill(); line(LINE - 1); };
const sheet = (y = 1130) => { G.beginPath(); G.moveTo(-300, y); G.quadraticCurveTo(540, y - 50, 1400, y); G.lineTo(1400, 2600); G.lineTo(-300, 2600); G.closePath(); G.fillStyle = '#7fd0c4'; G.fill(); line(LINE + 2); for (const x of [180, 520, 860]) { G.beginPath(); G.moveTo(x, y + 70); G.quadraticCurveTo(x + 40, y + 200, x - 10, y + 330); line(9, '#5faea2'); } };
const sign = (x, y, a, k) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-320, -130, 640, 260, 14, '#fffaf0', LINE); say("I'M COOKING", 0, 4, 96, '#e8325a'); say('dinner party, tomorrow', 0, 84, 62, INK, 'Caveat'); G.restore(); };
const mirror = (x, y, w, h, body) => { G.save(); box(x - w / 2 - 30, y - h / 2 - 30, w + 60, h + 60, 60, '#c98a4b', LINE + 2); G.beginPath(); G.roundRect(x - w / 2, y - h / 2, w, h, 40); G.save(); G.clip(); G.fillStyle = '#cfeaff'; G.fillRect(x - w, y - h, w * 2, h * 2); body(); poly([[x - w * 0.42, y - h / 2], [x - w * 0.18, y - h / 2], [x - w * 0.46, y + h / 2], [x - w * 0.70, y + h / 2]], '#ffffff66'); G.restore(); G.beginPath(); G.roundRect(x - w / 2, y - h / 2, w, h, 40); line(LINE); G.restore(); };
const scissors = (x, y, a, k, open) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); for (const s of [-1, 1]) { G.save(); G.rotate(s * 0.34 * open); poly([[s * -4, 0], [s * 30, -20], [s * 6, -300]], '#dfe6f2'); G.beginPath(); G.moveTo(s * -4, 0); G.lineTo(s * 30, -20); G.lineTo(s * 6, -300); G.closePath(); line(LINE - 1); oval(-s * 56, 120, 52, 70, s * 0.3); line(38); line(20, '#e8325a'); G.beginPath(); G.moveTo(0, 0); G.lineTo(-s * 38, 60); line(26); G.restore(); } oval(0, 0, 14, 14); G.fillStyle = INK; G.fill(); G.restore(); };
/** One inch, on every side of the thing and under it. */
const ruler = (x0, y0, x1, y1, u) => { if (u <= 0) return; const x = mix(x0, x1, u), y = mix(y0, y1, u), n = Math.hypot(x1 - x0, y1 - y0), dx = (y1 - y0) / n * 20, dy = -(x1 - x0) / n * 20; G.beginPath(); G.moveTo(x0, y0); G.lineTo(x, y); line(14, INK); for (const [a, b] of [[x0, y0], [x, y]]) { G.beginPath(); G.moveTo(a - dx, b - dy); G.lineTo(a + dx, b + dy); line(14); } };
const CHED = { x: 540, y: 1190 }, BRIE = { x: 540, y: 1190 };

const LIST = [
  ['what', 0, function whatIsThat(t) {
    const l = L(0), m = part(0);
    camera(mix(1.0, 1.08, ease(t, 0, over(1))), 540, 860, () => { LOOK.set('pip', t); sign(330, 420, -0.05, 0.8);
      place(690, 1220, 0.98, () => actor('cheddar', t, [[0, { ...CHED, lid: 0.35, smile: 1, lx: -0.4, ...HIP, rh: [1.4, 0.75], rg: 'open' }], [L(1), { smile: 0.2, lid: 0.1, lx: -0.8, rh: [1.18, 0.2] }]]));
      place(250, 1290, 0.80, () => actor('pearl', t, [[0, { ...PIP, lx: 0.8, ly: -0.5, lid: 0.1, bh: 0.6, smile: -0.4, lh: [-0.4, 0.12], rh: [1.2, 0.60], rg: 'point' }], [m(0.6), { rot: -0.08 }]])); });
  }],
  ['panic', () => L(2) - 0.20, function nobodyPanic(t) {
    const l = L(2);
    camera(1.26, 540, 850, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.05, bh: 0.5, lh: [-1.2, 0.2], rh: [1.2, 0.2] }], [l, { lh: [-1.15, 0.45], rh: [1.15, 0.45], lid: 0.25 }]]); });
  }],
  ['spot', () => L(3) - 0.03, function gotASpot(t) {
    const l = L(3);
    camera(1.28, 540, 850, () => { G.fillStyle = '#e8325a'; G.fillRect(-400, -400, 1900, 2800); rays(540, 860, t, '#ff5d73', '#ff5d73'); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.17, mw: 1.5, loud: 1.5, bh: 1, ba: 0.5, lid: 0, lh: [-0.90, 0.84], rh: [0.90, 0.84] }]]); }, 12, t);
  }],
  ['doc', () => over(3) + 0.05, function doc(t, q, s) { // smash to the ward
    const l = L(4), m = part(4);
    camera(0.97 + 0.04 * q, 580, 870, () => { lamp(t); place(390, 1200, 0.94, () => actor('cheddar', t, [[s, { ...CHED, lid: 0.3, ba: 0.4, bh: 0.4, smile: -0.3, lx: 0.8, lh: [-1.0, 0.4], rh: [1.0, 0.4] }], [m(0.5), { rh: [1.3, 0.55], rg: 'open' }]])); sheet(); place(870, 1310, 0.76, () => actor('pip', t, [[s, { ...PIP, doc: 1, lx: -0.8, lid: 0.35, lh: [-1.0, 0.25], rh: [1.0, 0.1] }]])); });
  }],
  ['egg', () => L(5) - 0.14, function imAnEgg(t) {
    const l = L(5), m = part(5);
    camera(1.22, 540, 850, () => { LOOK.set('ward', t); actor('pip', t, [[l - 0.3, { ...PIP, doc: 1, ...HIP, lid: 0.35 }], [m(0.55), { lid: 0.48, rh: [0.35, 0.15], rg: 'point', rot: 0.04 }]]); });
  }],
  ['long', () => L(6) - 0.04, function howLong(t) {
    const l = L(6);
    camera(1.18, 540, 830, () => { lamp(t); actor('cheddar', t, [[l - 0.2, { ...CHED }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.9, ba: 0.4, lid: 0, lx: 0.7, lh: [-1.35, 0.75], rh: [1.35, 0.75] }]]); sheet(1190); });
  }],
  ['mold', () => over(6) + 0.10, function itsMold(t, q, s) { // closer than anybody wanted
    const l = L(7);
    camera(1.0 + 0.08 * q, 540, 860, () => { G.fillStyle = '#ff9f2e'; G.fillRect(-300, -300, 1700, 2600); poly([[-300, 1240], [1400, 1180], [1400, 2600], [-300, 2600]], '#e07a12'); fuzz(540, 800, 250 + 10 * Math.sin(t * 3), t); for (const [x, y] of [[470, 770], [620, 760]]) { oval(x, y, 44, 50); G.fillStyle = '#fff'; G.fill(); line(LINE - 2); oval(x + 10 * Math.sin(t * 2), y + 6, 16, 18); G.fillStyle = INK; G.fill(); } G.beginPath(); G.moveTo(500, 880); G.quadraticCurveTo(545, 912, 590, 876); line(LINE - 2); G.save(); G.lineWidth = 60; G.beginPath(); G.arc(540, 800, 430, 0, 7); line(76); line(46, '#8a93a8'); G.restore(); G.save(); G.translate(880, 1120); G.rotate(-0.78); box(-34, 0, 68, 420, 30, '#c98a4b', LINE + 2); G.restore(); });
  }],
  ['throw', () => L(8) - 0.04, function throwHim(t) {
    const l = L(8);
    camera(1.24, 540, 850, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.5, ba: -0.5, lid: 0, rh: [1.42, 0.65], rg: 'point', lh: [-1.18, 0.12], lg: 'hip' }]]); });
  }],
  ['hard', () => L(9) - 0.04, function hardCheese(t) {
    const l = L(9), m = part(9);
    camera(1.00, 540, 870, () => { lamp(t); place(760, 1220, 0.88, () => actor('cheddar', t, [[l - 0.2, { ...CHED, lid: 0, lx: -0.8, ba: 0.4, smile: -0.4 }], [m(0.40), { lid: 0.4, smile: 0.4, lx: 0.2 }]])); place(250, 1280, 0.84, () => actor('pip', t, [[l - 0.2, { ...PIP, doc: 1 }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.7, lh: [-1.3, 0.85], rh: [1.2, 0.60], rg: 'open', lx: -0.5 }], [m(0.22), { lx: 0.8, rh: [1.30, 0.45], rg: 'point' }], [m(0.5), { rh: [1.25, 0.62], rg: 'fist' }], [m(0.72), { rh: [1.25, 0.50], rg: 'fist' }]])); });
  }],
  ['closed', () => L(10) - 0.18, function closedOff(t) {
    const l = L(10), m = part(10);
    camera(1.24, 540, 820, () => { LOOK.set('ward', t); actor('cheddar', t, [[l - 0.3, { ...CHED, lid: 0.35, lx: -0.5, smile: -0.1 }], [l, { ly: 0.5, lh: [0.2, 0.22], rh: [-0.2, 0.26], lg: 'fist', rg: 'fist' }], [m(0.7), { ly: 0, lx: 0.4, lid: 0.45 }]]); });
  }],
  ['inch', () => L(11) - 0.14, function anInch(t) { // the one fact
    const m = part(11), X = 560, Y = 640, R = 78, D = 210, u = (a) => ease(t, m(a), m(a) + 0.35), cut = u(0.80);
    camera(1.0, 540, 860, () => { LOOK.set('ward', t); poly([[120, 430], [1000, 430], [1000, 1330], [120, 1330]], '#ff9f2e'); G.beginPath(); G.rect(120, 430, 880, 900); line(LINE + 4); poly([[120, 1220], [1000, 1220], [1000, 1330], [120, 1330]], '#e8403a'); G.beginPath(); G.moveTo(120, 1220); G.lineTo(1000, 1220); line(LINE);
      G.save(); G.beginPath(); G.rect(120, 430, 880, 900); G.clip(); fuzz(X, 470, R, t); G.beginPath(); G.moveTo(X, 540); for (const [a, b] of [[-26, 580], [10, 610], [-8, 640]]) G.lineTo(X + a, b); line(12, '#64796f'); G.restore();
      ruler(X - R, 490, X - R - D, 490, u(0.25)); ruler(X + R, 490, X + R + D, 490, u(0.32)); ruler(X, 660, X, 660 + D, u(0.62)); if (t > m(0.36)) say('1 inch', X - R - D / 2, 440 + 160, 84, INK, 'Caveat'); if (t > m(0.36)) say('1 inch', X + R + D / 2, 440 + 160, 84, INK, 'Caveat'); if (t > m(0.70)) say('1 inch', X + 120, 790, 84, INK, 'Caveat');
      if (cut > 0) { G.save(); G.setLineDash([34, 26]); G.beginPath(); G.moveTo(X - R - D, 430); G.lineTo(X - R - D, mix(430, 660 + D, cut)); G.moveTo(X + R + D, 430); G.lineTo(X + R + D, mix(430, 660 + D, cut)); G.moveTo(X - (R + D) * cut, 660 + D); G.lineTo(X + (R + D) * cut, 660 + D); G.strokeStyle = '#fff'; G.lineWidth = 16; G.stroke(); G.restore(); }
    });
  }],
  ['side', () => L(12) - 0.03, function goodSide(t) {
    const l = L(12), m = part(12);
    camera(1.22, 540, 820, () => { lamp(t); actor('cheddar', t, [[l - 0.2, { ...CHED }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.8, lid: 0, ba: 0.4, rh: [0.98, 1.0], lh: [-1.3, 0.6] }], [m(0.5), { rot: -0.08, lx: 0.8 }]]); });
  }],
  ['snip', () => over(12) + 0.08, function snip(t, q, s) {
    const u = (t - s) * 3.2, open = Math.abs(Math.cos(u * 3.14)); const l = L(13);
    if (t < s + 0.62) camera(1.0, 540, 860, () => { LOOK.set('ward', t); poly([[540, 760], [1500, 760], [1500, 2600], [540, 2600]], '#ff9f2e'); G.beginPath(); G.moveTo(540, 2600); G.lineTo(540, 760); G.lineTo(1500, 760); line(LINE + 6); fuzz(900, 800, 130, t); scissors(340, 1120, 0.95, 1.7, open); });
    else camera(1.04, 540, 870, () => { LOOK.set('pip', t); mirror(770, 760, 430, 820, () => place(800, 1160, 0.78, () => actor('cheddar', t, [[s, { ...CHED, snipped: 1, wall: '#cfeaff', lx: -0.7, lid: 0.3, smile: 0.7, ...HIP }], [l, { rot: -0.10, lid: 0.45, br: 0.9 }]]), -1)); place(270, 1330, 0.90, () => actor('cheddar', t, [[s, { ...CHED, snipped: 1, wall: '#23b5a6', lx: 0.8, lid: 0.3, smile: 0.7, ...HIP }], [l, { rot: 0.08, lid: 0.45, br: 0.9 }]])); });
  }],
  ['great', () => L(14) - 0.10, function youLookGreat(t, q) { // and he has just invited an ingredient
    const l = L(14), m = part(14);
    camera(0.98 + 0.03 * q, 560, 870, () => { LOOK.set('green', t, 'bare'); sign(540, 330, -0.03, 0.86); place(800, 1230, 0.86, () => actor('cheddar', t, [[l - 0.3, { ...CHED, snipped: 1, wall: '#1fa873', lid: 0.3, smile: 0.7, lx: -0.7, ...HIP }], [m(0.72), { lid: 0, bh: 0.9, smile: 1, sq: 0.10, lh: [-0.9, 0.12], rh: [1.25, 0.6], rg: 'open' }]])); place(280, 1270, 0.88, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.7 }], [l, { sq: 0.08, smile: 1, bh: 0.5, lh: [-1.25, 0.6], rh: [1.2, 0.5] }], [m(0.30), { lx: 0.3, ly: 0.8, rh: [1.15, 0.98], rg: 'point', lh: [-1.2, 0.12], lg: 'hip', rot: 0.04 }], [m(0.72), { lx: 0.8, ly: 0, rh: [1.3, 0.42], rg: 'point' }]])); });
  }],
  ['brie', () => over(14) + 0.14, function brieEnters(t, q, s) {
    const l = L(15), m = part(15), go = ease(t, s, s + 0.7);
    camera(1.10 + 0.05 * q, 540, 880, () => { LOOK.set('pink', t); place(mix(-420, 540, go), 1230, 1.12, () => actor('brie', t, [[s, { ...BRIE, shades: 0, smile: 0.4, lid: 0.3, rh: [1.18, 0.7], rg: 'open', lh: [-1.18, 0.12], lg: 'hip' }], [l, { rot: -0.05 }], [m(0.35), { shades: 1, lid: 0.45, rh: [0.9, 0.72], rg: 'fist' }], [m(0.75), { lh: [-0.75, 0.98], lg: 'point', smile: -0.1 }]])); });
  }],
  ['go', () => L(16) - 0.22, function haveToGo(t) {
    const l = L(16);
    camera(1.24, 540, 850, () => { LOOK.set('ward', t); actor('pip', t, [[l - 0.3, { ...PIP, doc: 1, lid: 0.2, ba: 0.3 }], [l, { lid: 0.42, smile: -0.4, rh: [1.38, 0.45], rg: 'point' }]]); });
  }],
  ['made', () => L(17) - 0.04, function madeOfMold(t) {
    const l = L(17);
    camera(1.24, 540, 900, () => { LOOK.set('pink', t); actor('brie', t, [[l - 0.2, { ...BRIE, shades: 1 }], [l, { sq: 0.14, mw: 1.35, loud: 1.35, lid: 0, bh: 0.8, lh: [-0.2, 0.12], rh: [1.3, 0.8] }]]); });
  }],
  ['else', () => L(18) - 0.10, function somebodyElses(t) {
    const l = L(18), m = part(18);
    camera(1.18, 540, 860, () => { LOOK.set('ward', t); actor('pip', t, [[l - 0.3, { ...PIP, doc: 1, ...HIP, lid: 0.3 }], [m(0.10), { rh: [1.3, 0.35], rg: 'open', lx: 0.5 }], [m(0.52), { lx: -0.6, lid: 0.44, lh: [-1.35, 0.6], lg: 'point', rot: -0.05, br: 0.8 }]]); });
  }],
  ['gasp', () => over(18) + 0.10, function gasp(t, q, s) {
    camera(0.97, 555, 870, () => { LOOK.set('gold', t); for (const [who, x, y, k, i] of [['pearl', 210, 1230, 0.74, 0], ['cheddar', 540, 1200, 0.80, 1], ['bruno', 870, 1230, 0.76, 2]]) place(x, y, k, () => actor(who, t, [[s - 0.3, { ...PIP, snipped: 1, wall: '#ffc53d', lx: 0, lid: 0.3 }], [s + 0.05 * i, { sq: 0.12, lid: 0, bh: 1, lx: 0.4, smile: -0.8, lh: [-0.35, 0.18], rh: [0.35, 0.18] }]])); });
  }],
  ['weekend', () => L(19) - 0.24, function oneWeekend(t) {
    const l = L(19);
    camera(1.26, 540, 900, () => { LOOK.set('pink', t); actor('brie', t, [[l - 0.4, { ...BRIE, shades: 1, lid: 0.35, lx: -0.8, smile: -0.2, lh: [-1.1, 0.12], rh: [1.1, 0.12] }], [l, { lx: 0.7, ly: -0.4, lid: 0.45 }]]); });
  }],
  ['soft', () => L(20) - 0.06, function youreSoft(t) { // hers has roots
    const l = L(20), m = part(20), dig = ease(t, m(0.30), m(0.95));
    camera(1.0 + 0.04 * dig, 540, 860, () => { LOOK.set('ward', t); G.save(); G.beginPath(); G.roundRect(90, 560, 900, 720, 120); G.fillStyle = '#fff1c4'; G.fill(); G.clip(); G.fillStyle = '#fffdf4'; G.fillRect(0, 520, 1100, 110); G.fillRect(0, 1210, 1100, 110); for (let i = 0; i < 9; i++) { const a = 0.25 + i * 0.33, n = dig * (330 + 230 * rnd(i)); G.beginPath(); G.moveTo(540, 600); for (let j = 1; j <= 8; j++) G.lineTo(540 + Math.cos(a) * n * j / 8 + 16 * Math.sin(j * 2 + i), 600 + Math.abs(Math.sin(a)) * n * j / 8); line(20, '#64796f'); line(9, '#8fa39a'); } G.restore(); G.beginPath(); G.roundRect(90, 560, 900, 720, 120); line(LINE + 4); fuzz(540, 566, 100, t); });
    note(['soft cheese:', 'the whole thing goes'], t, m(0.55), 540, 300);
  }],
  ['paris', () => L(21) - 0.40, function paris(t, q, s) {
    const l = L(21), m = part(21);
    camera(1.12, 540, 880, () => { LOOK.set('pink', t); G.save(); G.translate(870, 1250); G.beginPath(); G.roundRect(-44, -150, 88, 60, 24); line(LINE + 2); box(-120, -110, 240, 180, 24, '#7b3fc0', LINE + 1); G.restore(); actor('brie', t, [[s, { ...BRIE, x: 480, shades: 1, lid: 0.45, lx: 0.2, ly: 0.3, smile: 0, lh: [-1.18, 0.12], lg: 'hip', rh: [1.1, 0.12] }], [l, { rot: 0.05, ly: -0.5 }], [m(0.55), { shades: 0, ly: 0, smile: 0.7, rh: [0.9, 0.72], rg: 'fist' }]]); });
  }],
  ['leave', () => over(21) + 0.08, function leave(t, q, s) {
    const u = clamp((t - s) / 0.75);
    camera(1.0, 540, 880, () => { LOOK.set('pink', t); place(mix(560, 1500, ease(u, 0, 1)), 1210 - 20 * Math.abs(Math.sin(t * 9)), 1.0, () => actor('brie', t, [[s, { ...BRIE, shades: 0, smile: 0.7, rot: 0.08, rh: [1.3, 0.6], lh: [-1.2, 0.95], lg: 'open' }]])); for (let i = 0; i < 3; i++) { G.save(); G.translate(200 + i * 210, 560 + 60 * Math.sin(i * 2)); G.rotate(t + i); poly([[0, -30], [9, -8], [30, 0], [9, 8], [0, 30], [-9, 8], [-30, 0], [-9, -8]], '#fff'); G.restore(); } });
  }],
  ['me', () => over(21) + 0.80, function isThereSomething(t, q, s) { // the quiet one
    const l = L(22);
    camera(1.06 + 0.06 * q, 540, 870, () => { LOOK.set('hush', t); mirror(740, 760, 440, 820, () => place(770, 1190, 0.84, () => actor('pearl', t, [[s, { ...PIP, jam: 1, lid: 0.1, ba: 0.5, bh: 0.5, smile: -0.5, lx: 0.5, lh: [-0.9, 0.1], rh: [0.9, 0.1] }]]), -1)); place(250, 1350, 0.90, () => actor('pearl', t, [[s, { ...PIP, jam: 1, lid: 0.15, ba: 0.5, bh: 0.5, smile: -0.4, lx: 0.8, lh: [-0.9, 0.1], rh: [0.9, 0.1] }], [l, { lx: -0.4, lid: 0.05 }]])); });
  }],
  ['jam', () => over(22) + 0.12, function itsJam(t, q, s) {
    const l = L(23), wipe = s + 0.50;
    camera(1.04 + 0.05 * q, 570, 860, () => { LOOK.set('hush', t); place(345, 1220, 0.90, () => actor('pearl', t, [[s, { ...PIP, jam: 1, lid: 0.1, ba: 0.5, bh: 0.5, smile: -0.5, lx: 0.8, lh: [-0.9, 0.1], rh: [0.7, 0.05] }], [s + 0.3, { lid: 0.99 }], [l + 0.25, { lid: 0.2, smile: 0 }]], { jam: t < wipe + 0.22 ? 1 : 0 })); place(845, 1240, 0.90, () => actor('pip', t, [[s, { ...PIP, lx: -0.8, lid: 0.3, smile: 0, lh: [-0.9, 0.2], rh: [1.0, 0.1] }], [s + 0.2, { lh: [-1.52, 0.30], lg: 'point' }], [wipe + 0.25, { lh: [-1.35, 0.42], lg: "point", smile: 0.5 }]])); });
  }],
  ['noone', () => L(24) - 0.24, function tellNoOne(t) {
    const l = L(24);
    camera(1.34, 540, 830, () => { LOOK.set('hush', t); actor('pearl', t, [[l - 0.4, { ...PIP, lid: 0.3, lx: 0.7, smile: 0.1 }], [l, { lx: 0, lid: 0.45, ba: -0.2, smile: -0.2, ...HIP }]]); });
  }],
  ['people', () => over(24) + 0.12, function myPeople(t, q, s) {
    const l = L(25), m = part(25);
    camera(1.04 + 0.08 * q, 540, 860, () => { G.fillStyle = '#ffc53d'; G.fillRect(-400, -400, 1900, 2800); rays(540, 860, t * 0.6, '#ffd75f', '#ffd75f'); actor('bluecheese', t, [[s, { x: 540, y: 1210, lid: 0.1, smile: 1, lh: [-1.5, 0.62], rh: [1.5, 0.62], bh: 0.5 }], [l, { sq: 0.12, lh: [-1.55, 0.8], rh: [1.55, 0.8], mw: 1.2, loud: 1.2 }], [m(0.66), { rot: 0.07, br: 0.8 }]]); });
  }],
  ['no', () => over(25) + 0.18, function no(t, q, s) {
    const l = L(26), e = over(26), go = ease(t, e + 0.25, e + 0.9);
    camera(mix(1.12, 0.96, go), 590, 860, () => { LOOK.set('pip', t); place(mix(1750, 800, go), 1230, 1.0, () => actor('bluecheese', t, [[s, { x: 540, y: 1190, lid: 0.99, smile: 1, lh: [-1.5, 0.35], rh: [1.2, 0.35], rot: -0.08 }]]));
      place(mix(540, 380, go), 1230, 0.96, () => actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.1, bh: 0.6, lx: 0.8 }], [l - 0.05, { lid: 0.30, bh: 0.2, smile: -0.2, lx: 0.5, lh: [-1.2, 0.12], lg: 'hip', rh: [1.18 + 0.12 * Math.sin(t * 13), 0.72] }], [e + 0.35, { lx: 0.9, lid: 0.05, bh: 0.6, sq: -0.08, rh: [0.9, 0.5] }], [e + 0.9, { rh: [0.95, 0.12], lh: [-0.95, 0.12], lg: 'open' }], [e + 1.2, { lx: 0, lid: 0.55, bh: 0, sq: 0, smile: -0.4 }], [e + 1.8, { lid: 0.99 }]])); });
  }],
];
roll(LIST);
