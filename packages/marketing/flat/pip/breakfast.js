/**
 * Breakfast, in the bold cartoon. The family wants Pip for breakfast, and the recipe wants an egg. Follows family.js.
 * Needs props.js and xmas.js. Words and silences are in scene3d/toon_breakfast.lines.json, facts in facts/pip-x4-breakfast.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, spring, L, over, part, box, say, place, pin, wrap, note, rays, confetti, drops, cook, ladle, gift, count, inFist, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = (t) => t < L(29) - 0.8; // a snowy morning, until the phone buzzes that night

Object.assign(WALL, { dream: ['#ffb84d', '#ffa62b', '#e07a12'], shelf: ['#3a3f7a', '#32376c', '#1d2150'] });
PLAIN.push('dream', 'shelf');
// Applesauce: a jar, and what is left of an apple. `low` is how much of him has gone in the bowl
Object.assign(KIND, { sauce: { w: 235, h: 520, prof: (v) => (v < 0.06 ? mix(0.90, 1, v / 0.06) : v < 0.80 ? 1 : v < 0.88 ? mix(1, 0.80, (v - 0.80) / 0.08) : 0.80), eye: 0.60, er: 66, gap: 70, mouth: 0.40 } });
Object.assign(SKIN, { sauce: ['#f0cf7a', '#d3a848', '#fff1c4'] });
LOOK.inside.sauce = (b) => { wrap(b, 0.80 - 0.42 * (b.p.low || 0), 1.2, '#dff1f7'); wrap(b, 0.06, 0.26, '#fff'); pin(b, 0, 0.15, () => say('APPLESAUCE', 0, 16, 60, '#e23b50')); };
LOOK.over.sauce = (b) => { if (!b.p.open) wrap(b, 0.89, 1.2, '#e23b50'); };

const card = (x, y, k, rows, a = -0.04, turn = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k * turn, k); const h = rows.length * 130 + 80; box(-330, -h / 2 + 14, 680, h, 16, INK, 0); box(-340, -h / 2, 680, h, 16, '#fffaf0', LINE); rows.forEach(([w, c, z], i) => say(w, 0, -h / 2 + 135 + i * 130, z || 116, c || INK, 'Caveat')); G.restore(); };
const FACE = [['Breakfast:', '#e8325a'], ['Pip!', INK, 150]], BACK = [['pancakes', '#e8325a', 140], ['you need: 1 egg', INK, 110]];
const bowl = (x, y, k, full = 1) => { G.save(); G.translate(x, y); G.scale(k, k); if (full) { oval(0, -10, 340, 64); G.fillStyle = '#ffe9b0'; G.fill(); line(LINE); } G.beginPath(); G.moveTo(-370, 0); G.lineTo(370, 0); G.quadraticCurveTo(340, 330, 150, 340); G.lineTo(-150, 340); G.quadraticCurveTo(-340, 330, -370, 0); G.closePath(); G.fillStyle = '#5cc4ff'; G.fill(); line(LINE + 3); box(-390, -34, 780, 66, 30, '#8fd8ff', LINE + 1); G.restore(); };
const cake1 = (x, y, w, a = 0, c = '#e0a04a') => { G.save(); G.translate(x, y); G.rotate(a); box(-w, -30, w * 2, 60, 30, c, LINE); G.beginPath(); G.moveTo(-w + 40, -8); G.lineTo(w - 60, -8); line(9, '#ffd98a'); G.restore(); };
const stack = (x, y, k, n = 4) => { G.save(); G.translate(x, y); G.scale(k, k); oval(0, 0, 330, 66); G.fillStyle = '#fff'; G.fill(); line(LINE + 2); for (let i = 0; i < n; i++) cake1(8 * Math.sin(i * 4), -34 - i * 54, 220); if (n) { const y2 = -34 - n * 54; G.beginPath(); G.moveTo(-120, y2 + 26); G.quadraticCurveTo(-110, y2 - 6, 0, y2 - 6); G.quadraticCurveTo(110, y2 - 6, 130, y2 + 26); G.quadraticCurveTo(120, y2 + 110, 92, y2 + 60); G.quadraticCurveTo(20, y2 + 34, -40, y2 + 44); G.quadraticCurveTo(-70, y2 + 120, -90, y2 + 50); G.closePath(); G.fillStyle = '#b8621b'; G.fill(); line(LINE - 3); box(-40, y2 - 40, 84, 50, 10, '#ffe066', LINE - 3); } G.restore(); };
const stove = (y = 1290) => { box(40, y, 1000, 900, 26, '#dfe6f2', LINE + 4); box(90, y + 130, 900, 620, 30, '#8fa0bf', LINE); for (const x of [180, 330, 750, 900]) { oval(x, y + 66, 36, 36); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 2); } };
const flame = (x, y, t) => { for (let i = 0; i < 6; i++) { const X = x - 180 + i * 72, h = 80 * (0.8 + 0.3 * Math.sin(t * 17 + i * 2)); G.beginPath(); G.moveTo(X - 26, y); G.quadraticCurveTo(X - 28, y - 40, X, y - 10 - h); G.quadraticCurveTo(X + 28, y - 40, X + 26, y); G.closePath(); G.fillStyle = i % 2 ? '#ffd84d' : '#5cc4ff'; G.fill(); line(8); } };
const pan = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); box(280, -40, 420, 54, 26, '#2b1c33', LINE); G.beginPath(); G.moveTo(-320, -30); G.lineTo(320, -30); G.quadraticCurveTo(300, 80, 230, 84); G.lineTo(-230, 84); G.quadraticCurveTo(-300, 80, -320, -30); G.closePath(); G.fillStyle = '#4a5374'; G.fill(); line(LINE + 3); oval(0, -30, 320, 50); G.fillStyle = '#2f3550'; G.fill(); line(LINE); G.restore(); };
/** Who he was. */
const apple = (x, y, k, bruised = 0) => { G.save(); G.translate(x, y); G.scale(k, k); G.beginPath(); G.moveTo(0, -110); G.bezierCurveTo(60, -170, 190, -130, 180, 10); G.bezierCurveTo(170, 130, 70, 180, 0, 146); G.bezierCurveTo(-70, 180, -170, 130, -180, 10); G.bezierCurveTo(-190, -130, -60, -170, 0, -110); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE); G.beginPath(); G.moveTo(0, -112); G.quadraticCurveTo(4, -170, 34, -196); line(18); G.beginPath(); G.moveTo(24, -160); G.quadraticCurveTo(80, -226, 140, -176); G.quadraticCurveTo(80, -130, 24, -160); G.closePath(); G.fillStyle = '#2fae62'; G.fill(); line(LINE - 3); for (const s of [-1, 1]) { oval(s * 52, -10, 36, 42); G.fillStyle = '#fff'; G.fill(); line(LINE - 4); oval(s * 52, -6, 15, 18); G.fillStyle = INK; G.fill(); } G.beginPath(); G.moveTo(-60, 62); G.quadraticCurveTo(0, 126, 60, 62); line(12); void bruised; G.restore(); };
const photo = (x, y, k, a, f) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-270, -290, 540, 580, 14, '#c98a4b', LINE + 1); box(-220, -240, 440, 480, 6, '#bfe6ff', LINE - 2); f(); G.restore(); };
const cup = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); box(120, -84, 250, 44, 20, '#b7c5de', LINE - 1); G.beginPath(); G.moveTo(-150, -100); G.lineTo(150, -100); G.lineTo(126, 90); G.quadraticCurveTo(0, 118, -126, 90); G.closePath(); G.fillStyle = '#dfe6f2'; G.fill(); line(LINE); oval(0, -100, 150, 34); G.fillStyle = '#f0cf7a'; G.fill(); line(LINE - 2); say('1/4', 0, 44, 116, INK); G.restore(); };
const plainEgg = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); G.beginPath(); G.moveTo(0, -150); G.bezierCurveTo(80, -150, 120, -10, 112, 50); G.bezierCurveTo(104, 140, -104, 140, -112, 50); G.bezierCurveTo(-120, -10, -80, -150, 0, -150); G.closePath(); G.fillStyle = '#fff'; G.fill(); line(LINE); G.restore(); };
const JAR = { x: 540, y: 1200, lid: 0.5, ba: 0.25, smile: -0.2 }, spoonIn = { held: (b, _l, r) => ladle(...r, 0.12, 0.85, 170) };

const LIST = [
  ['want', 0, function theyWantYou(t) {
    camera(mix(1.0, 1.05, ease(t, 0, over(0))), 540, 870, () => { LOOK.set('gold', t); place(260, 1290, 0.86, () => actor('bruno', t, [[0, { ...PIP, lid: 0, bh: 1, ba: 0.4, lx: 0.7, lh: [-0.9, 0.85], rh: [0.9, 0.85], sq: 0.06 }], [part(0)(0.6), { rh: [1.3, 0.85], rg: 'point' }]], { mw: 1.3, loud: 1.3 })); place(820, 1290, 0.86, () => actor('pip', t, [[0, { ...PIP, lx: -0.7, smile: 1, rh: [1.12, 0.32], rg: 'fist', lh: [-1.18, 0.12], lg: 'hip' }]], spoonIn)); });
    card(540, 400, 0.80, FACE);
  }],
  ['know', () => L(1) - 0.06, function iKnow(t) {
    const l = L(1);
    camera(1.22, 540, 850, () => { LOOK.set('pip', t, 'bare'); rays(540, 780, t, '#2fcabb', '#189a90'); actor('pip', t, [[l - 0.2, { ...PIP, rh: [1.15, 0.3], rg: 'fist' }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.7, smile: 1.1, lh: [-1.35, 0.7], rh: [1.2, 0.72] }]], spoonIn); });
  }],
  ['turn', () => L(2) - 0.22, function turnItOver(t) {
    const l = L(2);
    camera(1.20, 540, 850, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.45, lx: 0.3, ...HIP }], [l, { rh: [1.3, 0.55], rg: 'point', lid: 0.4 }], [part(2)(0.6), { lidB: 0.4, smile: 0.7 }]]); });
  }],
  ['card', () => over(2) + 0.14, function theOtherSide(t, q, s) { // it turns, and it reads differently
    const l = L(3), f = clamp((t - s - 0.10) / 0.42), turn = Math.max(0.03, Math.abs(Math.cos(f * 3.1416))), m = part(3);
    camera(1.0 + 0.05 * q, 540, 900, () => { LOOK.set('green', t); place(540, 1370, 0.86, () => actor('pip', t, [[s, { ...PIP, smile: 1, ly: -0.9 }], [l, { smile: 0.4 }], [m(0.62), { smile: -0.4, lid: 0, bh: 0.7, ly: 0 }], [over(3) + 0.1, { ly: 0.9, bh: 0.9, lh: [-0.8, 0.3], rh: [0.8, 0.3] }]])); });
    card(540, 440, 1.12, f < 0.5 ? FACE : BACK, -0.03, turn); if (t > m(0.74)) { G.beginPath(); G.ellipse(756, 520, 158, 74, -0.05, -2.2, -2.2 + 6.9 * ease(t, m(0.74), m(0.74) + 0.35)); line(16, '#e23b50'); }
  }],
  ['you', () => L(4) - 0.06, function thatsYou(t) {
    const l = L(4);
    camera(1.02, 540, 870, () => { LOOK.set('sack', t); place(260, 1290, 0.88, () => actor('pip', t, [[l - 0.3, { ...PIP, lx: 0.6, ly: 0.6, lid: 0 }], [l + 0.3, { bh: 0.9, smile: -0.7, ly: 0 }]])); place(815, 1290, 0.88, () => actor('bruno', t, [[l - 0.3, { ...PIP, lx: -0.8, lid: 0.1 }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.9, lh: [-1.3, 0.62], lg: 'point', rh: [1.1, 0.5] }]])); });
  }],
  ['cook', () => L(5) - 0.04, function imTheCook(t) {
    const l = L(5);
    camera(1.24, 540, 850, () => { LOOK.set('red', t, 'bare'); rays(540, 780, t, '#f0505f', '#cc2c42'); actor('pip', t, [[l - 0.2, { ...PIP, rh: [1.15, 0.3], rg: 'fist' }], [l, { sq: 0.13, mw: 1.4, loud: 1.4, ba: -0.5, bh: 0.4, lh: [-1.18, 0.12], lg: 'hip', rh: [1.2, 0.75] }]], spoonIn); });
  }],
  ['two', () => L(6) - 0.24, function twoThings(t) {
    const l = L(6), m = part(6);
    camera(1.14, 540, 830, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [m(0.35), { rh: [1.38, 0.45], rg: 'open', rot: -0.04 }], [m(0.85), { lidB: 0.6, smile: 0.7 }]]); });
  }],
  ['any', () => L(7) - 0.24, function volunteers(t, q, s) { // everybody else is suddenly very interested in the ceiling
    const l = L(7), e = over(7);
    camera(1.0, 540, 880, () => { LOOK.set('gold', t); place(220, 1310, 0.80, () => actor('pip', t, [[s, { ...PIP, lx: 0.8, rh: [1.12, 0.32], rg: 'fist' }], [l, { sq: 0.08, mw: 1.25, loud: 1.2, smile: 0.8, bh: 0.6, rh: [1.2, 0.7] }]], spoonIn));
      const back = 60 * ease(t, e, e + 0.4); place(600, 1270 - back * 0.3, 0.68, () => actor('pearl', t, [[s, { ...PIP, lx: -0.6 }], [e - 0.1, { lx: 0.7, ly: -0.9, lid: 0.2, smile: -0.2 }]])); place(880, 1290 - back * 0.3, 0.72, () => actor('bruno', t, [[s, { ...PIP, lx: -0.6 }], [e + 0.05, { lx: 0.6, ly: -0.9, lid: 0, smile: -0.4, lh: [-0.4, 0.2], rh: [0.4, 0.2] }]])); });
  }],
  ['thing', () => L(8) - 0.22, function iHaveAThing(t) {
    const l = L(8);
    camera(1.22, 540, 850, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.3, lx: 0.8, ly: -0.5 }], [l, { lid: 0.5, rh: [1.25, 0.6], rg: 'open' }], [over(8), { lx: -0.8, lid: 0.35 }]]); });
  }],
  ['family', () => L(9) - 0.06, function iHaveAFamily(t) {
    const l = L(9);
    camera(1.22, 540, 850, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.2, { ...PIP, lid: 0 }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 1, ba: 0.5, lh: [-0.5, 0.25], rh: [1.3, 0.7] }]]); });
  }],
  ['single', () => L(10) - 0.04, function single(t) {
    const l = L(10), n = L(11);
    camera(1.02, 540, 870, () => { LOOK.set('gold', t); place(265, 1290, 0.88, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.8 }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, ba: -0.4, bh: 0.4, rh: [1.2, 0.55], rg: 'point' }], [n, { lid: 0.4, ba: 0, rh: [1.18, 0.12], rg: 'hip' }]])); place(815, 1290, 0.88, () => actor('bruno', t, [[l - 0.2, { ...PIP, lx: -0.8, lid: 0.1 }], [l + 0.4, { smile: -0.8, bh: 0.6 }], [n, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 1, ba: 0.6, lh: [-0.88, 0.8], rh: [0.88, 0.8] }]])); });
  }],
  ['what', () => L(12) - 0.24, function whatDoesItDo(t) {
    const l = L(12), m = part(12);
    camera(1.0, 540, 890, () => { LOOK.set('pip', t); place(330, 1290, 0.92, () => actor('pip', t, [[l - 0.3, { ...PIP, lx: 0.8, ly: 0.7 }], [l, { sq: 0.12, mw: 1.35, loud: 1.3, bh: 0.7, ba: -0.3, lh: [-1.35, 0.75], rh: [1.2, 0.5], rg: 'point' }], [m(0.6), { lx: 0, ly: 0 }]])); bowl(800, 1210, 0.62); });
  }],
  ['holds', () => L(13) - 0.22, function holdsIt(t) {
    const l = L(13);
    camera(1.14, 540, 830, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [l, { lh: [-0.55, 0.42], rh: [0.55, 0.42], lid: 0.55 }]]); });
  }],
  ['never', () => L(14) - 0.05, function neverHeldIt(t) {
    const l = L(14);
    camera(1.24, 540, 850, () => { LOOK.set('pink', t, 'bare'); rays(540, 780, t, '#ff9cc4', '#ff79a8'); actor('pip', t, [[l - 0.2, { ...PIP, lid: 0 }], [l, { sq: 0.14, mw: 1.4, loud: 1.4, bh: 1, ba: 0.6, lh: [-1.45, 0.8], rh: [1.45, 0.8] }]]); });
  }],
  ['could', () => L(15) - 0.55, function iCouldDoIt(t, q, s) { // from the back of the shelf
    const l = L(15), up = ease(t, s + 0.1, l);
    camera(1.0 + 0.16 * q, 540, 900, () => { LOOK.set('shelf', t); poly([[360, -400], [720, -400], [960, 1230], [120, 1230]], '#5a63ad'); place(540, 1210, mix(0.70, 0.98, up), () => actor('sauce', t, [[s, { ...JAR, lid: 0.75, ly: 0.6 }], [l, { lid: 0.42, ly: 0, rh: [1.25, 0.55], rg: 'open' }]])); });
  }],
  ['who', () => L(16) - 0.16, function whoAreYou(t) {
    const l = L(16);
    camera(1.26, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.2, lx: 0.7 }], [l, { lid: 0.1, bh: 0.6, rot: 0.05, ba: 0.2 }]]); });
  }],
  ['used', () => L(17) - 0.24, function usedToBe(t) { // he kept the photo
    const l = L(17);
    camera(1.0, 540, 890, () => { LOOK.set('shelf', t); place(280, 1230, 0.86, () => actor('sauce', t, [[l - 0.3, { ...JAR, lx: 0.7 }], [l, { lid: 0.5, lx: 0.7, ly: -0.2, rh: [1.2, 0.45], rg: 'open' }]])); photo(765, 960, 0.86, 0.05, () => apple(0, 20, 1.02)); });
  }],
  ['happened', () => L(18) - 0.12, function whatHappened(t) {
    const l = L(18);
    camera(1.26, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.1 }], [l, { lid: 0, sq: 0.1, mw: 1.2, bh: 1, ba: 0.6, lh: [-0.6, 0.35], rh: [0.6, 0.35] }]]); });
  }],
  ['everything', () => L(19) - 0.42, function everything(t, q) {
    const l = L(19);
    camera(1.12 + 0.20 * q, 540, 900, () => { LOOK.set('shelf', t); actor('sauce', t, [[l - 0.5, { ...JAR, lid: 0.45, lx: 0.5 }], [l, { lid: 0.55, lx: 0 }], [over(19) + 0.1, { lid: 0.85 }]]); });
  }],
  ['quarter', () => L(20) - 0.20, function theFact(t) { // the one fact
    const l = L(20), m = part(20), a = snap(t - m(0.10)), b = snap(t - m(0.55)), c = snap(t - m(0.72));
    camera(1.0, 540, 890, () => { LOOK.set('green', t); place(540, 1330, 0.80, () => actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [m(0.1), { lh: [-1.3, 0.6], lg: 'open', lx: -0.5, ly: -0.4 }], [m(0.72), { rh: [1.3, 0.6], rg: 'open', lx: 0.5 }]])); });
    G.save(); G.translate(540, 470); box(-440, -200, 880, 400, 34, '#fffaf0', LINE + 1); G.restore();
    if (a > 0.02) { cup(270, 470, 0.92 * a); say('applesauce', 285, 640, 78 * a, INK, 'Caveat'); } if (b > 0.02) say('=', 640, 540, 190 * b, '#e8325a'); if (c > 0.02) { plainEgg(845, 460, 0.86 * c); say('1 egg', 845, 640, 84 * c, INK, 'Caveat'); }
  }],
  ['works', () => L(21) - 0.10, function itJustWorks(t) {
    const l = L(21);
    camera(1.24, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.9, smile: 0.7, lh: [-1.3, 0.55], rh: [1.3, 0.55] }]]); });
  }],
  ['apart', () => L(22) - 0.30, function fellApart(t, q) {
    const l = L(22), m = part(22);
    camera(1.10 + 0.10 * q, 540, 890, () => { LOOK.set('shelf', t); actor('sauce', t, [[l - 0.3, { ...JAR }], [l, { ly: 0.5 }], [m(0.45), { ly: 0, lid: 0.35, smile: 0.5, lh: [-1.08, 0.42], rh: [1.08, 0.42] }]]); });
  }],
  ['getin', () => L(23) - 0.16, function getInTheBowl(t, q, s) { // a quarter of him goes in
    const l = L(23), e = over(23), tip = ease(t, e - 0.15, e + 0.25);
    camera(1.0, 540, 890, () => { LOOK.set('dream', t); place(190, 1300, 0.72, () => actor('pip', t, [[s, { ...PIP, lx: 0.8, rh: [1.12, 0.32] }], [l, { sq: 0.12, mw: 1.35, loud: 1.3, smile: 0.9, rh: [1.25, 0.5], rg: 'point' }]])); if (tip > 0.7) box(555, 900, 74, 340, 34, '#f0cf7a', LINE - 2); bowl(600, 1240, 0.66);
      G.save(); G.translate(mix(840, 900, tip), mix(900, 780, tip)); G.scale(0.92, 0.92); G.rotate(-2.0 * tip); G.translate(-540, -1000); actor('sauce', t, [[s, { ...JAR, y: 1190, lx: -0.6, lid: 0.35 }], [e, { lid: 0.7, smile: 0.7 }]], { open: 1, low: 0.5 * ease(t, e + 0.1, e + 0.6) }); G.restore(); });
  }],
  ['flip', () => over(23) + 0.62, function flipIt(t, q, s) {
    const u = clamp((t - s - 0.10) / 0.62), h = Math.sin(u * 3.1416);
    camera(1.0, 540, 890, () => { LOOK.set('dream', t); place(270, 1200, 0.84, () => actor('pip', t, [[s, { ...PIP, lx: 0.8, smile: 0.9, rh: [1.12, 0.35], rg: 'fist' }], [s + 0.3, { ly: -0.8, bh: 0.7, lid: 0, rh: [1.2, 0.6] }], [s + 0.72, { ly: 0.3, smile: 1.2 }]], spoonIn)); stove(1290); flame(640, 1286, t); pan(640, 1232, 0.86); cake1(640, 1196 - 520 * h, 190, u * 6.283); });
  }],
  ['eating', () => L(24) - 0.20, function theyreEating(t, q, s) {
    const l = L(24), up = ease(t, l + 0.1, l + 0.6);
    camera(1.0, 540, 880, () => { LOOK.set('sack', t); place(255, 1300, 0.84, () => actor('bruno', t, [[s, { ...PIP, lx: 0.8, lid: 0 }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 1, smile: 0.8, lh: [-0.9, 0.85], rh: [0.9, 0.85] }]])); stack(760, 1270, 0.80, 3); const y = mix(1080, 780, up); cook(1010, y, 2.95, 0.66, 'fist', { flip: -1, hold: inFist(1010, y, 2.95, 0.66, -1, () => { G.save(); G.translate(945, y + 12); G.rotate(-1.15); box(-12, -250, 24, 330, 12, '#b7c5de', LINE - 2); for (const d of [-34, 0, 34]) box(d - 8, -350, 16, 110, 8, '#b7c5de', LINE - 4); box(-46, -262, 92, 26, 12, '#b7c5de', LINE - 4); if (up > 0.02) { box(-70, -330, 140, 46, 16, '#e0a04a', LINE - 2); } G.restore(); }) }); });
  }],
  ['tell', () => L(25) - 0.10, function cantTell(t) {
    const l = L(25);
    camera(1.22, 540, 850, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.1 }], [l, { sq: 0.08, mw: 1.2, loud: 1.2, bh: 0.7, smile: 0.6, lh: [-0.5, 0.25], rh: [1.3, 0.55] }]]); });
  }],
  ['little', () => L(26) - 0.22, function sweeterDenser(t) {
    const l = L(26), m = part(26);
    camera(1.0, 540, 880, () => { LOOK.set('green', t); place(265, 1230, 0.88, () => actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [m(0.48), { lid: 0.6, lx: 0.8, rh: [1.28, 0.5], rg: 'point' }]])); place(800, 1250, 0.76, () => actor('sauce', t, [[l - 0.3, { ...JAR, lx: -0.6, low: 0.5, smile: 0.4 }], [m(0.55), { lx: -0.8, lid: 0.35 }]], { low: 0.5 })); });
  }],
  ['worse', () => L(27) - 0.26, function calledWorse(t) {
    const l = L(27);
    camera(1.18, 540, 890, () => { LOOK.set('hush', t); actor('sauce', t, [[l - 0.3, { ...JAR, lid: 0.45, smile: 0.2 }], [l, { ly: 0 }], [over(27) + 0.05, { smile: 1.0, lid: 0.6 }]], { low: 0.5 }); });
  }],
  ['same', () => L(28) - 0.34, function sameCook(t) { // not on the menu. On the rota
    const l = L(28), m = part(28);
    camera(1.0, 540, 880, () => { LOOK.set('gold', t, 'bare'); rays(540, 800, t, '#ffd76b', '#ffb01f'); confetti(t, l, 24); place(540, 1310, 0.88, () => actor('pip', t, [[l - 0.4, { ...PIP, ly: -0.8, smile: 0.6, rh: [1.12, 0.35], rg: 'fist' }], [m(0.62), { ly: 0, sq: 0.14, mw: 1.35, loud: 1.35, bh: 0.9, smile: 1.2, lh: [-1.35, 0.8], rh: [1.2, 0.75] }]], spoonIn)); });
    card(540, 410, 0.98, [['same COOK', '#e8325a', 140], ['tomorrow!', INK, 130]]);
  }],
  ['phone', () => L(29) - 0.62, function whosTexting(t, q, s) {
    const l = L(29), z = Math.sin(t * 70) * (t < s + 0.55 ? 10 : 0);
    camera(1.0, 540, 880, () => { LOOK.set('night', t); place(280, 1290, 0.88, () => actor('bruno', t, [[s, { ...PIP, lx: 0.8, ly: 0.4, lid: 0.1 }], [l, { rh: [1.2, 0.35], rg: 'point', bh: 0.5 }]])); G.save(); G.translate(785 + z, 1090); G.rotate(0.06); G.scale(0.9, 0.9); box(-130, -250, 260, 480, 40, '#2b1c33', LINE + 1); box(-104, -210, 208, 390, 18, '#5cc4ff', LINE - 3); box(-82, -120, 164, 110, 26, '#fff', LINE - 4); say('?', 0, -34, 92, '#8a7ab8'); G.restore(); });
  }],
  ['hey', () => L(30) - 0.30, function heyYouUp(t, q, s) {
    camera(1.0 + 0.05 * q, 540, 900, () => { LOOK.set('night', t, 'bare'); box(180, 330, 720, 1260, 90, '#2b1c33', LINE + 4); box(236, 420, 608, 1060, 40, '#cfe6ff', LINE - 2); say('Garlic', 540, 560, 100, '#6a5a98'); const k = snap(t - s - 0.10); if (k > 0.02) { G.save(); G.translate(540, 800); G.scale(k, k); box(-230, -110, 460, 220, 54, '#fff', LINE); say('u up?', 0, 40, 140, '#e8325a'); G.restore(); } });
  }],
  ['no', () => L(31) - 0.40, function no(t, q, s) {
    const l = L(31), e = over(31);
    camera(mix(1.20, 1.06, ease(t, l + 0.2, e + 0.9)), 540, 870, () => { LOOK.set('pip', t); actor('pip', t, [[s, { ...PIP, lid: 0.1, bh: 0.5, ly: 0.6, rh: [1.12, 0.32], rg: 'fist', lh: [-1.18, 0.12], lg: 'hip' }], [l - 0.05, { lid: 0.5, bh: 0, ly: 0, ba: -0.14 }], [e + 0.7, { lx: 0.8, ly: 0.5, lid: 0.3 }], [e + 1.5, { lx: 0, ly: 0, lid: 0.99 }]], spoonIn); });
  }],
];
roll(LIST);
