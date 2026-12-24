/**
 * Dinner for Forty, in the bold cartoon. Pip says yes to forty people, and makes one enormous pot.
 * Needs props.js. Words and silences are in scene3d/toon_forty.lines.json, facts in facts/pip-forty.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, spring, L, over, part, box, say, place, pin, wrap, note, rays, confetti, drops, fridge, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion

const BROTH = '#f0b24a';
Object.assign(KIND, {
  pot: { w: 330, h: 540, prof: (v) => (v < 0.14 ? mix(0.84, 1, Math.sqrt(v / 0.14)) : 1), eye: 0.62, er: 76, gap: 86, mouth: 0.34 },
  sal: KIND.sal,
  sub: { w: 225, h: 660, prof: (v) => (v < 0.74 ? 1 : v < 0.89 ? mix(1, 0.74, (v - 0.74) / 0.15) : 0.78), eye: 0.60, er: 66, gap: 74, mouth: 0.44 },
});
Object.assign(SKIN, { pot: ['#e8403a', '#b9262c', '#ff8a7b'], sub: ['#fff1b8', '#e6c96a', '#fffbe4'] });
Object.assign(WALL, { hush: ['#54508f', '#54508f', '#332f66'], supper: ['#ff9d5c', '#ff8d45', '#c9571f'], dusk: ['#3a3f7a', '#32376c', '#1d2150'] });
PLAIN.push('hush', 'supper', 'dusk');

// ── The pot's rim, soup and handles ───────────────────────────────────────
LOOK.inside.pot = (b) => { wrap(b, 0.10, 0.17, '#fff1d0'); };
const handles = (b) => { for (const s of [-1, 1]) pin(b, s * 1.0, 0.80, () => { G.beginPath(); G.moveTo(0, -46); G.quadraticCurveTo(s * 96, -44, s * 88, 8); G.quadraticCurveTo(s * 80, 54, 0, 44); line(52); line(26, '#b9262c'); }); };
const rim = (b) => { pin(b, 0, 1.0, () => { const full = b.p.full ?? 1; oval(0, 0, b.w * 1.04, 70); G.fillStyle = '#c9d4ea'; G.fill(); line(LINE + 2); oval(0, 2, b.w * 0.92, 50); G.fillStyle = full > 0.5 ? BROTH : '#3a2440'; G.fill(); line(LINE - 3); if (full > 0.5) for (const [x, y, r, c] of [[-170, -6, 26, '#ff7a2e'], [120, 8, 30, '#fff3c9'], [20, -14, 20, '#5cc85a'], [200, -4, 18, '#ff7a2e']]) { oval(x, y, r, r * 0.55); G.fillStyle = c; G.fill(); line(6); } }); };
LOOK.over.pot = (b) => { handles(b); rim(b); };
const steam = (t, x, y, k = 1, n = 4) => { for (let i = 0; i < n; i++) { G.beginPath(); for (let j = 0; j <= 8; j++) G.lineTo(x + (i - (n - 1) / 2) * 150 * k + 26 * Math.sin(j * 0.9 - t * 4 + i * 2), y - j * 34 * k); G.save(); G.globalAlpha = 0.6; line(22 * k, '#fff'); G.restore(); } };
const POT = { x: 540, y: 1240, floor: 40000, lid: 0.4, smile: 0.5, lh: [-1.28, 0.34], rh: [1.28, 0.34] };
/** The Big Pot, steaming while he is hot. */
const pot = (t, keys, hot = 1, opt) => { const b = actor('pot', t, keys, opt); if (hot) { const [x, y] = b.at(0, 1.0); steam(t, x, y - 80, hot); } return b; };

// ── Sal, with the hat ─────────────────────────────────────────────────────
const hat = (b) => pin(b, 0, 0.955, () => { G.rotate(0.12); G.scale(0.86, 0.86); const c = () => { G.beginPath(); G.moveTo(-78, 12); G.lineTo(4, -176); G.lineTo(80, 8); G.quadraticCurveTo(0, 40, -78, 12); G.closePath(); }; c(); G.fillStyle = '#ff4d9d'; G.fill(); G.save(); G.clip(); for (const y of [-20, -78, -132]) { G.beginPath(); G.moveTo(-90, y + 8); G.lineTo(90, y - 10); line(18, '#ffd84d'); } G.restore(); c(); line(LINE); oval(4, -180, 24, 24); G.fillStyle = '#fff'; G.fill(); line(LINE - 3); });
LOOK.over.sal = hat;
const SAL = { x: 540, y: 1190, floor: 40000, lid: 0.1, smile: 1.2, lh: [-1.45, 0.55], rh: [1.45, 0.55] };
/** Sal in the soup: whatever is below the near edge of the rim is under it. */
function soaking(b, t, keys, k = 0.8, dx = 0, opt) {
  const [x, y] = b.at(0, 1.0);
  G.save(); G.beginPath(); G.rect(-600, -600, 2300, y + 600); G.ellipse(x, y, b.w * 0.92, 50, 0, 0, Math.PI); G.clip();
  place(x + dx, y + 70, k, () => actor('sal', t, keys, opt)); G.restore();
  G.beginPath(); G.ellipse(x + dx, y + 34, 160 * k, 18, 0, 0, Math.PI); line(9, '#fff3c9');
}

// ── Things ────────────────────────────────────────────────────────────────
const calendar = (x, y, k, a = -0.04, ring = 0) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-268, -212, 560, 450, 22, INK, 0); box(-280, -225, 560, 450, 22, '#fffaf0', LINE); box(-280, -225, 560, 120, 22, '#e8325a', LINE); say('JAN 19', 0, -133, 94, '#fff'); say('40', 0, 82, 210, INK); say('for dinner', 0, 188, 96, INK, 'Caveat'); if (ring > 0.01) { G.beginPath(); G.ellipse(0, 6, 185, 125, -0.05, -2.2, -2.2 + 6.9 * ring); line(16, '#e23b50'); } G.restore(); };
/** A carton of twelve, seen from the front: that is as far as an egg has ever counted. */
const dozen = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const X = -275 + i * 110 + r * 8, Y = -150 + r * 80; G.beginPath(); G.moveTo(X, Y - 62); G.bezierCurveTo(X + 36, Y - 62, X + 52, Y + 2, X + 48, Y + 28); G.bezierCurveTo(X + 40, Y + 64, X - 40, Y + 64, X - 48, Y + 28); G.bezierCurveTo(X - 52, Y + 2, X - 36, Y - 62, X, Y - 62); G.fillStyle = r ? '#fff3e2' : '#f3dcc0'; G.fill(); line(LINE - 3); } box(-345, -48, 700, 150, 34, '#b9a7e8', LINE); say('12', 0, 72, 120, INK); G.restore(); };
/** A wooden spoon, bowl down. The point (x, y) is where the hand goes. */
const spoon = (x, y, a, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-15, -110, 30, 330, 15, '#c98a4b', LINE - 1); oval(0, 250, 54, 70); G.fillStyle = '#dca061'; G.fill(); line(LINE); G.restore(); };
const held = (a = -0.35, k = 0.8) => ({ held: (b, _l, r) => spoon(r[0], r[1], a, k) });
/** The same spoon held up like a flag: bowl at the top, out of the soup. */
const up = held(2.85, 0.72);
const carrot = (x, y, a) => { G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); G.moveTo(-36, -70); G.quadraticCurveTo(0, -92, 36, -70); G.lineTo(0, 100); G.closePath(); G.fillStyle = '#ff7a2e'; G.fill(); line(LINE - 2); for (const d of [-22, 0, 22]) { G.beginPath(); G.moveTo(d * 0.3, -80); G.quadraticCurveTo(d, -130, d * 2, -135); line(12, '#2fae62'); } G.restore(); };
const celery = (x, y, a) => { G.save(); G.translate(x, y); G.rotate(a); for (const d of [-26, 8]) box(d, -80, 34, 170, 16, '#a9e06a', LINE - 3); oval(0, -96, 56, 30); G.fillStyle = '#5cc85a'; G.fill(); line(LINE - 3); G.restore(); };
const spud = (x, y, a) => { G.save(); G.translate(x, y); G.rotate(a); oval(0, 0, 66, 50); G.fillStyle = '#d9a765'; G.fill(); line(LINE - 2); for (const [u, v] of [[-20, -10], [24, 12]]) { oval(u, v, 6, 4); G.fillStyle = '#8a5a2a'; G.fill(); } G.restore(); };
/** A shallow tub of soup, wider than it is deep. */
const tub = (x, y, k, soup = 1) => { G.save(); G.translate(x, y); G.scale(k, k); box(-230, -86, 460, 126, 34, '#dff1ff', LINE + 1); if (soup > 0.02) box(-212, 24 - 70 * soup, 424, 70 * soup, 20, BROTH, LINE - 4); box(-244, -100, 488, 22, 11, '#5cc4ff', LINE - 3); G.restore(); };
/** The pot cut in half: hot in the middle, long after the outside. */
const cutPot = (x, y, k, t, glow = 1) => { G.save(); G.translate(x, y); G.scale(k, k);
  for (const d of [-1, 1]) { G.beginPath(); G.moveTo(d * 270, -170); G.quadraticCurveTo(d * 372, -168, d * 362, -112); G.quadraticCurveTo(d * 352, -66, d * 270, -82); line(56); line(30, '#b9262c'); }
  G.beginPath(); G.roundRect(-285, -230, 570, 500, [20, 20, 90, 90]); G.fillStyle = '#e8403a'; G.fill(); line(LINE + 2);
  G.beginPath(); G.roundRect(-240, -230, 480, 455, [6, 6, 60, 60]); G.fillStyle = BROTH; G.fill(); line(LINE - 2);
  for (const [r, c] of [[200, '#ffb347'], [150, '#ff7a2e'], [98, '#e23b30']]) { oval(0, 5, r * glow * (1 + 0.03 * Math.sin(t * 6)), r * glow); G.fillStyle = c; G.fill(); }
  box(-312, -262, 624, 46, 22, '#c9d4ea', LINE); say('HOT', 0, -110, 110, '#fff', 'Lilita', 16); G.restore(); };

// ── The backup ────────────────────────────────────────────────────────────
LOOK.inside.sub = (b) => { wrap(b, -0.1, 0.34, '#3b4fa0'); pin(b, 0, 0.215, () => say('EGG', 0, 0, 122, '#fff')); pin(b, 0, 0.10, () => say('SUBSTITUTE', 0, 8, 76, '#ffd84d')); };
LOOK.over.sub = (b) => { pin(b, 0, b.k.eye, () => { for (const s of [-1, 1]) { box(s * 74 - 66, -40, 132, 82, 34, '#1a1226', LINE - 2); G.beginPath(); G.moveTo(s * 74 - 36, -16); G.lineTo(s * 74 - 8, -24); line(10, '#8fd8ff'); } G.beginPath(); G.moveTo(-10, -16); G.lineTo(10, -16); line(14); }); };
const SUB = { x: 540, y: 1190, lid: 0.45, smile: 0.9, ...HIP };

const two = (t, a, b) => { place(280, 1290, 0.86, a); place(800, 1290, 0.86, b); void t; };

const LIST = [
  ['yes', 0, function saidYes(t) {
    camera(mix(1.0, 1.05, ease(t, 0, over(0))), 540, 870, () => {
      LOOK.set('gold', t); calendar(540, 345, 0.94);
      two(t, () => actor('bruno', t, [[0, { ...PIP, lid: 0, bh: 1, ba: 0.4, lx: 0.7, lh: [-0.9, 0.85], rh: [1.3, 0.85], rg: 'point', sq: 0.06 }]], { mw: 1.3, loud: 1.3 }),
        () => actor('pip', t, [[0, { ...PIP, lx: -0.7, smile: 1, rh: [1.15, 0.55], rg: 'fist', lh: [-1.18, 0.12], lg: 'hip' }], [part(0)(0.7), { smile: 0.2, lid: 0, bh: 0.6 }]], up));
    });
  }],
  ['count', () => L(1) - 0.08, function didntCount(t) {
    const l = L(1);
    camera(1.3, 540, 860, () => { LOOK.set('green', t); actor('pip', t, [[l - 0.2, { ...PIP, lid: 0 }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 1, ba: 0.6, smile: -0.5, lh: [-1.35, 0.8], rh: [1.35, 0.8] }]]); });
  }],
  ['chef', () => L(2) - 0.20, function imTheChef(t) {
    const l = L(2);
    camera(1.12 + 0.06 * ease(t, l, over(2) + 0.3), 540, 850, () => { LOOK.set('red', t, 'bare'); rays(540, 780, t, '#f0505f', '#cc2c42'); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.3, rh: [1.15, 0.45], rg: 'fist' }], [l, { sq: 0.1, lid: 0.1, bh: 0.6, ba: -0.2, smile: 1, mw: 1.2, lh: [-1.18, 0.12], lg: 'hip', rh: [1.3, 0.75] }]], up); });
  }],
  ['twelve', () => L(3) - 0.22, function youStopAtTwelve(t) {
    const l = L(3), m = part(3);
    camera(1.0, 540, 890, () => { LOOK.set('plum', t); place(300, 1290, 0.88, () => actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.45, lx: 0.8, ...HIP }], [m(0.45), { rh: [1.3, 0.5], rg: 'point', lid: 0.5, br: 0.7 }]])); const k = snap(t - m(0.4)); if (k > 0.02) dozen(720, 640, 0.95 * k); place(850, 1330, 0.6, () => actor('pip', t, [[l - 0.3, { ...PIP, lx: -0.8, ly: 0.4 }], [m(0.7), { smile: -0.5, lid: 0.3, ba: 0.4, ly: 0.8 }]])); });
  }],
  ['forty', () => L(4) - 0.45, function somebodySayForty(t, q, s) { // he rises into the picture
    const u = ease(t, s, s + 0.4);
    camera(1.0, 540, 890, () => { LOOK.set('dusk', t); poly([[300, -400], [780, -400], [1060, 1250], [20, 1250]], '#5a63ad'); pot(t, [[s, { ...POT, y: 1240, lid: 0.3, smile: 0.8, lx: 0 }], [L(4), { lid: 0.2, bh: 0.6, rh: [1.34, 0.62], rg: 'point' }]], 0, { y: mix(2000, 1240, u), full: 0 }); });
  }],
  ['born', () => L(5) - 0.14, function bornForForty(t) {
    const l = L(5);
    camera(1.0 + 0.08 * ease(t, l, over(5)), 540, 870, () => { LOOK.set('gold', t, 'bare'); rays(540, 800, t, '#ffd76b', '#ffb01f'); pot(t, [[l - 0.3, { ...POT, lid: 0.5 }], [l, { lid: 0.55, bh: 0.4, smile: 1, lh: [-1.45, 0.62], rh: [1.45, 0.62] }]], 0, { full: 0 }); });
  }],
  ['fill', () => over(5) + 0.14, function filling(t, q, s) { // no words: everything goes in
    const d = L(6) - s, u = (k) => clamp((t - s - k * d * 0.22) / 0.38);
    camera(1.0, 540, 870, () => {
      LOOK.set('supper', t);
      let top; place(640, 1270, 0.94, () => { top = actor('pot', t, [[s, { ...POT, lid: 0.3, ly: 0.7, smile: 1 }]], { full: u(2) > 0.9 ? 1 : 0 }); });
      for (const [i, [f, x]] of [[carrot, 520], [spud, 660], [celery, 790]].entries()) { const k = u(i); if (k > 0 && k < 1) { G.save(); G.translate(x, mix(120, 660, k * k)); G.scale(1.9, 1.9); f(0, 0, k * 2 + i); G.restore(); } }
      place(175, 1330, 0.6, () => actor('pip', t, [[s, { ...PIP, lx: 0.8, ly: 0.5, smile: 1.1, lh: [-1.1, 0.7], rh: [1.25, 0.8], rg: 'fist' }], [s + d * 0.5, { rh: [1.45, 0.5] }]], up));
      void top;
    });
  }],
  ['pool', () => L(6) - 0.24, function swimmingPool(t) {
    const l = L(6);
    camera(1.0, 540, 880, () => { LOOK.set('stove', t); place(690, 1280, 0.92, () => pot(t, [[l - 0.3, { ...POT, lid: 0.45, lx: -0.6, smile: 0.9 }]], 1)); place(190, 1320, 0.66, () => actor('bruno', t, [[l - 0.3, { ...PIP, lx: 0.8, ly: 0.6, lid: 0 }], [l, { sq: 0.13, mw: 1.4, loud: 1.4, bh: 1, ba: 0.4, lh: [-1.3, 0.8], rh: [1.2, 1.0], rg: 'point' }]])); });
  }],
  ['away', () => L(7) - 0.30, function putHimAway(t) {
    const l = L(7), m = part(7);
    camera(1.0, 540, 890, () => { LOOK.set('night', t); calendar(300, 330, 0.55); place(290, 1290, 0.9, () => actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.55, lx: 0.6, ...HIP }], [m(0.55), { rh: [1.35, 0.55], rg: 'point' }]])); place(805, 1260, 0.62, () => pot(t, [[l - 0.3, { ...POT, lid: 0.4, lx: -0.7 }]], 1)); });
  }],
  ['down', () => L(8) - 0.20, function nobodyPutsMeDown(t) {
    const l = L(8);
    camera(1.04 + 0.08 * ease(t, l, over(8)), 540, 850, () => { LOOK.set('plum', t); pot(t, [[l - 0.3, { ...POT, lid: 0.35, lx: -0.5 }], [l, { lx: 0, lid: 0.5, ba: -0.45, br: 0.5, smile: -0.1, lh: [-1.15, 0.12], rh: [1.15, 0.12] }]], 1); });
  }],
  ['boiling', () => L(9) - 0.12, function stillBoiling(t) {
    const l = L(9);
    camera(1.0, 540, 880, () => { LOOK.set('stove', t); place(690, 1280, 0.9, () => pot(t, [[l - 0.3, { ...POT, lid: 0.45, lx: -0.6, smile: 0.7 }]], 1.25)); place(200, 1310, 0.68, () => actor('pip', t, [[l - 0.3, { ...PIP, lx: 0.8, lid: 0 }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.9, ba: 0.5, smile: -0.6, lh: [-1.3, 0.8], rh: [1.35, 0.7], rg: 'point' }]])); });
  }],
  ['toohot', () => L(10) - 0.20, function tooHot(t) { // and the thermometer agrees
    const l = L(10), m = part(10), up = ease(t, l, over(10) + 0.2);
    camera(1.06, 540, 850, () => { LOOK.set('pink', t); place(660, 1240, 0.9, () => pot(t, [[l - 0.3, { ...POT, lid: 0.5, lx: -0.4 }], [m(0.2), { lid: 0.55, smile: 1.1, br: 0.8, rot: 0.06, rh: [1.0, 0.86], lh: [-1.15, 0.2], lg: 'hip' }]], 1)); box(95, 430, 96, 640, 48, '#fffaf0', LINE); oval(143, 1090, 92, 92); G.fillStyle = '#e8325a'; G.fill(); line(LINE); box(121, mix(900, 470, up), 44, 1060 - mix(900, 470, up), 22, '#e8325a', 0); });
  }],
  ['never', () => L(11) - 0.14, function neverCool(t) {
    const l = L(11);
    camera(1.45 + 0.14 * ease(t, l, over(11)), 540, 900, () => { LOOK.set('red', t, 'bare'); pot(t, [[l - 0.3, { ...POT, lid: 0.3 }], [l, { ba: -0.55, lid: 0.42, smile: -0.5, lh: [-1.1, 0.14], lg: 'fist', rh: [1.1, 0.14], rg: 'fist' }]], 1.3); });
  }],
  ['again', () => L(12) - 0.34, function youAgain(t, q, s) { // up out of the middle
    const l = L(12), u = ease(t, s, l);
    camera(1.04, 540, 620, () => { LOOK.set('mint', t); const b = actor('pot', t, [[s, { ...POT, y: 1270, lid: 0.3, lx: 0, ly: 0.9 }], [l, { lid: 0, bh: 0.8, smile: -0.6, lh: [-1.35, 0.6], rh: [1.35, 0.6] }]]); soaking(b, t, [[s, { ...SAL }], [l, { sq: 0.14, mw: 1.35, loud: 1.35, bh: 0.7, lh: [-1.6, 1.0], rh: [1.6, 1.0] }]], 0.95 * mix(0.6, 1, u), 0, { y: mix(1500, 1190, u) }); });
  }],
  ['soup', () => L(13) - 0.08, function inMySoup(t) {
    const l = L(13);
    camera(1.22, 540, 850, () => { LOOK.set('pip', t); rays(540, 780, t, '#2fcabb', '#189a90'); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.14, mw: 1.4, loud: 1.4, ba: -0.6, smile: -0.5, lh: [-1.18, 0.12], lg: 'hip', rh: [1.35, 0.6], rg: 'point' }]]); });
  }],
  ['middle', () => L(14) - 0.22, function warmMiddle(t) { // what it is like in there
    const l = L(14);
    camera(1.0, 540, 880, () => { LOOK.set('green', t); cutPot(540, 900, 1.45, t); place(540, 1270, 0.62, () => actor('sal', t, [[l - 0.3, { ...SAL, lid: 0.55, lh: [-1.6, 0.5], rh: [1.6, 0.5] }], [l, { lid: 0.85, smile: 1.3, rot: -0.08 }]])); steam(t, 540, 480, 0.9); });
  }],
  ['over', () => L(15) - 0.18, function fortyOver(t) {
    const l = L(15), m = part(15);
    camera(1.06, 540, 700, () => { LOOK.set('mint', t); const b = actor('pot', t, [[l - 0.3, { ...POT, lid: 0.35, ly: 0.9, smile: -0.5 }]]); soaking(b, t, [[l - 0.3, { ...SAL }], [m(0.3), { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.8, lh: [-1.6, 0.95], rh: [1.6, 0.4], rg: 'point' }]], 1.05); note(['party of 40'], t, m(0.45), 540, 90); });
  }],
  ['what', () => L(16) - 0.10, function fortyWhat(t) {
    const l = L(16);
    camera(1.28, 540, 850, () => { LOOK.set('plum', t); actor('pip', t, [[l - 0.2, { ...PIP, lid: 0 }], [l, { sq: 0.14, mw: 1.35, loud: 1.35, bh: 1, ba: 0.5, smile: -0.8, lh: [-1.35, 0.55], rh: [1.35, 0.55] }]]); });
  }],
  ['me', () => L(17) - 0.30, function fortyOfMe(t, q) { // one of him, then forty
    const l = L(17);
    camera(1.0, 540, 890, () => {
      LOOK.set('dusk', t);
      for (let i = 0; i < 40; i++) { const k = snap(t - part(17)(0.3) - i * 0.012); if (k > 0.02) place(75 + (i % 8) * 133 + (Math.floor(i / 8) % 2) * 20, 210 + Math.floor(i / 8) * 165, 0.34 * k, () => actor('sal', t, [[0, { ...SAL, lid: 0.1, lh: [-1.5, 0.9], rh: [1.5, 0.9] }]])); }
      place(540, 1420, 0.82 + 0.04 * q, () => actor('sal', t, [[l - 0.3, { ...SAL, lid: 0.3 }], [l, { lid: 0.5, smile: 1.3, rh: [0.7, 0.45], rg: 'point', lh: [-1.4, 0.3] }]]));
    });
  }],
  ['slow', () => L(18) - 0.30, function coolsTooSlowly(t) { // the one fact, shown
    const l = L(18), m = part(18), hrs = Math.floor(clamp((t - l) / (over(18) - l + 0.4)) * 4);
    camera(1.0, 540, 890, () => { LOOK.set('green', t); cutPot(690, 700, 1.05, t, 1); G.save(); G.translate(230, 520); oval(0, 0, 150, 150); G.fillStyle = '#fffaf0'; G.fill(); line(LINE + 1); const a = -1.57 + (t - l) * 4; G.beginPath(); G.moveTo(0, 0); G.lineTo(100 * Math.cos(a), 100 * Math.sin(a)); line(18); G.beginPath(); G.moveTo(0, 0); G.lineTo(0, -66); line(22, '#e8325a'); G.restore(); say(hrs < 2 ? 'still hot' : 'hours later', 540, 250, 116, '#fff', 'Lilita', 20); place(260, 1350, 0.7, () => actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [m(0.2), { rh: [1.35, 0.8], rg: 'point', lx: 0.7, ly: 0.3 }]])); });
  }],
  ['shallow', () => L(19) - 0.24, function shallowTubs(t) {
    const l = L(19), m = part(19), a = snap(t - l), b = snap(t - l - 0.14), c = snap(t - l - 0.28), go = ease(t, m(0.6), m(0.95));
    camera(1.0, 540, 890, () => {
      if (go < 0.5) LOOK.set('green', t); else fridge(t);
      if (a > 0.02) tub(540, 560, 1.7 * a); if (b > 0.02) tub(540, 870, 1.7 * b); if (c > 0.02) tub(540, mix(1180, 1200, go), 1.7 * c);
      say('SHALLOW', 540, 340, 170 * a, '#fff', 'Lilita', 20);
      if (go >= 0.5) say('FRIDGE', 540, 1420, 130, '#3f8cff', 'Lilita', 20);
    });
  }],
  ['split', () => L(20) - 0.16, function splitMeUp(t) {
    const l = L(20);
    camera(1.08, 540, 850, () => { LOOK.set('plum', t); pot(t, [[l - 0.3, { ...POT, lid: 0.2 }], [l, { sq: 0.1, lid: 0, bh: 1, ba: 0.55, smile: -0.8, mw: 1.3, loud: 1.3, lh: [-0.9, 0.9], rh: [0.9, 0.9] }]], 1); });
  }],
  ['who', () => L(21) - 0.30, function whoAmI(t, q) { // the quiet one
    const l = L(21);
    camera(1.04 + 0.16 * q, 540, 860, () => { LOOK.set('hush', t); pot(t, [[l - 0.4, { ...POT, lid: 0.4, ly: 0.2, ba: 0.5, smile: -0.4 }], [l, { ly: -0.6, lid: 0.55, lh: [-0.8, 0.14], rh: [0.8, 0.14] }]], 0.5); });
  }],
  ['alone', () => L(22) - 0.34, function cantAlone(t) {
    const l = L(22);
    camera(1.0, 540, 890, () => { LOOK.set('hush', t); place(700, 1270, 0.86, () => pot(t, [[l - 0.4, { ...POT, lid: 0.45, lx: -0.7, ly: -0.4, ba: 0.4, smile: -0.2 }]], 0.5)); place(220, 1310, 0.74, () => actor('pip', t, [[l - 0.4, { ...PIP, lx: 0.3, ly: -0.6, lid: 0.35, ba: 0.5, smile: -0.3, lh: [-0.9, 0.08], rh: [0.9, 0.08] }], [l + 0.3, { lx: 0.7, ly: 0.3 }]])); calendar(250, 420, 0.6); });
  }],
  ['nobody', () => L(23) - 0.30, function nobodyDoes(t, q) {
    const l = L(23);
    camera(0.97 + 0.05 * q, 540, 900, () => { LOOK.set('night', t); place(740, 1270, 0.78, () => pot(t, [[l - 0.4, { ...POT, lid: 0.5, lx: -0.8, ly: -0.3 }], [l, { smile: 0.7, ba: 0.3, lid: 0.55 }]], 0.5)); place(225, 1300, 0.74, () => actor('pip', t, [[l - 0.4, { ...PIP, lx: 0.8, ly: 0.3, lid: 0.3, ba: 0.5, smile: -0.2 }], [over(23), { smile: 0.8, lid: 0.15, ba: 0.1 }]])); });
  }],
  ['tubs', () => L(24) - 0.16, function littleTubs(t, q, s) { // the big one, poured into three little ones
    const l = L(24), lv = (i) => ease(t, l + 0.25 + i * 0.5, l + 0.85 + i * 0.5), i = Math.min(2, Math.max(0, Math.floor((t - l - 0.25) / 0.5))), X = 200 + i * 340;
    camera(1.0, 540, 890, () => {
      LOOK.set('gold', t);
      place(160, 960, 0.5, () => actor('pip', t, [[s, { ...PIP, lx: 0.8, lid: 0 }], [l, { sq: 0.13, mw: 1.4, loud: 1.4, bh: 0.8, smile: 0.9, lh: [-1.3, 0.7], rh: [1.3, 0.85], rg: 'fist' }]], up));
      place(920, 960, 0.5, () => actor('bruno', t, [[s, { ...PIP, lx: -0.8, lid: 0 }], [l + 0.3, { sq: 0.1, mw: 1.3, loud: 1.3, bh: 0.9, lh: [-1.2, 0.95], rh: [1.2, 0.95] }]]));
      const tip = (X - 540) / 340; // which way he leans
      G.save(); G.translate(540, 640); G.rotate(tip < 0 ? -0.75 : tip > 0 ? 0.75 : -0.75); G.translate(-540, -640); place(540, 780, 0.56, () => actor('pot', t, [[s, { ...POT, lid: 0.3, smile: 0.9, lh: [-1.25, 0.5], rh: [1.25, 0.5] }]])); G.restore();
      if (t > l + 0.25 && lv(2) < 0.98) { const x0 = tip > 0 ? 640 : 440, y0 = 590; G.beginPath(); G.moveTo(x0, y0); G.quadraticCurveTo(X + (x0 - X) * 0.25, 640, X + 8 * Math.sin(t * 30), 1230); line(50); line(30, BROTH); drops(X, 1220, (t * 3) % 0.6, BROTH, 7, 500); }
      for (let j = 0; j < 3; j++) tub(200 + j * 340, 1300, 0.68, Math.max(0.01, lv(j)));
    });
  }],
  ['family', () => L(25) - 0.55, function noFamily(t, q, s) { // in the fridge
    const l = L(25), sh = 7 * Math.sin(t * 40);
    camera(1.0 + 0.08 * q, 540, 890, () => { fridge(t); place(540 + sh, 1060, 0.9, () => actor('sal', t, [[s, { ...SAL, lid: 0.1, smile: -0.6, lh: [-1.1, 0.4], rh: [1.1, 0.4] }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, ba: 0.6, bh: 0.8, smile: -1, lh: [-1.5, 0.8], rh: [1.5, 0.8] }]])); tub(540, 1100, 1.35, 1); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const x = 540 + d * (250 + i * 6), y = 620 + i * 110; G.beginPath(); G.moveTo(x, y); G.lineTo(x + d * 26, y + 22); G.lineTo(x, y + 44); G.lineTo(x + d * 26, y + 66); line(12, '#3c93cf'); } say('BRR', 250, 500, 130, '#3f8cff', 'Lilita', 20); tub(150, 330, 0.55); tub(930, 330, 0.55); });
  }],
  ['cool', () => L(26) - 0.24, function soCool(t) {
    const l = L(26), m = part(26);
    camera(1.0 + 0.06 * ease(t, l, over(26)), 540, 890, () => { LOOK.set('mint', t); place(540, 1100, 0.9, () => pot(t, [[l - 0.3, { ...POT, lid: 0.55, smile: 0.6 }], [m(0.45), { lid: 0.55, smile: 1.2, br: 0.7, rh: [1.35, 0.55], rg: 'open' }]], 0, { full: 0 })); for (let j = 0; j < 3; j++) tub(200 + j * 340, 1330, 0.66); });
  }],
  ['eggs', () => L(27) - 0.24, function eggsGoIn(t) { // the door of the fridge, with one cup going spare
    const l = L(27), m = part(27), k = snap(t - m(0.4));
    camera(1.12, 565, 830, () => { LOOK.set('night', t);
      box(520, 250, 540, 1010, 40, '#c9d4ea', LINE + 4); box(555, 285, 470, 940, 24, '#dff1ff', LINE - 2);
      for (const y of [560, 900]) box(555, y, 470, 34, 10, '#fff', LINE - 2);
      for (let i = 0; i < 4; i++) { const x = 615 + i * 116; if (i < 3) { oval(x, 500, 46, 62); G.fillStyle = '#fff3e2'; G.fill(); line(LINE - 2); } box(x - 52, 520, 104, 48, 16, '#b9a7e8', LINE - 2); }
      tub(790, 850, 0.7); tub(790, 1180, 0.7);
      if (k > 0.02) { box(880, 320, 170, 90, 20, '#fffaf0', LINE - 2); say('PIP', 965, 392, 90 * k, '#e8325a', 'Caveat'); G.beginPath(); G.ellipse(963, 500, 58, 72, 0, 0, 7); line(12, '#e23b50'); }
      place(145, 1220, 0.6, () => actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.55, lx: 0.7, ...HIP }], [m(0.35), { rh: [1.45, 0.8], rg: 'point' }]]));
      place(440, 1250, 0.55, () => actor('pip', t, [[l - 0.3, { ...PIP, lx: 0.8, ly: 0.5 }], [m(0.45), { smile: -0.4, lid: 0, bh: 0.8 }]])); });
  }],
  ['break', () => L(28) - 0.08, function onBreak(t) {
    const l = L(28);
    camera(1.22, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.14, mw: 1.35, loud: 1.35, bh: 0.7, ba: -0.3, smile: 0.3, lh: [-1.35, 0.75], rh: [1.35, 0.75] }]]); });
  }],
  ['backup', () => L(29) - 0.45, function boughtABackup(t, q, s) {
    const l = L(29), m = part(29);
    camera(1.14, 540, 830, () => { LOOK.set('pink', t); actor('bruno', t, [[s, { ...PIP, lid: 0, bh: 0.8 }], [l, { sq: 0.14, mw: 1.4, loud: 1.4, bh: 1, ba: 0.5, smile: -0.8, lh: [-0.9, 0.85], rh: [0.9, 0.85] }], [m(0.55), { lx: 0.9, lh: [-1.0, 0.3], rh: [1.4, 0.55], rg: 'point' }]]); });
  }],
  ['whatb', () => L(30) - 0.14, function aBackupWhat(t) {
    const l = L(30);
    camera(1.28, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, lx: -0.6, lid: 0.2 }], [l, { bh: 0.7, br: 0.7, lid: 0.15, smile: -0.2, rot: 0.06 }]]); });
  }],
  ['sub', () => L(31) - 0.30, function thereHeIs(t, q, s) { // he slides in, and nobody says anything else
    const e = over(31), u = ease(t, s, s + 0.55);
    camera(mix(1.0, 1.08, ease(t, e, e + 2.4)), 540, 870, () => { LOOK.set('dusk', t); poly([[470, -400], [1000, -400], [1200, 1250], [300, 1250]], '#5a63ad'); place(mix(1350, 735, u), 1290, 0.98, () => actor('sub', t, [[s, { ...SUB }], [e + 0.5, { smile: 1.2, rot: -0.04 }]])); place(230, 1300, 0.74, () => actor('pip', t, [[s, { ...PIP, lx: 0.9, lid: 0, bh: 0.7, smile: -0.4 }], [e + 0.6, { ly: 0.7, bh: 0.9 }], [e + 1.4, { ly: 0, lid: 0.45, bh: 0, ba: -0.45, smile: -0.5 }]], up)); });
  }],
];
roll(LIST);
