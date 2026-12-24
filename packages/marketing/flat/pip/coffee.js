/**
 * The Coffee, in the bold cartoon. Pip's first breakfast shift, a mug who says he will take care of everything, and Milk has to cook.
 * Needs props.js and xmas.js. Follows microwave.js and leads into float.js. Words and silences are in scene3d/toon_coffee.lines.json, facts in facts/pip-x7-coffee.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, LIT, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, mouthOf, rnd, snap, egg, L, over, part, box, say, place, pin, rays, ladle, micro, crease, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = (t) => t > L(30) - 0.8; // the sun comes up while Pip is asleep
LIT.push('bath');

Object.assign(WALL, { bath: ['#58c7d8', '#43b4c7', '#2a8699'], brain: ['#ff9fc4', '#ff8ab6', '#d9568f'] });
PLAIN.push('bath', 'brain');
LOOK.over.milk = crease;

// ── Gus, from float.js ────────────────────────────────────────────────────
KIND.gus = egg({ w: 236, h: 590, eye: 0.60, mouth: 0.335, feet: 0 }); SKIN.gus = ['#e9d3ae', '#c9a878', '#fff0d2'];
const curl = (s) => { G.beginPath(); G.moveTo(0, -20); G.quadraticCurveTo(s * 70, -46, s * 128, 14); G.quadraticCurveTo(s * 148, 30, s * 158, 0); G.quadraticCurveTo(s * 162, 62, s * 92, 56); G.quadraticCurveTo(s * 30, 50, 0, 22); G.closePath(); };
LOOK.over.gus = (b, t) => {
  pin(b, 0.11 * b.p.lx, 0.405, () => { G.scale(1 + 0.10 * mouthOf(t, 'gus'), 1); for (const s of [-1, 1]) { curl(s); G.fillStyle = '#fff'; G.fill(); line(LINE - 2); } });
  for (const [u, a] of [[-0.10, -0.5], [0, 0], [0.10, 0.6]]) pin(b, u, 0.985, () => { G.rotate(a + 0.12 * Math.sin(t * 6 + u * 9)); G.beginPath(); G.moveTo(0, 8); G.quadraticCurveTo(14, -34, -6, -74); line(11); });
};
const duck = (x, y, t, k = 1) => { G.save(); G.translate(x, y); G.rotate(0.10 * Math.sin(t * 4)); G.scale(k, k); G.beginPath(); G.moveTo(-86, -10); G.quadraticCurveTo(-116, -64, -72, -48); G.quadraticCurveTo(-20, -40, 0, -56); G.quadraticCurveTo(70, -40, 78, 12); G.quadraticCurveTo(50, 62, -20, 58); G.quadraticCurveTo(-76, 52, -86, -10); G.fillStyle = '#ffd84d'; G.fill(); line(LINE); oval(34, -92, 56, 54); G.fillStyle = '#ffd84d'; G.fill(); line(LINE); G.beginPath(); G.moveTo(80, -100); G.lineTo(130, -84); G.lineTo(82, -66); G.closePath(); G.fillStyle = '#ff8a3d'; G.fill(); line(LINE - 2); oval(46, -104, 11, 13); G.fillStyle = INK; G.fill(); G.restore(); };

// ── Things ────────────────────────────────────────────────────────────────
const phone = (x, y, a, k = 1, low = 70) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-80, -150, 160, 300, 30, '#120c22', LINE); box(-62, -124, 124, 236, 14, '#4b6bff', 0); say('5:30', 0, low, 58, '#fff'); G.restore(); };
const pot = (x, y, k, t) => { G.save(); G.translate(x, y); G.scale(k, k); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 290, 70); G.bezierCurveTo(s * 400, 50, s * 400, 170, s * 290, 150); line(46); line(22, '#7c89a8'); } G.beginPath(); G.moveTo(-300, 0); G.lineTo(300, 0); G.lineTo(286, 330); G.quadraticCurveTo(280, 372, 230, 372); G.lineTo(-230, 372); G.quadraticCurveTo(-280, 372, -286, 330); G.closePath(); G.fillStyle = '#a9b6d2'; G.fill(); line(LINE + 3); oval(0, 0, 300, 56); G.fillStyle = '#e9d3a0'; G.fill(); line(LINE + 2); for (let i = 0; i < 5; i++) { oval(-190 + 95 * i, 6 + 12 * Math.sin(t * 5 + i * 2), 17, 11); G.fillStyle = '#fff3d6'; G.fill(); line(5); } box(-200, 130, 400, 140, 20, '#fffaf0', LINE - 2); say('OATMEAL', 0, 228, 92, INK, 'Caveat'); G.restore(); };
/** One of the brain's little notes. */
const slip = (x, y, a = 0, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-96, -92, 192, 184, 8, '#ffe45c', LINE - 3); G.beginPath(); G.moveTo(54, 92); G.lineTo(96, 50); G.lineTo(96, 92); G.closePath(); G.fillStyle = '#e0b52a'; G.fill(); say('go to', 0, -12, 74, INK, 'Caveat'); say('sleep', 0, 50, 74, INK, 'Caveat'); G.restore(); };
/** A heap of them, `n` high enough to count, on a floor. */
const heap = (x, y, n, wide = 330, k = 0.8) => { for (let i = 0; i < n; i++) { const row = Math.floor(i / 5), u = (i % 5) / 4 * 2 - 1; slip(x + u * wide * (1 - row * 0.13) + 30 * (rnd(i) - 0.5), y - row * 92 - 40 * rnd(i + 7), 0.9 * (rnd(i + 3) - 0.5), k); } };
/** An armchair with a sign on it. `sit` is drawn between its back and its arms. */
const chair = (x, y, k, sit = null) => { G.save(); G.translate(x, y); G.scale(k, k); box(-290, -640, 580, 640, 130, '#7b3fc0', LINE + 4); box(-220, -570, 440, 420, 90, '#9458dc', LINE - 4); box(-190, -640, 380, 96, 14, '#fffaf0', LINE - 3); say('NOTES ONLY', 0, -574, 58, INK); box(-270, -190, 540, 140, 46, '#9458dc', LINE); G.restore(); sit?.(); G.save(); G.translate(x, y); G.scale(k, k); for (const s of [-1, 1]) { box(s * 300 - 82, -330, 164, 350, 74, '#7b3fc0', LINE + 3); } box(-230, -70, 460, 90, 20, '#7b3fc0', LINE + 2); G.restore(); };
const bowl = (x, y, k, inside = null) => { G.save(); G.translate(x, y); G.scale(k, k); G.beginPath(); G.moveTo(-370, 0); G.lineTo(370, 0); G.quadraticCurveTo(340, 330, 150, 340); G.lineTo(-150, 340); G.quadraticCurveTo(-340, 330, -370, 0); G.closePath(); G.fillStyle = '#ff8a3d'; G.fill(); line(LINE + 3); oval(0, 0, 370, 74); G.fillStyle = '#c4601c'; G.fill(); line(LINE + 1); G.save(); oval(0, 0, 366, 70); G.clip(); inside?.(); G.restore(); oval(0, 0, 370, 74); line(LINE + 1); box(-190, 110, 380, 140, 20, '#fffaf0', LINE - 2); say('CEREAL', 0, 206, 90, '#e8325a'); G.restore(); };
const cereal = (fill, t) => () => { oval(0, 20 - 14 * fill, 350 * fill + 1, 62 * fill + 1); G.fillStyle = '#f6f9ff'; G.fill(); for (let i = 0; i < 26; i++) { oval(-310 + 620 * rnd(i + 2), -34 + 78 * rnd(i + 60) + 4 * Math.sin(t * 3 + i), 28, 17); line(17); oval(-310 + 620 * rnd(i + 2), -34 + 78 * rnd(i + 60) + 4 * Math.sin(t * 3 + i), 28, 17); line(9, ['#ffc42e', '#e8983a', '#ff5d73'][i % 3]); } };
const counter = (y) => { box(-300, y, 1700, 60, 0, '#ffd9a0', LINE + 2); box(-300, y + 56, 1700, 1500, 0, '#c98a4b', LINE + 2); };
const zzz = (x, y, t, k = 1) => { for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; G.save(); G.globalAlpha = Math.min(1, 2.2 * (1 - u)); say('Z', x + 60 * i * k + 24 * Math.sin(u * 6), y - 230 * u, (70 + 60 * u) * k, '#fff', 'Lilita', 20); G.restore(); } };
/** Every color there is, going round. */
const wheel = (x, y, t) => { const c = ['#ff5d73', '#ff9a3d', '#ffd84d', '#8fe04a', '#5cc4ff', '#b06bff']; for (let i = 0; i < 24; i++) { const an = i / 24 * 6.283 + t * 0.9; poly([[x, y], [x + 2200 * Math.cos(an), y + 2200 * Math.sin(an)], [x + 2200 * Math.cos(an + 0.264), y + 2200 * Math.sin(an + 0.264)]], c[i % 6]); } };
const plate = (x, y, draw) => { oval(x, y, 150, 40); G.fillStyle = '#fff'; G.fill(); line(LINE - 2); G.save(); G.translate(x, y - 14); draw(); G.restore(); };
const pancakes = () => { for (let i = 0; i < 3; i++) { oval(0, -34 * i, 104, 30); G.fillStyle = '#e8a04a'; G.fill(); line(LINE - 4); } box(-22, -104, 44, 26, 6, '#ffe45c', 7); };
const toast = () => { box(-72, -130, 144, 130, 34, '#c98a4b', LINE - 3); box(-50, -108, 100, 90, 22, '#ffe0a8', 0); };

const TIRED = { ...PIP, lid: 0.72, lidB: 0.14, bh: -0.2, smile: -0.3, rot: 0.04 }, WIRED = { ...PIP, lid: 0, bh: 1.1, smile: 1.2, mw: 1.2 };
const MUG = { x: 540, y: 1235, lid: 0.45, smile: 0.7, lh: [-1.18, 0.30], lg: 'hip', rh: [1.2, 0.34] };
const MILK = { x: 540, ...FRONT, ...HIP, lid: 0.45 };
/** Bags under the eyes. */
let BAGS = () => 0; const bandage = LOOK.over.pip;
LOOK.over.pip = (b, t) => { bandage?.(b, t); const k = BAGS(t); if (k > 0) for (const s of [-1, 1]) pin(b, s * 0.34 + 0.13 * b.p.lx, 0.415, () => { G.beginPath(); G.moveTo(-46, -6); G.quadraticCurveTo(0, 30 * k, 46, -6); line(10, '#c98f6a'); }); };
BAGS = (t) => (t < over(8) || (t > over(21) && t < L(31)) ? 1 : 0);
const morning = (t) => LOOK.set('night', t);

const LIST = [
  ['terrible', 0, function youLookTerrible(t) {
    const m = part(0), stir = 26 * Math.sin(t * 2.2);
    camera(mix(0.97, 1.02, ease(t, 0, over(0))), 540, 880, () => { morning(t); place(330, 1290, 0.92, () => { actor('pip', t, [[0, { ...TIRED, lx: 0.3 }], [m(0.7), { lx: 0.6, lid: 0.55 }]], { grab: { r: [700 + stir, 880] }, rg: 'fist', held: (b, l, r) => phone(r[0] + 2, r[1] + 84, 0.10) }); }); pot(520, 1220, 0.62, t); place(835, 1290, 0.80, () => actor('coffee', t, [[0, { ...MUG, lx: -0.9 }], [m(0.35), { rh: [1.35, 0.6], rg: 'open', rot: -0.05 }]])); });
  }],
  ['fine', () => L(1) - 0.05, function imFine(t) {
    const l = L(1), m = part(1);
    camera(1.18, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...TIRED }], [l, { lid: 0.1, lidB: 0.62, bh: 0.7, smile: 0.9, lh: [-1.18, 0.12], lg: 'hip', sq: 0.08 }], [m(0.5), { rh: [1.35, 0.72], rg: 'fist', mw: 1.2 }], [over(1), { lid: 0.6, lidB: 0.3, rot: 0.10, smile: 0.2 }]]); });
  }],
  ['stirring', () => L(2) - 0.24, function thatsYourPhone(t) {
    const l = L(2), m = part(2), stir = 40 * Math.sin(t * 2.6);
    camera(1.0, 540, 880, () => { LOOK.set('green', t); place(255, 1290, 0.84, () => actor('bruno', t, [[l - 0.3, { ...PIP, lx: 0.9, lid: 0.1 }], [l, { rh: [1.25, 0.55], rg: 'point', bh: 0.5, ly: -0.4 }], [m(0.6), { smile: -0.4, bh: 0.9 }]])); place(790, 1290, 0.92, () => actor('pip', t, [[l - 0.3, { ...TIRED, lx: -0.4 }], [m(0.5), { lid: 0.85 }]], { grab: { l: [390 + stir, 870] }, lg: 'fist', held: (b, a) => phone(a[0], a[1] + 84, -0.08) }), 1); pot(640, 1215, 0.62, t); });
  }],
  ['up', () => L(3) - 0.05, function imUp(t) {
    const l = L(3), m = part(3);
    camera(1.12, 540, 850, () => { LOOK.set('gold', t); actor('pip', t, [[l - 0.3, { ...TIRED }], [l, { lid: 0, lidB: 0.25, bh: 1, sq: 0.13, mw: 1.3, smile: -0.2, lh: [-1.35, 0.7], rh: [1.22, 0.55], rg: 'fist' }], [m(0.55), { sq: 0.10, rot: -0.06 }], [over(3), { lid: 0.6, lidB: 0.2, bh: 0 }]], { held: (b, a, r) => { phone(r[0] + 4, r[1] - 66, 0.16, 1, -40); for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i / 4) % 1; oval(r[0] - 40 + 32 * i, r[1] + 110 + 200 * u, 15, 20); G.fillStyle = '#e9d3a0'; G.fill(); line(7); } } }); });
  }],
  ['sip', () => L(4) - 0.24, function oneSip(t, q) {
    const l = L(4), m = part(4);
    camera(1.10 + 0.06 * q, 540, 860, () => { LOOK.set('noir', t); actor('coffee', t, [[l - 0.3, { ...MUG }], [l, { rh: [1.40, 0.60], rg: 'open' }], [m(0.36), { rot: -0.05, lx: 0.3, lid: 0.55 }], [m(0.72), { rot: 0.05, lx: 0, rh: [1.30, 0.42], rg: 'point', br: 1 }]]); });
  }],
  ['had', () => L(5) - 0.24, function weHadAThing(t) {
    const l = L(5), m = part(5);
    camera(1.12, 540, 830, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.4, { ...MILK, lx: -0.5 }], [l, { lid: 0.3, lx: 0, rh: [1.38, 0.5], rg: 'open' }], [m(0.42), { lid: 0.6, lx: 0.7, rot: 0.03 }], [m(0.72), { lid: 0.95, rh: [0.45, 0.24], rg: 'open' }], [m(0.98), { lid: 0.4 }]]); });
  }],
  ['good', () => L(6) - 0.24, function youLookGood(t) {
    const l = L(6);
    camera(1.0, 540, 880, () => { LOOK.set('noir', t); place(275, 1290, 0.88, () => actor('coffee', t, [[l - 0.4, { ...MUG, lx: 0.8 }], [l, { rot: 0.09, br: 1, lid: 0.55 }], [L(7) + 0.1, { rot: 0.03, lid: 0.35 }]])); place(790, 1290, 0.84, () => actor('milk', t, [[l - 0.4, { ...MILK, lx: -0.7 }], [part(6)(0.8), { lid: 0.7, lx: -0.2 }], [L(7), { lid: 0.62, lx: 0, smile: -0.2 }], [over(7), { lid: 0.95 }]])); });
  }],
  ['give', () => L(8) - 0.05, function giveMeTheCoffee(t) {
    const l = L(8), m = part(8);
    camera(1.0, 540, 880, () => { LOOK.set('red', t); place(290, 1290, 0.92, () => actor('pip', t, [[l - 0.3, { ...TIRED, lx: 0.8 }], [l, { lid: 0.1, lidB: 0.2, ba: -0.4, mw: 1.35, loud: 1.3, sq: 0.10, rot: 0.10, rh: [1.4, 0.55], rg: 'open', lh: [-1.3, 0.6] }], [m(0.6), { rh: [1.55, 0.62], sq: 0.12 }]])); place(800, 1290, 0.86, () => actor('coffee', t, [[l - 0.3, { ...MUG, lx: -0.8 }], [m(0.5), { rot: 0.10, lid: 0.2, smile: 1 }]])); });
  }],
  ['gulp', () => over(8) + 0.10, function gulp(t, q, s) { // through a straw
    const suck = t - s;
    camera(1.06, 540, 870, () => { LOOK.set('gold', t); rays(540, 800, t, '#ffc53d', '#ffb01f'); place(790, 1290, 0.90, () => actor('coffee', t, [[s, { ...MUG, lx: -0.8, lid: 0.3 }], [s + 0.5, { lid: 0.1, bh: 0.8, smile: 0.2, sq: -0.05 }]])); const [x0, y0] = [372, 1000], [x1, y1] = [770, 790]; place(290, 1290, 0.94, () => actor('pip', t, [[s, { ...PIP, lx: 0.6, lid: 0.55, smile: -0.4, rot: 0.03, mw: 0.45, lh: [-1.18, 0.12], lg: 'hip' }], [s + 0.55, { lid: 0.1, bh: 0.5 }], [s + 1.0, { lid: 0, bh: 1.3, sq: 0.10 }]])); G.beginPath(); G.moveTo(x0 - 58, y0 + 52); G.lineTo(x0 + 128, y0 + 6); G.lineTo(x0 + 170, y0 - 330); G.lineTo(x1, y1 - 240); G.lineTo(x1 + 10, y1 + 6); G.lineJoin = 'round'; line(46); line(26, '#fff'); G.save(); G.setLineDash([44, 44]); G.lineDashOffset = suck * 420; line(26, '#7a3f1d'); G.restore(); });
  }],
  ['colors', () => L(9) - 0.10, function iCanHearColors(t) {
    const l = L(9), m = part(9);
    camera(1.16, 540, 850, () => { LOOK.set('red', t, 'bare'); wheel(540, 800, t); actor('pip', t, [[l - 0.3, { ...WIRED }], [l, { sq: 0.15, loud: 1.4, mw: 1.4, lh: [-1.4, 0.78], rh: [1.4, 0.78], bh: 1.4 }], [m(0.5), { rot: 0.08, lx: 0.4 }], [over(9), { rot: -0.08, lx: -0.4 }]], { x: 540 + 5 * Math.sin(t * 60) }); });
  }],
  ['orders', () => L(10) - 0.05, function tableSix(t) { // everywhere at once
    const l = L(10), m = part(10), at = [[190, 980, 0.50, 0], [890, 980, 0.50, m(0.33)], [540, 1290, 0.88, m(0.62)]], food = [pancakes, toast, pancakes];
    camera(1.0, 540, 880, () => { LOOK.set('gold', t, 'bare'); for (let i = 0; i < 16; i++) { const y = 60 + 95 * i, u = (t * 3 + rnd(i)) % 1; G.save(); G.globalAlpha = 0.7; G.beginPath(); G.moveTo(-500 + 2200 * u, y); G.lineTo(-200 + 2200 * u, y); line(14, '#fff'); G.restore(); } at.forEach(([x, y, k, a], i) => { if (t < a) return; const p = i ? snap(t - a) : 1; place(x, y, k * p, () => actor('pip', t, [[a - 0.2, { ...WIRED, lx: [0.5, -0.5, 0][i], rh: [1.32, 0.72], rg: 'open', lh: [-1.32, 0.72], lg: 'open', loud: 1.3 }]], { held: (b, lf, r) => { plate(lf[0], lf[1] - 40, food[i]); plate(r[0], r[1] - 40, food[(i + 1) % 3]); } })); }); });
  }],
  ['table', () => L(11) - 0.05, function oneTable(t) {
    const l = L(11), m = part(11);
    camera(1.16, 540, 850, () => { LOOK.set('stove', t); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.9, ba: 0.4, smile: -0.6, lh: [-1.4, 0.7], rh: [1.4, 0.7] }], [m(0.5), { rh: [1.2, 0.86], rg: 'point' }]]); });
  }],
  ['energy', () => L(12) - 0.05, function soMuchEnergy(t) {
    const l = L(12), m = part(12);
    camera(1.0, 540, 880, () => { LOOK.set('gold', t); place(290, 1290, 0.92, () => actor('pip', t, [[l - 0.2, { ...WIRED, lx: 0.7 }], [l, { sq: 0.12, rh: [1.4, 0.5], rg: 'open', lh: [-1.35, 0.8] }], [m(0.5), { bh: 1.4, rot: 0.06 }]], { x: 540 + 5 * Math.sin(t * 60) })); place(800, 1290, 0.86, () => actor('coffee', t, [[l - 0.2, { ...MUG, lx: -0.6 }], [m(0.7), { lx: 0.6, lid: 0.3, smile: 0.2 }]])); });
  }],
  ['didnt', () => L(13) - 0.24, function noIDidnt(t) {
    const l = L(13);
    camera(1.22, 540, 860, () => { LOOK.set('noir', t); actor('coffee', t, [[l - 0.4, { ...MUG, lx: 0.5 }], [l, { lx: 0, lid: 0.35, rot: 0.03 }], [over(13), { lid: 0.62, smile: 0.9 }]]); });
  }],
  ['notes', () => L(14) - 0.24, function littleNotes(t, q, s) { // inside Pip's head: a chair, and what is meant to sit in it
    const l = L(14), m = part(14);
    camera(1.0, 540, 880, () => { LOOK.set('brain', t); say("PIP'S BRAIN", 540, 215, 108, '#fff', 'Lilita', 34); chair(660, 1290, 0.98); for (let i = 0; i <= 5; i++) { const a = m(0.22) + i * (over(14) - m(0.22)) / 6; if (t < a) continue; const u = ease(t, a, a + 0.38), X = 600 + (i % 3) * 62, Y = 1085 - Math.floor(i / 3) * 96 + 8 * (i % 2); slip(mix(-140, X, u), mix(420, Y, u) - 220 * Math.sin(u * 3.14), mix(-1, 0.3 * (rnd(i) - 0.5), u), 0.80); } place(130, 1360, 0.62, () => actor('milk', t, [[s, { ...MILK, lx: 0.3 }], [m(0.05), { rh: [1.35, 0.6], rg: 'open', lx: 0.8 }]])); });
  }],
  ['sits', () => L(15) - 0.24, function hisSeat(t, q, s) {
    const l = L(15), m = part(15), k = snap(t - m(0.25)), up = t > m(0.25) + 0.05;
    camera(1.0, 540, 880, () => { LOOK.set('brain', t); say("PIP'S BRAIN", 540, 215, 108, '#fff', 'Lilita', 34); chair(660, 1290, 0.98, () => { place(660, mix(200, 1190, Math.min(1, k)), 0.80, () => actor('coffee', t, [[s, { ...MUG, lid: 0.3, lx: 0 }], [m(0.5), { sq: 0.05, lid: 0.5, lx: -0.5, smile: 0.9 }]])); }); for (let i = 0; i < 6; i++) { const u = up ? clamp((t - m(0.25) - 0.05) * 2.2) : 0, side = i % 2 ? 1 : -1; slip(mix(600 + (i % 3) * 62, 540 + side * (560 + 60 * i), u), mix(1085 - Math.floor(i / 3) * 96, 500 + 120 * i, u) - 420 * Math.sin(u * 3.14), side * 3 * u, 0.80); } place(130, 1360, 0.62, () => actor('milk', t, [[s, { ...MILK, lx: 0.8, rh: [1.35, 0.6], rg: 'open' }], [m(0.6), { lid: 0.6, rh: [1.18, 0.12], rg: 'hip' }]])); });
  }],
  ['taken', () => L(16) - 0.24, function seatsTaken(t, q, s) { // a queue of them at his elbow
    const l = L(16), m = part(16);
    camera(1.10, 540, 880, () => { LOOK.set('brain', t); chair(600, 1330, 1.06, () => place(600, 1225, 0.90, () => actor('coffee', t, [[s, { ...MUG, lx: -0.7, lid: 0.5 }], [l, { rh: [1.2, 0.5], rg: 'open', br: 1 }], [m(0.6), { lx: 0, lid: 0.6, smile: 1 }]]))); for (let i = 0; i < 4; i++) slip(120 - 90 * i + 10 * Math.sin(t * 5 + i), 860 - 40 * i + 24 * Math.sin(t * 4 + i * 1.6), -0.08 + 0.1 * Math.sin(t * 3 + i), 0.95); });
  }],
  ['still', () => L(17) - 0.05, function stillTired(t) {
    const l = L(17), m = part(17);
    camera(1.18, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...WIRED, smile: -0.2 }], [l, { smile: -0.7, ba: 0.4, sq: 0.10, lh: [-0.75, 0.10], rh: [0.75, 0.10] }], [m(0.6), { lx: 0.5, bh: 1.3 }]]); });
  }],
  ['piling', () => L(18) - 0.24, function outThere(t, q, s) { // the other side of the door
    const l = L(18), n = 8 + Math.floor(q * 24);
    camera(1.0, 540, 880, () => { LOOK.set('brain', t); poly([[470, -300], [1500, -300], [1500, 2300], [470, 2300]], '#3a1f5c'); heap(800, 1230, n, 230, 0.86); for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1; slip(700 + 110 * i, -100 + 900 * u, 2 * u + i, 0.8); } box(440, -300, 64, 1620, 0, '#fff', LINE + 2); place(235, 1290, 0.84, () => actor('coffee', t, [[s, { ...MUG, lx: 0.9 }], [part(18)(0.35), { lx: -0.1, rh: [1.30, 0.55], rg: 'point' }], [over(18), { lid: 0.2, smile: 1 }]])); });
  }],
  ['leave', () => L(19) - 0.05, function whenYouLeave(t) {
    const l = L(19), m = part(19);
    camera(1.0, 540, 880, () => { LOOK.set('red', t); place(300, 1290, 0.92, () => actor('pip', t, [[l - 0.3, { ...WIRED, lx: 0.8, smile: -0.4 }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, ba: 0.4, smile: -0.7, rh: [1.4, 0.5], rg: 'open', lh: [-1.3, 0.6] }], [m(0.6), { rot: 0.08 }]])); place(800, 1290, 0.86, () => actor('coffee', t, [[l - 0.3, { ...MUG, lx: -0.7 }], [m(0.55), { lx: 0.8, lid: 0.2, smile: 0.1 }]])); });
  }],
  ['going', () => L(20) - 0.30, function iShouldGetGoing(t, q, s) {
    const l = L(20), m = part(20);
    camera(1.06, 540, 860, () => { LOOK.set('noir', t); actor('coffee', t, [[s, { ...MUG, lx: 0.9, lid: 0.3 }], [m(0.42), { lx: 0, rh: [1.42, 0.72], rg: 'open', rot: -0.04 }], [m(0.95), { lx: 0.9, rot: 0.08 }]], { x: 540 + 260 * ease(t, m(0.5), over(20) + 0.3) }); });
  }],
  ['nono', () => L(21) - 0.05, function noNoNo(t) {
    const l = L(21), m = part(21), far = 480 * ease(t, m(0.35), over(21) + 0.2);
    camera(1.0, 540, 880, () => { LOOK.set('red', t); place(860 + far, 1290, 0.80, () => actor('coffee', t, [[l - 0.3, { ...MUG, lx: 0.8, rot: 0.08 }]])); place(330, 1290, 0.95, () => actor('pip', t, [[l - 0.3, { ...WIRED, lx: 0.8 }], [l, { sq: 0.12, mw: 1.4, loud: 1.4, ba: 0.5, smile: -0.8, rot: 0.12, rh: [1.5, 0.55], rg: 'open', lh: [-1.35, 0.7] }], [m(0.5), { sq: 0.14, rot: 0.16, rh: [1.6, 0.62] }]])); });
  }],
  ['bury', () => over(21) + 0.12, function allAtOnce(t, q, s) { // everything he was sitting on
    const a = t - s, n = Math.floor(clamp((a - 0.35) / 1.0) * 30), down = a > 1.05;
    camera(1.0, 540, 880, () => { LOOK.set(down ? 'plum' : 'pip', t); actor('pip', t, [[s, { ...PIP, lid: 0, ly: 0.9, bh: 1, smile: -0.7, ba: 0.4 }], [s + 0.42, { lid: 0.4, sq: -0.08 }], [s + 0.75, { lid: 0.8, sq: -0.14, rot: 0.10, smile: 0 }], [s + 1.1, { lid: 0.99, rot: 0.20, sq: -0.05, bh: -0.2, smile: 0.4 }]]); heap(540, 1300, n, 480, 0.98); if (!down) for (let i = 0; i < 9; i++) { const u = clamp(a * 1.9 - i * 0.14); if (u > 0 && u < 1) slip(120 + 105 * ((i * 4) % 9), -300 + 1500 * u, i + 3 * u, 1); } else { slip(560, 560, 0.16, 0.78); zzz(740, 520, t); } });
  }],
  ['down', () => L(22) - 0.05, function chefIsDown(t) {
    const l = L(22), m = part(22);
    camera(1.14, 540, 850, () => { LOOK.set('red', t, 'bare'); rays(540, 780, t, '#f0505f', '#cc2c42'); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.14, mw: 1.4, loud: 1.4, bh: 1, ba: 0.4, smile: -0.8, lh: [-1.0, 1.0], rh: [1.0, 1.0] }], [m(0.6), { rot: 0.06 }]]); });
  }],
  ['five', () => L(23) - 0.05, function fiveMinutes(t) {
    const l = L(23), m = part(23);
    camera(1.0, 540, 880, () => { LOOK.set('green', t); micro(760, 1010, 0.58, t, { clock: '5:55' }); counter(1010); place(300, 1300, 0.94, () => actor('pearl', t, [[l - 0.3, { ...PIP, lx: 0.7 }], [l, { bh: 0.7, sq: 0.08, rh: [1.35, 0.60], rg: 'point', lh: [-1.18, 0.12], lg: 'hip' }], [m(0.6), { lx: 0, bh: 0.9, smile: -0.3 }]])); });
  }],
  ['whatdo', () => L(24) - 0.05, function whatDoWeDo(t) {
    const l = L(24), m = part(24);
    camera(1.0, 540, 880, () => { LOOK.set('stove', t); place(290, 1290, 0.90, () => actor('bruno', t, [[l - 0.2, { ...PIP, lx: 0.9 }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.9, ba: 0.4, smile: -0.6, lh: [-1.3, 0.7], rh: [1.3, 0.6] }], [m(0.6), { rot: 0.08 }]])); place(795, 1290, 0.84, () => actor('milk', t, [[l - 0.2, { ...MILK, lx: -0.7 }], [m(0.5), { lid: 0.2 }]])); });
  }],
  ['advice', () => L(25) - 0.24, function justAdvice(t) {
    const l = L(25), m = part(25);
    camera(1.12, 540, 830, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.4, { ...MILK, lx: -0.4 }], [l, { rh: [1.30, 0.55], rg: 'open', lh: [-1.30, 0.55], lg: 'open', lid: 0.35 }], [m(0.85), { lx: 0, lid: 0.55 }]]); });
  }],
  ['stare', () => over(25) + 0.16, function everybodyLooks(t, q, s) { // at the last one standing
    camera(1.0, 540, 880, () => { LOOK.set('green', t); place(222, 1290, 0.68, () => actor('bruno', t, [[s, { ...PIP, lx: 0.2, bh: 0.5, ba: 0.3, smile: -0.4 }], [s + 0.24, { lx: 0.9 }]])); place(520, 1290, 0.72, () => actor('pearl', t, [[s, { ...PIP, ...HIP, lx: 0 }], [s + 0.42, { lx: 0.9, bh: 0.6 }]])); place(858, 1290, 0.78, () => actor('milk', t, [[s, { ...MILK, lx: 0.3 }], [s + 0.66, { lx: -0.7, lid: 0.2 }], [s + 1.0, { lx: 0, lid: 0.1 }]])); });
  }],
  ['move', () => L(26) - 0.70, function moveOver(t, q, s) { // she has never picked anything up before
    const l = L(26);
    camera(1.12 + 0.06 * q, 540, 840, () => { LOOK.set('gold', t); actor('milk', t, [[s, { ...MILK, lid: 0.2, lx: 0 }], [s + 0.36, { lid: 0.98 }], [l - 0.05, { lid: 0.25, ba: -0.22, smile: 0.5, lh: [-1.30, 0.42], lg: 'fist', rh: [1.30, 0.42], rg: 'fist', sq: 0.05 }]]); });
  }],
  ['pour', () => over(26) + 0.12, function everythingSheHad(t, q, s) {
    const a = t - s, tip = ease(a, 0.05, 0.45) * 2.05, fill = ease(a, 0.55, 1.75), flow = a > 0.45 && a < 1.75;
    camera(1.0, 540, 880, () => { LOOK.set('gold', t); rays(540, 760, t, '#ffd98a', '#ffcf6b'); if (flow) { G.beginPath(); G.moveTo(742, 640); G.quadraticCurveTo(640, 700, 612, 1140); G.lineTo(520 + 10 * Math.sin(t * 30), 1140); G.quadraticCurveTo(560, 660, 690, 560); G.closePath(); G.fillStyle = '#f6f9ff'; G.fill(); line(LINE); } bowl(560, 1130, 0.86, cereal(fill, t)); G.save(); G.translate(870, 700); G.rotate(-tip * 0.95); G.scale(0.72, 0.72); G.translate(-540, -1190 + 350); actor('milk', t, [[s, { x: 540, y: 1190, lid: 0.2, smile: 0.4, lh: [-1.3, 0.3], rh: [1.3, 0.3] }], [s + 0.5, { lid: 0.95, bh: 0.5, smile: 0.2 }], [s + 1.5, { lid: 0.9, sq: -0.10, wide: 0.86 }]]); G.restore(); });
  }],
  ['cereal', () => L(27) - 0.05, function milkMadeCereal(t) {
    const l = L(27), m = part(27);
    camera(1.0, 540, 880, () => { LOOK.set('gold', t); place(300, 1290, 0.90, () => actor('bruno', t, [[l - 0.2, { ...PIP, lx: 0.8 }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.9, smile: 1.1, lh: [-1.35, 0.85], rh: [1.3, 0.5], rg: 'point' }], [m(0.6), { lx: 0 }]])); bowl(790, 1170, 0.66, cereal(1, t)); });
  }],
  ['justher', () => L(28) - 0.24, function thatsJustHer(t) {
    const l = L(28), m = part(28);
    camera(1.0, 540, 880, () => { LOOK.set('pink', t); place(320, 1290, 0.92, () => actor('pearl', t, [[l - 0.4, { ...PIP, ...HIP, lx: 0.8, ly: -0.6 }], [l, { lid: 0.4, rh: [1.28, 0.42], rg: 'point' }], [m(0.7), { lx: 0, ly: 0, lid: 0.55, br: 1 }]])); bowl(800, 1190, 0.62, cereal(1, t)); });
  }],
  ['gave', () => L(29) - 0.24, function everythingIHad(t, q) { // empty, and rather pleased
    const l = L(29), m = part(29);
    camera(1.06 + 0.05 * q, 540, 900, () => { LOOK.set('gold', t); actor('milk', t, [[l - 0.4, { x: 540, ...FRONT, lid: 0.6, sq: -0.24, bend: 0.24, wide: 0.80, smile: 0.4, lh: [-1.25, 0.06], rh: [1.25, 0.06] }], [m(0.5), { lx: 0, lid: 0.45, smile: 0.9 }]]); });
  }],
  ['missed', () => L(30) - 0.60, function didIMissIt(t, q, s) {
    const l = L(30), m = part(30);
    camera(1.0, 540, 880, () => { LOOK.set('pip', t); actor('pip', t, [[s, { ...PIP, lid: 0.99, rot: 0.16, smile: 0.3 }], [l - 0.08, { lid: 0, rot: 0, sq: 0.15, mw: 1.3, loud: 1.3, bh: 1.2, ba: 0.3, smile: -0.4, lh: [-1.35, 0.8], rh: [1.35, 0.8] }], [m(0.5), { lx: 0.6, rot: -0.05 }]]); if (t < l - 0.08) zzz(760, 520, t); slip(556, 590, 0.12, 0.74); heap(540, 1330, 16, 480, 0.98); if (t > l - 0.08) for (let i = 0; i < 6; i++) { const u = clamp((t - l + 0.08) * 1.5); if (u < 1) slip(540 + (i - 2.5) * 260 * (0.4 + u), 1100 - 900 * u + 1300 * u * u, i + 4 * u, 0.9); } });
  }],
  ['covered', () => L(31) - 0.24, function chefsSleep(t) {
    const l = L(31), m = part(31);
    camera(1.0, 540, 880, () => { LOOK.set('green', t); place(290, 1290, 0.88, () => actor('pip', t, [[l - 0.4, { ...PIP, lx: 0.8, bh: 0.6, ba: 0.3 }], [m(0.45), { smile: 0.8, bh: 0.5 }], [m(0.95), { smile: 1.1, lid: 0.15 }]])); place(790, 1290, 0.82, () => actor('milk', t, [[l - 0.4, { x: 540, ...FRONT, ...HIP, lid: 0.45, lx: -0.7, sq: -0.10, bend: 0.10, wide: 0.88 }], [m(0.45), { lid: 0.35, smile: 0.8 }], [over(31), { lidB: 0.6 }]])); });
  }],
  ['oldman', () => L(32) - 0.36, function oldManInTheSink(t, q, s) {
    const l = L(32), m = part(32);
    camera(1.0, 540, 880, () => { LOOK.set('green', t); place(330, 1290, 0.92, () => actor('bruno', t, [[s, { ...PIP, lx: 0.8, lid: 0.1 }], [l, { lx: -0.4, bh: 0.6, ly: 0.2 }], [m(0.35), { lx: 0.9, lid: 0, bh: 1, rh: [1.3, 0.5], rg: 'point', smile: -0.4 }]])); box(690, 1060, 700, 1400, 20, '#dfe6f2', LINE + 4); box(650, 1020, 800, 86, 30, '#fff', LINE + 2); box(905, 700, 50, 330, 20, '#b7c5de', LINE); G.beginPath(); G.moveTo(930, 720); G.quadraticCurveTo(930, 640, 850, 640); G.quadraticCurveTo(790, 640, 790, 720); line(74); line(48, '#b7c5de'); duck(1010, 965, t, 0.62); for (let i = 0; i < 5; i++) { const u = (t * 0.5 + i / 5) % 1; oval(720 + 50 * i + 14 * Math.sin(t * 3 + i), 1010 - 230 * u, 26 - 8 * u, 26 - 8 * u); G.save(); G.globalAlpha = 0.6; G.fillStyle = '#d6f6ff'; G.fill(); G.restore(); line(7); } });
  }],
  ['mind', () => L(33) - 0.36, function doYouMind(t, q, s) { // see tomorrow
    const l = L(33);
    camera(1.06, 540, 890, () => { LOOK.set('bath', t); box(712, 210, 66, 380, 30, '#b7c5de', LINE); G.beginPath(); G.moveTo(745, 250); G.quadraticCurveTo(745, 170, 840, 170); G.lineTo(1250, 170); line(90); line(62, '#b7c5de'); const y = 1215 + 14 * Math.sin(t * 3.2); actor('gus', t, [[s, { x: 480, y: 1290, floor: 9000, lid: 0.55, smile: 0.2, lx: 0.4, lh: [-1.35, 0.50], rh: [1.35, 0.50] }], [l, { lx: 0, lid: 0.35, br: 1, ba: -0.2 }], [over(33), { lid: 0.6 }]], { y }); duck(845, 1010, t, 0.9); for (let i = 0; i < 11; i++) { const x = 60 + i * 96, r = 62 + 18 * rnd(i); oval(x, 1100 + 14 * Math.sin(t * 2 + i), r, r * 0.8); G.fillStyle = '#fff'; G.fill(); line(LINE - 3, '#9fd4e6'); } box(-300, 1130, 1700, 1300, 0, '#eef2fa', LINE + 4); poly([[-300, 1138], [1400, 1138], [1400, 1190], [-300, 1190]], '#fff'); });
  }],
  ['no', () => L(34) - 0.42, function thisIsAKitchen(t, q, s) {
    const l = L(34), e = over(34);
    camera(mix(1.20, 1.06, ease(t, l + 0.2, e + 0.9)), 540, 870, () => { LOOK.set('pip', t); actor('pip', t, [[s, { ...PIP, lid: 0.0, bh: 0.6, lx: 0.7, rh: [1.12, 0.32], rg: 'fist', lh: [-1.18, 0.12], lg: 'hip' }], [l - 0.05, { lid: 0.45, bh: 0, lx: 0.6, ba: -0.14, smile: -0.3 }], [part(34)(0.40), { lx: 0, lh: [-1.40, 0.50], lg: 'open', rot: 0.04 }], [e + 0.25, { lh: [-1.18, 0.12], lg: 'hip', rot: 0 }], [e + 0.7, { lx: 0.8, lid: 0.3 }], [e + 1.5, { lx: 0, lid: 0.99 }]], { held: (_b, _l, r) => ladle(...r, 0.12, 0.85, 170) }); });
  }],
];
roll(LIST);
