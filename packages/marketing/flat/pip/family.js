/**
 * Who Drugged the Family?, in the bold cartoon. Everybody is asleep, Turkey confesses, and nobody is at the stove.
 * Needs props.js and xmas.js. Words and silences are in scene3d/toon_family.lines.json, facts in facts/pip-x3-family.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, spring, L, over, part, box, say, place, pin, wrap, note, rays, confetti, drops, cook, ladle, gift, count, cherry, bowTie, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion

Object.assign(WALL, { room: ['#8a2f4a', '#7c2741', '#54162b'], night2: ['#1f2658', '#1a2050', '#10143a'], dream: ['#ffb84d', '#ffa62b', '#e07a12'] });
PLAIN.push('room', 'night2', 'dream');
const ZZ = (x, y, t, n = 3, k = 1) => { for (let i = 0; i < n; i++) { const u = (t * 0.4 + i / n) % 1; say('Z', x + 50 * i * k + 24 * Math.sin(u * 6), y - 300 * u * k, (56 + 70 * u) * k, '#fff', 'Lilita', 26); } };
/** Socks over the end of a couch: all anybody ever sees of the family. `up` twitches one. */
function couch(x, y, k, t, up = 0) {
  G.save(); G.translate(x, y); G.scale(k, k); box(-560, -330, 1120, 420, 90, '#1fa873', LINE + 4); box(-560, -120, 1120, 330, 60, '#26c287', LINE + 4);
  G.beginPath(); G.moveTo(-500, -90); for (let i = 0; i < 3; i++) G.bezierCurveTo(-470 + i * 330, -330 - 14 * Math.sin(t * 1.8 + i), -230 + i * 330, -330 - 14 * Math.sin(t * 1.8 + i), -170 + i * 330, -100); G.lineTo(500, 30); G.lineTo(-500, 30); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE + 1); for (let i = 0; i < 9; i++) { G.beginPath(); G.moveTo(-440 + i * 108, -60); G.lineTo(-440 + i * 108, 20); line(16, '#fff'); }
  for (let i = 0; i < 6; i++) { const fx = -425 + Math.floor(i / 2) * 330 + (i % 2) * 104, tw = i === 5 ? up * 0.35 * Math.sin(t * 24) : 0, c = ['#5cc4ff', '#5cc4ff', '#ffd84d', '#ffd84d', '#ff8fb8', '#ff8fb8'][i]; G.save(); G.translate(fx, 40); G.rotate((i % 2 ? 0.12 : -0.12) + 0.03 * Math.sin(t * 1.8 + i) + tw); G.beginPath(); G.roundRect(-44, -190, 88, 220, [44, 44, 8, 8]); G.fillStyle = c; G.fill(); line(LINE); box(-44, -16, 88, 40, 6, '#fff', LINE - 3); for (const d of [-60, -100]) { G.beginPath(); G.moveTo(-40, d); G.lineTo(40, d); line(10, '#ffffff'); } G.restore(); }
  G.restore();
}
const lights = (t, y = 200) => { G.beginPath(); for (let i = 0; i <= 12; i++) G.lineTo(-120 + i * 110, y + 50 * Math.sin(i * 1.57)); line(9); for (let i = 0; i <= 12; i++) { const on = (Math.floor(t * 2) + i) % 3; oval(-120 + i * 110, y + 30 + 50 * Math.sin(i * 1.57), 20, 26); G.fillStyle = on ? ['#ffd84d', '#5cc4ff', '#8fe04a'][i % 3] : '#5a3b6e'; G.fill(); line(7); } };
const den = (t) => { LOOK.set('room', t); lights(t); };
const stoveTop = (t, on, y = 1210) => { box(60, y - 640, 960, 90, 20, '#b7c5de', LINE + 2); box(40, y, 1000, 900, 26, '#dfe6f2', LINE + 4); box(90, y + 130, 900, 620, 30, '#8fa0bf', LINE); for (const x of [180, 330, 750, 900]) { oval(x, y + 66, 36, 36); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 2); } void on; };
const burner = (x, y, t, on = 1) => { box(x - 230, y - 16, 460, 34, 12, '#2b1c33', LINE - 4); if (on) for (let i = 0; i < 6; i++) { const X = x - 180 + i * 72, h = 80 * (0.8 + 0.3 * Math.sin(t * 17 + i * 2)); G.beginPath(); G.moveTo(X - 26, y - 14); G.quadraticCurveTo(X - 28, y - 50, X, y - 20 - h); G.quadraticCurveTo(X + 28, y - 50, X + 26, y - 14); G.closePath(); G.fillStyle = i % 2 ? '#ffd84d' : '#5cc4ff'; G.fill(); line(8); } };
const pan = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); box(280, -40, 420, 54, 26, '#2b1c33', LINE); G.beginPath(); G.moveTo(-320, -30); G.lineTo(320, -30); G.quadraticCurveTo(300, 80, 230, 84); G.lineTo(-230, 84); G.quadraticCurveTo(-300, 80, -320, -30); G.closePath(); G.fillStyle = '#4a5374'; G.fill(); line(LINE + 3); oval(0, -30, 320, 50); G.fillStyle = '#2f3550'; G.fill(); line(LINE); G.restore(); };
/** The best sandwich anybody ever made out of yesterday. `n` layers of it are on. */
const sandwich = (x, y, k, n = 6, bite = 0) => {
  G.save(); G.translate(x, y); G.scale(k, k); const bun = (yy, top) => { G.beginPath(); G.roundRect(-230, yy - 62, 460, 66, top ? [50, 50, 12, 12] : [12, 12, 26, 26]); G.fillStyle = '#e0a04a'; G.fill(); line(LINE); G.beginPath(); G.moveTo(-160, yy - 34); G.lineTo(-40, yy - 38); line(10, '#ffd98a'); };
  G.save(); if (bite) { G.beginPath(); G.rect(-400, -500, 480, 700); G.clip(); }
  const S = [() => bun(0, 0), () => { for (let i = 0; i < 4; i++) { oval(-165 + i * 110, -74, 82, 24); G.fillStyle = '#fff0dc'; G.fill(); line(LINE - 3); } }, () => { G.beginPath(); for (let i = 0; i <= 10; i++) G.lineTo(-240 + i * 48, -96 - 20 * (i % 2)); G.lineTo(240, -122); G.lineTo(-240, -122); G.closePath(); G.fillStyle = '#5cc85a'; G.fill(); line(LINE - 3); }, () => box(-226, -152, 452, 32, 14, '#c81f3c', LINE - 3), () => { poly([[-236, -156], [236, -156], [150, -108], [60, -156], [-80, -100], [-150, -156]], '#ffd84d'); box(-236, -176, 472, 24, 6, '#ffd84d', LINE - 4); }, () => bun(-176, 1)];
  S.slice(0, n).forEach((f) => f()); G.restore();
  if (bite) for (let i = 0; i < 4; i++) { oval(86, -210 + i * 62, 34, 36); G.fillStyle = WALL.dream[0]; G.fill(); }
  G.restore();
};
const steam = (t, x, y) => { for (let i = 0; i < 3; i++) { G.beginPath(); for (let j = 0; j <= 9; j++) G.lineTo(x + (i - 1) * 130 + 22 * Math.sin(j * 0.9 - t * 4 + i * 2), y - j * 30); G.save(); G.globalAlpha = 0.6; line(20, '#fff'); G.restore(); } };
const badge = (x, y, k, a) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); oval(0, 0, 150, 150); line(40); line(20, '#dfe6f2'); G.restore(); };
const card = (x, y, k, rows, a = -0.04) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); const h = rows.length * 130 + 80; box(-330, -h / 2 + 14, 680, h, 16, INK, 0); box(-340, -h / 2, 680, h, 16, '#fffaf0', LINE); rows.forEach(([w, c, z], i) => say(w, 0, -h / 2 + 135 + i * 130, z || 116, c || INK, 'Caveat')); G.restore(); };
KIND.turkey.w = 335; // broad
const PLATE = { x: 540, y: 1190 }, TURK = { x: 540, y: 1190 };

const LIST = [
  ['drugged', 0, function drugged(t) {
    camera(mix(0.98, 1.04, ease(t, 0, over(0))), 540, 880, () => { den(t); couch(590, 960, 0.80, t); ZZ(720, 600, t, 3, 1);
      place(245, 1360, 0.80, () => actor('bruno', t, [[0, { ...PIP, lid: 0, bh: 1, ba: 0.5, lx: 0.4, lh: [-0.88, 0.85], rh: [0.88, 0.85], sq: 0.08 }], [part(0)(0.6), { rh: [1.35, 0.85], rg: 'point' }]], { mw: 1.35, loud: 1.35 })); });
  }],
  ['nobody', () => L(1) - 0.06, function nobodyTouch(t) {
    const l = L(1);
    camera(1.20, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, rh: [1.15, 0.3], rg: 'fist' }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, ba: -0.35, bh: 0.5, lh: [-1.45, 0.60], rh: [1.2, 0.72] }]], { held: (b, _l, r) => ladle(...r, 0.12, 0.8, 170) }); });
  }],
  ['itwasme', () => L(2) - 0.46, function itWasMe(t, q, s) { // out of the dark, one step into the light
    const l = L(2), step = ease(t, s + 0.05, l + 0.05);
    camera(1.02 + 0.14 * q, 540, 880, () => { LOOK.set('noir', t); poly([[340, -400], [740, -400], [1000, 1250], [80, 1250]], '#5a63ad'); place(mix(900, 540, step), 1210, 1.0, () => actor('turkey', t, [[s, { ...TURK, lid: 0.5, ba: -0.2, smile: 0.2, ...HIP }], [l, { lid: 0.42, br: 0.6 }]])); });
  }],
  ['what', () => L(3) - 0.10, function what(t) {
    const l = L(3);
    camera(1.30, 540, 840, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.2 }], [l, { lid: 0, bh: 0.8, mw: 0.9, sq: 0.05 }]]); });
  }],
  ['slice', () => L(4) - 0.22, function oneSlice(t) {
    const l = L(4), m = part(4);
    camera(1.10, 540, 890, () => { LOOK.set('noir', t); actor('turkey', t, [[l - 0.3, { ...TURK, y: 1210, lid: 0.45, ...HIP }], [l, { rh: [1.25, 0.72], rg: 'point', lx: 0.4 }], [m(0.38), { rg: 'fist', ra: 0.5, lid: 0.3, bh: 0.3 }], [m(0.62), { rh: [1.18, 0.12], rg: 'hip', ra: 0, lid: 0.55, smile: 0.9, lx: -0.4 }]]); });
  }],
  ['always', () => L(5) - 0.20, function alwaysSaid(t) {
    const l = L(5);
    camera(1.22, 540, 850, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.3, lx: 0.8, bh: 0.4 }], [l, { rh: [0.62, 0.20], rg: 'open', lid: 0.35 }], [part(5)(0.62), { lid: 0.55, smile: 0.7, br: 0.8 }]]); });
  }],
  ['trypt', () => L(6) - 0.24, function tryptophan(t, q) {
    const l = L(6), m = part(6);
    camera(1.12 + 0.10 * q, 560, 880, () => { LOOK.set('noir', t); actor('turkey', t, [[l - 0.3, { ...TURK, y: 1210, lid: 0.45, ...HIP }], [m(0.30), { lid: 0.52, ba: -0.2 }], [m(0.75), { lidB: 0.5, smile: 1.1, rot: 0.04 }]]); });
    if (t > m(0.24)) say('TRYPTOPHAN', 540, 420, 158 * snap(t - m(0.24)), '#ffd84d', 'Lilita', 50);
  }],
  ['real', () => L(7) - 0.10, function isThatReal(t) {
    const l = L(7);
    camera(1.22, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.8, lx: -0.7, lh: [-1.3, 0.55], rh: [1.3, 0.55] }]]); });
  }],
  ['itsreal', () => L(8) - 0.20, function itsReal(t) {
    const l = L(8), m = part(8);
    camera(1.0, 540, 870, () => { LOOK.set('green', t); place(235, 1200, 0.88, () => actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [m(0.35), { lid: 0.75 }], [m(0.70), { lx: 0.9, lid: 0.45, rh: [1.28, 0.5], rg: 'point' }]])); place(790, 1220, 0.74, () => actor('turkey', t, [[l - 0.3, { ...TURK, lid: 0.5, lx: -0.3, smile: 0.4, ...HIP }], [m(0.80), { smile: 1.1, br: 0.8, sq: 0.05 }]])); });
  }],
  ['cuff', () => L(9) - 0.24, function cuffMe(t) {
    const l = L(9);
    camera(1.10, 540, 890, () => { LOOK.set('noir', t); actor('turkey', t, [[l - 0.3, { ...TURK, y: 1210, lid: 0.45, ...HIP }], [l, { lh: [-0.36, 0.29], lg: 'fist', rh: [0.36, 0.29], rg: 'fist', lid: 0.6, smile: 0.7, ly: 0.2 }]]); });
  }],
  ['asmuch', () => L(10) - 0.28, function asMuchAsChicken(t) { // the one fact, on a chart anybody can read
    const l = L(10), m = part(10);
    camera(1.0, 540, 880, () => { LOOK.set('green', t); place(235, 1250, 0.80, () => actor('milk', t, [[l - 0.4, { x: 540, ...FRONT, lid: 0.45, lx: 0.8, lh: [-1.18, 0.12], lg: 'hip', rh: [1.25, 0.60], rg: 'point' }], [m(0.7), { lid: 0.65 }]]));
      box(440, 380, 600, 790, 24, '#fffaf0', LINE + 2); say('sleepy stuff', 740, 490, 92, INK, 'Caveat'); for (const [i, [x, c, w]] of [[590, '#e8983a', 'TURKEY'], [890, '#ffd84d', 'CHICKEN']].entries()) { const h = 420 * ease(t, i ? m(0.45) : l - 0.2, i ? m(0.80) : l + 0.35); if (h > 4) box(x - 90, 1060 - h, 180, h, 14, c, LINE); say(w, x, 1130, 62, INK); } });
  }],
  ['aswho', () => L(11) - 0.55, function asWho(t, q) {
    const l = L(11);
    camera(1.14 + 0.14 * q, 540, 880, () => { LOOK.set('noir', t); actor('turkey', t, [[l - 0.7, { ...TURK, y: 1210, lid: 0.5, smile: 0.6, lh: [-0.36, 0.29], lg: 'fist', rh: [0.36, 0.29], rg: 'fist' }], [l - 0.3, { smile: -0.2, lid: 0.15, lx: 0.4 }], [l, { bh: 0.6, ba: 0.2, lid: 0.05 }]]); });
  }],
  ['hey', () => L(12) - 0.36, function hey(t) {
    const l = L(12);
    camera(1.0, 540, 880, () => { LOOK.set('gold', t); place(540, 1190, 0.95, () => actor('nugget', t, [[l - 0.5, { x: 540, y: 1190, lid: 0.25, smile: 0.7, lh: [-1.3, 0.2], rh: [1.3, 0.2] }], [l, { rh: [1.5, 0.95], ra: 0.3, bh: 0.4 }], [over(12), { ra: -0.2 }]])); });
  }],
  ['notd', () => L(13) - 0.50, function notDangerous(t, q) {
    const l = L(13), n = L(14);
    camera(1.0, 540, 880, () => { LOOK.set('hush', t); place(770, 1220, 0.78, () => actor('turkey', t, [[l - 0.6, { ...TURK, lid: 0.35, lx: -0.5, ba: 0.4, bh: 0.3, smile: -0.4, lh: [-0.36, 0.29], rh: [0.36, 0.29] }], [n + 0.5, { sq: -0.10, smile: -0.9, lid: 0.5, ly: 0.6 }]], { plain: 1 })); place(240, 1250, 0.84, () => actor('pip', t, [[l - 0.6, { ...PIP, lid: 0.2, lx: 0.8, lh: [-1.1, 0.1], rh: [1.1, 0.1] }], [n, { rh: [1.45, 0.45], rg: 'open', lid: 0.35, ba: 0.2 }]])); });
  }],
  ['whodid', () => L(15) - 0.10, function whoDidIt(t) {
    const l = L(15);
    camera(1.20, 540, 850, () => { LOOK.set('red', t); rays(540, 780, t, '#f0505f', '#cc2c42'); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.14, mw: 1.4, loud: 1.4, bh: 0.7, ba: -0.3, lh: [-1.4, 0.8], rh: [1.4, 0.8] }]]); });
  }],
  ['full', () => L(16) - 0.55, function theySaidFull(t, q, s) { // two shapes, then a match is struck
    const l = L(16), n = L(17), lit = t > l - 0.06, glow = lit ? 1 : 0;
    camera(1.0 + 0.06 * q, 540, 870, () => { LOOK.set('night2', t); if (glow) { G.save(); G.globalAlpha = 0.9; oval(540, 900, 620, 640); G.fillStyle = '#7a3050'; G.fill(); G.restore(); }
      place(285, 1200, 0.84, () => actor('plate', t, [[s, { ...PLATE, lid: 0.5, lx: 0.2, smile: 0.4, ...HIP }], [l, { lid: 0.48, br: 0.8 }], [n, { lx: 0.8 }]])); place(830, 1210, 0.90, () => actor('wine', t, [[s, { x: 540, y: 1190, lid: 0.55, lx: -0.4, smile: 0.4, ...HIP }], [n, { lx: -0.8, lid: 0.45, br: 0.7, rot: -0.05, lh: [-1.30, 0.30], lg: 'open' }]]));
      if (!lit) { G.save(); G.globalAlpha = 0.86; G.fillStyle = '#0d1030'; G.fillRect(-400, -400, 1900, 2900); G.restore(); for (const [x, y] of [[262, 856], [386, 856], [742, 842], [858, 842]]) { oval(x, y, 44, 20); G.fillStyle = '#fff'; G.fill(); oval(x, y, 13, 16); G.fillStyle = INK; G.fill(); } } });
  }],
  ['names', () => L(18) - 0.16, function secondPlate(t) {
    const l = L(18);
    camera(1.22, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.2, rh: [1.15, 0.3], rg: 'fist' }], [l, { lid: 0.45, ba: -0.35, lx: -0.6 }], [part(18)(0.6), { lx: 0.7 }]], { held: (b, _l, r) => ladle(...r, 0.12, 0.8, 170) }); });
  }],
  ['goon', () => L(19) - 0.24, function goOn(t, q) {
    const l = L(19), m = part(19);
    camera(1.12 + 0.12 * q, 540, 870, () => { LOOK.set('room', t); actor('plate', t, [[l - 0.3, { ...PLATE, y: 1210, lid: 0.45, ...HIP }], [l, { lh: [-0.62, 0.22], lg: 'open', ba: 0.3, lid: 0.35 }], [m(0.48), { lh: [-1.18, 0.12], lg: 'hip', lid: 0.52, ba: -0.15 }], [m(0.62), { rh: [1.35, 0.42], rg: 'open', smile: 1.0, rot: 0.05 }], [m(0.85), { lidB: 0.45 }]]); });
  }],
  ['big', () => L(20) - 0.18, function theBigDinner(t) { // what an honest answer looks like
    const l = L(20), m = part(20);
    camera(1.0, 540, 870, () => { LOOK.set('gold', t); for (let i = 0; i < 7; i++) { const k = snap(t - l - i * 0.05); if (k < 0.02) continue; G.save(); G.translate(790, 1200 - i * 62); G.scale(k, k); oval(0, 0, 220 - 8 * (i % 2), 48); G.fillStyle = '#fff'; G.fill(); line(LINE); oval(0, -4, 160, 28); line(7, i % 2 ? '#e8403a' : '#1fa873'); oval(-60 + 40 * (i % 3), -4, 26, 9); G.fillStyle = '#8f4310'; G.fill(); G.restore(); }
      place(280, 1250, 0.92, () => actor('pip', t, [[l - 0.3, { ...PIP, lx: 0.6 }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.7, lx: 0.8, rh: [1.42, 0.62], rg: 'point', lh: [-1.3, 0.6] }]])); });
    void m;
  }],
  ['twice', () => L(21) - 0.20, function andMe(t) {
    const l = L(21);
    camera(1.14, 540, 820, () => { LOOK.set('room', t); actor('wine', t, [[l - 0.3, { x: 540, y: 1200, lid: 0.45, ...HIP }], [l, { lid: 0.55, smile: 0.8, rh: [1.45, 0.45], rg: 'open', rot: 0.04 }], [part(21)(0.68), { lidB: 0.5, rot: -0.05 }]]); });
    note(['big dinner', '+ wine = zzz'], t, l + 0.05, 540, 260);
  }],
  ['special', () => L(22) - 0.60, function iWasSpecial(t, q, s) { // the quiet one
    const l = L(22), n = L(23), o = L(24);
    camera(1.0 + 0.05 * q, 540, 890, () => { LOOK.set('hush', t); place(770, 1220, 0.80, () => actor('turkey', t, [[s, { ...TURK, lid: 0.5, ly: 0.7, lx: -0.2, ba: 0.5, smile: -0.6, lh: [-0.36, 0.29], rh: [0.36, 0.29] }], [n + 0.4, { ly: 0, lx: -0.8, lid: 0.25 }], [o - 0.05, { lx: 0.3, ly: -0.5, ba: 0.2, smile: 0.5, lid: 0.35 }]], { plain: 1 })); place(225, 1250, 0.82, () => actor('pip', t, [[s, { ...PIP, lid: 0.3, lx: 0.7, ba: 0.2, smile: 0, lh: [-0.4, 0.1], rh: [0.4, 0.1] }], [n, { rh: [1.35, 0.42], rg: 'open', smile: 0.4 }]])); });
  }],
  ['wait', () => L(25) - 0.44, function whosAtTheStove(t, q) {
    const l = L(25), m = part(25);
    camera(1.18 + 0.12 * q, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.5, { ...PIP, lid: 0.3, lx: 0.6 }], [l, { lid: 0, bh: 0.6, lx: 0, sq: 0.05 }], [m(0.35), { lx: -0.6, lid: 0.2 }], [m(0.68), { lx: 0.95, lid: 0.02, bh: 0.9 }]]); });
  }],
  ['empty', () => L(26) - 0.40, function nobodyIs(t, q) { // the emptiest, most beautiful stove
    const l = L(26);
    camera(1.0 + 0.10 * q, 540, 960, () => { LOOK.set('dream', t); rays(540, 760, t * 0.5, '#ffc870', '#ffa62b'); stoveTop(t, 0); pan(540, 1150, 0.8); for (let i = 0; i < 7; i++) { const r = 0.6 + 0.6 * Math.abs(Math.sin(t * 3 + i)); G.save(); G.translate(140 + 800 * rnd(i + 3), 640 + 420 * rnd(i + 11)); G.scale(r, r); poly([[0, -46], [11, -11], [46, 0], [11, 11], [0, 46], [-11, 11], [-46, 0], [-11, -11]], '#fff'); G.restore(); } void l; });
  }],
  ['nobody2', () => L(27) - 0.36, function nobodyWhispered(t, q) {
    const l = L(27);
    camera(1.36 + 0.14 * q, 540, 800, () => { LOOK.set('dream', t); actor('pip', t, [[l - 0.5, { ...PIP, lid: 0, bh: 0.6, smile: 0.2, lh: [-0.4, 0.2], rh: [0.4, 0.2] }], [l, { smile: 1.0, lid: 0.08 }]]); for (const s of [-1, 1]) { G.save(); G.globalAlpha = 0.9; G.translate(540 + s * 76 + 26, 742); const r = 0.7 + 0.3 * Math.sin(t * 9); G.scale(r, r); poly([[0, -30], [7, -7], [30, 0], [7, 7], [0, 30], [-7, 7], [-30, 0], [-7, -7]], '#ffd84d'); G.restore(); } });
  }],
  ['honeyno', () => L(28) - 0.24, function honeyNo(t) {
    const l = L(28);
    camera(1.14, 540, 830, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.15, lx: 0.4, bh: 0.5, ...HIP }], [l, { lid: 0.4, lh: [-0.8, 0.45], lg: 'open', rh: [0.8, 0.45], rg: 'open', ba: 0.3 }]]); });
  }],
  ['honeyyes', () => over(28) + 0.16, function honeyYes(t, q, s) { // click, and up goes the flame
    const on = t > s + 0.45;
    camera(1.02 + 0.05 * q, 540, 960, () => { LOOK.set('dream', t); stoveTop(t, on); const hop = ease(t, s, s + 0.32); place(300, mix(1700, 1196, hop) - 160 * Math.sin(hop * 3.14), 0.94, () => actor('pip', t, [[s, { ...PIP, y: 1070, floor: 1190, lid: 0, bh: 0.7, smile: 1, lh: [-1.3, 0.7], rh: [1.2, 0.8], rg: 'fist' }], [s + 0.36, { sq: -0.12 }], [s + 0.5, { sq: 0.06, lid: 0.4, ba: -0.25, lh: [-1.18, 0.12], lg: 'hip', rh: [1.15, 0.45] }]], { held: (b, _l, r) => ladle(...r, 0.14, 0.86, 170) })); burner(770, 1200, t, on); });
  }],
  ['making', () => L(29) - 0.70, function making(t, q, s) { // layer by layer, in time
    const l = L(29), n = L(30), e = over(30), c = Math.min(5, 1 + Math.floor(clamp((t - s) / (n + 0.2 - s)) * 4.99));
    camera(1.0, 540, 900, () => { LOOK.set('dream', t); place(860, 1140, 0.66, () => actor('turkey', t, [[s, { ...TURK, lid: 0.15, lx: -0.8, bh: 0.5, smile: 0, lh: [-1.1, 0.2], rh: [1.1, 0.2] }], [n + 0.3, { ba: 0.5, smile: 0.9, lid: 0.25, lh: [-0.36, 0.29], rh: [0.36, 0.29] }]], { plain: 1 })); stoveTop(t, 1, 1290);
      place(290, 1150, 0.80, () => actor('pip', t, [[s, { ...PIP, lx: 0.5, ly: -0.5, lid: 0.3, smile: 0.8, lh: [-1.18, 0.12], lg: 'hip', rh: [1.25, 0.40], rg: 'fist' }], [n, { ly: 0.1, lx: 0.9, lid: 0.1, sq: 0.10, mw: 1.3, loud: 1.2, bh: 0.6, rh: [1.2, 0.80] }]], { held: (b, _l, r) => ladle(...r, t < n ? 0.7 + 0.2 * Math.sin(t * 11) : 0.12, 0.86, 170) })); burner(560, 1284, t, 1); pan(560, 1232, 0.80); sandwich(560, 1210, 0.70, t > n + 0.4 ? 6 : c); void e; void l; });
  }],
  ['awake', () => L(31) - 0.46, function oneIsAwake(t, q, s) {
    const l = L(31);
    camera(1.0, 540, 880, () => { den(t); couch(600, 960, 0.78, t, t > s + 0.1 ? 1 : 0); ZZ(330, 600, t, 2, 0.9); if (t > s + 0.2) say('!', 890, 640, 230 * snap(t - s - 0.2), '#ffd84d', 'Lilita', 50); place(235, 1360, 0.78, () => actor('bruno', t, [[s, { ...PIP, lx: 0.8, lid: 0.1 }], [l, { lx: 0.4, sq: 0.13, mw: 1.35, loud: 1.35, bh: 1, ba: 0.4, lh: [-0.88, 0.85], rh: [0.88, 0.85] }]])); });
  }],
  ['taste', () => over(31) + 0.14, function theTaste(t, q, s) { // nobody breathes
    const go = L(32), a = ease(t, s + 0.05, s + 0.55), b = ease(t, s + 0.70, s + 1.10), c = ease(t, s + 1.75, s + 2.05), away = t > s + 0.70, thumb = t > s + 1.75;
    camera(1.0 + 0.05 * q, 540, 880, () => { LOOK.set('dream', t); place(250, 1250, 0.84, () => actor('pip', t, [[s, { ...PIP, lid: 0, lx: 0.9, bh: 0.6, smile: -0.1, ba: 0.4, lh: [-0.4, 0.3], rh: [0.4, 0.3] }], [s + 1.1, { lid: 0.99, smile: -0.8, sq: -0.08 }], [s + 1.85, { lid: 0, sq: 0.08, smile: 0.4, bh: 1 }]]));
      G.save(); G.translate(760, 1290); oval(0, 0, 270, 58); G.fillStyle = '#fff'; G.fill(); line(LINE + 2); oval(0, -6, 190, 34); line(8, '#e8403a'); G.restore();
      if (!away) sandwich(740, 1276, 0.66); const x = away ? mix(770, 1560, b) : mix(1560, 770, a);
      if (!thumb && x < 1540) { const y = 1190 - (away ? 130 * b : 0); cook(x + 150, y - 40, 2.95, 0.62, away ? 'pinch' : 'open', { flip: -1 }); if (away) sandwich(x - 30, y + 86, 0.66); }
      if (thumb) cook(mix(1560, 830, c), 960, 3.14, 0.92, 'thumb', { flip: -1 }); if (t > s + 1.10 && t < s + 1.78) for (const [i, [x2, y2]] of [[620, 640], [860, 760]].entries()) { const k = snap(t - s - 1.12 - i * 0.24); if (k > 0.02) say('CRUNCH', x2, y2, 130 * k, '#fff', 'Lilita', 46); } void go; });
  }],
  ['liked', () => L(32) - 0.12, function theyLikedIt(t) { // the note stays up until the penny drops
    const l = L(32), m = part(32);
    camera(1.0, 540, 880, () => { LOOK.set('gold', t); rays(540, 800, t, '#ffd76b', '#ffb01f'); confetti(t, l, 24); place(540, 1300, 0.90, () => actor('pip', t, [[l - 0.3, { ...PIP, smile: 1 }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.8, smile: 1.2, lh: [-1.35, 0.95], rh: [1.35, 0.95] }], [m(0.45), { ly: 0.9, lh: [-1.3, 0.35], rh: [1.3, 0.35] }]])); });
    if (t > m(0.36)) { const k = snap(t - m(0.36)); G.save(); G.translate(540, 390); G.scale(k, k); G.translate(-540, -390); card(540, 390, 0.95, [['Breakfast:', '#e8325a'], ['Pip!', INK, 150]]); G.restore(); }
  }],
  ['forb', () => L(33) - 0.34, function forBreakfast(t, q, s) {
    const l = L(33), m = part(33);
    camera(1.0 + 0.04 * q, 540, 880, () => { LOOK.set('sack', t); place(825, 1290, 0.82, () => actor('bruno', t, [[s, { ...PIP, ly: 0.9, lx: -0.3, lid: 0.1 }], [l, { ly: 0.3, lx: -0.8, lid: 0.15, ba: 0.4 }], [m(0.45), { bh: 0.7, smile: -0.6, lh: [-0.4, 0.25], rh: [0.4, 0.25] }]])); place(245, 1290, 0.82, () => actor('pip', t, [[s, { ...PIP, smile: 1.1, bh: 0.6, lx: 0.4, lh: [-1.2, 0.5], rh: [1.2, 0.5] }], [m(0.72), { smile: 0.3, bh: 0.3 }], [over(33) + 0.15, { smile: -0.5, lid: 0, ly: 0.9, lx: 0.4, lh: [-1.1, 0.1], rh: [1.1, 0.1] }]])); });
    card(540, 390, 0.95, [['Breakfast:', '#e8325a'], ['Pip!', INK, 150]]);
  }],
  ['no', () => L(34) - 0.40, function no(t, q, s) {
    const l = L(34), e = over(34);
    camera(mix(1.20, 1.04, ease(t, l + 0.2, e + 0.9)), 540, 870, () => { LOOK.set('pip', t); actor('pip', t, [[s, { ...PIP, lid: 0, bh: 0.6, smile: -0.4, rh: [1.12, 0.32], rg: 'fist', lh: [-1.18, 0.12], lg: 'hip' }], [l - 0.05, { lid: 0.5, bh: 0, ba: -0.14 }], [e + 0.6, { lx: 0.9 }], [e + 1.1, { lx: -0.9 }], [e + 1.6, { lx: 0, lid: 0.99 }]], { held: (b, _l, r) => ladle(...r, 0.10, 0.85, 170) }); });
  }],
];
roll(LIST);
