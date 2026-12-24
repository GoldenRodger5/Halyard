/**
 * Who and what the three Christmas films share: always.js, regift.js, family.js. Needs props.js.
 * The cook's hand (white glove, red sleeve), Pip's spoon, Butter, Fruitcake, Turkey, the Chicken (a drumstick), Second Plate, Wine.
 */
/* global LOOK, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, pose, clamp, mix, rnd, box, say, place, pin, wrap, crease */
const sq2 = (k) => Math.sqrt(Math.max(0, k)), round = (v, top = 0.25, low = 0.06) => (v > 1 - top ? sq2(1 - ((v - 1 + top) / top) ** 2) : v < low ? mix(0.90, 1, v / low) : 1);
Object.assign(KIND, {
  butter: { w: 285, h: 400, prof: (v) => (v < 0.10 ? mix(1.22, 1, v / 0.10) : v > 0.94 ? 0.95 : 1), eye: 0.67, er: 70, gap: 76, mouth: 0.41 },
  cake: { w: 300, h: 470, prof: (v) => round(v, 0.24, 0.05) * mix(1, 0.93, v), eye: 0.53, er: 74, gap: 80, mouth: 0.25 },
  turkey: { w: 330, h: 600, prof: (v) => (v < 0.34 ? sq2(1 - ((v - 0.34) / 0.40) ** 2) : v > 0.62 ? 0.78 * sq2(1 - ((v - 0.62) / 0.38) ** 2) ** 0.8 : mix(1, 0.78, (v - 0.34) / 0.28 * (v - 0.34) / 0.28 * (3 - 2 * (v - 0.34) / 0.28))), eye: 0.66, er: 74, gap: 78, mouth: 0.465 },
  nugget: { w: 215, h: 500, prof: (v) => (v < 0.36 ? sq2(1 - ((v - 0.36) / 0.38) ** 2) : v < 0.80 ? mix(1, 0.40, ((v - 0.36) / 0.44) ** 2 * (3 - 2 * (v - 0.36) / 0.44)) : 0.40 + 0.05 * Math.sin((v - 0.8) * 16)) * (1 + 0.018 * Math.sin(v * 34)), eye: 0.46, er: 56, gap: 60, mouth: 0.28 }, // a drumstick: the chicken
  plate: { w: 300, h: 600, prof: (v) => sq2(1 - (2 * v - 1) ** 2), eye: 0.56, er: 68, gap: 74, mouth: 0.34 },
  wine: { w: 190, h: 830, prof: (v) => (v < 0.56 ? 1 : v < 0.72 ? mix(1, 0.32, (v - 0.56) / 0.16) : v < 0.95 ? 0.32 : 0.40), eye: 0.44, er: 64, gap: 70, mouth: 0.275, lash: 1 },
});
Object.assign(SKIN, { butter: ['#ffe066', '#eebb35', '#fff6c2'], cake: ['#c97b3a', '#9c5524', '#efb173'], turkey: ['#d97c2b', '#ad5915', '#ffbd6e'], nugget: ['#f2b04a', '#cc8424', '#ffdc9a'], plate: ['#f7f9ff', '#c9d4ea', '#ffffff'], wine: ['#8c2350', '#5e1033', '#d9638f'] });
Object.assign(WALL, { lamp: ['#1f3f4a', '#1f3f4a', '#12262e'], field: ['#8fd8ff', '#8fd8ff', '#3c93cf'], hush: ['#4a4a86', '#4a4a86', '#2d2d5c'], sick: ['#c8e86a', '#b8da55', '#7da32a'], noir: ['#3a3f7a', '#32376c', '#1d2150'] });
PLAIN.push('lamp', 'field', 'hush', 'noir');

const drip = (b, v, c, seed, deep = 0.10) => { const q = []; for (let i = 0; i <= 20; i++) { const u = -1.15 + i * 0.115; q.push(b.at(u, v - deep * (0.5 + 0.5 * Math.sin(i * 1.7 + seed)))); } for (let i = 10; i >= 0; i--) q.push(b.at(-1.2 + i * 0.24, 1.25)); trace(q); G.fillStyle = c; G.fill(); line(LINE - 3); };
Object.assign(LOOK.inside, {
  butter(b) { wrap(b, -0.2, 0.25, '#fff'); pin(b, 0, 0.135, () => say('BUTTER', 0, 18, 68, '#3f8cff')); const [x, y] = b.at(0.55, 0.86); oval(x, y, 60, 14); G.fillStyle = '#fff6c2'; G.fill(); },
  cake(b) {
    for (const [i, [u, v]] of [[-0.78, 0.40], [0.80, 0.52], [-0.62, 0.12], [-0.12, 0.08], [0.42, 0.13], [0.78, 0.24], [-0.86, 0.66]].entries()) pin(b, u, v, () => { G.rotate(i); box(-20, -18, 40, 36, 8, ['#e8403a', '#2fae62', '#ffd84d'][i % 3], LINE - 5); });
    // Icing, combed to a point
    const q = [b.at(-1.3, 0.62), b.at(-0.90, 0.74), b.at(-0.45, 0.87), b.at(0, 0.68), b.at(0.45, 0.87), b.at(0.90, 0.74), b.at(1.3, 0.62), b.at(1.3, 1.3), b.at(-1.3, 1.3)]; G.beginPath(); G.moveTo(...q[0]); G.quadraticCurveTo(...q[1], ...q[2]); G.lineTo(...q[3]); G.lineTo(...q[4]); G.quadraticCurveTo(...q[5], ...q[6]); G.lineTo(...q[7]); G.lineTo(...q[8]); G.closePath(); G.fillStyle = '#fff'; G.fill(); line(LINE - 2);
  },
  turkey(b) { for (const [u, v] of [[-0.6, 0.30], [0.55, 0.22], [0.45, 0.88], [0.62, 0.52], [-0.72, 0.52]]) { const [x, y] = b.at(u, v); G.beginPath(); G.moveTo(x - 26, y); G.quadraticCurveTo(x, y + 14, x + 26, y - 2); line(9, '#8f480d'); } },
  nugget(b) {
    for (const [u, v] of [[-0.68, 0.40], [0.66, 0.50], [0.10, 0.66], [-0.40, 0.62], [0.30, 0.76], [0.74, 0.30]]) { const [x, y] = b.at(u, v); G.beginPath(); G.arc(x, y, 15, 0.3, 2.9); line(8, '#a85f12'); }
    wrap(b, 0.075, 0.205, '#fff'); pin(b, 0, 0.14, () => say('CHICKEN', 0, 18, 56, '#e8325a'));
  },
  plate(b) {
    const [x, y] = b.at(0, 0.5), at = (k, a) => [x + b.w * k * Math.cos(a), y + b.h * 0.5 * k * Math.sin(a)];
    oval(x, y, b.w * 0.97, b.h * 0.485); G.fillStyle = '#2fa873'; G.fill(); // a green rim with holly berries, then the white well
    for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; oval(...at(0.875, a), 13, 13); G.fillStyle = i % 2 ? '#ffd84d' : '#e8403a'; G.fill(); line(5); }
    oval(x, y, b.w * 0.76, b.h * 0.38); G.fillStyle = '#ffffff'; G.fill(); line(LINE - 2); oval(x, y, b.w * 0.70, b.h * 0.35); line(6, '#cdd8ec');
    wrap(b, 0.075, 0.205, '#fffaf0'); pin(b, 0, 0.14, () => say('2nd PLATE', 0, 20, 68, '#e8325a'));
  },
  wine(b) { wrap(b, 0.03, 0.19, '#fff1d0'); pin(b, 0, 0.105, () => say('WINE', 0, 28, 84, '#8c2350')); wrap(b, 0.84, 1.1, '#e7b25a'); },
  milk: LOOK.inside.milk,
});
const cherry = (x, y, r = 34) => { G.beginPath(); G.moveTo(x, y - r); G.quadraticCurveTo(x + 10, y - r * 2.4, x + 44, y - r * 2.6); line(11, '#1f7a45'); oval(x, y, r, r); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 3); oval(x - r * 0.3, y - r * 0.35, r * 0.25, r * 0.2); G.fillStyle = '#fff'; G.fill(); };
Object.assign(LOOK.over, {
  milk(b) { crease(b); },
  cake(b) { pin(b, 0, 1.0, () => { for (const [x, y] of [[-70, 4], [70, 4], [0, -10]]) cherry(x, y, 30); }); if (b.p.ribbon) pin(b, 0, 0.03, () => bowTie('#e8403a', 0.9)); },
  turkey(b) {
    // Drumsticks out in front, like feet on a desk. Nothing white on them: white means a hand
    for (const s of [-1, 1]) pin(b, s * 0.66, 0.12, () => { G.rotate(s * 0.50); G.beginPath(); G.moveTo(-40, -120); G.quadraticCurveTo(-52, -190, 0, -196); G.quadraticCurveTo(52, -190, 40, -120); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 1); for (const x of [-14, 14]) { G.beginPath(); G.moveTo(x, -130); G.lineTo(x * 1.2, -180); line(7, '#a3202a'); } G.beginPath(); G.moveTo(-34, -124); G.lineTo(34, -124); G.quadraticCurveTo(112, -40, 92, 26); G.quadraticCurveTo(60, 84, 0, 80); G.quadraticCurveTo(-60, 84, -92, 26); G.quadraticCurveTo(-112, -40, -34, -124); G.closePath(); G.fillStyle = '#e8933c'; G.fill(); line(LINE); G.beginPath(); G.moveTo(-52, -20); G.quadraticCurveTo(-56, 20, -34, 42); line(14, '#ffcf86'); });
{ const q = [b.at(0, 0.99), b.at(0.05, 0.93), b.at(0, 0.86)]; trace(q, false); line(12); } // the breastbone
    pin(b, 0, 0.115, () => { G.rotate(-0.04); box(-104, -40, 208, 84, 12, '#fffaf0', LINE - 3); say('TURKEY', 0, 25, 58, '#e8325a'); });
    if (!b.p.plain) { const [x, y] = b.at(0.26 + 0.11 * b.p.lx, KIND.turkey.mouth - 0.005); G.beginPath(); G.moveTo(x, y); G.lineTo(x + 92, y - 34); line(20); G.beginPath(); G.moveTo(x, y); G.lineTo(x + 90, y - 33); line(8, '#e9c48e'); } // a toothpick
  },
  nugget(b) { pin(b, 0, 0.985, () => { box(-24, -104, 48, 116, 14, '#fff6e3', LINE - 1); for (const d of [-1, 1]) { oval(d * 28, -112, 35, 33); G.fillStyle = '#fff6e3'; G.fill(); line(LINE - 1); } box(-19, -112, 38, 40, 0, '#fff6e3', 0); const q = []; for (let i = 0; i <= 8; i++) q.push([-78 + i * 19.5, i % 2 ? 18 : -8]); q.push([70, 40], [-70, 40]); poly(q, '#f2b04a'); G.beginPath(); q.slice(0, 9).forEach((p, i) => (i ? G.lineTo(...p) : G.moveTo(...p))); line(LINE - 2); }); },
  plate(b) { pin(b, 0, 0.90, () => { // the pile: turkey, peas, mash and gravy, a cranberry, and a fork already in it
    G.save(); G.translate(150, -90); G.rotate(0.5); box(-11, -190, 22, 200, 10, '#dfe6f2', LINE - 4); box(-40, -250, 80, 74, 20, '#dfe6f2', LINE - 4); for (const d of [-30, 0, 30]) box(d - 9, -318, 18, 84, 8, '#dfe6f2', LINE - 5); G.restore();
    for (const [x, y, r] of [[-120, -44, 0.2], [-168, -14, -0.1]]) { oval(x, y, 98, 44, r); G.fillStyle = '#fff0dc'; G.fill(); line(LINE - 2); G.beginPath(); G.ellipse(x, y, 82, 30, r, 3.3, 6.0); line(12, '#c96a1b'); }
    G.beginPath(); G.moveTo(-120, 26); G.bezierCurveTo(-160, -80, -80, -90, -66, -128); G.bezierCurveTo(-34, -204, 62, -190, 74, -124); G.bezierCurveTo(140, -100, 150, -30, 118, 26); G.closePath(); G.fillStyle = '#fff3c9'; G.fill(); line(LINE);
    G.beginPath(); G.moveTo(-64, -104); G.bezierCurveTo(-50, -176, 66, -176, 72, -100); G.bezierCurveTo(80, 0, 40, -6, 36, -56); G.bezierCurveTo(20, -78, 4, -78, -6, -40); G.bezierCurveTo(-20, -14, -60, -50, -64, -104); G.closePath(); G.fillStyle = '#8f4310'; G.fill(); line(LINE - 3);
    for (const [x, y] of [[128, -34], [170, -38], [212, -20], [150, -4], [192, 4], [228, 14], [120, 12]]) { oval(x, y, 25, 25); G.fillStyle = '#5cc85a'; G.fill(); line(LINE - 4); }
    for (const [x, y] of [[-40, 8], [6, 16], [52, 6]]) { oval(x, y, 24, 24); G.fillStyle = '#e8325a'; G.fill(); line(LINE - 4); }
  }); },
});
const bowTie = (c, k = 1) => { G.save(); G.scale(k, k); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(0, 0); G.quadraticCurveTo(s * 50, -62, s * 98, -46); G.quadraticCurveTo(s * 84, 0, s * 98, 46); G.quadraticCurveTo(s * 50, 62, 0, 0); G.closePath(); G.fillStyle = c; G.fill(); line(LINE - 1); } oval(0, 0, 24, 28); G.fillStyle = c; G.fill(); line(LINE - 1); G.restore(); };

/** Fruitcake, and the cape he is never without. */
function count(t, keys, opt = {}) {
  const p = { ...pose(t, keys), ...opt };
  G.save(); G.translate(p.x, p.y); G.rotate(p.rot * 0.7);
  G.beginPath(); G.moveTo(-250, -350); G.lineTo(-395, -540); G.quadraticCurveTo(-330, -200, -430, 6); G.lineTo(430, 6); G.quadraticCurveTo(330, -200, 395, -540); G.lineTo(250, -350); G.closePath(); G.fillStyle = '#2b1c33'; G.fill(); line(LINE + 2);
  for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 252, -330); G.lineTo(s * 376, -500); G.quadraticCurveTo(s * 326, -300, s * 330, -190); G.closePath(); G.fillStyle = '#e8325a'; G.fill(); line(LINE - 5); }
  G.restore(); return actor('cake', t, keys, opt);
}

// ── The cook's hand ───────────────────────────────────────────────────────
/** Wrist at the left, fingers to the right. how: open, limp, fist, thumb, pinch. `sick` 0..1 turns the glove green. */
function cook(x, y, a, k, how = 'open', { sick = 0, flip = 1, wag = 0, hold = null, long = 1500 } = {}) {
  const F = { open: [[70, -66, -0.42, 150], [98, -22, -0.12, 176], [98, 28, 0.14, 164], [72, 70, 0.42, 128], [-10, -88, -1.25, 118]], limp: [[70, -66, 0.10, 150], [98, -22, 0.35, 170], [92, 28, 0.55, 150], [66, 70, 0.85, 110], [-10, -88, -0.45, 118]], droop: [[60, -70, -0.80, 150], [92, -28, -0.30, 172], [94, 26, 0.18, 164], [70, 70, 0.66, 128], [-24, -84, -1.75, 124]], fist: [[84, -62, 0, 34], [102, -20, 0, 36], [102, 24, 0, 34], [84, 64, 0, 28], [10, -82, 0.25, 84]], thumb: [[84, -62, 0, 34], [102, -20, 0, 36], [102, 24, 0, 34], [84, 64, 0, 28], [6, -88, -1.62, 150]], point: [[84, -62, 0, 150], [102, -20, 0, 36], [102, 24, 0, 34], [84, 64, 0, 28], [10, -82, 0.25, 84]], pinch: [[84, -58, 0.05, 100], [102, -14, 0.0, 40], [100, 28, 0.05, 36], [80, 66, 0.1, 28], [20, -86, 0.18, 150]] }[how];
  const glove = sick > 0.5 ? '#cfe89a' : sick > 0 ? '#eaf6cf' : '#fff', fing = ([fx, fy, r, l], i, w, c) => { const b = r + wag * Math.sin(i), e = how === 'limp' ? 0.55 : how === 'droop' ? 0.62 : 0; G.beginPath(); G.moveTo(fx - 30 * Math.cos(b), fy - 30 * Math.sin(b)); G.quadraticCurveTo(fx + l * 0.6 * Math.cos(b), fy + l * 0.6 * Math.sin(b), fx + l * Math.cos(b + e), fy + l * Math.sin(b + e)); line(w, c); };
  G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k * flip);
  poly([[-long, -98], [-150, -98], [-150, 98], [-long, 98]], '#e8403a'); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(-long, s * 98); G.lineTo(-150, s * 98); line(LINE + 3); } poly([[-long, 46], [-150, 46], [-150, 90], [-long, 90]], '#b8262c');
  F.slice(0, 4).forEach((f, i) => fing(f, i, 86, INK)); oval(16, 0, 122, 110); line(30); F.slice(0, 4).forEach((f, i) => fing(f, i, 58, glove)); oval(16, 0, 120, 108); G.fillStyle = glove; G.fill();
  if (!['open', 'limp', 'droop'].includes(how)) for (const fy of [-40, 2, 44]) { G.beginPath(); G.moveTo(70, fy); G.lineTo(128, fy); line(8); }
  if (hold) hold();
  fing(F[4], 4, 86, INK); fing(F[4], 4, 58, glove); oval(6, -52, 52, 46); G.fillStyle = glove; G.fill();
  box(-196, -122, 96, 244, 40, '#fff', LINE + 2); G.restore();
}
/** The wooden spoon. The point (x, y) is `up` along the handle, which is where a hand goes. */
/** Something held by cook(x, y, a, k, …, flip): `draw` works in the picture's own space, and the thumb still closes over it. */
const inFist = (x, y, a, k, flip, draw) => () => { G.save(); G.scale(1 / k, 1 / (k * flip)); G.rotate(-a); G.translate(-x, -y); draw(); G.restore(); };
const ladle = (x, y, a, k = 1, up = 250, on = null) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); G.translate(0, up - 430); box(-16, 0, 32, 430, 16, '#c98a4b', LINE - 1); oval(0, -48, 66, 86); G.fillStyle = '#dca061'; G.fill(); line(LINE); oval(0, -52, 40, 56); G.fillStyle = on || '#b87838'; G.fill(); if (on) line(LINE - 5); G.restore(); };
/** A gift. `lift` opens the lid; `inside` is drawn in the gap. */
function gift(x, y, k, lift = 0, tag = 'PIP', inside = null) {
  G.save(); G.translate(x, y); G.scale(k, k);
  if (lift > 0.02) { box(-250, -400 - 160 * lift, 500, 300 + 160 * lift, 12, '#120c22', LINE); inside?.(); }
  box(-250, -340, 500, 340, 16, '#1fa873', LINE + 2); box(-50, -340, 100, 340, 0, '#ffd84d', LINE - 3);
  G.save(); G.translate(0, -340 - 170 * lift); G.rotate(-0.10 * lift); box(-280, -96, 560, 110, 18, '#26c287', LINE + 2); box(-50, -96, 100, 110, 0, '#ffd84d', LINE - 3); G.translate(0, -112); bowTie('#ffd84d', 1.35); G.restore();
  if (tag) { G.save(); G.translate(150, -190); G.rotate(0.12); box(-100, -56, 200, 112, 14, '#fffaf0', LINE - 3); say(tag, 0, 30, 84, INK, 'Caveat'); G.restore(); }
  G.restore();
}

/** The Eggnog's string of lights and its snowy window, on every kitchen wall of a film that asks for them with `LIGHTS = true`. LOOK.set(name, t, 'bare') leaves them off. */
globalThis.LIGHTS = false;
const LIT = ['pip', 'green', 'gold', 'sack', 'pink', 'plum', 'red', 'noir', 'night', 'night2', 'tree', 'hush', 'stove', 'room', 'den', 'dream', 'sick'];
const wallOnly = LOOK.set; LOOK.set = (name, t, q) => {
  wallOnly.call(LOOK, name, t, q === 'bare' ? undefined : q); if (!globalThis.LIGHTS || q === 'bare' || !LIT.includes(name)) return;
  if (!PLAIN.includes(name)) { G.save(); G.beginPath(); G.rect(838, 228, 234, 294); G.clip(); G.fillStyle = globalThis.DAY?.(t) && !name.startsWith('night') ? '#8fd0ff' : '#131a4d'; G.fillRect(800, 200, 300, 360); for (let i = 0; i < 18; i++) { const u = (t * 0.22 + rnd(i)) % 1; oval(838 + 234 * rnd(i + 30) + 14 * Math.sin(t * 2 + i), 215 + 320 * u, 8, 8); G.fillStyle = '#fff'; G.fill(); } G.fillStyle = '#fff3d6'; G.fillRect(946, 200, 18, 360); G.fillRect(800, 372, 300, 18); G.restore(); }
  const at = (i) => [-340 + i * 110, 250 + 70 * Math.sin((((i % 4) + 4) % 4) / 4 * Math.PI)];
  G.beginPath(); for (let i = 0; i <= 16; i++) G.lineTo(...at(i)); line(9);
  for (let i = 0; i <= 16; i++) { const [x, y] = at(i), on = (Math.floor(t * 3) + i) % 3, c = ['#ffd84d', '#ff5d73', '#5cc4ff'][i % 3]; if (on) { G.save(); G.globalAlpha = 0.28; oval(x, y + 32, 52, 56); G.fillStyle = c; G.fill(); G.restore(); } oval(x, y + 32, 20, 27); G.fillStyle = on ? c : '#5a3b6e'; G.fill(); line(7); }
};
/** The family, asleep in a row on the couch, Santa hats pulled down over their faces: nobody ever sees one. `up` wakes the last. */
function sleepers(x, y, k, t, up = 0) {
  G.save(); G.translate(x, y); G.scale(k, k);
  box(-560, -330, 1120, 460, 90, '#1fa873', LINE + 4);
  for (let i = 0; i < 3; i++) {
    const [knit, trim, sock] = [['#5cc4ff', '#ffffff', '#ffd84d'], ['#ffd84d', '#e8403a', '#8fe04a'], ['#ff8fb8', '#ffffff', '#5cc4ff']][i], wake = i === 2 ? up : 0, b = 9 * Math.sin(t * 1.8 + i * 1.3);
    G.save(); G.translate(-330 + i * 330, 0);
    G.beginPath(); G.moveTo(-128, 110); G.bezierCurveTo(-150, -90 - b, -120, -210 - b, 0, -212 - b); G.bezierCurveTo(120, -210 - b, 150, -90 - b, 128, 110); G.closePath(); G.fillStyle = knit; G.fill(); line(LINE + 1);
    G.beginPath(); for (let j = 0; j <= 8; j++) G.lineTo(-112 + j * 28, -74 - b + (j % 2 ? 22 : 0)); line(15, trim);
    for (const d of [-1, 1]) { G.beginPath(); G.moveTo(d * 118, -110 - b); G.quadraticCurveTo(d * 158, 20, d * 46, 36 - b); line(66); G.beginPath(); G.moveTo(d * 118, -110 - b); G.quadraticCurveTo(d * 158, 20, d * 46, 36 - b); line(44, knit); oval(d * 34, 38 - b, 34, 30); G.fillStyle = '#fff'; G.fill(); line(LINE - 2); }
    G.save(); G.translate(0, -214 - b); G.rotate([0.20, -0.17, 0.14][i] * (1 - wake) + 0.02 * Math.sin(t * 1.8 + i)); G.translate(0, -34 * wake);
    G.beginPath(); G.moveTo(-104, -40); G.bezierCurveTo(-112, -190, -40, -236, 40, -232); G.bezierCurveTo(120, -226, 176, -170, 170, -92); G.bezierCurveTo(150, -128, 128, -140, 106, -138); G.bezierCurveTo(108, -100, 106, -70, 104, -40); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE + 1); oval(170, -78, 34, 34); G.fillStyle = '#fff'; G.fill(); line(LINE - 2);
    box(-122, -64, 244, 72, 36, '#fff', LINE); G.restore();
    G.restore();
  }
  box(-560, 60, 1120, 170, 50, '#26c287', LINE + 4);
  for (let i = 0; i < 3; i++) for (const d of [-1, 1]) { // knees over the edge, feet on the floor
    const sock = ['#ffd84d', '#8fe04a', '#5cc4ff'][i], tw = i === 2 && d > 0 ? up * 0.10 * Math.sin(t * 24) : 0; G.save(); G.translate(-330 + i * 330 + d * 62, 66); G.rotate(-d * 0.06 + tw);
    G.beginPath(); G.ellipse(d * 26, 316, 66, 36, 0, 0, 7); G.fillStyle = sock; G.fill(); line(LINE); box(-34, 200, 68, 110, 20, sock, LINE); box(-37, 206, 74, 30, 8, '#fff', LINE - 4); box(-50, -30, 100, 244, 44, '#3b4fa0', LINE); G.restore();
  }
  G.restore();
}
/** The microwave, front on. `inside(cx, floor)` is drawn behind the glass; `door` 0 shut to 1 wide open (it swings left); `on` lights it. (x, y) is the middle of its bottom edge. */
function micro(x, y, k, t, { door = 0, on = 0, clock = '0:30', inside = null, press = 0 } = {}) {
  G.save(); G.translate(x, y); G.scale(k, k);
  for (const s of [-1, 1]) box(s * 400 - 50, -20, 100, 44, 10, '#3a3f5c', LINE - 2);
  box(-520, -640, 1040, 630, 44, '#eef2fa', LINE + 4); box(-520, -80, 1040, 70, 30, '#c5cfe2', 0); G.beginPath(); G.roundRect(-520, -640, 1040, 630, 44); line(LINE + 4);
  G.save(); G.beginPath(); G.roundRect(-470, -590, 700, 510, 26); G.clip(); G.fillStyle = on || door > 0.3 ? '#ffd76b' : '#5a4a3a'; G.fillRect(-480, -600, 720, 530); poly([[-240, -600], [0, -600], [170, -80], [-410, -80]], on || door > 0.3 ? '#fff0b0' : '#6d5a45'); oval(-120, -104, 290, 34); G.fillStyle = '#bfe6ff'; G.fill(); line(LINE - 4); inside?.(-120, -108); G.restore();
  if (door < 0.05) { G.save(); G.beginPath(); G.roundRect(-470, -590, 700, 510, 26); G.clip(); G.globalAlpha = 0.16; for (let i = 0; i < 24; i++) { G.beginPath(); G.moveTo(-470 + i * 31, -600); G.lineTo(-470 + i * 31, -70); line(5); } for (let i = 0; i < 17; i++) { G.beginPath(); G.moveTo(-480, -590 + i * 31); G.lineTo(240, -590 + i * 31); line(5); } G.globalAlpha = 0.30; poly([[-430, -600], [-330, -600], [-430, -240], [-480, -240]], '#fff'); G.restore(); }
  G.beginPath(); G.roundRect(-470, -590, 700, 510, 26); line(LINE + 2);
  box(270, -590, 210, 510, 22, '#3a3f5c', LINE); box(292, -566, 166, 92, 12, '#0f2a24', LINE - 5); say(clock, 375, -496, 66, '#6dffb0');
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) box(296 + c * 56, -450 + r * 62, 46, 48, 10, '#8a93b8', LINE - 7);
  box(296, -250 + 8 * press, 158, 76, 18, press ? '#ff8f9c' : '#2fc46a', LINE - 3); say('START', 375, -197 + 8 * press, 46, '#fff');
  if (door >= 0.05) { const w = 90 + 250 * Math.sin(door * 1.57); poly([[-470, -590], [-470 - w, -640], [-470 - w, -30], [-470, -80]], '#dfe6f2'); G.beginPath(); G.moveTo(-470, -590); G.lineTo(-470 - w, -640); G.lineTo(-470 - w, -30); G.lineTo(-470, -80); G.closePath(); line(LINE + 2); poly([[-500, -540], [-440 - w, -578], [-440 - w, -92], [-500, -130]], '#8fa0bf'); }
  G.restore();
}

// ── Coffee, a smooth talker in a white mug: his steam is his hair ─────────
Object.assign(KIND, { coffee: { w: 212, h: 560, prof: (v) => (v < 0.09 ? mix(0.82, 1, Math.sqrt(v / 0.09)) : 1), eye: 0.60, er: 72, gap: 76, mouth: 0.36 } });
Object.assign(SKIN, { coffee: ['#fffaf0', '#dccbb2', '#ffffff'] });
const mugBody = LOOK.body; LOOK.body = (b, t) => { // the handle goes behind him
  if (b.who === 'coffee') { const q = () => { G.beginPath(); G.moveTo(...b.at(-0.9, 0.74)); G.bezierCurveTo(...b.at(-1.80, 0.80), ...b.at(-1.80, 0.18), ...b.at(-0.9, 0.24)); }; q(); line(78); q(); line(50, '#fffaf0'); }
  mugBody.call(LOOK, b, t);
};
LOOK.inside.coffee = (b) => { wrap(b, 0.055, 0.215, '#7a3f1d'); pin(b, 0, 0.135, () => say('COFFEE', 0, 27, 84, '#fff3d6')); };
LOOK.over.coffee = (b, t) => pin(b, 0, 1, () => {
  const w = b.w;
  oval(0, 0, w, 50); G.fillStyle = '#fffaf0'; G.fill(); line(LINE); oval(0, 2, w * 0.86, 34); G.fillStyle = '#5b2c12'; G.fill(); line(LINE - 4);
  if (b.p.flat) return; // nothing left to steam
  const s = 7 * Math.sin(t * 3), hair = () => { G.beginPath(); G.moveTo(-120, 4); G.bezierCurveTo(-190, -90, -130, -190 + s, -10, -186 + s); G.bezierCurveTo(120, -196 + s, 200, -150, 176, -84 + s); G.bezierCurveTo(166, -52, 118, -66, 128, -98 + s); G.bezierCurveTo(70, -92, 104, -40, 118, 4); G.quadraticCurveTo(0, 30, -120, 4); G.closePath(); };
  hair(); G.fillStyle = '#fff'; G.fill(); line(LINE - 1); G.beginPath(); G.moveTo(-78, -30); G.bezierCurveTo(-110, -110, -40, -142 + s, 40, -136 + s); line(8, '#b9c6e2');
});
