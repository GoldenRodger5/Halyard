/**
 * The Regift, in the bold cartoon. Nobody has ever eaten Fruitcake, and Pip would like to know how he does it.
 * Needs props.js and xmas.js. Words and silences are in scene3d/toon_regift.lines.json, facts in facts/pip-x2-regift.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, spring, L, over, part, box, say, place, pin, wrap, note, rays, confetti, drops, cook, ladle, gift, count, cherry, bowTie, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true;

Object.assign(WALL, { tree: ['#1f7a5a', '#1a6b4e', '#0f4735'], frost: ['#bfe6ff', '#aedcfa', '#7fb8e0'], box: ['#2b1c33', '#2b1c33', '#120c22'], sand: ['#ffd9a0', '#ffcf8a', '#c97b3a'] });
PLAIN.push('tree', 'frost', 'box', 'sand');
const pearlsToo = LOOK.over.pearl; LOOK.over.pearl = (b, t) => { pearlsToo(b, t); if (b.p.ribbon) pin(b, 0.30, 0.93, () => { G.rotate(0.3); bowTie('#e8403a', 0.95); }); };
/** Pip, dressed as something nobody wants. */
const bandOnly = LOOK.over.pip; LOOK.over.pip = (b, t) => {
  bandOnly?.(b, t); if (!b.p.yuck) return;
  for (const [i, [u, v]] of [[-0.70, 0.40], [0.72, 0.36], [-0.45, 0.14], [0.50, 0.12], [0.02, 0.09], [-0.84, 0.58], [0.86, 0.60]].entries()) pin(b, u, v, () => { G.rotate(i * 1.3); if (i % 2) box(-27, -25, 54, 50, 10, ['#2fae62', '#ffd84d', '#e8403a'][i % 3], LINE - 4); else { oval(0, 0, 32, 23); G.fillStyle = '#5a2b6e'; G.fill(); line(LINE - 4); } });
  pin(b, 0, 0.99, () => { cherry(-44, 6, 34); cherry(40, 2, 34); });
};
function tree(x, y, k, t) { G.save(); G.translate(x, y); G.scale(k, k); box(-44, -60, 88, 120, 8, '#8f4a28', LINE); for (const [w, h] of [[330, 0], [260, -190], [180, -370]]) { G.beginPath(); G.moveTo(-w, h - 40); G.lineTo(0, h - 330); G.lineTo(w, h - 40); G.closePath(); G.fillStyle = '#2fae62'; G.fill(); line(LINE + 2); } for (let i = 0; i < 9; i++) { const on = (Math.floor(t * 2.5) + i) % 3; oval([-210, -60, 90, 220, -140, 20, 150, -70, 60][i], [-80, -100, -70, -90, -270, -290, -260, -440, -470][i], 24, 24); G.fillStyle = on ? ['#ffd84d', '#ff5d73', '#5cc4ff'][i % 3] : '#5a3b6e'; G.fill(); line(7); } G.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.57, r = i % 2 ? 32 : 76; G.lineTo(r * Math.cos(a), -710 + r * Math.sin(a)); } G.closePath(); G.fillStyle = '#ffd84d'; G.fill(); line(LINE - 1); G.restore(); }
const xmas = (t) => { LOOK.set('tree', t); tree(900, 1130, 0.95, t); tree(120, 1120, 0.6, t + 1); };
const boxFront = (y = 1200, k = 1) => { G.save(); G.translate(540, y); G.scale(k, k); box(-380, 0, 760, 420, 18, '#1fa873', LINE + 3); box(-70, 0, 140, 420, 0, '#ffd84d', LINE - 1); box(-410, -44, 820, 90, 20, '#26c287', LINE + 2); G.restore(); };
const boxBack = (y = 1200, k = 1) => { G.save(); G.translate(540, y); G.scale(k, k); box(-370, -90, 740, 120, 16, '#0f4735', LINE + 2); G.restore(); };
const IN = { x: 540, y: 1330 };
/** Fruitcake, sitting up in his box. */
const seated = (t, keys, opt) => { boxBack(); G.save(); G.beginPath(); G.rect(100, -900, 880, 2080); G.clip(); const b = count(t, keys, opt); G.restore(); boxFront(); return b; }; // nothing of him shows below the rim or past the sides
const slice = (x, y, k, a = 0) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); G.beginPath(); G.roundRect(-150, -130, 300, 200, [90, 90, 16, 16]); G.fillStyle = '#c97b3a'; G.fill(); line(LINE + 1); for (const [i, [u, v]] of [[-90, -40], [-20, -80], [60, -50], [96, 20], [10, 10], [-70, 34]].entries()) box(u - 20, v - 18, 40, 36, 8, ['#e8403a', '#2fae62', '#ffd84d'][i % 3], LINE - 5); G.beginPath(); G.moveTo(-150, -46); G.bezierCurveTo(-140, -150, 140, -150, 150, -46); G.quadraticCurveTo(100, -10, 70, -60); G.quadraticCurveTo(20, -10, -20, -66); G.quadraticCurveTo(-70, -10, -96, -56); G.quadraticCurveTo(-126, -20, -150, -46); G.closePath(); G.fillStyle = '#fff'; G.fill(); line(LINE - 3); G.restore(); };
const dish = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); oval(0, 0, 270, 62); G.fillStyle = '#fff'; G.fill(); line(LINE + 2); oval(0, -6, 190, 38); line(8, '#e8403a'); G.restore(); };
const pan = (x, y, k, t, melt = 1) => { G.save(); G.translate(x, y); G.scale(k, k); box(300, -40, 520, 60, 28, '#2b1c33', LINE); G.beginPath(); G.moveTo(-340, -30); G.lineTo(340, -30); G.quadraticCurveTo(320, 100, 240, 104); G.lineTo(-240, 104); G.quadraticCurveTo(-320, 100, -340, -30); G.closePath(); G.fillStyle = '#4a5374'; G.fill(); line(LINE + 3); oval(0, -30, 340, 62); G.fillStyle = '#2f3550'; G.fill(); line(LINE); oval(0, -26, 250 * melt, 40 * melt); G.fillStyle = '#ffd84d'; G.fill(); for (let i = 0; i < 8; i++) { const u = (t * 2 + rnd(i)) % 1; oval(-220 + 440 * rnd(i + 5), -40 - 90 * u, 10 * (1 - u) + 3, 10 * (1 - u) + 3); G.fillStyle = '#ffe89a'; G.fill(); line(5); } G.restore(); };
const flames = (y, t) => { for (let i = 0; i < 9; i++) { const x = 230 + i * 78, h = 110 * (0.8 + 0.3 * Math.sin(t * 17 + i * 2)); G.beginPath(); G.moveTo(x - 32, y); G.quadraticCurveTo(x - 34, y - 60, x, y - 10 - h); G.quadraticCurveTo(x + 34, y - 60, x + 32, y); G.closePath(); G.fillStyle = i % 2 ? '#ffd84d' : '#5cc4ff'; G.fill(); line(9); } };
const book = (x, y, k, rows) => { G.save(); G.translate(x, y); G.scale(k, k); box(-330, -230, 660, 470, 20, '#8a4bc0', LINE + 2); box(-306, -210, 300, 430, 8, '#fffaf0', LINE - 3); box(6, -210, 300, 430, 8, '#fffaf0', LINE - 3); rows.forEach(([w, u, v, c]) => say(w, u, v, 96, c || INK, 'Caveat')); G.restore(); };

const LIST = [
  ['gift', 0, function somebodyGave(t) {
    camera(mix(1.0, 1.05, ease(t, 0, over(0))), 540, 870, () => { xmas(t); const j = Math.abs(Math.sin(t * 9)) * 0.10; gift(770, 1300, 0.86, 0.55 + j, 'PIP', () => { for (const d of [-1, 1]) { oval(d * 82, -400, 46, 40); G.fillStyle = '#ffd84d'; G.fill(); line(LINE - 4); oval(d * 82 - 12, -400, 13, 30); G.fillStyle = INK; G.fill(); } });
      place(300, 1270, 0.94, () => actor('pip', t, [[0, { ...PIP, lid: 0, bh: 0.7, ba: 0.4, lx: 0.8, smile: -0.5, lh: [-1.35, 0.8], rh: [1.15, 0.30], rg: 'fist' }], [part(0)(0.55), { lx: 0, sq: 0.1, lh: [-1.3, 0.45], rot: -0.05 }]], { mw: 1.3, loud: 1.3, held: (b, _l, r) => ladle(...r, 0.10, 0.80, 170) })); });
  }],
  ['year', () => L(1) - 0.45, function whatYear(t, q, s) {
    const l = L(1), up = ease(t, s, l + 0.1);
    camera(1.06 + 0.05 * q, 540, 900, () => { xmas(t); seated(t, [[s, { ...IN, y: mix(1700, 1330, up), lid: 0.7, lh: [-1.0, 0.3], rh: [1.0, 0.3] }], [l, { lid: 0.42, lx: 0.4, ba: 0.15 }], [over(1), { lx: -0.4 }]], { y: mix(1700, 1330, up) }); });
  }],
  ['moving', () => L(2) - 0.04, function itsMoving(t) {
    const l = L(2);
    camera(1.24, 540, 850, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.15, mw: 1.4, loud: 1.4, bh: 1, ba: 0.5, lid: 0, lh: [-0.88, 0.85], rh: [0.88, 0.85] }]]); }, 9, t);
  }],
  ['hello', () => L(3) - 0.22, function helloPearl(t) {
    const l = L(3), n = L(4), m = part(4);
    camera(1.0, 540, 880, () => { xmas(t); place(290, 1240, 0.72, () => count(t, [[l - 0.4, { x: 540, y: 1190, lid: 0.42, lx: 0.5, ...HIP }], [l, { lx: 0.95, br: 0.8, smile: 0.8, rh: [1.30, 0.55], rg: 'open' }], [n, { rh: [1.18, 0.12], rg: 'hip', lid: 0.5 }]]));
      place(840, 1270, 0.84, () => actor('pearl', t, [[l - 0.4, { ...PIP, lid: 0.3, lx: 0.8, lh: [-1.1, 0.15], rh: [1.1, 0.15] }], [l + 0.25, { lx: -0.9, lid: 0, bh: 0.8, smile: -0.5 }], [n - 0.04, { lx: 0.7, lid: 0.2, sq: 0.1, mw: 1.2, loud: 1.2, lh: [-1.3, 0.55] }], [m(0.7), { ly: -0.6 }]], { ribbon: 1 })); });
  }],
  ['ribbon', () => L(5) - 0.24, function youKeptIt(t, q) {
    const l = L(5);
    camera(1.36 + 0.10 * q, 560, 790, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.5, { ...PIP, lid: 0.2, lx: 0.6, bh: 0.4, smile: -0.2 }], [l + 0.2, { lx: 0.2, ly: -0.9 }], [part(5)(0.6), { ly: 0.2, lx: 0, lid: 0.45, smile: 0.7, rh: [0.72, 0.84], rg: 'open' }]], { ribbon: 1 }); });
  }],
  ['away', () => L(6) - 0.16, function youGaveHimAway(t) {
    const l = L(6);
    camera(1.20, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP, rh: [1.15, 0.30], rg: 'fist' }], [l, { sq: 0.13, mw: 1.3, loud: 1.3, bh: 0.7, ba: 0.3, lx: 0.5, lh: [-1.35, 0.7] }]], { held: (b, _l, r) => ladle(...r, 0.10, 0.80, 170) }); });
  }],
  ['twice', () => L(7) - 0.20, function hadHimTwice(t) {
    const l = L(7), m = part(7);
    camera(1.0, 540, 860, () => { LOOK.set('green', t); for (const [i, [x, y, k, w]] of [[180, 1180, 0.42, 'MILK'], [900, 1180, 0.42, 'MILK'], [170, 620, 0.32, 'PEARL'], [910, 640, 0.32, 'BRUNO']].entries()) { const z = snap(t - m(0.15 + i * 0.16)); if (z > 0.02) { gift(x, y, k * z, 0, w); } }
      place(540, 1200, 0.98, () => actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [l, { rot: -0.04 }], [m(0.6), { lid: 0.7, rot: 0.04, br: 0.5 }]])); });
  }],
  ['grand', () => L(8) - 0.24, function yourGrandmother(t, q) {
    const l = L(8);
    camera(1.26 + 0.10 * q, 540, 920, () => { LOOK.set('noir', t); count(t, [[l - 0.4, { x: 540, y: 1200, lid: 0.4, ...HIP }], [l, { lid: 0.52, lx: -0.6, rh: [0.40, 0.20], rg: 'open', rot: -0.04 }], [part(8)(0.6), { ly: -0.6, lx: 0.3 }]]); });
  }],
  ['carton', () => L(9) - 0.04, function aCarton(t) {
    const l = L(9);
    camera(1.22, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.6, ba: -0.2, lh: [-1.3, 0.55], rh: [1.3, 0.55] }], [part(9)(0.6), { rot: 0.07, rh: [0.35, 0.2], rg: 'point' }]]); });
  }],
  ['eaten', () => L(10) - 0.24, function theyGotEaten(t, q) { // the ones he came up with
    const l = L(10), m = part(10), gone = [t > m(0.36), t > m(0.70)];
    camera(1.02 + 0.03 * q, 540, 920, () => { LOOK.set('noir', t);
      
      place(540, 1110, 0.62, () => count(t, [[l - 0.4, { x: 540, y: 1190, lid: 0.45, ...HIP }], [l, { lx: -0.9, ly: 0.5 }], [m(0.40), { lx: 0.9 }], [m(0.74), { lx: 0, ly: 0, lid: 0.55, smile: 0.7, rh: [0.30, 0.18], rg: 'open' }]]));
      const crumbs = (x, c, n) => { for (let i = 0; i < 9; i++) { oval(x - 130 + i * 33, 1262 + 22 * rnd(i + n), 11, 8); G.fillStyle = c; G.fill(); line(5); } };
      dish(245, 1275, 0.84); if (!gone[0]) { for (const [x, y] of [[150, 1225], [345, 1228], [248, 1160]]) { oval(x, y, 112, 74); G.fillStyle = '#e9c48e'; G.fill(); line(LINE + 1); for (const [u, v] of [[-52, -14], [6, -32], [50, 2], [-14, 22]]) { oval(x + u, y + v, 16, 13); G.fillStyle = '#5a2b14'; G.fill(); line(4); } } } else crumbs(245, '#e9c48e', 0);
      dish(835, 1275, 0.84); if (!gone[1]) { poly([[630, 1190], [1040, 1190], [990, 1268], [680, 1268]], '#dfe6f2'); G.beginPath(); G.moveTo(630, 1190); G.lineTo(1040, 1190); G.lineTo(990, 1268); G.lineTo(680, 1268); G.closePath(); line(LINE); G.beginPath(); G.moveTo(612, 1190); G.bezierCurveTo(660, 1040, 1010, 1040, 1058, 1190); G.closePath(); G.fillStyle = '#e8a23f'; G.fill(); line(LINE + 2); for (const d of [-90, 0, 90]) { G.beginPath(); G.moveTo(835 + d, 1108 + Math.abs(d) * 0.12); G.lineTo(835 + d * 1.15, 1156); line(14, '#8f4a18'); } for (let i = 0; i < 9; i++) { oval(622 + i * 53, 1192, 31, 21); G.fillStyle = '#f5bd62'; G.fill(); line(LINE - 3); } } else crumbs(835, '#c98a4b', 9); });
    if (gone[0]) say('GONE', 245, 1130, 130 * snap(t - m(0.36)), '#ff5d73', 'Lilita', 40); if (gone[1]) say('GONE', 835, 1130, 130 * snap(t - m(0.70)), '#ff5d73', 'Lilita', 40);
  }],
  ['how', () => L(11) - 0.14, function nobodyEverAteYou(t) {
    const l = L(11), m = part(11);
    camera(1.20, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.1 }], [l, { bh: 0.8, lid: 0, lh: [-0.9, 0.2], rh: [0.9, 0.2], lx: 0.4 }], [m(0.72), { sq: 0.14, mw: 1.4, loud: 1.4, lx: 0, lh: [-1.35, 0.75], rh: [1.35, 0.75] }]]); });
  }],
  ['simple', () => L(12) - 0.26, function beSomething(t, q) {
    const l = L(12), m = part(12);
    camera(1.24 + 0.12 * q, 540, 930, () => { LOOK.set('noir', t); poly([[330, -400], [750, -400], [1150, 1240], [-70, 1240]], '#4d549c'); count(t, [[l - 0.4, { x: 540, y: 1200, lid: 0.45, ...HIP }], [m(0.28), { lid: 0.35, ba: -0.2, smile: 0.6, rh: [1.28, 0.62], rg: 'point', rot: 0.03 }], [over(12), { lid: 0.6 }]]); });
  }],
  ['genius', () => L(13) - 0.34, function genius(t) {
    const l = L(13);
    camera(1.06, 540, 890, () => { LOOK.set('gold', t); place(540, 940, 0.88, () => actor('pip', t, [[l - 0.4, { ...PIP, y: 1190, floor: 1300, ly: 0.8, lid: 0.35, lh: [-1.1, 0.15], rh: [1.1, 0.15], rg: 'open' }], [l, { ly: 0, lid: 0.1, bh: 0.7, smile: 0.8 }]])); book(540, 1180, 1.10, [['How to', -156, -110], ['not get', -156, -20], ['eaten', -156, 70, '#e8325a'], ['1. be', 156, -70], ['gross', 156, 20]]); });
  }],
  ['dress', () => over(13) + 0.22, function dressUp(t, q, s) { // things arrive on Pip from every side
    const e = L(14) - 0.25;
    camera(1.12, 540, 860, () => { LOOK.set('pink', t, 'bare'); rays(540, 800, t, '#ff9cc4', '#ff79a8'); const on = t > s + 0.42; actor('pip', t, [[s, { ...PIP, lid: 0.99, smile: 0.6, lh: [-1.45, 0.6], rh: [1.45, 0.6] }], [s + 0.44, { sq: 0.12, lid: 0, bh: 0.6 }]], { yuck: on ? 1 : 0 }); if (!on) for (let i = 0; i < 10; i++) { const a = i * 0.628, r = mix(900, 160, clamp((t - s) / 0.42)); box(540 + r * Math.cos(a) - 27, 830 + r * Math.sin(a) - 25, 54, 50, 10, ['#2fae62', '#ffd84d', '#e8403a'][i % 3], LINE - 4); } void e; });
  }],
  ['gross', () => L(14) - 0.10, function disgusting(t) {
    const l = L(14), n = L(15);
    camera(1.0, 540, 870, () => { LOOK.set('pink', t); place(840, 1240, 0.90, () => actor('bruno', t, [[l - 0.2, { ...PIP, lx: -0.8, lid: 0 }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, lx: -0.9, ba: 0.4, bh: 0.7, rh: [1.2, 0.8], lh: [-1.15, 0.65], lg: 'point' }]]));
      place(245, 1240, 0.90, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.6, lid: 0.3, smile: 0.8, ...HIP }], [n - 0.05, { sq: 0.12, mw: 1.3, loud: 1.2, lx: 0.7, smile: 1.2, bh: 0.6, lid: 0.1, lh: [-1.35, 0.7], lg: 'open' }]], { yuck: 1 })); });
  }],
  ['long', () => L(16) - 0.20, function howLong(t) {
    const l = L(16);
    camera(1.18, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP, ...HIP }], [l, { lx: 0.8, lid: 0.15, rh: [1.3, 0.5], rg: 'open', rot: 0.05 }]], { yuck: 1 }); });
  }],
  ['ice', () => L(17) - 0.24, function antarctica(t) { // the one fact
    const l = L(17), m = part(17), dig = m(0.42), k = snap(t - dig);
    camera(1.0, 540, 880, () => { LOOK.set('frost', t); poly([[-300, 700], [160, 440], [420, 720], [800, 400], [1400, 760], [1400, 2400], [-300, 2400]], '#e8f6ff'); G.beginPath(); G.moveTo(-300, 700); G.lineTo(160, 440); G.lineTo(420, 720); G.lineTo(800, 400); G.lineTo(1400, 760); line(LINE);
      G.save(); G.translate(230, 960); box(-170, -120, 340, 220, 6, '#8f5a34', LINE); for (const y of [-70, -20, 30]) { G.beginPath(); G.moveTo(-170, y); G.lineTo(170, y); line(7, '#6b3f20'); } poly([[-210, -110], [0, -250], [210, -110]], '#fff'); G.beginPath(); G.moveTo(-210, -110); G.lineTo(0, -250); G.lineTo(210, -110); G.closePath(); line(LINE); box(-40, -30, 80, 130, 4, '#3f2413', LINE - 3); G.restore();
      poly([[-300, 1060], [1400, 1030], [1400, 2400], [-300, 2400]], '#fff'); G.beginPath(); G.moveTo(-300, 1060); G.quadraticCurveTo(540, 1000, 1400, 1040); line(LINE);
      // the cousin, in his tin, and a very surprised penguin
      G.save(); G.translate(610, 1290); G.scale(1, 1); box(-210, -330, 420, 330, 40, '#b9713a', LINE + 2); box(-170, -290, 340, 250, 24, '#8a4f24', LINE - 2); G.save(); G.translate(0, -90); G.scale(0.9, 0.9); slice(0, 0, 1); G.restore(); for (const d of [-1, 1]) { oval(d * 40, -120, 26, 28); G.fillStyle = '#fff'; G.fill(); line(8); oval(d * 40 + 6, -118, 9, 11); G.fillStyle = INK; G.fill(); } for (let i = 0; i < 5; i++) poly([[-200 + i * 90, -335], [-150 + i * 90, -335], [-176 + i * 90, -335 + 50 + 34 * rnd(i)]], '#e8f6ff'); G.restore();
      if (t > dig) { G.save(); G.translate(mix(1300, 950, k), 1270); oval(0, -120, 84, 150); G.fillStyle = INK; G.fill(); oval(-14, -100, 54, 118); G.fillStyle = '#fff'; G.fill(); for (const d of [-38, 8]) { oval(d, -210, 19, 21); G.fillStyle = '#fff'; G.fill(); line(6); oval(d - 6, -210, 8, 9); G.fillStyle = INK; G.fill(); } poly([[-34, -186], [-84, -170], [-34, -156]], '#ff8a3d'); G.restore(); }
      for (let i = 0; i < 26; i++) { const u = (t * 0.5 + rnd(i)) % 1; oval((1300 * rnd(i + 9) - 400 * u + 1200) % 1200 - 60, 1600 * u, 10, 10); G.fillStyle = '#fff'; G.fill(); } });
    if (t > dig) { const n = Math.round(mix(1, 106, clamp((t - dig) / (m(0.80) - dig)))); say(String(n), 540, 420, 270 * k, '#ffd84d', 'Lilita', 60); say(n === 1 ? 'year' : 'years', 540, 540, 110 * k, '#fff', 'Lilita', 36); }
  }],
  ['and', () => L(18) - 0.05, function and(t) {
    const l = L(18);
    camera(1.36, 540, 830, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.14, mw: 1.4, loud: 1.4, bh: 1, lid: 0, lh: [-0.9, 0.3], rh: [0.9, 0.3] }]], { yuck: 1 }); });
  }],
  ['dry', () => L(19) - 0.20, function whyHeLasts(t) { // the reason, shown
    const l = L(19), m = part(19), k = snap(t - m(0.10)), w = snap(t - m(0.62));
    camera(1.0, 540, 890, () => { LOOK.set('noir', t); place(540, 1290, 0.90, () => count(t, [[l - 0.4, { x: 540, y: 1190, lid: 0.45, ...HIP }], [l, { ly: -0.5, lid: 0.35 }], [m(0.62), { lx: 0.5, br: 0.7 }]])); });
    if (k > 0.02) { G.save(); G.translate(310, 440); G.scale(k, k); box(-230, -190, 460, 380, 30, '#fffaf0', LINE + 1); for (const [i, [x, y]] of [[-130, -90], [-40, -110], [60, -84], [140, -104], [-80, -24], [20, -20], [110, -18]].entries()) { G.save(); G.translate(x, y); G.rotate(i); if (i % 2) { oval(0, 0, 36, 25); G.fillStyle = '#5a2b6e'; G.fill(); line(LINE - 3); } else box(-28, -26, 56, 52, 10, ['#e8403a', '#2fae62', '#ffd84d'][i % 3], LINE - 3); G.restore(); } say('sugar and', 0, 82, 84, INK, 'Caveat'); say('dried fruit', 0, 154, 84, INK, 'Caveat'); G.restore(); }
    if (w > 0.02) { G.save(); G.translate(790, 440); G.scale(w, w); box(-210, -190, 420, 380, 30, '#fffaf0', LINE + 1); G.beginPath(); G.moveTo(0, -164); G.bezierCurveTo(50, -80, 76, -40, 76, -10); G.bezierCurveTo(76, 66, -76, 66, -76, -10); G.bezierCurveTo(-76, -40, -50, -80, 0, -164); G.closePath(); G.fillStyle = '#5cc4ff'; G.fill(); line(LINE); for (const d of [-1, 1]) { G.beginPath(); G.moveTo(-96 * d, -150); G.lineTo(96 * d, 50); line(24, '#e8325a'); } say('hardly any', 0, 108, 70, INK, 'Caveat'); say('water', 0, 166, 76, INK, 'Caveat'); G.restore(); }
  }],
  ['desert', () => L(20) - 0.16, function salTried(t) { // inside a fruitcake, nothing grows
    const l = L(20), m = part(20);
    camera(1.0, 540, 890, () => { LOOK.set('sand', t); oval(850, 330, 120, 120); G.fillStyle = '#ffd84d'; G.fill(); line(LINE);
      G.beginPath(); G.moveTo(-300, 1010); G.quadraticCurveTo(140, 820, 520, 1000); G.quadraticCurveTo(860, 1130, 1500, 900); G.lineTo(1500, 2500); G.lineTo(-300, 2500); G.closePath(); G.fillStyle = '#c97b3a'; G.fill(); line(LINE); G.beginPath(); G.moveTo(-300, 1230); G.quadraticCurveTo(420, 1090, 1500, 1260); G.lineTo(1500, 2500); G.lineTo(-300, 2500); G.closePath(); G.fillStyle = '#a9622a'; G.fill(); line(LINE);
      for (const [i, [x, y, z]] of [[130, 1000, 1.5], [930, 1080, 1.9], [330, 1800, 1.3], [820, 1860, 1.5]].entries()) { G.save(); G.translate(x, y); G.rotate(0.3 * (i - 1)); G.scale(z, z); box(-44, -42, 88, 84, 14, ['#e8403a', '#2fae62', '#ffd84d'][i % 3], LINE); G.restore(); }
      place(500, 1330, 1.10, () => actor('sal', t, [[l - 0.3, { x: 540, y: 1190, lid: 0.2, bh: 0.6, smile: -0.5 }], [l, { sq: 0.10, mw: 1.3, loud: 1.3, lh: [-1.4, 0.8], rh: [1.4, 0.8] }], [m(0.55), { sq: -0.06, lid: 0.35, ba: 0.6, lh: [-0.4, 0.3], rh: [1.4, 0.5], rg: 'open' }]])); });
  }],
  ['sit', () => L(21) - 0.60, function soYouJustSit(t, q) { // the quiet one
    const l = L(21);
    camera(1.0, 540, 880, () => { LOOK.set('hush', t); place(250, 1250, 0.88, () => actor('pip', t, [[l - 0.7, { ...PIP, lid: 0.35, lx: 0.8, ba: 0.3, smile: -0.2, lh: [-0.4, 0.10], rh: [0.4, 0.10] }]], { yuck: 1 })); place(790, 1250, 0.74, () => count(t, [[l - 0.7, { x: 540, y: 1190, lid: 0.5, lx: -0.3, ly: 0.4, smile: 0.1, lh: [-1.0, 0.1], rh: [1.0, 0.1] }], [over(21) - 0.1, { lx: -0.8, ly: 0 }]])); });
  }],
  ['maybe', () => L(22) - 0.24, function maybeThisOne(t, q, s) { // seen from the bottom of the box
    const l = L(22), m = part(22), up = ease(t, m(0.05), m(0.35)), down = ease(t, m(0.86), over(22) + 0.45);
    camera(1.0, 540, 880, () => { LOOK.set('box', t); const open = up * (1 - down); if (open > 0.01) { poly([[540 - 480 * open, -400], [540 + 480 * open, -400], [540 + 700 * open, 1400], [540 - 700 * open, 1400]], '#6b5a8f'); if (open > 0.3) cook(mix(1250, 860, open), mix(60, 330, open), 2.5, 0.72, 'open', { flip: -1, wag: 0.05 }); }
      place(540, 1330, 1.05, () => count(t, [[s, { x: 540, y: 1190, lid: 0.7, ly: 0.4, smile: 0, lh: [-0.9, 0.1], rh: [0.9, 0.1] }], [m(0.10), { lid: 0.12, ly: 0.95, lx: 0.4, bh: 0.6 }], [m(0.55), { smile: 0.8, ba: 0.3, lh: [-0.4, 0.2], rh: [0.4, 0.2] }], [m(0.90), { smile: -0.3, lid: 0.45, ly: 0.2, ba: 0.5 }]])); });
  }],
  ['surviving', () => L(23) - 0.46, function notSurviving(t, q, s) {
    const l = L(23), m = part(23);
    camera(1.18 + 0.08 * q, 540, 850, () => { LOOK.set('hush', t); const off = t > m(0.45); actor('pip', t, [[s, { ...PIP, lid: 0.35, ly: 0.3, ba: 0.3, smile: -0.2 }], [m(0.28), { rh: [0.35, 0.92], rg: 'fist' }], [m(0.48), { rh: [1.2, 0.3], rg: 'open', lid: 0.15, ba: 0, sq: 0.06 }], [m(0.7), { lid: 0.25, smile: 0.1 }]], { yuck: off ? 0 : 1 }); if (off) for (let i = 0; i < 9; i++) { const u = t - m(0.45), a = -1.57 + (rnd(i) - 0.5) * 2.6, v = 600; if (u < 0.9) { G.save(); G.translate(540 + Math.cos(a) * v * u, 800 + Math.sin(a) * v * u + 1700 * u * u); G.rotate(u * 7 + i); box(-24, -22, 48, 44, 9, ['#2fae62', '#ffd84d', '#e8403a'][i % 3], LINE - 4); G.restore(); } } });
  }],
  ['tag', () => L(24) - 0.30, function theLabel(t) {
    const l = L(24), m = part(24);
    camera(1.0, 540, 870, () => { LOOK.set('green', t); place(270, 1200, 0.92, () => actor('milk', t, [[l - 0.4, { x: 540, ...FRONT, lid: 0.35, lx: 0.7, lh: [-1.18, 0.12], lg: 'hip', rh: [1.25, 0.86], rg: 'fist' }], [m(0.3), { lid: 0.55, br: 0.8 }]], { held: (b, _l, [x, y]) => { G.save(); G.translate(x + 262, y - 40); G.rotate(0.06); G.beginPath(); G.moveTo(150, -40); G.quadraticCurveTo(230, -20, 270, 60); line(12, '#e8403a'); box(-250, -130, 500, 270, 20, '#fffaf0', LINE); say('BAKED', 20, -30, 96, '#e8325a'); say('November', 20, 84, 104, INK, 'Caveat'); G.restore(); } }));
      place(830, 1290, 0.66, () => count(t, [[l - 0.4, { x: 540, y: 1190, lid: 0.4, lx: -0.4, ...HIP }], [m(0.55), { lx: 0.9, lid: 0.1, bh: 0.6, smile: -0.3 }]])); });
  }],
  ['november', () => L(25) - 0.40, function longNovember(t, q) {
    const l = L(25);
    camera(1.26 + 0.10 * q, 540, 930, () => { LOOK.set('noir', t); count(t, [[l - 0.5, { x: 540, y: 1200, lid: 0.15, lx: 0.9, bh: 0.5 }], [l, { lx: 0, lid: 0.55, bh: 0, ba: 0.2, smile: -0.2, rh: [0.40, 0.20], rg: 'open' }]]); });
  }],
  ['pan', () => L(26) - 0.20, function getMeAPan(t) {
    const l = L(26), m = part(26), n = L(27);
    camera(1.0, 540, 860, () => { LOOK.set('stove', t); place(800, 1260, 0.84, () => actor('butter', t, [[l - 0.3, { x: 540, y: 1190, lid: 0.4, lx: -0.7, lh: [-1.15, 0.12], rh: [1.15, 0.12] }], [m(0.65), { lid: 0.1, bh: 0.6 }], [n, { lid: 0.6, lx: 0, ba: 0.3 }]], { wide: 1.08 }));
      place(280, 1260, 0.92, () => actor('pip', t, [[l - 0.3, { ...PIP, rh: [1.15, 0.35], rg: 'fist' }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, ba: -0.3, bh: 0.5, rh: [1.15, 0.72], lh: [-1.18, 0.12], lg: 'hip' }], [m(0.65), { lx: 0.8, rot: 0.05 }]], { held: (b, _l, r) => ladle(...r, 0.14, 0.82, 170) })); });
  }],
  ['fry', () => over(27) + 0.14, function fry(t, q, s) { // Pip's first go at a pan, with help
    camera(1.0, 540, 880, () => { LOOK.set('stove', t); flames(1440, t); const hop = Math.abs(Math.sin((t - s) * 5.5));
      place(330, 1090, 0.80, () => actor('pip', t, [[s, { ...PIP, y: 1190, floor: 1300, lx: 0.7, ly: -0.6, lid: 0.2, smile: 0.9, lh: [-1.18, 0.12], lg: 'hip', rh: [1.2, 0.42], rg: 'fist' }], [s + 0.6, { ly: 0.1, bh: 0.5 }]], { held: (b, _l, r) => ladle(...r, 0.75 + 0.2 * Math.sin(t * 11), 0.92, 150) }));
      pan(560, 1270, 0.95, t); slice(600, 1190 - 130 * hop, 0.86, 0.12 * Math.sin((t - s) * 5.5)); });
  }],
  ['serve', () => over(27) + 1.10, function serve(t, q, s) { // the hand takes the slice. Then it comes back
    const back = L(28) - 0.05, a = ease(t, s + 0.15, s + 0.55), b = ease(t, s + 0.60, s + 0.95), c = ease(t, back - 0.35, back), bite = t > s + 0.60, x = bite ? (t < back - 0.35 ? mix(640, 1500, b) : mix(1500, 700, c)) : mix(1500, 640, a);
    camera(1.0 + 0.04 * q, 540, 880, () => { xmas(t); place(265, 1240, 0.74, () => count(t, [[s, { x: 540, y: 1190, lid: 0, bh: 0.8, lx: 0.9, smile: -0.2, lh: [-0.4, 0.2], rh: [0.4, 0.2] }], [back - 0.2, { lid: 0.1, ba: 0.4 }], [L(28), { smile: 0.8, tear: 0.0, lid: 0.3, ba: 0.6 }]])); dish(700, 1270, 1.05);
      if (t < back - 0.35 || !bite) slice(810, 1200, 0.62); else slice(810, 1200, 0.62); if (!bite) slice(620, 1200, 0.62);
      cook(x + 190, 1130 - (bite && t < back - 0.35 ? 100 * b : 0), 2.95, 0.66, bite && t < back - 0.35 ? 'pinch' : 'open', { flip: -1, hold: null }); if (bite && t < s + 1.0) slice(x - 20, 1180 - 100 * b, 0.62); });
  }],
  ['wanted', () => L(29) - 0.18, function youreWanted(t) {
    const l = L(29);
    camera(1.0, 540, 870, () => { LOOK.set('gold', t, 'bare'); rays(540, 800, t, '#ffd76b', '#ffb01f'); confetti(t, l, 24); place(250, 1250, 0.90, () => actor('pip', t, [[l - 0.3, { ...PIP, rh: [1.15, 0.5], rg: 'fist' }], [l, { sq: 0.13, mw: 1.35, loud: 1.3, bh: 0.8, smile: 1.1, lx: 0.4, lh: [-1.35, 0.95], rh: [1.15, 0.85] }]], { held: (b, _l, r) => ladle(...r, 0.14 + 0.1 * Math.sin(t * 12), 0.8, 170) })); place(810, 1250, 0.72, () => count(t, [[l - 0.3, { x: 540, y: 1190, lid: 0.3, ba: 0.5, smile: 1, lh: [-0.4, 0.16], rh: [0.4, 0.16] }]])); });
  }],
  ['next', () => L(30) - 0.30, function sameTime(t) {
    const l = L(30), n = L(31);
    camera(1.0, 540, 880, () => { xmas(t); place(800, 1250, 0.74, () => count(t, [[l - 0.4, { x: 540, y: 1190, lid: 0.4, lx: -0.7, ...HIP }], [l, { br: 0.9, smile: 0.9, lh: [-1.25, 0.5], lg: 'open' }]])); place(245, 1250, 0.90, () => actor('pip', t, [[l - 0.4, { ...PIP, lid: 0.15, lx: 0.8, smile: 0.7, ...HIP }], [n - 0.06, { lx: 0, lid: 0.5, ba: -0.14, smile: -0.3 }], [over(31) + 0.1, { smile: 0.5, lid: 0.4 }]])); });
  }],
  ['drugged', () => L(32) - 0.28, function theFamily(t, q, s) { // the lights are on, and nobody is home
    const l = L(32), e = over(32);
    camera(1.0, 540, 880, () => { LOOK.set('night', t); poly([[620, 260], [1010, 260], [1010, 1130], [620, 1130]], '#ffe9a8'); G.beginPath(); G.rect(620, 260, 390, 870); line(LINE + 6); feet(815, 1010, t);
      place(300, 1270, 0.98, () => actor('bruno', t, [[s, { ...PIP, lx: 0.9, lid: 0 }], [l, { lx: 0, sq: 0.15, mw: 1.45, loud: 1.45, bh: 1, ba: 0.5, lh: [-0.88, 0.85], rh: [0.88, 0.85] }], [e + 0.2, { lx: 0.9, sq: 0 }], [e + 1.0, { lx: 0 }], [e + 1.5, { lx: 0.9 }]])); });
  }],
];
/** Six socks over the end of a couch. */
function feet(x, y, t) { box(x - 190, y - 60, 380, 180, 40, '#e8403a', LINE + 2); for (let i = 0; i < 6; i++) { const fx = x - 155 + i * 62, a = 0.14 * (i % 2 ? 1 : -1) + 0.02 * Math.sin(t * 2 + i), c = ['#5cc4ff', '#5cc4ff', '#8fe04a', '#8fe04a', '#ff8fb8', '#ff8fb8'][i]; G.save(); G.translate(fx, y - 40); G.rotate(a); G.beginPath(); G.roundRect(-27, -140, 54, 150, [27, 27, 6, 6]); G.fillStyle = c; G.fill(); line(LINE - 3); box(-27, -30, 54, 24, 0, '#fff', LINE - 5); G.restore(); } for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i * 0.33) % 1; say('Z', x - 90 + i * 70 + 20 * Math.sin(u * 6), y - 240 - 300 * u, 60 + 60 * u, '#fff', 'Lilita', 24); } }
roll(LIST);
