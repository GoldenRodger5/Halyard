/**
 * Forty-Five Minutes, in the bold cartoon. Onion is back. He says he has changed. The recipe says ten minutes.
 * Needs props.js, and xmas.js for the lights. Words and silences are in scene3d/toon_fortyfive.lines.json, facts in facts/pip-n4-fortyfive.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, L, over, part, box, say, place, pin, note, rays, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = () => true; // the Christmas lights come down after January 6

// ── How done he is ────────────────────────────────────────────────────────
const RAW = SKIN.onion, DAMP = ['#d98fb4', '#b3688f', '#ffd3e6'], BURNT = ['#c0386f', '#7d1f4c', '#f0709f'], GOLD = ['#e08a24', '#b0590f', '#ffd27a'];
const onion = (skin, t, keys, opt = {}) => { SKIN.onion = skin; const b = actor('onion', t, keys, opt); SKIN.onion = RAW; return b; };
const before = LOOK.inside.onion;
LOOK.inside.onion = (b, t) => { if (before) before(b, t);
  if (b.p.char) { const q = [b.at(0.10, -0.05)]; for (let i = 0; i <= 8; i++) q.push(b.at(0.14 + 0.10 * (i % 2 ? 1 : -1), i / 8)); for (let i = 8; i >= 0; i--) q.push(b.at(1.3, i / 8)); trace(q); G.fillStyle = '#2d1a22'; G.fill(); for (let i = 0; i < 5; i++) { const [x, y] = b.at(0.45 + 0.4 * rnd(i), 0.1 + 0.18 * i); oval(x, y, 12, 9); G.fillStyle = i % 2 ? '#ff7a2a' : '#5a3a44'; G.fill(); } } };
LOOK.over.milk = (b) => { trace([b.at(-1, 0.735), b.at(0, 0.735), b.at(1, 0.735)], false); line(LINE - 2); trace([b.at(-0.76, 0.89), b.at(0, 0.89), b.at(0.76, 0.89)], false); line(LINE - 2); };
Object.assign(WALL, { rain: ['#33406f', '#2d3963', '#1d2648'], warm: ['#ffbf5a', '#ffb243', '#d9812a'], low: ['#6a3560', '#602f57', '#3f1d3c'] });
PLAIN.push('rain', 'warm', 'low');

// ── The stove ─────────────────────────────────────────────────────────────
const lick = (x, y, k, t, c = '#ff8a1f', c2 = '#ffe27a') => { G.save(); G.translate(x, y); G.scale(k, k); const w = 12 * Math.sin(t * 15 + x), q = (s, col) => { G.beginPath(); G.moveTo(-56 * s, 0); G.bezierCurveTo(-84 * s, -70 * s, -20 * s, -100 * s, -10 * s + w, -190 * s); G.bezierCurveTo(26 * s, -120 * s, 90 * s, -80 * s, 56 * s, 0); G.closePath(); G.fillStyle = col; G.fill(); }; q(1, c); line(LINE - 2); q(0.5, c2); G.restore(); };
const PAN = 1150;
/** The pan he lies in; `heat` 0 to 1 is how high the burner is. */
const panBack = () => { oval(540, PAN, 460, 92); G.fillStyle = '#3b4257'; G.fill(); line(LINE + 3); };
const panFront = (t, heat) => {
  const n = 9; for (let i = 0; i < n; i++) lick(150 + i * 97, PAN + 330, 0.25 + 1.15 * heat + 0.08 * Math.sin(t * 9 + i), t, heat < 0.3 ? '#4d8dff' : '#ff8a1f', heat < 0.3 ? '#d6ecff' : '#ffe27a');
  G.beginPath(); G.moveTo(80, PAN); G.quadraticCurveTo(110, PAN + 190, 260, PAN + 196); G.lineTo(820, PAN + 196); G.quadraticCurveTo(970, PAN + 190, 1000, PAN); G.bezierCurveTo(960, PAN + 118, 120, PAN + 118, 80, PAN); G.closePath(); G.fillStyle = '#56607d'; G.fill(); line(LINE + 3); box(985, PAN - 26, 330, 58, 29, '#2b2f42', LINE + 1); box(-300, PAN + 330, 1700, 900, 0, '#c9d2e6', LINE + 2);
};
const inPan = (skin, t, keys, heat, opt) => { panBack(); const b = onion(skin, t, keys, opt); panFront(t, heat); return b; };
const COUCH = { x: 540, y: PAN + 50, floor: 40000 };
const smoke = (x, y, t, n, k, c = '#d7dbe8') => { for (let i = 0; i < n; i++) { const u = (t * 0.55 + i / n) % 1, r = (40 + 90 * u) * k; G.save(); G.globalAlpha = 0.9 * (1 - u); oval(x + 210 * (rnd(i) - 0.5) + 40 * Math.sin(t * 2 + i), y - 520 * u, r, r * 0.9); G.fillStyle = c; G.fill(); line(7); G.restore(); } };
const rain = (t) => { for (let i = 0; i < 46; i++) { const u = (t * 1.9 + rnd(i)) % 1, x = 1300 * rnd(i + 60) - 100 - 120 * u, y = -100 + 1700 * u; G.beginPath(); G.moveTo(x, y); G.lineTo(x - 16, y + 74); line(8, '#9fc0ff'); } };
const book = (x, y, a, k, circle = 0) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-250, -190, 500, 380, 22, '#c9432a', LINE + 2); box(-228, -174, 222, 340, 8, '#fffaf0', LINE - 3); box(6, -174, 222, 340, 8, '#fffaf0', LINE - 3); say('onions', 117, -90, 72, INK, 'Caveat'); say('10 min', 117, 22, 74, '#e8325a', 'Caveat'); for (let i = 0; i < 5; i++) { G.beginPath(); G.moveTo(-200, -110 + i * 56); G.lineTo(-40 - 30 * (i % 2), -110 + i * 56); line(8, '#c8bfae'); } if (circle > 0) { G.beginPath(); G.ellipse(117, 0, 104, 58, -0.05, -2.2, -2.2 + 6.9 * circle); line(13, '#e8325a'); } G.restore(); };
const clock = (x, y, r, m, c = '#fff') => { G.save(); G.translate(x, y); G.scale(r / 190, r / 190); oval(0, 0, 190, 190); G.fillStyle = c; G.fill(); G.beginPath(); G.moveTo(0, 0); G.arc(0, 0, 172, -1.571, -1.571 + m / 60 * 6.283); G.closePath(); G.fillStyle = '#ffd27a'; G.fill(); oval(0, 0, 190, 190); line(LINE + 6); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; G.beginPath(); G.moveTo(146 * Math.cos(a), 146 * Math.sin(a)); G.lineTo(168 * Math.cos(a), 168 * Math.sin(a)); line(12); } const a = m / 60 * 6.283; G.beginPath(); G.moveTo(0, 0); G.lineTo(140 * Math.sin(a), -140 * Math.cos(a)); line(20); G.restore(); };
const bag = (x, y, k, c = '#8a5a34') => { G.save(); G.translate(x, y); G.scale(k, k); G.beginPath(); G.roundRect(-44, -150, 88, 60, 24); line(LINE + 2); box(-120, -110, 240, 180, 24, c, LINE + 1); for (const s of [-1, 1]) box(s * 70 - 14, -110, 28, 180, 0, '#00000033', 0); G.restore(); };
const spoon = (x, y, a, k = 1, gold = 0) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-15, 0, 30, 430, 15, '#c98a4b'); oval(0, -44, 62, 82); G.fillStyle = '#dca061'; G.fill(); line(LINE); if (gold) { oval(0, -48, 40, 54); G.fillStyle = '#e08a24'; G.fill(); line(7); } G.restore(); };
const card = (x, y, a, s) => { G.save(); G.translate(x, y); G.rotate(a); box(-50, -70, 100, 140, 14, '#fff', LINE - 2); say(s, 0, 32, 84, s === 'K' ? INK : '#e8325a'); G.restore(); };
/** Wood, round end down in the pan at `a`, the handle running up through the hand at `b`. */
const stirrer = (a, b, k = 0.9) => spoon(...a, Math.atan2(b[1] - a[1], b[0] - a[0]) - 1.571, k);
const PARTY = (x, y, a, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-230, -160, 460, 320, 12, '#fffaf0', LINE - 1); box(-34, -190, 68, 60, 12, '#e8325a', LINE - 3); say('DINNER PARTY', 0, -64, 72, INK, 'Caveat'); say('Thursday', 0, 20, 78, '#e8325a', 'Caveat'); say("who's cooking?", 0, 106, 76, INK, 'Caveat'); G.restore(); };
const star = (x, y, r) => { G.save(); G.translate(x, y); G.scale(r, r); poly([[0, -34], [9, -9], [34, 0], [9, 9], [0, 34], [-9, 9], [-34, 0], [-9, -9]], '#fff'); G.restore(); };

// The long wait between Milk's advice and the apology, in four pictures.
const W0 = over(14) + 0.20, W1 = L(15) - 0.45, wait = (k) => mix(W0, W1, k), MIN = (t) => mix(0, 45, clamp((t - W0) / (W1 - W0)));
const DONE = (t) => { const u = clamp((t - W0) / (W1 - W0)); return RAW.map((_, i) => { const h = (c) => [1, 3, 5].map((j) => parseInt(c.slice(j, j + 2), 16)), a = h(DAMP[i]), b = h(GOLD[i]); return '#' + a.map((v, j) => Math.round(mix(v, b[j], u)).toString(16).padStart(2, '0')).join(''); }); };

const LIST = [
  ['door', 0, function changed(t) {
    const l = L(0);
    camera(mix(1.02, 1.10, ease(t, 0, over(1))), 540, 860, () => { LOOK.set('rain', t); box(170, 60, 740, 1130, 0, '#4a5a94', LINE + 20); G.fillStyle = '#1d2648'; G.fillRect(180, 70, 720, 1120);
      bag(205, 1235, 1.0); onion(RAW, t, [[0, { x: 560, y: 1200, lid: 0.35, ba: 0.4, bh: 0.3, smile: -0.2, lh: [-1.0, 0.05], rh: [0.95, 0.05] }], [l, { rh: [0.40, 0.08], rg: 'open', ly: -0.2, lid: 0.25 }]]); rain(t);
      G.fillStyle = '#ffe9a8'; });
  }],
  ['last', () => L(1) - 0.04, function lastTime(t) {
    const l = L(1);
    camera(1.22, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.4, ba: -0.4, rh: [1.35, 0.50], rg: 'point', lh: [-1.2, 0.2], lg: 'hip' }]]); });
  }],
  ['therapy', () => L(2) - 0.14, function therapy(t, q) {
    const l = L(2), m = part(2);
    camera(1.16 + 0.05 * q, 540, 830, () => { LOOK.set('rain', t); onion(RAW, t, [[l - 0.3, { x: 540, y: 1190, lid: 0.4, lx: -0.5, smile: 0, lh: [-1.0, 0.1], rh: [0.95, 0.1] }], [m(0.5), { lid: 0.3, lx: 0.2, br: 0.9, smile: 0.6, rh: [1.15, 0.50], rg: 'open', rot: 0.05 }]]); rain(t); });
  }],
  ['couch', () => over(2) + 0.12, function onTheCouch(t, q, s) {
    const l = L(3), down = ease(t, s, s + 0.45);
    camera(1.0 + 0.04 * q, 540, 900, () => { LOOK.set('warm', t); inPan(RAW, t, [[s, { ...COUCH, rot: 0, lid: 0.3, smile: 0.3, lh: [-1.0, 0.4], rh: [1.0, 0.4] }], [s + 0.35, { rot: -0.22, lid: 0.5 }], [l, { lh: [-0.85, 0.85], rh: [1.22, 0.62], rg: 'open', lid: 0.55, smile: 0.7, sq: 0 }]], 0.35 * down, {}); });
  }],
  ['says', () => L(4) - 0.14, function recipeSays(t) {
    const l = L(4), m = part(4);
    camera(1.10, 540, 880, () => { LOOK.set('pip', t); place(540, 1190, 0.98, () => actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.3, ly: 0.8, lh: [-0.75, 0.20], rh: [0.75, 0.20] }], [m(0.65), { ly: 0, lid: 0.2, bh: 0.5, smile: 0.4 }]])); book(540, 1205, 0, 0.86, clamp((t - m(0.4)) / 0.4)); });
  }],
  ['ding', () => over(4) + 0.18, function ding(t, q, s) { // ten minutes later
    const l = L(5);
    camera(1.04, 540, 900, () => { LOOK.set('warm', t); clock(850, 420, 130, 10); inPan(DAMP, t, [[s, { ...COUCH, rot: -0.16, lid: 0.99, smile: 0.3, lh: [-0.85, 0.85], rh: [1.05, 0.35] }], [s + 0.35, { lid: 0.3, smile: 0.9, bh: 0.5, rot: 0, lh: [-1.2, 0.6], rh: [1.2, 0.6] }]], 0.30, {}); for (let i = 0; i < 6; i++) { const u = (t * 0.8 + i / 6) % 1; oval(330 + i * 84, 760 + 330 * u, 11, 16); G.fillStyle = '#bfe6ff'; G.fill(); line(6); } if (t < l) void 0; });
  }],
  ['same', () => L(5) - 0.08, function sameAsBefore(t) {
    const l = L(5);
    camera(1.26, 540, 840, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, ...HIP, lid: 0.3 }], [l, { lid: 0.48, ba: -0.15, smile: -0.4 }]]); });
  }],
  ['softer', () => L(6) - 0.10, function softer(t) {
    const l = L(6);
    camera(1.02, 540, 850, () => { LOOK.set('warm', t); inPan(DAMP, t, [[l - 0.2, { ...COUCH, lid: 0.3, smile: 0.6, lh: [-1.1, 0.5], rh: [1.1, 0.5] }], [l, { rh: [0.45, 0.16], rg: 'open', sq: -0.08, br: 0.7, lid: 0.4 }]], 0.30); });
  }],
  ['damp', () => L(7) - 0.04, function damp(t) {
    const l = L(7);
    camera(1.26, 540, 840, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.14, mw: 1.3, loud: 1.3, bh: 0.7, lh: [-1.4, 0.7], rh: [1.4, 0.7] }]]); });
  }],
  ['crank', () => over(7) + 0.08, function crank(t, q, s) { // he turns it all the way up
    const u = ease(t, s + 0.12, s + 0.5);
    camera(1.0 + 0.06 * u, 540, 880, () => { LOOK.set('stove', t); oval(540, 800, 330, 330); G.fillStyle = '#e9eef8'; G.fill(); line(LINE + 5); for (const [i, w] of ['LOW', 'MED', 'HIGH'].entries()) { const a = -2.4 + i * 2.4 / 1; say(w, 540 + 445 * Math.sin(a * 0.5), 820 - 430 * Math.cos(a * 0.5), 100, '#fff', 'Lilita', 26); } G.save(); G.translate(540, 800); G.rotate(mix(-1.2, 1.2, u)); box(-52, -290, 104, 580, 50, '#2b2f42', LINE + 1); box(-14, -262, 28, 120, 14, '#e8325a', 0); G.restore(); G.save(); G.translate(540 + 205 * Math.sin(mix(-1.2, 1.2, u)), 800 - 205 * Math.cos(mix(-1.2, 1.2, u))); G.scale(2.2, 2.2); LOOK.limb([[150, 420], [110, 190], [0, 0]], t, 1); LOOK.hand('fist', t); G.restore(); });
  }],
  ['rushing', () => L(8) - 0.06, function rushing(t) {
    const l = L(8);
    camera(1.06, 540, 900, () => { LOOK.set('stove', t); inPan(DAMP, t, [[l - 0.2, { ...COUCH }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.9, lid: 0, smile: -0.7, lh: [-1.25, 0.85], rh: [1.25, 0.85] }]], 1); }, 9, t);
  }],
  ['support', () => L(9) - 0.03, function supporting(t) {
    const l = L(9);
    camera(1.20, 540, 850, () => { LOOK.set('stove', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.6, smile: 0.7, lh: [-1.35, 0.9], lg: 'fist', rh: [1.35, 0.9], rg: 'fist' }]]); for (const x of [90, 330, 750, 990]) lick(x, 1500, 1.7, t); });
  }],
  ['burnt', () => over(9) + 0.10, function burnt(t, q, s) {
    const l = L(10), m = part(10), clear = ease(t, s + 0.2, l);
    camera(1.00 + 0.05 * q, 540, 870, () => { LOOK.set('warm', t); inPan(BURNT, t, [[s, { ...COUCH, char: 1, lid: 0.5, smile: -0.2, lh: [-1.1, 0.35], rh: [1.1, 0.35] }], [m(0.05), { lx: 0.8 }], [m(0.35), { lx: -0.8 }], [m(0.68), { lx: 0, ly: 0.2, lid: 0.55, smile: -0.4, rh: [0.35, 0.18], rg: 'open' }]], 0.12); smoke(700, 900, t, 6, 0.8); if (clear < 1) for (let i = 0; i < 14; i++) { G.save(); G.globalAlpha = 1 - clear; oval(1080 * rnd(i) + 100 * (rnd(i + 9) - 0.5), 500 + 800 * rnd(i + 30) - 300 * clear, 210, 190); G.fillStyle = i % 2 ? '#d7dbe8' : '#b9bfd1'; G.fill(); line(8); G.restore(); } });
  }],
  ['turnit', () => L(11) - 0.16, function turnItDown(t) { // the one fact
    const l = L(11), m = part(11);
    camera(1.10, 540, 870, () => { LOOK.set('green', t); place(400, 1210, 1.0, () => actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.45 }], [l, { rh: [1.3, 0.35], rg: 'open', rot: 0.03 }], [m(0.45), { rh: [1.35, 0.80], rg: 'point', lid: 0.3, br: 0.7 }]])); const u = clamp((t - m(0.45)) / 0.6); if (u > 0) { const k = snap(t - m(0.45)); clock(840, 640, 160 * k, 45 * u); } });
    note(t < m(0.45) ? ['low heat'] : ['low heat,', '45 minutes'], t, m(0.04), 560, 300);
  }],
  ['ten', () => L(12) - 0.04, function saysTen(t) {
    const l = L(12);
    camera(1.06, 540, 870, () => { LOOK.set('pip', t); place(380, 1230, 0.98, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.7, lx: 0.7, rh: [1.15, 0.45], rg: 'point', lh: [-1.3, 0.7] }]])); book(800, 1010, 0.08, 0.78, 1); });
  }],
  ['lied', () => L(13) - 0.22, function itLied(t) {
    const l = L(13);
    camera(1.30, 540, 800, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.4 }], [l, { lid: 0.6, rot: -0.04, br: 0.8, smile: -0.2 }]]); });
  }],
  ['they', () => L(14) - 0.05, function theyCan(t) {
    const l = L(14);
    camera(1.30, 540, 840, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { lid: 0, wide: 1.14, bh: 0.9, ba: 0.4, smile: -0.5, lh: [-0.80, 0.72], rh: [0.80, 0.72] }]]); });
  }],
  ['stir', () => wait(0), function stir(t, q, s) {
    camera(0.97, 585, 900, () => { LOOK.set('low', t); clock(850, 400, 140, MIN(t), '#fff'); panBack(); onion(DONE(t), t, [[s, { ...COUCH, x: 420, lid: 0.4, smile: -0.1, lx: 0.6, lh: [-1.0, 0.4], rh: [1.0, 0.4] }]]); const w = Math.sin(t * 4), P = [790 + 50 * w, 960]; stirrer([680 + 70 * w, PAN + 30], P); panFront(t, 0.06); place(890, 1500, 0.74, () => actor('pip', t, [[s, { ...PIP, lx: -0.7, lid: 0.3, lg: 'fist', rh: [1.1, 0.15] }]], { grab: { l: [540 + (P[0] - 890) / 0.74, 1190 + (P[1] - 1500) / 0.74] } })); });
  }],
  ['cards', () => wait(0.27), function cards(t, q, s) {
    camera(0.97, 585, 900, () => { LOOK.set('low', t); clock(850, 400, 140, MIN(t)); panBack(); onion(DONE(t), t, [[s, { ...COUCH, x: 400, lid: 0.35, lx: 0.7, ly: 0.3, lh: [-1.0, 0.4], rh: [0.98, 0.74], rg: 'fist' }], [s + 0.6, { lid: 0.6, lx: 0.9, ly: 0 }]], { held: (_b, _l, [x, y]) => { card(x - 26, y - 60, -0.25, '7'); card(x + 30, y - 58, 0.12, 'K'); } }); panFront(t, 0.06); place(905, 1510, 0.80, () => actor('pip', t, [[s, { ...PIP, lx: -0.6, ly: 0.4, lid: 0.25, lh: [-1.2, 0.30], lg: 'fist', rh: [1.1, 0.15] }], [s + 0.75, { lx: -0.9, ly: 0, bh: 0.5 }]], { held: (_b, [a, c]) => { card(a - 26, c - 64, -0.2, 'A'); card(a + 30, c - 60, 0.15, '2'); } })); });
  }],
  ['asleep', () => wait(0.58), function asleep(t, q, s) {
    camera(0.97 + 0.04 * q, 585, 900, () => { LOOK.set('low', t); clock(850, 400, 140, MIN(t)); panBack(); onion(DONE(t), t, [[s, { ...COUCH, x: 420, lid: 0.35, lx: 0.8, ly: 0.4, smile: 0.1, lh: [-1.0, 0.4], rh: [1.0, 0.4] }]]); stirrer([690, PAN + 30], [800, 860]); panFront(t, 0.06); place(870, 1500, 0.80, () => actor('pip', t, [[s, { ...PIP, rot: -0.20, lid: 0.99, smile: -0.1, lh: [-1.0, 0.10], rh: [1.0, 0.1] }]], { sq: 0.04 * Math.sin(t * 3) })); for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; G.save(); G.globalAlpha = 1 - u; say('z', 960 + 40 * Math.sin(u * 6), 1030 - 240 * u, 60 + 60 * u, '#fff', 'Lilita', 16); G.restore(); } });
  }],
  ['sorry', () => L(15) - 0.45, function sorry(t, q) { // the quiet one: he says it while nobody is listening
    const l = L(15), m = part(15);
    camera(1.00 + 0.05 * q, 540, 850, () => { LOOK.set('low', t); G.save(); G.globalAlpha = 0.25; oval(540, 900, 460, 460); G.fillStyle = '#ffd27a'; G.fill(); G.restore(); inPan(GOLD, t, [[l - 0.6, { ...COUCH, lid: 0.35, lx: 0.8, ly: 0.4, smile: 0, lh: [-1.05, 0.4], rh: [1.05, 0.4] }], [l, { ba: 0.4, bh: 0.3 }], [m(0.7), { ly: 0.7, lx: 0.2, lid: 0.5 }]], 0.05); });
  }],
  ['gold', () => over(15) + 0.35, function gold(t, q, s) {
    const l = L(16);
    camera(mix(0.95, 0.98, q), 580, 900, () => { LOOK.set('love', t); rays(540, 900, t * 0.4, '#ffd9a0', '#ffd9a0', 18); clock(850, 400, 140, 45); panBack(); onion(GOLD, t, [[s, { ...COUCH, x: 380, lid: 0.3, lx: 0.8, smile: 0.4, lh: [-1.0, 0.4], rh: [0.95, 0.35] }], [l + 0.2, { smile: 0.8, bh: 0.4, lid: 0.2 }]]); panFront(t, 0.05); for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.6; star(380 + 330 * Math.cos(a), 850 + 330 * Math.sin(a), 1 + 0.4 * Math.sin(t * 5 + i)); }
      place(850, 1480, 0.86, () => actor('pip', t, [[s, { ...PIP, lid: 0.99, rot: -0.15, lh: [-0.7, 0.3], lg: 'fist', rh: [1.0, 0.1] }], [s + 0.35, { lid: 0.1, bh: 0.7, rot: 0 }], [s + 0.70, { lh: [-0.34, 0.24], lid: 0.99, smile: 0.2 }], [s + 1.10, { lh: [-0.95, 0.35], lid: 0.05, bh: 0.8 }], [l, { lx: -0.8, lid: 0.15, smile: 0.7 }]], { held: (_b, [x, y]) => { G.save(); G.translate(x, y); G.rotate(0.15); G.scale(0.7, 0.7); box(-15, -20, 30, 260, 15, '#c98a4b'); oval(0, -90, 58, 76); G.fillStyle = '#dca061'; G.fill(); line(LINE); G.restore(); } })); });
  }],
  ['always', () => L(17) - 0.16, function always(t, q) {
    const l = L(17), m = part(17);
    camera(1.00 + 0.05 * q, 540, 850, () => { LOOK.set('love', t); inPan(GOLD, t, [[l - 0.3, { ...COUCH, lid: 0.3, smile: 0.5, lh: [-1.05, 0.4], rh: [1.05, 0.4] }], [l, { rot: 0.04, br: 0.5 }], [m(0.55), { ly: 0.6, lid: 0.5, smile: 0.1, rh: [0.35, 0.22], rg: 'open' }]], 0.05); });
    note(['slow heat browns', 'the sugar'], t, m(0.45), 540, 300);
  }],
  ['wipe', () => over(17) + 0.10, function wipe(t, q, s) {
    camera(1.30, 540, 840, () => { LOOK.set('pip', t); actor('pip', t, [[s, { ...PIP, lid: 0.25, ba: 0.4, bh: 0.3, smile: 0.1, tear: 0.7, lh: [-0.95, 0.1], rh: [0.95, 0.1] }], [s + 0.2, { rh: [0.62, 0.50], rg: 'fist', lid: 0.6 }], [s + 0.65, { rh: [0.95, 0.2], lx: 0.7, lid: 0.3, tear: 0 }]]); });
  }],
  ['notme', () => L(18) - 0.12, function notMe(t) {
    const l = L(18);
    camera(1.04, 540, 840, () => { LOOK.set('love', t); inPan(GOLD, t, [[l - 0.3, { ...COUCH, lid: 0.35, lx: 0.5, smile: 0.2, lh: [-1.05, 0.4], rh: [1.05, 0.4] }], [l, { lid: 0.28, ba: 0.3, rot: 0.04 }]], 0.05); });
  }],
  ['iknow', () => L(19) - 0.24, function iKnow(t) {
    const l = L(19);
    camera(1.34, 540, 830, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.4, { ...PIP, lid: 0.3, tear: 0.7, ba: 0.35, smile: 0.2, lh: [-0.95, 0.1], rh: [0.95, 0.1] }], [l, { smile: 0.6, lid: 0.35 }]]); });
  }],
  ['sack', () => L(20) - 0.05, function allergies(t) {
    const l = L(20);
    camera(1.22, 540, 840, () => { LOOK.set('sack', t); actor('sack', t, [[l - 0.2, { x: 540, y: 1190 }], [l, { sq: 0.14, tear: 1, ba: 0.5, bh: 0.6, mw: 1.35, loud: 1.35, smile: -0.7, lh: [-1.2, 0.8], rh: [1.2, 0.8] }]]); }, 8, t);
  }],
  ['together', () => over(20) + 0.20, function together(t, q, s) { // and behind them, the next problem
    const l = L(21);
    camera(mix(1.0, 1.08, q), 540, 860, () => { LOOK.set('ice', t); G.fillStyle = '#e9eef8'; G.fillRect(-300, -300, 1700, 1500); G.beginPath(); G.moveTo(-300, 60); G.lineTo(1400, 60); line(LINE + 2); box(80, 500, 40, 330, 20, '#9fb0cf', LINE); poly([[-300, 1200], [1400, 1200], [1400, 2600], [-300, 2600]], '#5b2a86');
      PARTY(600, 300, 0.04);
      place(770, 1320, 0.86, () => onion(GOLD, t, [[s, { x: 540, y: 1190, lid: 0.35, lx: -0.7, smile: 0.4, rh: [1.0, 0.1] }], [l, { lid: 0.45, br: 1, smile: 0.9, rot: -0.05 }]])); place(270, 1340, 0.86, () => actor('pip', t, [[s, { ...PIP, lid: 0.25, smile: 0.4, lh: [-1.0, 0.1], rh: [0.9, 0.1] }], [l + 0.4, { lx: 0.8, lid: 0.1 }]])); });
  }],
  ['no', () => over(21) + 0.22, function no(t, q, s) {
    const l = L(22), e = over(22), l2 = L(23), m = part(23), e2 = over(23);
    camera(mix(1.20, 1.0, ease(t, e + 0.2, e + 0.9)), 540, 860, () => { LOOK.set('warm', t); PARTY(790, 345, 0.06, 0.92);
      actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.1, bh: 0.6, lx: 0.8 }], [l - 0.05, { lid: 0.48, bh: 0, ba: -0.14, smile: -0.4, lx: 0, ...HIP }], [e + 0.45, { lx: 0.8, ly: 0.8, lid: 0.3 }], [l2, { lid: 0, wide: 1.06, bh: 0.9, smile: 0.4, lx: 0.7, ly: 0.7, rh: [1.2, 0.75], rg: 'point' }], [m(0.5), { sq: 0.12, wide: 1, mw: 1.3, loud: 1.25, smile: 1, lx: 0, ly: 0, lh: [-1.45, 0.45], rh: [1.45, 0.45], lg: 'fist', rg: 'fist' }], [e2 + 0.7, { sq: 0, lid: 0.2, smile: 0.9, lh: [-1.25, 0.3], rh: [1.25, 0.3], lg: 'hip', rg: 'hip' }]]); });
  }],
];
roll(LIST);
