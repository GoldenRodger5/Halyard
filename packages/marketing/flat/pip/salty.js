/**
 * Too Salty, in the bold cartoon. Pip cooks for real people at last, and the lid comes off the salt.
 * Needs props.js. Words and silences are in scene3d/toon_salty.lines.json, facts in facts/pip-n6-salty.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, L, over, part, box, say, place, pin, wrap, note, rays, drops, confetti, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion

// ── A lot of Salt, a deep Potato, and the soup's friends ──────────────────
const heap = (v) => Math.sqrt(Math.max(0, 1 - v ** 1.7)) * (1 + 0.03 * Math.sin(v * 40)), tater = (v) => Math.sqrt(Math.max(0, 1 - ((v - 0.5) / 0.5) ** 2)) * (1 + 0.10 * Math.sin(v * 5 + 0.6)), slab = (v) => (v < 0.04 || v > 0.96 ? 0.93 : 1);
const bulb = (v) => Math.max(v < 0.72 ? Math.sqrt(Math.max(0, 1 - ((v - 0.35) / 0.37) ** 2)) : 0, v > 0.58 ? mix(0.46, 0.13, ease(v, 0.58, 0.84)) : 0);
Object.assign(KIND, { salt: { w: 330, h: 470, prof: heap, eye: 0.50, er: 72, gap: 76, mouth: 0.25 }, potato: { w: 265, h: 560, prof: tater, eye: 0.62, er: 74, gap: 78, mouth: 0.38 }, cheddar: { w: 225, h: 610, prof: slab, eye: 0.62, er: 76, gap: 80, mouth: 0.36 }, garlic: { w: 285, h: 560, prof: bulb, eye: 0.425, er: 76, gap: 78, mouth: 0.185 } });
Object.assign(SKIN, { salt: ['#f4f8ff', '#c3d1ee', '#ffffff'], potato: ['#d9a765', '#b17d3f', '#f0cc96'], cheddar: ['#ff9f2e', '#e07a12', '#ffc873'], garlic: ['#fbf1e4', '#d9bfe0', '#ffffff'], onion: ['#e08a24', '#b0590f', '#ffd27a'] });
LOOK.inside.salt = (b) => { for (let i = 0; i < 26; i++) { const v = 0.06 + 0.8 * rnd(i + 3), u = (rnd(i + 40) - 0.5) * 1.6 * heap(v), [x, y] = b.at(u, v); G.save(); G.translate(x, y); G.rotate(rnd(i) * 3); box(-8, -8, 16, 16, 3, '#dbe6fb', 0); G.restore(); } };
LOOK.inside.potato = (b) => { for (const [u, v] of [[-0.55, 0.82], [0.6, 0.76], [-0.78, 0.52], [0.72, 0.42]]) { const [x, y] = b.at(u, v); oval(x, y, 15, 9); G.fillStyle = '#8a5a2a'; G.fill(); } if (b.p.robe) { const f = (a) => { trace(a); G.fillStyle = '#b7a4ff'; G.fill(); line(LINE - 2); }; f([b.at(-1.3, 0.34), b.at(-0.55, 0.32), b.at(0.06, 0.02), b.at(0, -0.2), b.at(-1.3, -0.2)]); f([b.at(1.3, 0.34), b.at(0.55, 0.32), b.at(-0.06, 0.02), b.at(0, -0.2), b.at(1.3, -0.2)]); } if (b.p.wet) wrap(b, -0.1, 0.20 * b.p.wet + 0.02, '#f0b24a'); };
LOOK.inside.cheddar = (b) => wrap(b, -0.1, 0.12, '#e8403a');
const toque = (b, k = 1) => pin(b, 0, 0.93, () => { G.rotate(0.05); G.scale(k, k); for (const [x, y, r] of [[-70, -104, 62], [70, -104, 62], [0, -132, 76]]) { oval(x, y, r, r); G.fillStyle = '#fff'; G.fill(); line(LINE + 6); } for (const [x, y, r] of [[-70, -104, 58], [70, -104, 58], [0, -132, 72]]) { oval(x, y, r, r); G.fillStyle = '#fff'; G.fill(); } box(-92, -84, 184, 96, 16, '#fff', LINE - 1); });
const pipOver = LOOK.over.pip; LOOK.over.pip = (b, t) => { if (pipOver) pipOver(b, t); toque(b); };
LOOK.over.milk = (b) => { trace([b.at(-1, 0.735), b.at(0, 0.735), b.at(1, 0.735)], false); line(LINE - 2); trace([b.at(-0.76, 0.89), b.at(0, 0.89), b.at(0.76, 0.89)], false); line(LINE - 2); };
Object.assign(WALL, { supper: ['#ff9d5c', '#ff8d45', '#c9571f'], hush: ['#54508f', '#54508f', '#332f66'], dining: ['#ffd98a', '#ffcf72', '#d99a3a'] });
PLAIN.push('supper', 'hush', 'dining');

// ── The pot ───────────────────────────────────────────────────────────────
const RIM = 1010, BROTH = '#f0b24a';
const potBack = (k = 1) => { G.save(); G.translate(540, RIM); G.scale(k, k); oval(0, 0, 420, 96); G.fillStyle = '#2f3550'; G.fill(); line(LINE + 3); oval(0, 26, 372, 74); G.fillStyle = BROTH; G.fill(); G.restore(); };
const potFront = (t, k = 1) => { G.save(); G.translate(540, RIM); G.scale(k, k); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 410, 110); G.quadraticCurveTo(s * 540, 90, s * 530, 180); G.quadraticCurveTo(s * 520, 250, s * 404, 230); line(56); line(28, '#2f3550'); } const body = () => { G.beginPath(); G.moveTo(-420, 0); G.bezierCurveTo(-400, 124, 400, 124, 420, 0); G.lineTo(404, 380); G.quadraticCurveTo(400, 450, 320, 450); G.lineTo(-320, 450); G.quadraticCurveTo(-400, 450, -404, 380); G.closePath(); }; body(); G.fillStyle = '#e8403a'; G.fill(); G.save(); G.clip(); poly([[-330, -50], [-220, -50], [-220, 500], [-330, 500]], '#ff7a6b'); G.restore(); body(); line(LINE + 4); G.restore(); void t; };
const steam = (t, x = 540, y = RIM - 60, k = 1) => { for (let i = 0; i < 4; i++) { G.beginPath(); for (let j = 0; j <= 9; j++) G.lineTo(x + (i - 1.5) * 170 * k + 24 * Math.sin(j * 0.9 - t * 4 + i * 2), y - j * 36 * k); G.save(); G.globalAlpha = 0.55; line(20 * k, '#fff'); G.restore(); } };
const inPot = (who, t, keys, k = 1, opt) => { potBack(k); const b = actor(who, t, keys, opt); potFront(t, k); return b; };
const DIP = { x: 540, y: RIM + 170, floor: 40000 };
const shaker = (x, y, a, lid, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); poly([[-70, -20], [70, -20], [92, 230], [-92, 230]], '#dff1ff'); G.beginPath(); G.moveTo(-70, -20); G.lineTo(70, -20); G.lineTo(92, 230); G.lineTo(-92, 230); G.closePath(); line(LINE); say('SALT', 0, 140, 66, '#3f8cff'); if (lid) { box(-78, -92, 156, 80, 34, '#9fb0cf', LINE); for (const u of [-34, 0, 34]) { oval(u, -66, 8, 8); G.fillStyle = INK; G.fill(); } } G.restore(); };
const spoon = (x, y, a, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-15, 0, 30, 380, 15, '#c98a4b'); oval(0, -44, 62, 78); G.fillStyle = '#dca061'; G.fill(); line(LINE); oval(0, -46, 42, 54); G.fillStyle = BROTH; G.fill(); line(7); G.restore(); };
const bowl = (x, y, k, full) => { G.save(); G.translate(x, y); G.scale(k, k); oval(0, 0, 170, 42); G.fillStyle = full ? BROTH : '#cfd9ee'; G.fill(); line(LINE); if (full) { box(-44, -26, 88, 40, 8, '#ff9f2e', LINE - 4); } G.beginPath(); G.moveTo(-170, 0); G.bezierCurveTo(-130, 52, 130, 52, 170, 0); G.bezierCurveTo(160, 120, 80, 150, 0, 150); G.bezierCurveTo(-80, 150, -160, 120, -170, 0); G.closePath(); G.fillStyle = '#fff'; G.fill(); line(LINE); G.restore(); };
const broth = (x, y, a, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-110, -150, 220, 330, 20, '#1fa873', LINE + 1); box(-110, -60, 220, 150, 0, '#fffaf0', LINE - 3); say('BROTH', 0, 6, 64, INK); say('no salt', 0, 66, 60, '#e8325a', 'Caveat'); box(-40, -196, 80, 50, 12, '#fffaf0', LINE - 2); G.restore(); };
const swingDoor = (t, open) => { G.fillStyle = '#ffe9a8'; G.fillRect(180, 80, 720, 1120); const w = mix(720, 560, Math.abs(open)), x = open > 0 ? 180 : 900 - w; box(x, 80, w, 1120, 10, '#a5552a', LINE + 4); oval(x + w / 2, 420, 120, 120); G.fillStyle = '#ffd98a'; G.fill(); line(LINE + 6); };
const paper = (x, y, a, k, rows, c) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-330, -210, 660, 420, 14, INK, 0); box(-340, -222, 660, 420, 14, '#fffaf0', LINE); rows.forEach((w, i) => say(w, -10, (i - (rows.length - 1) / 2) * 118 + 24, 112, c, 'Caveat')); G.restore(); };

/** Pip behind the pot with the salt upside down in one fist. */
const pinching = (t, [dx, dy], lid, look) => place(400, 985, 0.92, () => actor('pip', t, [[0, { ...PIP, y: 1190, floor: 1260, lh: [-1.18, 0.3], lg: 'hip', rg: 'fist', ...look }]], { grab: { r: [540 + (752 + dx - 400) / 0.92, 1190 + (596 + dy - 985) / 0.92] }, held: () => { G.save(); G.translate(540 - 400 / 0.92, 1190 - 985 / 0.92); G.scale(1 / 0.92, 1 / 0.92); shaker(885 + dx, 725 + dy, 2.35, lid, 0.9); G.restore(); } }));

const S = over(1) + 0.10, OUT = over(15) + 0.20, IN = L(16) - 0.55, run = (k) => mix(OUT, IN, k);

const LIST = [
  ['menu', 0, function theMenu(t) {
    const l = L(0), m = part(0);
    camera(mix(1.0, 1.06, ease(t, 0, over(0))), 540, 850, () => { LOOK.set('supper', t); place(540, 985, 0.98, () => actor('pip', t, [[0, { ...PIP, y: 1190, floor: 1260, lid: 0.02, bh: 0.7, lx: 0.7, smile: 0.3, lh: [-1.15, 0.6], rh: [1.2, 0.6] }], [m(0.35), { lx: -0.7 }], [m(0.6), { lx: 0, bh: 1, smile: -0.4, lh: [-1.2, 0.85], rh: [1.2, 0.85], sq: 0.06 }]])); potBack(0.94); potFront(t, 0.94); });
  }],
  ['forks', () => L(1) - 0.04, function forks(t) {
    const l = L(1), m = part(1);
    camera(1.10, 540, 860, () => { LOOK.set('sack', t); place(400, 1220, 0.98, () => actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.9, ba: 0.4, lx: 0.8, rh: [1.4, 0.55], rg: 'point', lh: [-1.3, 0.8] }], [m(0.55), { lx: 0, lh: [-0.85, 0.85], rh: [0.85, 0.85] }]])); if (t > m(0.55)) for (const [i, x] of [820, 960].entries()) { const k = snap(t - m(0.55) - i * 0.06); G.save(); G.translate(x, 1500 - 560 * k); box(-16, -20, 32, 520, 16, '#dfe6f2', LINE); box(-62, -120, 124, 110, 30, '#dfe6f2', LINE); for (const u of [-46, 0, 46]) box(u - 13, -270, 26, 170, 13, '#dfe6f2', LINE - 2); G.restore(); } });
  }],
  ['pinch', () => S, function pinch(t, q, s) {
    const m = part(2);
    const sh = 16 * Math.sin(t * 22) * (t > m(0.3) ? 1 : 0);
    camera(1.06, 540, 850, () => { LOOK.set('supper', t); pinching(t, [0, sh], true, { lid: 0.3, lx: 0.7, smile: 0.4 }); potBack(0.94); potFront(t, 0.94); if (t > m(0.3)) for (let i = 0; i < 9; i++) { const u = (t * 2.2 + i / 9) % 1; box(885 - 50 * rnd(i), 790 + 220 * u, 14, 14, 3, '#fff', 5); } });
  }],
  ['lid', () => over(2) + 0.06, function theLid(t, q, s) { // the whole box
    const g = clamp((t - s) / 0.55);
    camera(1.0, 540, 860, () => { LOOK.set('supper', t); pinching(t, [0.3 * Math.sin(t * 40) * (g < 1), 0], false, { lid: 0, bh: 1, wide: 1.05, smile: -0.8, lx: 0.7, ly: -0.5 }); potBack(0.94); if (g > 0.05) { G.beginPath(); G.moveTo(842, 690); G.lineTo(927, 770); G.lineTo(mix(927, 920, g), mix(770, 1040, g)); G.lineTo(mix(842, 560, g), mix(690, 1060, g)); G.closePath(); G.fillStyle = '#f4f8ff'; G.fill(); line(LINE); } potFront(t, 0.94); G.save(); G.translate(900 - 230 * g, 700 + 900 * g * g - 560 * g); G.rotate(2.35 + g * 9); if (g < 0.95) box(-78, -40, 156, 80, 34, '#9fb0cf', LINE); G.restore(); drops(740, RIM, t - s - 0.42, BROTH, 16, 900); }, t < s + 0.6 ? 9 : 0, t);
  }],
  ['alot', () => L(3) - 0.62, function imALot(t, q, s) {
    const l = L(3), up = ease(t, s, s + 0.45);
    camera(1.06 + 0.05 * q, 540, 850, () => { LOOK.set('supper', t); inPot('salt', t, [[s, { ...DIP, y: mix(RIM + 560, RIM + 110, up), lid: 0.15, smile: 1, lh: [-1.1, 0.25], rh: [1.1, 0.25] }], [l, { rh: [1.25, 0.6], rg: 'open', bh: 0.4 }], [over(3) - 0.1, { lid: 0.3, rot: 0.05 }]]); });
  }],
  ['breakfast', () => L(4) - 0.03, function breakfast(t) {
    const l = L(4);
    camera(1.26, 540, 850, () => { G.fillStyle = '#e8325a'; G.fillRect(-400, -400, 1900, 2800); rays(540, 860, t, '#ff5d73', '#ff5d73'); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.16, mw: 1.5, loud: 1.5, bh: 1, ba: 0.5, lid: 0, lh: [-0.90, 0.84], rh: [0.90, 0.84] }]]); }, 11, t);
  }],
  ['internet', () => L(5) - 0.04, function theInternet(t) {
    const l = L(5);
    camera(1.18, 540, 860, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.1, mw: 1.25, loud: 1.25, bh: 0.5, lx: 0.7, ly: -0.2, rh: [1.12, 0.52], rg: 'fist', lh: [-1.18, 0.12], lg: 'hip' }]], { held: (_b, _l, [x, y]) => { G.save(); G.translate(x + 6, y - 90); G.rotate(0.12); box(-84, -140, 168, 280, 30, '#120c22', LINE); box(-66, -116, 132, 222, 12, '#fff', 0); oval(0, -10, 46, 34); G.fillStyle = '#d9a765'; G.fill(); line(8); say('?!', 0, 82, 62, '#e8325a'); G.restore(); } }); });
  }],
  ['absorb', () => over(5) + 0.10, function absorb(t, q, s) { // as into a hot tub
    const l = L(6), dn = ease(t, s + 0.1, l + 0.3);
    camera(1.06, 540, 850, () => { LOOK.set('supper', t); steam(t); inPot('potato', t, [[s, { ...DIP, y: mix(RIM - 90, RIM + 130, dn), robe: 1, lid: 0.55, smile: 0.4, lh: [-1.5, 0.35], rh: [1.5, 0.35] }], [part(6)(0.55), { lid: 0.99, smile: 0.7, rot: -0.04 }]]); });
  }],
  ['working', () => L(7) - 0.04, function isItWorking(t) {
    const l = L(7);
    camera(1.28, 540, 820, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.9, ba: 0.3, lid: 0, lh: [-0.4, 0.12], rh: [0.4, 0.12], lg: 'fist', rg: 'fist' }]]); });
  }],
  ['feeling', () => L(8) - 0.16, function feeling(t, q) {
    const l = L(8);
    camera(1.02 + 0.06 * q, 540, 800, () => { LOOK.set('supper', t); steam(t); inPot('potato', t, [[l - 0.3, { ...DIP, y: RIM + 130, robe: 1, lid: 0.99, smile: 0.4, lh: [-1.5, 0.35], rh: [1.5, 0.35] }], [l, { tear: 0.6, ba: 0.4, lid: 0.4, ly: -0.6, rh: [0.35, 0.22], rg: 'open' }]]); });
  }],
  ['taste', () => over(8) + 0.12, function taste(t, q, s) { // her face folds in half
    const l = L(9);
    camera(1.18, 540, 840, () => { LOOK.set('green', t); actor('milk', t, [[s, { x: 540, ...FRONT, lid: 0.35, ly: 0.4, lh: [-1.18, 0.12], lg: 'hip', rh: [0.42, 0.26], rg: 'fist' }], [s + 0.34, { sq: -0.24, lid: 0.99, smile: -1, ba: -0.6, rh: [1.0, 0.30] }], [l - 0.12, { sq: 0, lid: 0.5, ba: 0, smile: -0.2, lx: 0.2 }]], { held: (_b, _l, [x, y]) => spoon(x - 12, y - 66, -0.2, 0.6) }); });
  }],
  ['drank', () => L(10) - 0.04, function youDrankIt(t) {
    const l = L(10), m = part(10);
    camera(0.98, 550, 860, () => { LOOK.set('supper', t); place(700, 1160, 0.92, () => actor('potato', t, [[l - 0.3, { x: 540, y: 1190, robe: 1, wet: 1, wide: 1.2, lid: 0.4, lx: -0.6, smile: 0.1, lh: [-0.3, 0.12], rh: [0.3, 0.12] }], [m(0.5), { lid: 0.2, bh: 0.4 }]])); place(230, 1290, 0.84, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.6, ba: -0.4, lx: 0.8, rh: [1.35, 0.50], rg: 'point', lh: [-1.3, 0.8] }], [m(0.5), { rh: [1.35, 0.85], rot: 0.07 }]])); });
  }],
  ['never', () => L(11) - 0.14, function neverSaid(t) {
    const l = L(11), m = part(11);
    camera(1.22, 540, 860, () => { LOOK.set('supper', t); actor('potato', t, [[l - 0.3, { x: 540, y: 1190, robe: 1, wet: 1, wide: 1.15, lid: 0.5, smile: 0.1, lh: [-1.1, 0.2], rh: [1.1, 0.2] }], [m(0.5), { rh: [1.35, 0.62], rg: 'point', lid: 0.45, br: 0.8, rot: 0.05 }]]); });
    note(['drinks the soup', 'AND the salt'], t, m(0.12), 540, 300);
  }],
  ['ruin', () => over(11) + 0.18, function iRuin(t, q, s) { // the quiet one
    const l = L(12);
    camera(1.02 + 0.05 * q, 540, 850, () => { LOOK.set('hush', t); inPot('salt', t, [[s, { ...DIP, y: RIM + 110, lid: 0.3, smile: 0, lx: -0.4, lh: [-1.1, 0.25], rh: [1.1, 0.25] }], [l - 0.35, { y: RIM + 50, rot: 0.10, ba: 0.4, lh: [-0.9, 0.18], rh: [1.25, 0.12] }], [l, { ly: 0.7, lid: 0.45, smile: -0.4 }]]); });
  }],
  ['pot', () => L(13) - 0.26, function justALot(t) {
    const l = L(13), m = part(13);
    camera(1.22, 540, 830, () => { LOOK.set('hush', t); actor('pip', t, [[l - 0.4, { ...PIP, lid: 0.3, ba: 0.35, smile: -0.1, lx: 0.5, lh: [-1.0, 0.1], rh: [1.0, 0.1] }], [m(0.25), { smile: 0.4, rh: [1.25, 0.30], rg: 'open' }]]); });
  }],
  ['what', () => L(14) - 0.20, function whatDoIDo(t) {
    const l = L(14);
    camera(1.02, 540, 830, () => { LOOK.set('hush', t); inPot('salt', t, [[l - 0.3, { ...DIP, y: RIM + 60, lid: 0.35, ly: 0.5, ba: 0.4, lh: [-1.1, 0.25], rh: [1.1, 0.25] }], [l, { ly: -0.3, lid: 0.1, bh: 0.5 }]]); });
  }],
  ['more', () => L(15) - 0.22, function moreSoup(t) { // the one fact
    const l = L(15), m = part(15), up = snap(t - m(0.35));
    camera(1.06, 540, 860, () => { LOOK.set('pip', t); place(420, 1220, 1.0, () => actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.25, ...HIP }], [m(0.35), { rh: [1.55, 0.62], rg: 'fist', smile: 0.8, bh: 0.5, lid: 0.1 }]], { held: (_b, _l, [x, y]) => { if (t > m(0.35)) broth(x + 6, y - 128 + 500 * (1 - Math.min(1, up)), 0.08, 1.0); } })); });
    note(['more soup, no salt'], t, m(0.55), 540, 270);
  }],
  ['pour', () => run(0), function pour(t, q, s) { // music
    camera(1.0, 540, 870, () => { LOOK.set('supper', t); const X = 800 + (-1.15 * 0.9 * 270) * 0.84, Y = 560; place(850, 1060, 0.84, () => actor('bruno', t, [[s, { ...PIP, y: 1190, floor: 1260, lid: 0, bh: 1, smile: -0.9, lx: -0.8, lg: 'fist', rh: [0.9, 0.9] }]], { mw: 1.3, grab: { l: [540 + (X - 850) / 0.84, 1190 + (Y - 1060) / 0.84] }, held: () => { G.save(); G.translate(540 - 850 / 0.84, 1190 - 1060 / 0.84); G.scale(1 / 0.84, 1 / 0.84); broth(X - 100, Y + 46, -2.0, 0.9); G.restore(); } })); potBack(1.12); place(650, RIM + 90, 0.62, () => actor('salt', t, [[s, { x: 540, y: 1190, floor: 40000, lid: 0.1, smile: 1, ly: -0.6, lx: -0.8, lh: [-1.2, 0.7], rh: [1.2, 0.7] }]])); if (t > s + 0.15) { const x = X - 262, y = Y + 118; poly([[x - 44, y], [x + 40, y + 16], [x + 24, RIM + 40], [x - 56, RIM + 40]], BROTH); G.beginPath(); G.moveTo(x - 44, y); G.lineTo(x - 56, RIM + 40); G.moveTo(x + 40, y + 16); G.lineTo(x + 24, RIM + 40); line(LINE); } potFront(t, 1.12); });
  }],
  ['jump', () => run(0.19), function cannonball(t, q, s) {
    camera(1.0, 540, 870, () => { LOOK.set('supper', t); potBack(1.12); const g = clamp((t - s) / 0.85), arc = (x0, x1, u) => [mix(x0, x1, u), 300 - 380 * Math.sin(u * 2.2) + 900 * u * u]; for (const [who, x0, x1, d, r] of [['onion', -150, 400, 0, 5], ['garlic', 1230, 690, 0.10, -5]]) { const u = clamp((g - d) / (1 - d)); if (u > 0 && u < 1) { const [x, y] = arc(x0, x1, u); G.save(); G.translate(x, y); G.rotate(r * u); G.translate(-540, -1000); place(540, 1110, 0.62, () => actor(who, t, [[s, { x: 540, y: 1190, floor: 40000, lid: 0.99, smile: 1, lh: [-0.4, 0.05], rh: [0.4, 0.05] }]])); G.restore(); } } potFront(t, 1.12); drops(540, RIM, t - s - 0.80, BROTH, 26, 1200); });
  }],
  ['slide', () => run(0.36), function slide(t, q, s) {
    const g = ease(t, s, s + 0.55);
    camera(1.0, 540, 870, () => { LOOK.set('supper', t); steam(t); potBack(1.12); place(290, RIM + 110, 0.56, () => actor('onion', t, [[s, { x: 540, y: 1190, floor: 40000, lid: 0.35, smile: 0.8, lx: 0.6, lh: [-1.2, 0.4], rh: [1.2, 0.4] }]])); place(790, RIM + 110, 0.60, () => actor('garlic', t, [[s, { x: 540, y: 1190, floor: 40000, lid: 0.35, smile: 0.9, lx: -0.7, lh: [-1.2, 0.4], rh: [1.2, 0.4] }]])); G.save(); G.translate(mix(1300, 540, g), mix(380, RIM - 20, g)); G.rotate(mix(0.6, 0, g)); G.translate(-540, -1190); place(540, 1200, 0.62, () => actor('cheddar', t, [[s, { x: 540, y: 1190, floor: 40000, lid: 0.3, smile: 0.9, lh: [-1.3, 0.75], rh: [1.3, 0.75] }], [s + 0.55, { lid: 0.6, sq: -0.06 }]])); G.restore(); potFront(t, 1.12); });
  }],
  ['out', () => run(0.53), function out(t, q, s) { // through the door
    const open = Math.sin((t - s) * 5) * Math.exp(-(t - s) * 1.2);
    camera(1.0, 540, 860, () => { LOOK.set('navy', t); swingDoor(t, open); for (let i = 0; i < 3; i++) { const u = clamp((t - s - 0.05 - i * 0.24) / 0.45); if (u < 1) bowl(mix(120 + i * 60, 560, u), 1330 - 220 * u, mix(1.0, 0.45, u), 1); } });
  }],
  ['silence', () => run(0.68), function silence(t, q, s) {
    camera(1.02 + 0.05 * q, 565, 860, () => { LOOK.set('hush', t); place(760, 1230, 0.84, () => actor('pearl', t, [[s, { ...PIP, lid: 0.1, ly: -0.2, lx: 0, smile: -0.3, lh: [-1.15, 0.12], lg: 'fist', rh: [1.0, 0.1] }], [s + 0.55, { lx: -0.9, ly: 0.7, lid: 0.3 }]])); place(330, 1230, 0.86, () => actor('bruno', t, [[s, { ...PIP, lid: 0, bh: 0.9, ba: 0.5, smile: -0.8, lh: [-0.4, 0.3], lg: 'fist', rh: [1.12, 0.12], rg: 'fist' }]])); });
  }],
  ['back', () => run(0.85), function back(t, q, s) { // licked clean
    const g = ease(t, s, s + 0.45);
    camera(1.04, 540, 880, () => { LOOK.set('dining', t); for (const [x, y, k] of [[300, 1130, 1.0], [780, 1130, 1.0], [540, 1290, 1.15]]) bowl(mix(x + 900, x, g), y, k, 0); if (g > 0.95) for (const [x, y] of [[330, 1020], [820, 1040], [560, 1170]]) { G.save(); G.translate(x, y); const r = 1 + 0.5 * Math.sin(t * 9 + x); G.scale(r, r); poly([[0, -34], [9, -9], [34, 0], [9, 9], [0, 34], [-9, 9], [-34, 0], [-9, -9]], '#fff'); G.restore(); } });
  }],
  ['look', () => IN, function lookAtYou(t, q) {
    const l = L(16);
    camera(1.18 + 0.05 * q, 540, 840, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.6, { x: 540, ...FRONT, ...HIP, lid: 0.35, lx: 0.3 }], [l, { rot: 0.05, smile: 0.9, lid: 0.4, br: 0.6 }]]); });
  }],
  ['staff', () => L(17) - 0.30, function imStaff(t) {
    const l = L(17);
    camera(1.26, 540, 810, () => { LOOK.set('love', t); confetti(t, 0, 14); actor('pip', t, [[l - 0.5, { ...PIP, lid: 0.2, ba: 0.3, smile: 0.3, lh: [-0.4, 0.12], rh: [0.4, 0.12] }], [l, { smile: 1, ly: -0.5, tear: 0.35, lid: 0.25 }]]); });
  }],
  ['note', () => over(17) + 0.35, function theNote(t, q, s) { // the hand's writing, with a corner folded over
    const l = L(18), m = part(18), e = over(18), flip = l - 1.05, f = t < flip ? 1 : Math.abs(Math.cos(clamp((t - flip) / 0.4) * 3.1416)), rear = t > flip + 0.2, open = snap(t - e - 0.45);
    camera(mix(1.0, 1.05, q), 540, 860, () => { LOOK.set('pip', t); G.save(); G.translate(540, 560); G.scale(Math.max(0.03, f), 1); paper(0, 0, -0.03, 1.05 * snap(t - s), rear ? ['same again?', 'for 4' + (t > e + 0.45 ? '0.' : '  ')] : ['best soup', 'ever.'], rear ? '#e8325a' : INK); if (rear && open < 1) { G.save(); G.rotate(-0.03); poly([[70, 208], [340, 208], [340, -20]], '#16897c'); poly([[70, 208], [340, -20], [96, 0]], '#e9dcc0'); G.beginPath(); G.moveTo(70, 208); G.lineTo(340, -20); G.lineTo(96, 0); G.closePath(); line(LINE - 1); G.restore(); } G.restore();
      place(540, 1430, 0.76, () => actor('pip', t, [[s, { ...PIP, ly: 0.9, lid: 0.15, smile: 0.9, bh: 0.5, lh: [-0.4, 0.12], rh: [0.4, 0.12] }], [l, { ly: 0, sq: 0.08, smile: 1, lid: 0.3, br: 0.7, lh: [-1.2, 0.12], lg: 'hip', rh: [1.3, 0.55] }], [m(0.7), { rh: [1.4, 0.75], rot: 0.05 }], [e + 0.45, { ly: 0.9, lid: 0, wide: 1.06, bh: 1, smile: -0.2, sq: -0.06, rot: 0, lh: [-1.0, 0.1], lg: 'open', rh: [1.0, 0.1] }]])); }, t > e + 0.45 ? 8 : 0, t);
  }],
  ['no', () => L(19) - 0.30, function notAFour(t, q, s) {
    const l = L(19), e = over(19);
    camera(mix(1.10, 1.00, ease(t, e + 0.3, e + 1.1)), 540, 840, () => { LOOK.set('pip', t); paper(830, 400, 0.07, 0.54, ['same again?', 'for 40.'], '#e8325a'); actor('pip', t, [[s - 0.2, { ...PIP, lid: 0, bh: 0.9, lx: 0.7, ly: 0.8, lh: [-1.0, 0.1], rh: [1.0, 0.1] }], [l - 0.05, { lid: 0.12, bh: 0.6, ba: 0.3, smile: -0.5, lx: 0, ly: 0 }], [e + 0.6, { lx: 0.8, ly: 0.7, lid: 0.05 }], [e + 1.3, { lx: 0, ly: 0, lid: 0, smile: 1.0, ba: 0.4, bh: 0.7 }]]); });
  }],
];
roll(LIST);
