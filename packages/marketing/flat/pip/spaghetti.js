/**
 * The Spaghetti, in the bold cartoon. Pip's first dinner as the chef: the sauce won't stay on, and Garlic won't let go.
 * Needs props.js and xmas.js. Follows garlic.js. Words and silences are in scene3d/toon_spaghetti.lines.json, facts in facts/pip-x5-spaghetti.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, LIT, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, spring, L, over, part, box, say, place, pin, wrap, rays, confetti, drops, cook, inFist, ladle, sleepers, micro, crease, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = () => false; // dinner time, the same Saturday
LIT.push('onion', 'pan');

Object.assign(WALL, { pan: ['#ffb84d', '#ffa62b', '#e07a12'], alone: ['#1b1f4d', '#1b1f4d', '#11143a'] });
PLAIN.push('alone');
LOOK.over.milk = crease;

// ── Who is at dinner ──────────────────────────────────────────────────────
const clove = (v) => Math.max(v < 0.72 ? Math.sqrt(Math.max(0, 1 - ((v - 0.35) / 0.37) ** 2)) : 0, v > 0.58 ? mix(0.46, 0.13, ease(v, 0.58, 0.84)) : 0);
const dome = (v) => (v < 0.10 ? mix(0.90, 1, v / 0.10) : v < 0.34 ? 1 : Math.sqrt(Math.max(0, 1 - ((v - 0.34) / 0.66) ** 2.2)));
Object.assign(KIND, {
  garlic: { w: 285, h: 560, prof: clove, eye: 0.425, er: 76, gap: 78, mouth: 0.185 },
  pasta: { w: 300, h: 470, prof: (v) => dome(v) * (1 + 0.022 * Math.sin(v * 46)), eye: 0.62, er: 72, gap: 78, mouth: 0.37 },
  tomato: { w: 250, h: 400, prof: (v) => (v < 0.40 ? Math.sqrt(Math.max(0, 1 - ((v - 0.40) / 0.44) ** 2)) : Math.max(0.05, Math.sqrt(Math.max(0, 1 - ((v - 0.40) / 0.62) ** 2)) ** 1.25)), eye: 0.56, er: 68, gap: 72, mouth: 0.33, lash: 1 },
});
const BULB = ['#fbf1e4', '#d9bfe0', '#ffffff'], BREATH = ['#a8e05a', '#6fb236', '#e2ffae'];
Object.assign(SKIN, { garlic: BULB, pasta: ['#ffd978', '#e6ac3c', '#fff1bd'], tomato: ['#e8402f', '#b32620', '#ff8a70'] });
LOOK.inside.garlic = (b) => {
  for (const u of [-0.86, -0.46, 0.50, 0.88]) { const q = []; for (let i = 0; i <= 12; i++) { const v = 0.02 + i / 12 * 0.94; q.push(b.at(u * clove(v), v)); } trace(q, false); line(7, b.p.ghost ? '#6fb236' : '#b98ac6'); }
  if (!b.p.ghost) for (const s of [-1, 1]) { const [x, y] = b.at(s * 0.66, 0.24); oval(x, y, 40, 24); G.fillStyle = '#ffb3cf'; G.fill(); }
};
LOOK.inside.pasta = (b) => { // strands, going round and round
  for (let i = 0; i < 9; i++) { const v = 0.16 + i * 0.105, q = []; for (let j = 0; j <= 14; j++) { const u = -1.1 + j * 0.157; q.push(b.at(u, v - 0.05 * (1 - u * u) + 0.022 * Math.sin(j * 1.1 + i * 2.1))); } trace(q, false); line(8, '#c98a22'); }
  for (const [u0, v0, u1, v1] of [[-0.9, 0.5, -0.3, 0.95], [0.25, 0.97, 0.85, 0.5]]) { trace([b.at(u0, v0), b.at((u0 + u1) / 2 - 0.1, (v0 + v1) / 2 + 0.05), b.at(u1, v1)], false); line(8, '#c98a22'); }
  if (b.p.coat > 0.02) { const q = []; for (let i = 0; i <= 20; i++) { const u = -1.2 + i * 0.12; q.push(b.at(u, 0.86 - 0.10 * b.p.coat * (0.6 + Math.sin(i * 1.6)))); } q.push(b.at(1.3, 1.3), b.at(-1.3, 1.3)); trace(q); G.fillStyle = '#e8402f'; G.fill(); line(LINE - 3); }
  wrap(b, 0.035, 0.225, '#3f6fe0'); pin(b, 0, 0.13, () => say('SPAGHETTI', 0, 20, 84, '#fff'));
};
LOOK.over.pasta = (b, t) => { if (b.p.coat) return; for (const [u, a, l] of [[-0.22, -0.7, 70], [0.05, 0.1, 92], [0.26, 0.8, 66]]) pin(b, u, 0.985, () => { G.rotate(a + 0.08 * Math.sin(t * 4 + u * 9)); G.beginPath(); G.moveTo(0, 12); G.bezierCurveTo(-34, -l * 0.5, 40, -l, 6, -l * 1.15); line(26); line(11, '#ffd978'); }); };
LOOK.inside.tomato = (b) => { for (const [u, v] of [[-0.62, 0.30], [0.66, 0.44], [0.20, 0.80], [-0.30, 0.74]]) { const [x, y] = b.at(u, v); oval(x, y, 15, 11); G.fillStyle = '#ffb199'; G.fill(); } wrap(b, 0.055, 0.225, '#fffaf0'); pin(b, 0, 0.138, () => say('SAUCE', 0, 22, 70, '#c92f22')); };
LOOK.over.tomato = (b) => pin(b, 0.02, 0.965, () => { for (const a of [-0.75, 0.75]) { G.save(); G.rotate(a); G.beginPath(); G.moveTo(0, 6); G.quadraticCurveTo(-54, -48, 0, -112); G.quadraticCurveTo(54, -48, 0, 6); G.closePath(); G.fillStyle = '#2fae62'; G.fill(); line(LINE - 3); G.beginPath(); G.moveTo(0, -8); G.lineTo(0, -82); line(6, '#1f7a45'); G.restore(); } });

/** Him, as breath. */
function ghost(t, keys, opt = {}) { SKIN.garlic = BREATH; const b = actor('garlic', t, keys, { ghost: 1, floor: 9000, ...opt }); SKIN.garlic = BULB; return b; }
/** A spot in the picture, for somebody drawn with place(x, y, k). */
const spot = (x, y, k, px, py) => [(px - x) / k + 540, (py - y) / k + 1190];
/** Pip, one arm out, and Garlic hanging off it. `off` 0 to 2: how many of Garlic's hands have let go. `up` lifts the arm. */
function clung(t, pk, gk, { off = 0, up = 0, held = null, swing = 0 } = {}) {
  const X = 675, Y = 1270, K = 0.94, arm = 905 - 90 * up, a = clamp(off), c = clamp(off - 1), fall = Math.max(0, off - 1.6) / 0.4, gx = 262 + 40 * swing, gy = arm + 300 + 80 * fall * fall, k = 0.70;
  place(X, Y, K, () => actor('pip', t, pk, { held: held && ((_b, _l, r) => held(r)), grab: { l: spot(X, Y, K, 112, arm - 8) } }));
  place(gx, gy, k, () => actor('garlic', t, gk, { floor: spot(gx, gy, k, 0, 1290)[1], rot: -0.16 * swing + 0.03 * Math.sin(t * 2.4), armsBack: false, grab: { l: spot(gx, gy, k, mix(168, 30, a), mix(arm + 6, arm + 250, a)), r: spot(gx, gy, k, mix(358, 478, c), mix(arm + 14, arm + 270, c)) } }));
}
const HUG = { x: 540, y: 1190, lid: 0.35, smile: 0.9, lx: 0.7, ly: 0.4, lg: 'fist', rg: 'fist' };
const spoon = (r) => ladle(...r, 0.12, 0.85, 170);

// ── Things ────────────────────────────────────────────────────────────────
const card = (x, y, k, rows, a = -0.04) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); const h = rows.length * 130 + 80; box(-340 + 12, -h / 2 + 14, 680, h, 16, INK, 0); box(-340, -h / 2, 680, h, 16, '#fffaf0', LINE); rows.forEach(([w, c, z], i) => say(w, 0, -h / 2 + 135 + i * 130, z || 116, c || INK, 'Caveat')); G.restore(); };
const plate = (x, y, k = 1) => { G.save(); G.translate(x, y); G.scale(k, k); oval(0, 0, 440, 74); G.fillStyle = '#fff'; G.fill(); line(LINE + 3); oval(0, -8, 330, 46); line(8, '#c9d4ea'); G.restore(); };
const puddle = (x, y, r) => { G.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, w = 1 + 0.07 * Math.sin(a * 5); G.lineTo(x + r * w * Math.cos(a), y + r * 0.22 * w * Math.sin(a)); } G.closePath(); G.fillStyle = '#e8402f'; G.fill(); line(LINE - 2); };
const flowers = (x, y, a, k = 0.8) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); for (const [d, c] of [[-0.45, '#ffd84d'], [0, '#fff'], [0.45, '#5cc4ff']]) { G.save(); G.rotate(d); G.beginPath(); G.moveTo(0, 0); G.lineTo(0, -150); line(22); line(9, '#3fb56b'); for (let j = 0; j < 6; j++) { oval(38 * Math.cos(j * 1.047), -175 + 38 * Math.sin(j * 1.047), 27, 27); G.fillStyle = c; G.fill(); line(7); } oval(0, -175, 22, 22); G.fillStyle = '#ff8f2b'; G.fill(); line(7); G.restore(); } poly([[-80, -90], [80, -90], [16, 90], [-16, 90]], '#efc98f'); G.beginPath(); G.moveTo(-80, -90); G.lineTo(80, -90); G.lineTo(16, 90); G.lineTo(-16, 90); G.closePath(); line(LINE - 2); G.restore(); };
/** The big pot of cloudy water, with its name on. (x, y) is the middle of its rim. */
const pot = (x, y, k, a = 0, t = 0) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 290, 70); G.bezierCurveTo(s * 400, 50, s * 400, 170, s * 290, 150); line(46); line(22, '#7c89a8'); } G.beginPath(); G.moveTo(-300, 0); G.lineTo(300, 0); G.lineTo(286, 330); G.quadraticCurveTo(280, 372, 230, 372); G.lineTo(-230, 372); G.quadraticCurveTo(-280, 372, -286, 330); G.closePath(); G.fillStyle = '#a9b6d2'; G.fill(); line(LINE + 3); oval(0, 0, 300, 56); G.fillStyle = '#f4ecc8'; G.fill(); line(LINE + 2); for (let i = 0; i < 5; i++) { oval(-190 + 95 * i, 6 + 12 * Math.sin(t * 5 + i * 2), 17, 11); G.fillStyle = '#fffbe6'; G.fill(); line(5); } box(-240, 120, 480, 150, 20, '#fffaf0', LINE - 2); say('PASTA WATER', 0, 222, 80, INK, 'Caveat'); G.restore(); };
const skillet = (x, y, k, draw, back = 1) => { G.save(); G.translate(x, y); G.scale(k, k); if (back) { box(400, -30, 460, 64, 30, '#2b1c33', LINE); oval(0, 0, 450, 96); G.fillStyle = '#2f3550'; G.fill(); line(LINE + 3); } G.restore(); draw?.(); G.save(); G.translate(x, y); G.scale(k, k); G.beginPath(); G.moveTo(-450, 0); G.bezierCurveTo(-420, 128, 420, 128, 450, 0); G.bezierCurveTo(440, 150, 380, 220, 300, 226); G.lineTo(-300, 226); G.bezierCurveTo(-380, 220, -440, 150, -450, 0); G.closePath(); G.fillStyle = '#4a5374'; G.fill(); line(LINE + 3); G.restore(); };
const steam = (x, y, t, n = 5) => { for (let i = 0; i < n; i++) { const u = (t * 0.5 + i / n) % 1; G.save(); G.globalAlpha = 0.75 * (1 - u); oval(x + (i - n / 2) * 120 + 26 * Math.sin(t * 2 + i), y - 260 * u, 30 + 34 * u, 28 + 30 * u); G.fillStyle = '#fff'; G.fill(); G.restore(); } };
const heart = (x, y, r, c = '#ff3d6e') => { G.beginPath(); G.moveTo(x, y + r); G.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.45); G.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); G.closePath(); G.fillStyle = c; G.fill(); line(9); };
const strand = (pts, w = 30) => { trace(pts, false); line(w + 20); trace(pts, false); line(w, '#ffd978'); };
const sink = () => { box(-300, 1240, 1700, 900, 0, '#dfe6f2', LINE + 4); G.beginPath(); G.roundRect(60, 1262, 700, 240, 60); G.fillStyle = '#8fa0bf'; G.fill(); line(LINE); };
/** Sauce sitting on Pasta's head with both arms round him. */
function together(t, x, y, k, ts, ps, { coat = 1 } = {}) {
  place(x, y, k, () => actor('pasta', t, ps, { coat, floor: 5000 }));
  place(x, y - 400 * k, k * 0.86, () => actor('tomato', t, ts, { floor: 5000, grab: { l: [225, 1300], r: [855, 1300] } }));
}
const NOODLE = { x: 540, y: 1190, lid: 0.45, smile: 0.4 }, SAUCY = { x: 540, y: 1190, lid: 0.3, smile: -0.3, ba: 0.3 };

const LIST = [
  ['himorme', 0, function himOrMe(t) { // the ex, the cousin, and dinner to make
    camera(mix(0.93, 1.0, ease(t, 0, over(0))), 540, 880, () => { LOOK.set('pip', t);
      place(190, 1270, 0.60, () => actor('onion', t, [[0, { x: 540, y: 1190, lid: 0.3, lx: 0.6, ba: -0.2, smile: -0.4, lh: [-1.1, 0.12], rh: [0.80, 0.22], rg: 'fist' }], [part(0)(0.25), { rot: 0.06, lh: [-1.2, 0.5], bh: 0.4 }]], { held: (_b, _l, r) => flowers(r[0], r[1] - 10, 0.35, 1.0) }));
      place(610, 1290, 0.86, () => actor('pip', t, [[0, { ...PIP, lx: -0.7, lid: 0.35, smile: -0.3, lh: [-1.15, 0.36], lg: 'fist' }], [part(0)(0.6), { lx: 0, ly: -0.8 }]], { held: (_b, l) => ladle(...l, -0.12, 0.85, 170), grab: { r: spot(610, 1290, 0.86, 1010, 965) } }));
      place(895, 1200, 0.54, () => actor('garlic', t, [[0, { ...HUG, lx: -0.9 }]], { floor: spot(895, 1200, 0.54, 0, 1300)[1], rot: 0.04 * Math.sin(t * 2.4), grab: { l: spot(895, 1200, 0.54, 820, 978), r: spot(895, 1200, 0.54, 968, 972) } })); });
  }],
  ['working', () => L(1) - 0.05, function working(t) {
    const l = L(1), m = part(1);
    camera(1.0, 540, 880, () => { LOOK.set('red', t, 'bare'); rays(600, 800, t, '#f0505f', '#cc2c42'); clung(t, [[l - 0.2, { ...PIP, rh: [1.15, 0.32], rg: 'fist' }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, ba: -0.4, bh: 0.5, rh: [1.2, 0.72] }], [m(0.6), { rot: 0.05 }]], [[l - 0.2, { ...HUG }]], { held: spoon }); });
  }],
  ['notice', () => L(2) - 0.24, function notice(t, q) {
    const l = L(2);
    camera(1.10 + 0.06 * q, 470, 890, () => { LOOK.set('pink', t); clung(t, [[l - 0.3, { ...PIP, lx: -0.7, ly: 0.5, lid: 0.4, smile: -0.3, rh: [1.15, 0.32], rg: 'fist' }]], [[l - 0.3, { ...HUG }], [l, { lid: 0.5, rot: 0.06, smile: 1.1 }], [over(2), { lid: 0.98 }]], { held: spoon }); });
  }],
  ['myarm', () => L(3) - 0.05, function myArm(t) { // he shakes it. Nothing comes off
    const l = L(3), sh = Math.sin((t - l) * 26) * (t > l + 0.1 && t < over(3) + 0.1 ? 1 : 0);
    camera(1.0, 540, 880, () => { LOOK.set('chop', t); clung(t, [[l - 0.2, { ...PIP, lx: -0.7, rh: [1.15, 0.32], rg: 'fist' }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.8, smile: -0.5 }]], [[l - 0.2, { ...HUG, lid: 0.6 }]], { held: spoon, up: 0.4 + 0.5 * sh, swing: Math.sin((t - l) * 26 - 1) * Math.abs(sh) }); });
  }],
  ['little', () => L(4) - 0.24, function littleClingy(t) {
    const l = L(4), m = part(4);
    camera(1.20, 540, 850, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.3, { ...PIP, ...HIP, lid: 0.4, lx: -0.6 }], [l, { lid: 0.5 }], [m(0.5), { rh: [1.3, 0.55], rg: 'point', br: 0.8, smile: 0.7 }]]); });
  }],
  ['loyal', () => L(5) - 0.24, function loyal(t, q) {
    const l = L(5);
    camera(1.36 + 0.10 * q, 360, 1000, () => { LOOK.set('pink', t); clung(t, [[l - 0.3, { ...PIP, lx: -0.7, lid: 0.5, rh: [1.15, 0.32], rg: 'fist' }]], [[l - 0.3, { ...HUG, lx: 0, ly: 0, lid: 0.35 }], [part(5)(0.45), { lid: 0.12, bh: 0.5, smile: 1.2, lx: 0.3 }]], { held: spoon }); });
  }],
  ['first', () => L(6) - 0.30, function firstDinner(t) {
    const l = L(6), m = part(6);
    camera(1.0, 540, 890, () => { LOOK.set('gold', t); clung(t, [[l - 0.4, { ...PIP, smile: 0.8, rh: [1.15, 0.32], rg: 'fist' }], [l, { bh: 0.5, smile: 1, rh: [1.2, 0.66] }], [m(0.62), { sq: 0.08, ba: -0.5, lid: 0.1, smile: -0.2, rh: [1.2, 0.5], mw: 1.2 }]], [[l - 0.4, { ...HUG, lx: 0.4, ly: 0.8 }]], { held: spoon }); });
    if (t > l) { const k = snap(t - l - 0.02); card(540, 340, 0.84 * k, [['Dinner tonight', '#e8325a'], ['chef: Pip!', INK, 134]]); }
  }],
  ['falling', () => L(7) - 0.06, function fallingOff(t, q, s) {
    const l = L(7), go = ease(t, l + 0.35, over(7) + 0.40);
    camera(1.0, 540, 880, () => { LOOK.set('sack', t); place(205, 1290, 0.80, () => actor('bruno', t, [[s, { ...PIP, lx: 0.8, lid: 0 }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 1, ba: 0.4, lh: [-0.95, 0.88], rh: [1.25, 0.6], rg: 'point' }]]));
      plate(690, 1240, 0.92); place(610, 1240, 0.74, () => actor('pasta', t, [[s, { ...NOODLE, lx: 0.4, ly: 0.8 }]], { floor: 5000 }));
      G.save(); G.translate(mix(615, 905, go), mix(900, 1225, go * go)); G.rotate(0.30 * Math.sin(go * 3.14) + 0.10 * go); G.translate(-540, -1190); G.translate(540, 1190); G.scale(0.60, 0.60); G.translate(-540, -1190); actor('tomato', t, [[s, { ...SAUCY, lid: 0, lx: -0.4 }], [l + 0.2, { bh: 0.9, lh: [-1.2, 0.9], rh: [1.2, 0.9], smile: -0.8 }]], { floor: 5000 }); G.restore(); });
  }],
  ['stay', () => L(8) - 0.42, function neverLetsMeStay(t, q, s) { // in a puddle, beside him
    const l = L(8), m = part(8);
    camera(1.02 + 0.06 * q, 560, 930, () => { LOOK.set('alone', t); plate(560, 1240, 1.12); place(330, 1240, 0.80, () => actor('pasta', t, [[s, { ...NOODLE, lx: -0.8, ly: -0.4 }]], { floor: 5000 })); puddle(795, 1262, 215); place(790, 1255, 0.82, () => actor('tomato', t, [[s, { ...SAUCY, lx: -0.6, lid: 0.35, lh: [-0.5, 0.15], rh: [0.5, 0.15] }], [l, { lx: 0, ly: -0.4, ba: 0.55, smile: -0.7 }], [m(0.6), { lx: -0.8, lid: 0.2 }]], { floor: 5000, tear: 0.02 })); });
  }],
  ['serious', () => L(9) - 0.24, function nothingSerious(t) {
    const l = L(9), m = part(9);
    camera(1.22, 540, 930, () => { LOOK.set('onion', t); actor('pasta', t, [[l - 0.3, { ...NOODLE, lx: 0.7 }], [l, { lx: 0, rh: [1.25, 0.62], rg: 'open', br: 0.8 }], [m(0.6), { rot: -0.06, lid: 0.6, lh: [-1.2, 0.5], smile: 0.7 }]]); });
  }],
  ['supposed', () => L(10) - 0.06, function supposedTo(t) {
    const l = L(10), m = part(10);
    camera(1.0, 540, 890, () => { LOOK.set('chop', t); plate(540, 1330, 1.10); place(200, 1330, 0.62, () => actor('pasta', t, [[l - 0.2, { ...NOODLE, lx: -0.6 }], [m(0.5), { lx: 0.8 }]], { floor: 5000 })); place(885, 1330, 0.62, () => actor('tomato', t, [[l - 0.2, { ...SAUCY, lx: 0.6 }], [m(0.5), { lx: -0.8 }]], { floor: 5000 })); place(545, 1270, 0.90, () => actor('pip', t, [[l - 0.2, { ...PIP, seated: 1 }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.7, ba: -0.3, lx: -0.8, lh: [-1.35, 0.5], lg: 'point' }], [m(0.26), { lx: 0.8, rh: [1.35, 0.5], rg: 'point' }], [m(0.55), { lx: 0, lh: [-1.1, 0.95], rh: [1.1, 0.95], lg: 'open', rg: 'open' }], [m(0.82), { lh: [-0.18, 0.18], rh: [0.18, 0.18], lg: 'fist', rg: 'fist' }]])); });
  }],
  ['sticks', () => L(11) - 0.30, function nothingSticks(t, q, s) { // one more try
    const l = L(11), go = ease(t, l + 0.5, over(11) + 0.15);
    camera(1.06, 540, 930, () => { LOOK.set('onion', t); plate(540, 1250, 1.10); place(470, 1250, 0.86, () => actor('pasta', t, [[s, { ...NOODLE }], [l, { rh: [1.2, 0.5], lid: 0.55 }], [over(11), { lx: 0.8, ly: 0.2 }]], { floor: 5000 })); G.save(); G.translate(mix(475, 850, go), mix(860, 1240, go * go)); G.rotate(0.35 * Math.sin(go * 3.14)); G.scale(0.62, 0.62); G.translate(-540, -1190); actor('tomato', t, [[s, { ...SAUCY, lid: 0.5, smile: 0.5, ba: 0 }], [l + 0.5, { lid: 0.2, smile: -0.8, ba: 0.5 }]], { floor: 5000 }); G.restore(); });
  }],
  ['bath', () => L(12) - 0.62, function gaveHimABath(t, q, s) { // so proud
    const l = L(12), m = part(12);
    camera(1.0, 540, 890, () => { LOOK.set('ice', t); 
      box(730, 330, 60, 330, 26, '#b7c5de', LINE); G.beginPath(); G.moveTo(760, 350); G.quadraticCurveTo(760, 250, 850, 250); G.lineTo(1200, 250); line(86); line(60, '#b7c5de'); box(738, 660, 44, 330, 20, '#8fd8ff', LINE - 3);
      place(770, 1260, 0.72, () => actor('pasta', t, [[s, { ...NOODLE, lid: 0.99, smile: 1 }], [m(0.6), { lid: 0.5, lx: -0.6 }]], { floor: 5000 }));
      for (let i = 0; i < 8; i++) { const u = (t * 1.4 + i / 8) % 1; oval(770 + (i % 2 ? 1 : -1) * (60 + 190 * u), 960 - 60 * Math.sin(u * 3.1) + 160 * u * u, 15, 17); G.fillStyle = '#d6f6ff'; G.fill(); line(7); }
      G.beginPath(); G.moveTo(500, 1130); G.lineTo(1040, 1130); G.quadraticCurveTo(1010, 1330, 880, 1350); G.lineTo(660, 1350); G.quadraticCurveTo(530, 1330, 500, 1130); G.closePath(); G.fillStyle = '#dfe6f2'; G.fill(); line(LINE + 2); for (let i = 0; i < 14; i++) { oval(590 + (i % 7) * 60, 1200 + 62 * Math.floor(i / 7), 11, 11); G.fillStyle = INK; G.fill(); }
      place(255, 1290, 0.86, () => actor('bruno', t, [[s, { ...PIP, lx: 0.6, smile: 1 }], [l, { sq: 0.08, mw: 1.25, loud: 1.2, bh: 0.7, smile: 1.1, rh: [1.2, 0.55], rg: 'open' }], [m(0.55), { smile: -0.5, bh: 0.9, lid: 0, lh: [-1.2, 0.7], rh: [1.2, 0.7] }]])); });
  }],
  ['goodpart', () => L(13) - 0.24, function theGoodPart(t) {
    const l = L(13), m = part(13);
    camera(1.14, 540, 830, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.5, ...HIP }], [l, { lid: 0.98 }], [m(0.3), { lid: 0.45, rh: [1.38, 0.45], rg: 'open', rot: -0.03 }]]); });
  }],
  ['whatsgood', () => L(14) - 0.08, function whatsGood(t) { // he has one on his arm
    const l = L(14);
    camera(1.0, 540, 880, () => { LOOK.set('pip', t); clung(t, [[l - 0.2, { ...PIP, rh: [1.15, 0.32], rg: 'fist' }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.8, ba: 0.3, rh: [1.2, 0.7] }], [over(14), { lx: -0.8, lid: 0.4 }]], [[l - 0.2, { ...HUG }], [over(14) - 0.1, { bh: 0.8, lid: 0, smile: 1.2 }]], { held: spoon }); });
  }],
  ['starch', () => L(15) - 0.24, function theFact(t, q, s) { // the one fact
    const l = L(15), m = part(15), two = m(0.55), a = ease(t, m(0.16), m(0.50)), k = snap(t - s), n = snap(t - two);
    camera(1.0, 540, 890, () => { LOOK.set('green', t); place(540, 1350, 0.72, () => actor('milk', t, [[s, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [m(0.14), { lh: [-1.3, 0.6], lg: 'open', lx: -0.5, ly: -0.5 }], [two, { rh: [1.3, 0.62], rg: 'open', lx: 0.6, lh: [-1.18, 0.12], lg: 'hip' }]])); });
    G.save(); G.translate(540, 480); G.scale(k, k); box(-455, -270, 910, 540, 34, '#fffaf0', LINE + 1); G.beginPath(); G.roundRect(-448, -263, 896, 526, 28); G.clip();
    if (t < two) { // out of the noodles, into the water
      G.fillStyle = '#d5ecfa'; G.fillRect(-455, -110, 910, 400); G.save(); G.globalAlpha = a; G.fillStyle = '#f7efca'; G.fillRect(-455, -110, 910, 400); G.restore(); G.beginPath(); for (let x = -460; x <= 460; x += 30) G.lineTo(x, -110 + 9 * Math.sin(x / 50 + t * 5)); line(11);
      for (const y of [20, 130]) strand([[-470, y], [-230, y - 26], [0, y + 18], [230, y - 20], [470, y + 8]], 40);
      for (let i = 0; i < 16; i++) { const x = -400 + i * 54, y0 = i % 2 ? 20 : 130, u = clamp(a * 1.5 - 0.5 * rnd(i)); oval(x + 22 * Math.sin(t * 2 + i) * u, y0 + (i % 2 ? -86 : 84) * u, 17, 17); G.fillStyle = '#fff'; G.fill(); line(7); }
      say('starch', 0, -165, 104 * snap(t - m(0.10)), '#e8325a', 'Caveat');
    } else { // and it holds the sauce on
      say('sauce holds on!', 0, -150, 104 * n, '#e8325a', 'Caveat'); strand([[-470, 90], [-230, 64], [0, 108], [230, 70], [470, 98]], 58);
      for (let i = 0; i < 9; i++) { const x = -390 + i * 98, y = 40 + 14 * Math.sin(i * 1.9); G.save(); G.translate(x, y); G.scale(n, n); G.beginPath(); G.moveTo(-56, 16); G.quadraticCurveTo(-50, -52, 0, -52); G.quadraticCurveTo(50, -52, 56, 16); G.quadraticCurveTo(40, 100 + 24 * (i % 2), 14, 54); G.quadraticCurveTo(-20, 28, -30, 66); G.quadraticCurveTo(-56, 72, -56, 16); G.closePath(); G.fillStyle = '#e8402f'; G.fill(); line(LINE - 3); G.restore(); oval(x + 46, y + 26, 14, 14); G.fillStyle = '#fff'; G.fill(); line(6); }
    }
    G.restore();
  }],
  ['dirty', () => L(16) - 0.42, function theDirtyWater(t, q, s) { // over the sink
    const l = L(16), a = -0.04 - 0.12 * ease(t, l, over(16) + 0.2);
    camera(1.0, 540, 890, () => { LOOK.set('sack', t); place(590, 1135, 0.92, () => actor('bruno', t, [[s, { ...PIP, lx: -0.3, ly: -0.6, lid: 0.1, seated: 1, lg: 'fist', rg: 'fist' }], [l, { lx: -0.9, ly: 0.2, bh: 0.6, smile: 0.2 }], [over(16), { lid: 0 }]], { grab: { l: spot(590, 1135, 0.92, 298, 1040 - 270 * a), r: spot(590, 1135, 0.92, 882, 1040 + 270 * a) }, held: () => { G.save(); G.translate(540, 1190); G.scale(1 / 0.92, 1 / 0.92); G.translate(-590, -1135); pot(590, 955, 0.80, a, t); G.restore(); } })); sink(); });
  }],
  ['dont', () => L(17) - 0.05, function doNotPour(t) {
    const l = L(17);
    camera(1.0, 540, 880, () => { LOOK.set('chop', t); clung(t, [[l - 0.2, { ...PIP, rh: [1.15, 0.5], rg: 'open' }], [l, { sq: 0.16, mw: 1.45, loud: 1.45, bh: 0.9, ba: -0.3, lx: 0.4, smile: -0.6, rh: [1.3, 0.85] }]], [[l - 0.2, { ...HUG, lid: 0, bh: 0.9, smile: -0.4 }]], { up: 0.6 }); });
  }],
  ['splash', () => L(18) - 0.40, function oneSplash(t, q, s) { // the water goes back in
    const l = L(18), m = part(18), tip = ease(t, over(18) - 0.05, over(18) + 0.22) * (1 - ease(t, over(18) + 0.85, over(18) + 1.05)), cx = 640, cy = 760;
    camera(1.0, 540, 890, () => { LOOK.set('pan', t); place(270, 1190, 0.80, () => actor('pip', t, [[s, { ...PIP, seated: 1, lx: 0.8, ly: 0.2, smile: 0.4 }], [l, { bh: 0.4 }], [over(18) + 0.3, { smile: 1, ly: 0.6 }]], { grab: { r: spot(270, 1190, 0.80, cx - 148, cy + 6) } }));
      if (tip > 0.6) box(716, 800, 46, 330, 22, '#f4ecc8', LINE - 3);
      G.save(); G.translate(cx, cy); G.rotate(1.0 * tip); G.beginPath(); G.moveTo(-110, -100); G.lineTo(110, -100); G.lineTo(92, 90); G.quadraticCurveTo(0, 112, -92, 90); G.closePath(); G.fillStyle = '#f4ecc8'; G.fill(); line(LINE); oval(0, -100, 110, 26); G.fillStyle = '#fffbe6'; G.fill(); line(LINE - 2); G.beginPath(); G.moveTo(-104, -60); G.bezierCurveTo(-190, -70, -180, 60, -96, 40); line(40); line(18, '#dfe6f2'); say('pasta water', 2, 14, 46, INK, 'Caveat'); G.restore();
      skillet(660, 1200, 0.86, () => { place(560, 1240, 0.60, () => actor('pasta', t, [[s, { ...NOODLE, lx: 0.4, ly: -0.6 }], [over(18) + 0.25, { lid: 0, bh: 0.7 }]], { floor: 5000 })); place(820, 1240, 0.60, () => actor('tomato', t, [[s, { ...SAUCY, lx: -0.5, ly: -0.5 }], [over(18) + 0.25, { lid: 0, bh: 0.7 }]], { floor: 5000 })); }); steam(660, 1000, t, 4); });
  }],
  ['toss', () => over(18) + 1.12, function toss(t, q, s) { // up they go, and round
    const u = clamp((t - s - 0.05) / 0.62), h = Math.sin(u * 3.1416);
    camera(1.0, 540, 890, () => { LOOK.set('pan', t, 'bare'); rays(540, 800, t, '#ffd76b', '#ffb01f'); const dip = 40 * Math.sin(clamp((t - s) / 0.25) * 3.14);
      skillet(540, 1210 + dip, 1.0, () => { G.save(); G.translate(540, 1010 - 420 * h); G.rotate(6.283 * u); G.translate(-540, -1010); together(t, 540, 1230, 0.66, [[s, { ...SAUCY, lid: 0, bh: 0.8 }]], [[s, { ...NOODLE, lid: 0, bh: 0.8 }]], { coat: Math.max(0.03, u) }); G.restore(); }); drops(540, 1100, (t - s) * 1.1, '#e8402f', 12, 900); });
  }],
  ['holding', () => L(19) - 0.24, function holdingOn(t) {
    const l = L(19);
    camera(1.0, 540, 850, () => { LOOK.set('pink', t, 'bare'); rays(540, 780, t, '#ff9cc4', '#ff79a8'); skillet(540, 1290, 1.0, () => together(t, 540, 1330, 0.86, [[l - 0.3, { ...SAUCY, lid: 0.1, smile: 0.4 }], [l, { sq: 0.08, mw: 1.3, loud: 1.2, bh: 0.9, smile: 1.2, ba: 0.3 }]], [[l - 0.3, { ...NOODLE, ly: 0.8 }], [l + 0.4, { lid: 0.1, bh: 0.5 }]])); for (let i = 0; i < 5; i++) { const u = (t * 0.5 + i / 5) % 1; heart(150 + 195 * i + 16 * Math.sin(t * 3 + i), 860 - 480 * u, 32 * Math.sin(u * 3.1)); } });
  }],
  ['newforme', () => L(20) - 0.28, function newForMe(t, q) { // the talk
    const m = L(21), n = L(22), l = L(20);
    camera(1.02 + 0.16 * q, 540, 880, () => { LOOK.set('love', t); skillet(540, 1290, 1.0, () => together(t, 540, 1330, 0.86, [[l - 0.3, { ...SAUCY, lid: 0.99, smile: 1, ba: 0 }], [m, { lid: 0.2, ly: 0.7 }], [n, { ly: -0.2, lid: 0.45, smile: 0.7 }], [over(22) + 0.05, { lid: 0.98 }]], [[l - 0.3, { ...NOODLE, lid: 0.2, ly: 0.4 }], [part(20)(0.6), { ly: 0, smile: 0.7 }], [m, { ly: 0.9, bh: 0.5, lid: 0.1 }], [n + 0.3, { ly: 0, lid: 0.5, smile: 0.4 }]])); });
  }],
  ['missing', () => L(23) - 0.52, function missing(t, q, s) {
    const l = L(23), m = part(23);
    camera(1.0, 540, 880, () => { LOOK.set('pip', t); clung(t, [[s, { ...PIP, lid: 0.98, smile: 0.4, rh: [0.95, 0.12], rg: 'fist' }], [l, { lid: 0.5, lx: 0.4, ly: -0.7 }], [m(0.45), { lid: 0.2, ba: -0.2, smile: -0.3, rh: [1.15, 0.34] }]], [[s, { ...HUG, lid: 0.3 }]], { held: (r) => ladle(r[0], r[1], mix(-1.10, 0.12, ease(t, m(0.40), m(0.55))), 0.80, 200, '#e8402f') }); });
  }],
  ['knowfeeling', () => L(24) - 0.26, function knowThatFeeling(t, q) {
    const l = L(24);
    camera(1.32 + 0.12 * q, 360, 1000, () => { LOOK.set('alone', t); clung(t, [[l - 0.3, { ...PIP, lx: 0.5, ly: -0.5, lid: 0.3, rh: [1.15, 0.32], rg: 'fist' }]], [[l - 0.3, { ...HUG, lx: -0.2, ly: -0.6, lid: 0.4, ba: 0.45, smile: -0.4 }], [part(24)(0.6), { lid: 0.55, ba: 0.6, smile: -0.7 }]], { held: spoon }); });
  }],
  ['needsgarlic', () => L(25) - 0.36, function itNeedsGarlic(t) { // the look
    const l = L(25), m = part(25);
    camera(1.04, 520, 890, () => { LOOK.set('gold', t); clung(t, [[l - 0.4, { ...PIP, lx: 0.6, lid: 0.2, rh: [1.15, 0.32], rg: 'fist' }], [l, { lx: 0, lid: 0, bh: 0.7 }], [m(0.42), { lx: -0.8, ly: 0.5, sq: 0.10, mw: 1.3, smile: 1, rh: [1.2, 0.7] }]], [[l - 0.4, { ...HUG, lid: 0.5, smile: -0.4, ly: -0.5 }], [m(0.75), { lid: 0, bh: 1, ly: 0.7, sq: 0.10, smile: 0 }]], { held: spoon }); });
  }],
  ['letgo', () => L(26) - 0.28, function haveToLetGo(t, q) {
    const l = L(26), m = part(26);
    camera(1.32 + 0.08 * q, 360, 1000, () => { LOOK.set('pink', t); clung(t, [[l - 0.3, { ...PIP, lx: -0.8, ly: 0.4, lid: 0.1, rh: [1.15, 0.32], rg: 'fist' }]], [[l - 0.3, { ...HUG, lid: 0.05, bh: 0.7, ba: 0.4, smile: -0.2 }], [m(0.55), { lx: 0.4, ly: -0.4, ba: 0.6, smile: -0.6 }]], { held: spoon }); });
  }],
  ['cando', () => L(27) - 0.24, function youCanDoIt(t, q, s) { // one hand. Then the other
    const l = L(27), e = over(27), a = ease(t, e + 0.35, e + 0.60), c = ease(t, e + 1.0, e + 1.22);
    camera(1.0 + 0.16 * ease(t, l, e + 0.8), 500, 900, () => { LOOK.set('pip', t); clung(t, [[s, { ...PIP, lx: -0.8, ly: 0.4, lid: 0.25, ba: 0.25, smile: 0.4, rh: [1.15, 0.32], rg: 'fist' }], [e + 1.15, { smile: 1, bh: 0.6 }]], [[s, { ...HUG, lid: 0.15, ba: 0.5, smile: -0.4 }], [e + 0.35, { lid: 0.98, ba: 0.3 }], [e + 1.0, { lid: 0, bh: 0.7, ly: -0.2, lx: 0, smile: 0.9, ba: 0 }]], { off: a + c, held: spoon }); });
  }],
  ['dive', () => over(27) + 1.48, function heGoesIn(t, q, s) { // into the pan, on his own
    const u = clamp((t - s - 0.05) / 0.42), y = mix(340, 1230, u * u), hit = s + 0.47;
    camera(1.0, 540, 890, () => { LOOK.set('pan', t, 'bare'); rays(540, 900, t, '#ffd76b', '#ffb01f'); skillet(540, 1250, 1.0, () => { place(225, 1290, 0.62, () => together(t, 540, 1190, 0.90, [[s, { ...SAUCY, lid: 0.2, lx: 0.7, smile: 0.6, ba: 0 }]], [[s, { ...NOODLE, lx: 0.8, ly: -0.6 }], [hit, { lid: 0, bh: 0.8 }]])); place(690, Math.min(y, 1290) + (t > hit ? 60 : 0), 0.86, () => actor('garlic', t, [[s, { x: 540, y: 1190, lid: 0, bh: 0.8, smile: 0.8, lh: [-1.2, 0.9], rh: [1.2, 0.9] }], [hit, { sq: -0.16, lid: 0.6 }], [hit + 0.22, { sq: 0.05, lid: 0.35, smile: 1.4, lh: [-1.25, 0.55], rh: [1.25, 0.55] }]], { floor: 5000 })); }); drops(690, 1180, t - hit, '#e8402f', 18, 900); steam(400, 1060, t, 4); });
  }],
  ['seconds', () => L(28) - 0.20, function seconds(t) {
    const l = L(28), up = ease(t, l + 0.1, l + 0.6), y = mix(1080, 800, up);
    camera(1.0, 540, 880, () => { LOOK.set('sack', t); place(235, 1300, 0.84, () => actor('bruno', t, [[l - 0.3, { ...PIP, lx: 0.8, lid: 0 }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 1, smile: 0.9, lh: [-0.9, 0.85], rh: [0.9, 0.85] }]])); plate(720, 1290, 0.74); G.beginPath(); G.moveTo(480, 1275); G.quadraticCurveTo(520, 1110, 720, 1090); G.quadraticCurveTo(920, 1110, 960, 1275); G.closePath(); G.fillStyle = '#ffd978'; G.fill(); line(LINE); for (let i = 0; i < 6; i++) { G.beginPath(); G.moveTo(520 + i * 18, 1262 - i * 24); G.quadraticCurveTo(720, 1180 - i * 26 + 40, 920 - i * 18, 1262 - i * 24); line(8, '#c98a22'); } G.beginPath(); G.moveTo(560, 1160); G.quadraticCurveTo(620, 1070, 720, 1070); G.quadraticCurveTo(830, 1070, 880, 1160); G.quadraticCurveTo(850, 1230, 810, 1170); G.quadraticCurveTo(760, 1150, 730, 1200); G.quadraticCurveTo(690, 1220, 660, 1170); G.quadraticCurveTo(600, 1220, 560, 1160); G.closePath(); G.fillStyle = '#e8402f'; G.fill(); line(LINE - 2);
      cook(1010, y, 2.95, 0.66, 'fist', { flip: -1, hold: inFist(1010, y, 2.95, 0.66, -1, () => { G.save(); G.translate(945, y + 12); G.rotate(-1.15); box(-12, -250, 24, 330, 12, '#b7c5de', LINE - 2); box(-46, -262, 92, 26, 12, '#b7c5de', LINE - 4); for (const d of [-34, 0, 34]) box(d - 8, -350, 16, 110, 8, '#b7c5de', LINE - 4); oval(0, -300, 66, 54); G.fillStyle = '#ffd978'; G.fill(); line(LINE - 2); for (const d of [-22, 4, 28]) { G.beginPath(); G.ellipse(0, -300 + d, 58, 14, 0.1, 0.2, 3.0); line(7, '#c98a22'); } oval(-6, -330, 40, 22); G.fillStyle = '#e8402f'; G.fill(); line(LINE - 5); G.restore(); }) }); });
  }],
  ['made', () => L(29) - 0.12, function iMadeDinner(t) {
    const l = L(29), m = part(29);
    camera(1.0, 540, 880, () => { LOOK.set('gold', t, 'bare'); rays(540, 800, t, '#ffd76b', '#ffb01f'); confetti(t, l, 26); place(540, 1310, 0.90, () => actor('pip', t, [[l - 0.3, { ...PIP, rh: [1.12, 0.35], rg: 'fist' }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.9, smile: 1.2, lh: [-1.35, 0.8], rh: [1.2, 0.75] }], [m(0.5), { sq: 0.16, rot: 0.05 }]], { held: (_b, _l, r) => spoon(r) })); });
    card(540, 390, 0.94, [['More, please!', '#e8325a', 140]]);
  }],
  ['allofthem', () => L(30) - 0.62, function allOfThem(t, q, s) { // the whole couch
    const l = L(30), up = ease(t, s + 0.1, l + 0.3);
    camera(1.0, 540, 880, () => { LOOK.set('night', t); sleepers(540, 1140, 0.86, t); for (const [i, x] of [256, 540, 824].entries()) { const y = mix(960, 640, up) + 16 * Math.sin(t * 3 + i * 2); G.beginPath(); G.moveTo(x - 6, 962); G.bezierCurveTo(x - 150, 960, x - 120, 760, x - 26, y - 14); G.lineTo(x + 34, y - 14); G.bezierCurveTo(x - 50, 780, x - 96, 916, x + 4, 934); G.closePath(); G.fillStyle = BREATH[0]; G.fill(); line(LINE - 2); place(x, y, 0.42 * up + 0.02, () => ghost(t, [[s, { x: 540, y: 1190, lid: 0.35, smile: 1.1, lh: [-1.1, 0.5], rh: [1.1, 0.5] }], [l, { rot: 0.08 * (i - 1), lid: 0.45 }], [over(30), { lidB: 0.7 }]])); } });
  }],
  ['single', () => L(31) - 0.36, function soYoureSingle(t, q, s) {
    const l = L(31);
    camera(1.02, 540, 880, () => { LOOK.set('pip', t); const x = mix(-160, 300, snap(t - s - 0.02)); place(790, 1290, 0.84, () => actor('pip', t, [[s, { ...PIP, smile: 0.8, rh: [1.12, 0.32], rg: 'fist' }], [l, { lx: -0.8, lid: 0.35, smile: -0.2 }]], { held: (_b, _l, r) => spoon(r) })); place(x, 1270, 0.84, () => actor('onion', t, [[s, { x: 540, y: 1190, lid: 0.45, lx: 0.7, smile: 0.8, lh: [-1.1, 0.12], rh: [0.80, 0.24], rg: 'fist' }], [l, { rot: 0.08, br: 0.9, rh: [0.95, 0.34] }]], { held: (_b, _l, r) => flowers(r[0], r[1] - 10, 0.30, 1.0) })); });
  }],
  ['microwave', () => L(32) - 0.24, function whyIsPearl(t, q, s) {
    const l = L(32), m = part(32);
    camera(1.0, 540, 880, () => { LOOK.set('night', t); micro(700, 1300, 0.72, t, { door: 1, clock: '0:30', inside: (x, y) => { G.save(); G.translate(x, y); G.scale(0.66, 0.66); G.translate(-540, -1190); actor('pearl', t, [[s, { x: 540, y: 1100, floor: 1190, lid: 0.45, smile: 0.9, lh: [-1.0, 0.2], rh: [1.0, 0.2] }], [m(0.5), { rh: [1.15, 0.72], rg: 'open', lid: 0.35 }]]); G.restore(); } }); place(185, 1310, 0.74, () => actor('bruno', t, [[s, { ...PIP, lx: 0.8, lid: 0.1 }], [l, { bh: 0.7, lx: -0.2 }], [m(0.35), { lx: 0.9, lid: 0, bh: 1, smile: -0.6, lh: [-0.85, 0.85] }]])); });
  }],
  ['no', () => L(33) - 0.40, function tenSeconds(t, q, s) {
    const l = L(33), e = over(33);
    camera(mix(1.20, 1.06, ease(t, l + 0.2, e + 0.9)), 540, 870, () => { LOOK.set('pip', t); actor('pip', t, [[s, { ...PIP, lid: 0.0, bh: 0.6, lx: 0.7, rh: [1.12, 0.32], rg: 'fist', lh: [-1.18, 0.12], lg: 'hip' }], [l - 0.05, { lid: 0.42, bh: 0, lx: 0, ba: 0.35, smile: -0.5, sq: -0.05 }], [part(33)(0.55), { ly: 0.5, rot: -0.04 }], [e + 0.5, { ly: 0, rot: 0 }], [e + 1.1, { lid: 0.99, sq: -0.08 }], [e + 1.6, { lid: 0.42, lx: 0.8 }]], { held: (_b, _l, r) => spoon(r) }); });
  }],
];
roll(LIST);
