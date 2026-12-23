/**
 * Fridge or Counter, in the bold cartoon. An American egg finds a British egg living outside, and they are both right.
 * Needs props.js. Words and silences are in scene3d/toon_fridge.lines.json, facts in facts/pip-st7-fridge.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, END, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, L, over, part, egg, box, say, place, pin, rays, note, drops, tails, fridge, snow, PIP, HIP, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
/* exported mouthOf */
Object.assign(KIND, { yank: egg({ w: 240, h: 620 }), brit: egg({ w: 236, h: 600 }) });
Object.assign(SKIN, { yank: ['#ffffff', '#cfd8ea', '#ffffff'], brit: ['#f3dfb0', '#d3b679', '#fffaea'] });
Object.assign(WALL, { tea: ['#5aa36f', '#49905e', '#2d6340'], tile: ['#7fd0e8', '#66bfdb', '#3a8fb0'] });
PLAIN.push('tile');
const alone = window.mouthOf; window.mouthOf = (t, who) => Math.max(alone(t, who), who === 'yank' || who === 'brit' ? alone(t, 'both') : 0); // one line they say together

// ── The two of them ───────────────────────────────────────────────────────
LOOK.over.brit = (b, t) => {
  pin(b, 0, 0.90, () => { G.rotate(0.04); G.beginPath(); G.moveTo(-124, 4); G.quadraticCurveTo(-134, -170, 0, -172); G.quadraticCurveTo(134, -170, 124, 4); G.closePath(); G.fillStyle = '#2b1c33'; G.fill(); line(LINE); box(-126, -44, 252, 46, 6, '#5a3b6e', LINE - 3); G.beginPath(); G.moveTo(-196, -14); G.quadraticCurveTo(-150, 44, 0, 38); G.quadraticCurveTo(150, 44, 196, -14); G.quadraticCurveTo(176, 72, 0, 72); G.quadraticCurveTo(-176, 72, -196, -14); G.closePath(); G.fillStyle = '#2b1c33'; G.fill(); line(LINE); });
  const e = 0.13 * b.p.lx + 74 / b.w; pin(b, e, KIND.brit.eye, () => { oval(0, 0, 92, 98); line(15, '#ffd84d'); G.beginPath(); G.moveTo(70, 66); G.quadraticCurveTo(120, 170, 86, 250 + 8 * Math.sin(t * 3)); line(8, '#ffd84d'); });
};
LOOK.over.yank = (b, t) => {
  if (!b.p.bald) pin(b, 0, 0.84, () => { G.rotate(-0.04); G.beginPath(); G.moveTo(-160, 20); G.quadraticCurveTo(-160, -150, 0, -152); G.quadraticCurveTo(160, -150, 160, 16); G.quadraticCurveTo(0, -30, -160, 20); G.closePath(); G.fillStyle = '#3f6fe0'; G.fill(); line(LINE); G.beginPath(); G.moveTo(20, -26); G.quadraticCurveTo(200, -40, 268, 34); G.quadraticCurveTo(160, 30, 30, 26); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE); oval(0, -152, 16, 12); G.fillStyle = '#e8403a'; G.fill(); line(7); G.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.57 + i * 0.628, r = i % 2 ? 20 : 46; G.lineTo(-10 + r * Math.cos(a), -80 + r * Math.sin(a)); } G.closePath(); G.fillStyle = '#fff'; G.fill(); });
  if (b.p.leaf) pin(b, 0, 0.10, () => { G.rotate(0.1 * Math.sin(t * 8)); G.beginPath(); G.moveTo(0, -90); G.quadraticCurveTo(110, -70, 90, 20); G.quadraticCurveTo(50, 90, 0, 110); G.quadraticCurveTo(-50, 90, -90, 20); G.quadraticCurveTo(-110, -70, 0, -90); G.closePath(); G.fillStyle = '#3fae5a'; G.fill(); line(LINE); G.beginPath(); G.moveTo(0, -80); G.lineTo(0, 100); line(8); });
  if (b.p.sweat) for (let i = 0; i < 7; i++) { const q = (t * 0.55 + i * 0.29) % 1, [x, y] = b.at(-0.82 + i * 0.27, 0.62), Y = y + 300 * q; G.beginPath(); G.moveTo(x, Y - 32); G.quadraticCurveTo(x + 26, Y + 12, x, Y + 18); G.quadraticCurveTo(x - 26, Y + 12, x, Y - 32); G.fillStyle = '#8fd8ff'; G.fill(); line(8); }
};
LOOK.over.sal = (b) => pin(b, 0, 0.955, () => { G.scale(0.86, 0.86); G.rotate(0.12); if (b.p.night) { G.beginPath(); G.moveTo(-90, 18); G.quadraticCurveTo(-60, -130, 60, -120); G.quadraticCurveTo(170, -110, 190, 20); G.quadraticCurveTo(110, -50, 86, 14); G.quadraticCurveTo(0, 40, -90, 18); G.closePath(); G.fillStyle = '#3f8cff'; G.fill(); line(LINE); oval(190, 30, 24, 24); G.fillStyle = '#fff'; G.fill(); line(LINE - 3); return; } G.beginPath(); G.moveTo(-78, 12); G.lineTo(4, -176); G.lineTo(80, 8); G.quadraticCurveTo(0, 40, -78, 12); G.closePath(); G.fillStyle = '#ff4d9d'; G.fill(); line(LINE); oval(4, -180, 24, 24); G.fillStyle = '#fff'; G.fill(); line(LINE - 3); });
const cup = (x, y, t) => { G.save(); G.translate(x, y); oval(0, 62, 118, 24); G.fillStyle = '#fff'; G.fill(); line(LINE - 1); G.beginPath(); G.arc(84, 0, 34, -1.5, 1.7); line(30); line(12, '#fff'); G.beginPath(); G.moveTo(-86, -50); G.lineTo(86, -50); G.quadraticCurveTo(80, 60, 0, 60); G.quadraticCurveTo(-80, 60, -86, -50); G.closePath(); G.fillStyle = '#fff'; G.fill(); line(LINE); box(-84, -26, 164, 18, 6, '#e8403a', 0); for (const s of [-1, 1]) { G.beginPath(); for (let j = 0; j <= 8; j++) G.lineTo(s * 26 + 14 * Math.sin(j * 0.9 - t * 5 + s), -70 - j * 16); G.save(); G.globalAlpha = 0.7; line(14, '#fff'); G.restore(); } G.restore(); };
const suitcase = (x, y, k = 1) => { G.save(); G.translate(x, y); G.scale(k, k); G.beginPath(); G.arc(0, -4, 44, 3.14, 0); line(34); line(12, '#7a4a24'); box(-130, 0, 260, 190, 26, '#e8403a', LINE + 1); for (const s of [-1, 1]) box(s * 74 - 14, 0, 28, 190, 0, '#ffd84d', 7); box(-44, 64, 88, 62, 8, '#fff', 7); say('UK', 0, 112, 50, '#2c4bb5'); G.restore(); };
const YANK = { x: 540, y: 1120, floor: 1240, ba: 0 }, BRIT = { x: 540, y: 1120, floor: 1240, lid: 0.42, smile: 0.1, lh: [-1.05, 0.14], rh: [1.22, 0.42], rg: 'fist' };
/** The coat: a second skin you can almost see. */
const coat = (b, a, off = 0) => { G.save(); G.globalAlpha = a; G.translate(0, off); trace(b.edge.map(([x, y]) => [x + (x - b.at(0, 0.45)[0]) * 0.13, y + (y - b.at(0, 0.45)[1]) * 0.10])); G.fillStyle = 'rgba(255,240,150,.35)'; G.fill(); line(24, '#ffe46b'); G.restore(); };

const LIST = [
  ['outside', 0, function outside(t, q) { // the door is open and he cannot believe it
    const l = L(0), m = part(0);
    camera(1.08 + 0.07 * q, 540, 870, () => { fridge(t); actor('yank', t, [[0, { ...YANK, lid: 0, bh: 0.6, lx: 0.7, lh: [-1.2, 0.4], rh: [1.2, 0.4] }], [l - 0.02, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.9, smile: -0.6, lh: [-1.45, 0.8], rh: [1.5, 0.55], rg: 'point' }], [m(0.6), { rot: 0.10, bend: 0.08, rh: [1.62, 0.62] }]]); }, 6, t);
  }],
  ['live', () => L(1) - 0.10, function live(t, q) {
    const l = L(1);
    camera(1.10 + 0.05 * q, 540, 860, () => { LOOK.set('tea', t); const b = actor('brit', t, [[l - 0.3, { ...BRIT, lid: 0.95 }], [l, { lid: 0.42, br: 0.5 }], [over(1), { lid: 0.5, ly: -0.3 }]]); const [x, y] = b.at(...b.p.rh); cup(x + 20, y - 40, t); G.save(); G.translate(x + 70, y); LOOK.hand('fist', t); G.restore(); });
  }],
  ['animal', () => L(2) - 0.05, function animal(t) {
    const l = L(2), m = part(2);
    camera(1.18, 540, 860, () => { fridge(t); actor('yank', t, [[l - 0.2, { ...YANK }], [l, { sq: 0.12, mw: 1.35, loud: 1.3, bh: 0.8, smile: -0.7, lx: 0.6, lh: [-1.4, 0.7], rh: [1.4, 0.7] }], [m(0.5), { rot: -0.09, lh: [-1.25, 0.84], rh: [1.25, 0.84], ba: 0.4 }]]); }, 6, t);
  }],
  ['body', () => L(3) - 0.10, function body(t, q) {
    const l = L(3), m = part(3);
    camera(1.06 + 0.07 * q, 560, 860, () => { LOOK.set('tea', t); const b = actor('brit', t, [[l - 0.3, { ...BRIT, lx: -0.6 }], [l, { lid: 0.35, rot: -0.04 }], [m(0.62), { lid: 0.55, br: 1.0, smile: 0.5, lx: -0.3 }]]); const [x, y] = b.at(...b.p.rh); cup(x + 20, y - 40, t); G.save(); G.translate(x + 70, y); LOOK.hand('fist', t); G.restore(); });
  }],
  ['stop', () => L(4) - 0.05, function stop(t, q, s) {
    const l = L(4), m = part(4), k = snap(t - s);
    camera(0.92 + 0.04 * q, 550, 880, () => {
      LOOK.set('sack', t); place(180, 1210, 0.78, () => actor('yank', t, [[s - 0.2, { ...YANK, ba: -0.4, lx: 0.8, rh: [1.2, 0.6], rg: 'fist' }], [l, { rot: -0.14, bend: -0.10, lid: 0 }]])); place(900, 1210, 0.78, () => actor('brit', t, [[s - 0.2, { ...BRIT, lx: -0.8 }], [l, { rot: 0.14, bend: 0.10, lid: 0.1 }]]));
      place(540, mix(1900, 1240, k), 0.96, () => actor('pip', t, [[s - 0.2, { ...PIP, lh: [-1.5, 0.5], rh: [1.5, 0.5] }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, lh: [-1.6, 0.52], rh: [1.6, 0.52] }], [m(0.35), { smile: 0.6, bh: 0.6, lh: [-1.45, 0.75], rh: [1.45, 0.75], lg: 'point', rg: 'point' }]]));
    }, 6, t);
  }],
  ['both', () => L(5) - 0.05, function both(t, q) {
    const l = L(5), P = [[l - 0.2, { ...YANK }], [l, { sq: 0.15, lid: 0, bh: 1, mw: 1.35, loud: 1.4, smile: -0.7, lh: [-1.2, 0.75], rh: [1.2, 0.75], rg: 'open' }]];
    camera(0.94 + 0.08 * q, 540, 870, () => { LOOK.set('chop', t); place(285, 1200, 0.96, () => actor('yank', t, P)); place(795, 1200, 0.96, () => actor('brit', t, P)); }, 8, t);
  }],
  ['washed', () => L(6) - 0.05, function washed(t, q) { // the shower. He loves the shower
    const l = L(6), m = part(6);
    camera(0.98 + 0.05 * q, 560, 880, () => {
      LOOK.set('tile', t); for (let y = 160; y < 1130; y += 190) { G.beginPath(); G.moveTo(-300, y); G.lineTo(1400, y); line(6, '#d6f6ff'); } for (let x = -60; x < 1200; x += 190) { G.beginPath(); G.moveTo(x, -300); G.lineTo(x, 1120); line(6, '#d6f6ff'); }
      if (t < m(0.5) || true) { for (let i = 0; i < 26; i++) { const u = (t * 2.4 + rnd(i)) % 1, x = 330 + 420 * rnd(i + 20); G.beginPath(); G.moveTo(x, 330 + 760 * u); G.lineTo(x, 330 + 760 * u + 70); line(16, '#3aa8f0'); } }
      box(500, -200, 80, 360, 20, '#dfe8f5', LINE); G.beginPath(); G.moveTo(330, 280); G.quadraticCurveTo(540, 60, 750, 280); G.closePath(); G.fillStyle = '#dfe8f5'; G.fill(); line(LINE + 1);
      actor('yank', t, [[l - 0.2, { ...YANK, bald: 1, lid: 0.95, smile: 1.1, lh: [-0.7, 0.7], rh: [0.7, 0.2] }], [m(0.4), { rot: 0.09, lh: [-0.7, 0.25], rh: [0.7, 0.75] }], [m(0.75), { rot: -0.09, lh: [-0.7, 0.75], rh: [0.7, 0.25] }]]);
      for (let i = 0; i < 12; i++) { const a = rnd(i) * 6.28; oval(540 + 210 * Math.cos(a) + 8 * Math.sin(t * 6 + i), 930 + 200 * Math.sin(a), 34 + 26 * rnd(i + 3), 34 + 26 * rnd(i + 3)); G.fillStyle = '#fff'; G.fill(); line(8); }
      place(890, 1290, 0.52, () => actor('pip', t, [[l - 0.2, { ...PIP, lh: [-1.4, 0.9], lg: 'point' }], [l, { mw: 1.3, loud: 1.2, sq: 0.08, lx: 0 }], [m(0.6), { rot: 0.08 }]]));
    });
    note(['in America'], t, l + 0.15, 230, 300);
  }],
  ['clean', () => L(7) - 0.06, function clean(t, q) {
    const l = L(7);
    camera(1.18 + 0.05 * q, 540, 860, () => { fridge(t); actor('yank', t, [[l - 0.2, { ...YANK, lid: 0.4, smile: 0.7, ...HIP }], [l, { rot: -0.06, smile: 1.0, lid: 0.5, br: 0.8 }]]); for (const [x, y, d] of [[260, 560, 0], [850, 640, 0.3], [790, 1010, 0.6]]) { const a = (t * 1.5 + d) % 1; G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); for (let i = 0; i < 8; i++) { const r = (i % 2 ? 0.26 : 1) * 80 * Math.sin(a * 3.14), n = i * 0.785; G.lineTo(r * Math.cos(n), r * Math.sin(n)); } G.closePath(); G.fillStyle = '#ffd84d'; G.fill(); line(8); G.restore(); } });
  }],
  ['washesoff', () => L(8) - 0.04, function washesOff(t, q) { // and there goes something
    const l = L(8), m = part(8), slip = ease(t, m(0.45), over(8) + 0.1);
    camera(1.08 + 0.05 * q, 540, 880, () => {
      LOOK.set('tile', t); for (let i = 0; i < 26; i++) { const u = (t * 2.4 + rnd(i)) % 1, x = 260 + 560 * rnd(i + 20); G.beginPath(); G.moveTo(x, 100 + 1000 * u); G.lineTo(x, 170 + 1000 * u); line(16, '#3aa8f0'); }
      const b = actor('yank', t, [[l - 0.2, { ...YANK, bald: 1, lid: 0.95, smile: 0.9, lh: [-0.7, 0.4], rh: [0.7, 0.4] }], [m(0.70), { lid: 0.2, ly: -1, smile: 0, bh: 0.4 }]]);
      G.save(); G.translate(540, 1130); G.scale(1 + 0.5 * slip, 1 - 0.86 * slip); G.translate(-540, -1130); coat(b, 1); G.restore();
    });
    say('HIS COAT', 540, 400, 170 * snap(t - m(0.62)), '#ffe46b', 'Lilita', 54);
  }],
  ['mywhat', () => L(9) - 0.06, function myWhat(t, q) {
    const l = L(9); camera(1.26 + 0.08 * q, 540, 850, () => { fridge(t); actor('yank', t, [[l - 0.2, { ...YANK, lid: 0.3, smile: 0.4 }], [l, { lid: 0, lidB: 0.3, br: 1.1, smile: -0.4, rot: 0.07, bend: 0.06 }]]); });
  }],
  ['born', () => L(10) - 0.05, function born(t, q) { // the coat at work
    const m = part(10), up = snap(t - m(0.10));
    camera(1.0 + 0.05 * q, 540, 880, () => {
      LOOK.set('plum', t); rays(540, 860, t, '#8f50d6', '#5f2a9c');
      const b = actor('brit', t, [[0, { ...BRIT, lh: [-1.05, 0.1], rh: [1.05, 0.1], rg: 'open' }], [m(0.55), { lx: -0.8, lid: 0.35 }], [m(0.8), { lx: 0.8 }]]); if (up > 0) coat(b, Math.min(1, up) * (0.8 + 0.2 * Math.sin(t * 6)));
      if (t > m(0.45)) for (let i = 0; i < 4; i++) { const u = ((t - m(0.45)) * 1.5 + i * 0.27) % 1, d = i % 2 ? 1 : -1, near = 1 - Math.abs(2 * u - 1), x = 540 + d * mix(560, 345, near), y = 720 + i * 110 - 60 * Math.sin(u * 3.14), hitting = near > 0.85; tails(x, y - 20, t, 0.42); place(x, y, 0.42, () => actor('sal', t, [[0, { x: 540, y: 1190, lid: hitting ? 0.9 : 0.1, smile: hitting ? -1 : 1, lh: [-1.4, 0.9], rh: [1.4, 0.9] }]], { sq: hitting ? -0.25 : 0, rot: u > 0.5 ? d * (u - 0.5) * 5 : 0 })); if (hitting) say('BOING', x + d * 60, y - 190, 76, '#fff', 'Lilita', 28); }
    });
    say('A THIN COAT', 540, 300, 150 * snap(t - m(0.22)), '#ffe46b', 'Lilita', 52);
  }],
  ['naked', () => L(11) - 0.05, function naked(t, q) {
    const l = L(11), m = part(11);
    camera(1.12 + 0.10 * q, 540, 870, () => { LOOK.set('love', t); actor('yank', t, [[l - 0.2, { ...YANK, leaf: 1 }], [l, { sq: -0.08, leaf: 1, lid: 0, bh: 1, ba: 0.5, mw: 1.35, loud: 1.35, smile: -0.8, lh: [-0.22, 0.12], rh: [0.26, 0.12] }], [m(0.45), { sq: 0.12, rot: 0.08, lx: 0.8 }], [m(0.75), { rot: -0.08, lx: -0.8 }]]); for (const s of [-1, 1]) { G.save(); G.globalAlpha = 0.6; oval(540 + s * 160, 830, 44, 26); G.fillStyle = '#ff5d73'; G.fill(); G.restore(); } }, 7, t);
  }],
  ['didntsay', () => L(12) - 0.24, function didntSay(t, q) {
    const l = L(12);
    camera(1.18 + 0.05 * q, 540, 850, () => { LOOK.set('tea', t); const b = actor('brit', t, [[l - 0.4, { ...BRIT, lx: 0.9, ly: 0.8, lid: 0.3, rot: 0.08 }], [l, { lx: -0.8, ly: 0.2, lid: 0.45 }], [over(12), { lx: 0.9, ly: 0.8 }]]); const [x, y] = b.at(...b.p.rh); cup(x + 20, y - 40, t); G.save(); G.translate(x + 70, y); LOOK.hand('fist', t); G.restore(); });
  }],
  ['open', () => L(13) - 0.14, function thisOnesOpen(t, q, s) {
    const l = L(13), m = part(13), k = snap(t - s), x = mix(-250, 330, k), y = 1080 - 40 * Math.abs(Math.sin(t * 9));
    camera(1.04 + 0.05 * q, 540, 870, () => {
      LOOK.set('green', t); rays(330, 800, t, '#1fa873', '#17965f'); place(810, 1200, 0.88, () => actor('yank', t, [[s - 0.2, { ...YANK, leaf: 1, lh: [-0.3, 0.12], rh: [0.3, 0.12], lid: 0.2 }], [l, { lx: -0.9, lid: 0, bh: 0.9, rot: 0.14, bend: 0.12, smile: -0.8 }]]));
      tails(x, y - 30, t); actor('sal', t, [[s - 0.2, { x, y, lid: 0, bh: 0.7, smile: 1.3, lh: [-1.4, 0.9], rh: [1.4, 0.9] }], [l, { sq: 0.12, mw: 1.35, loud: 1.3, rh: [1.75, 0.52], rg: 'point', lx: 0.8 }], [m(0.6), { rot: 0.12, lh: [-1.6, 1.2] }]], { x, y });
    }, 5, t);
  }],
  ['again', () => L(14) - 0.05, function again(t) {
    const l = L(14); camera(1.24, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, ba: -0.45, mw: 1.35, loud: 1.35, smile: -0.7, lx: -0.8, lh: [-1.5, 0.52], lg: 'point', rh: [1.0, 0.7], rg: 'fist' }]]); }, 7, t);
  }],
  ['cold', () => L(15) - 0.04, function getInTheCold(t, q) {
    const l = L(15), m = part(15), go = ease(t, m(0.05), m(0.42));
    camera(1.04 + 0.04 * q, 540, 880, () => {
      LOOK.set('mint', t); box(560, 90, 560, 1330, 60, '#dff1ff', LINE + 5); box(590, 130, 500, 1240, 40, '#9fd4f7', LINE - 2); for (const y of [500, 860]) box(590, y, 500, 22, 8, '#fff', LINE - 3); snow(t);
      const x = mix(420, 830, go); place(x, 1230 - 120 * Math.sin(go * 3.14), 0.70, () => actor('yank', t, [[l - 0.2, { ...YANK, leaf: 1, lid: 0, bh: 0.8, rot: 0.2, smile: -0.6, lh: [-1.2, 0.9], rh: [1.2, 0.9] }], [m(0.42), { rot: 0, sq: -0.05, lh: [-0.3, 0.2], rh: [0.3, 0.2] }]]));
      place(mix(180, 280, go), 1230, 0.86, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.8 }], [l, { rot: 0.22, bend: 0.12, mw: 1.35, loud: 1.35, sq: 0.08, lh: [-1.0, 0.6], rh: [1.5, 0.45] }], [m(0.45), { rot: 0, lx: 0, rh: [1.45, 0.75] }]]));
    }, 6, t);
    note(['below 40\u00b0F'], t, m(0.45), 640, 300);
  }],
  ['sleepy', () => over(15) + 0.14, function sleepy(t, q, s) {
    const l = L(16), m = part(16), sink = ease(t, m(0.2), over(16) + 0.2), slow = t * 0.35;
    camera(1.08 + 0.12 * q, 540, 880, () => { fridge(t, 1); snow(t); const y = mix(1040, 1130, sink); tails(560, y - 24, slow, 1); actor('sal', t, [[s - 0.2, { x: 560, y, lid: 0.2, smile: 1, lh: [-1.4, 0.9], rh: [1.4, 0.9] }], [s + 0.3, { lid: 0.5, smile: 0.3, lh: [-1.4, 0.5], rh: [1.4, 0.5], night: 1 }], [m(0.35), { lid: 0.72, rot: 0.10 }], [m(0.8), { lid: 0.98, rot: 0.22, smile: 0.4, lh: [-1.1, 0.1], rh: [1.1, 0.1] }]], { y }); if (t > over(16) - 0.15) for (let i = 0; i < 3; i++) say('z', 740 + i * 66, 700 - i * 90 - 14 * Math.sin(t * 3 + i), (80 + i * 34) * snap(t - over(16) + 0.15 - i * 0.06), '#fff', 'Lilita', 30); });
    note(['asleep, not gone'], t, over(16) - 0.1, 540, 330);
  }],
  ['stay', () => L(17) - 0.05, function stay(t, q) {
    const l = L(17), m = part(17);
    camera(0.98 + 0.05 * q, 560, 880, () => { LOOK.set('mint', t); box(560, 90, 560, 1330, 60, '#f6f9ff', LINE + 5); box(590, 560, 40, 380, 20, '#c5d3ee', LINE - 1); if (t > m(0.45)) { const k = snap(t - m(0.45)); G.save(); G.translate(850, 480); G.rotate(-0.04); G.scale(k, k); box(-210, -170, 420, 340, 30, '#ffd84d', LINE); say('IN MEANS', 0, -30, 84, INK); say('IN', 0, 122, 170, '#e8403a'); G.restore(); } place(300, 1220, 0.92, () => actor('pip', t, [[l - 0.2, { ...PIP, lid: 0.1 }], [l, { rh: [1.3, 0.9], rg: 'point', br: 0.6 }], [m(0.5), { rot: 0.08, rh: [1.45, 0.62], lx: 0.7 }], [m(0.85), { sq: 0.08, lx: 0 }]])); });
  }],
  ['why', () => L(18) - 0.06, function why(t, q) {
    const l = L(18); camera(1.26 + 0.06 * q, 540, 860, () => { fridge(t); snow(t); actor('yank', t, [[l - 0.2, { ...YANK, leaf: 1, lid: 0.3, sq: -0.04, lh: [-0.4, 0.3], rh: [0.4, 0.3] }], [l, { lid: 0.05, br: 0.9, bh: 0.4, rot: -0.07 }]]); });
  }],
  ['sweat', () => L(19) - 0.05, function sweat(t, q) { // warm again, wet, and somebody has noticed
    const l = L(19), m = part(19);
    camera(1.08 + 0.08 * q, 540, 880, () => {
      LOOK.set('stove', t); actor('yank', t, [[l - 0.2, { ...YANK, leaf: 1, sweat: 1, lid: 0.35, ba: 0.4, smile: -0.4, lh: [-1.2, 0.2], rh: [1.0, 0.72] }], [m(0.5), { lx: 0.9, ly: 0.5, lid: 0.05, bh: 0.7, rot: -0.06 }]], { sweat: 1 });
      if (t > m(0.45)) { const k = ease(t, m(0.45), m(0.85)), x = mix(1200, 800, k), y = 900 + 30 * Math.sin(t * 9); tails(x, y - 16, t, 0.55); place(x, y, 0.55, () => actor('sal', t, [[0, { x: 540, y: 1190, lid: 0.3, smile: 1.2, lx: -0.9, lh: [-1.6, 0.6], rh: [1.4, 1.0] }]], { rot: -0.2 })); }
    });
    say('WET EGG', 540, 330, 160 * snap(t - m(0.12)), '#fff', 'Lilita', 52);
  }],
  ['juststay', () => L(20) - 0.14, function justStay(t, q) {
    const l = L(20); camera(1.06 + 0.05 * q, 560, 860, () => { LOOK.set('tea', t); const b = actor('brit', t, [[l - 0.3, { ...BRIT, lx: -0.7 }], [l, { lid: 0.25, br: 0.9, rot: -0.05 }]]); const [x, y] = b.at(...b.p.rh); cup(x + 20, y - 40, t); G.save(); G.translate(x + 70, y); LOOK.hand('fist', t); G.restore(); });
  }],
  ['kept', () => L(21) - 0.05, function kept(t, q) {
    const l = L(21), m = part(21);
    camera(0.92 + 0.05 * q, 570, 870, () => { LOOK.set('tea', t); place(770, 1200, 0.90, () => { const b = actor('brit', t, [[l - 0.2, { ...BRIT, rg: 'open', lx: -0.6 }], [m(0.6), { smile: 0.8, lid: 0.5, sq: 0.06 }]]); if (t > m(0.55)) coat(b, 0.9); }); place(270, 1220, 0.90, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.7 }], [l, { rh: [1.45, 0.55], rg: 'point', smile: 0.7, bh: 0.4 }]])); });
    note(['unwashed, in the UK'], t, l + 0.10, 540, 310);
  }],
  ['borrow', () => L(22) - 0.22, function borrow(t, q, s) { // he has already got hold of the edge
    const l = L(22), m = part(22), pull = ease(t, l, over(22));
    camera(0.90 + 0.08 * q, 545, 870, () => {
      LOOK.set('tea', t); place(800, 1200, 0.92, () => { const b = actor('brit', t, [[s - 0.2, { ...BRIT, rg: 'open', lx: -0.7, smile: 0.4 }], [l, { rot: -0.05 * 1, lid: 0.25, bh: 0.3, smile: 0 }]]); coat(b, 0.9, 0); if (pull > 0) { const [x, y] = b.at(-1.12, 0.46); G.beginPath(); G.moveTo(x, y - 70); G.lineTo(x - 130 * pull, y); G.lineTo(x, y + 70); G.closePath(); G.fillStyle = 'rgba(255,240,150,.6)'; G.fill(); line(20, '#ffe46b'); } });
      place(250, 1200, 0.94, () => actor('yank', t, [[s - 0.2, { ...YANK, lx: 0.8 }], [l, { bh: 0.7, smile: 1.0, rot: -0.08, rh: [1.42, 0.42], rg: 'fist' }], [m(0.6), { rot: -0.14 }]]));
    });
  }],
  ['attached', () => L(23) - 0.10, function attached(t, q) {
    const l = L(23); camera(1.22 + 0.06 * q, 540, 850, () => { LOOK.set('tea', t); const b = actor('brit', t, [[l - 0.3, { ...BRIT, lx: -0.6, lid: 0.3, rg: 'open' }], [l, { lx: 0, lid: 0.55, br: 1.0, smile: 0.2, lh: [-0.5, 0.24], rh: [1.1, 0.14] }]]); coat(b, 0.75 + 0.2 * Math.sin(t * 6)); });
  }],
  ['london', () => L(24) - 0.16, function london(t, q, s) { // packed already
    const l = L(24), m = part(24);
    camera(1.12 + 0.06 * q, 540, 870, () => { LOOK.set('gold', t); rays(540, 860, t * 0.6, '#ffc53d', '#ffb01f'); const b = actor('yank', t, [[s - 0.2, { ...YANK, lid: 0.3, smile: 0 }], [l, { sq: 0.10, mw: 1.3, loud: 1.3, lid: 0, bh: 0.9, smile: 1, lh: [-1.5, 0.95], lg: 'point', rh: [1.35, 0.20], rg: 'fist' }], [m(0.6), { rot: -0.08, lh: [-1.6, 1.05] }]]); const [x, y] = b.at(...b.p.rh); suitcase(x + 40, y + 20); });
  }],
  ['no', () => L(25) - 0.12, function no(t, q, s) { // so Pip is the border now
    const l = L(25), e = over(25);
    camera(0.90 + 0.07 * ease(t, s, END), 570, 880, () => {
      LOOK.set('tea', t);
      place(905, 1190, 0.90, () => { const b = actor('brit', t, [[s - 0.2, { ...BRIT, lx: -0.8, lid: 0.35, rh: [0.9, 0.3], rg: 'open' }], [e + 0.4, { lid: 0.55, smile: 0.5 }]]); void b; });
      const go = ease(t, e + 0.45, e + 1.0); place(mix(170, 250, go), 1190, 0.92, () => { const b = actor('yank', t, [[s - 0.2, { ...YANK, lx: 0.8, bh: 0.7, smile: 0.9, lh: [-1.2, 0.22], lg: 'fist' }], [l, { smile: -0.3, bh: 0.2 }], [e + 0.45, { lx: 0.9, ly: -0.2, smile: 0.5, rot: 0.14 }]]); void b; });
      const k = snap(t - s); place(540, mix(1800, 1300, k), 0.92, () => actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.2, lh: [-1.45, 0.5], rh: [1.45, 0.5] }], [l - 0.03, { lid: 0.48, ba: -0.14, smile: -0.4 }], [e + 0.75, { lx: -0.9, lid: 0.35 }], [e + 1.25, { lx: 0, lid: 0.62 }]]));
      suitcase(mix(130, 215, go), 1330, 0.95);
    });
  }],
];
roll(LIST);
