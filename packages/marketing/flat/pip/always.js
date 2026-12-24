/**
 * It's Always the Egg, in the bold cartoon. The cook's hand is sick, and everybody looks at Pip.
 * Needs props.js and xmas.js. Words and silences are in scene3d/toon_always.lines.json, facts in facts/pip-x1-always.md.
 */
/* global inFist, ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, spring, L, over, part, box, say, place, pin, wrap, note, rays, confetti, drops, cook, ladle, gift, count, tails, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true;

const DOUGH = '#e9c48e';
const lash = LOOK.over.sal; LOOK.over.sal = (b, t) => { lash?.(b, t); if (b.p.ski) { pin(b, 0, 0.90, () => { G.beginPath(); G.moveTo(-112, 10); G.quadraticCurveTo(-90, -120, 0, -124); G.quadraticCurveTo(90, -120, 112, 10); G.closePath(); G.fillStyle = '#3f8cff'; G.fill(); line(LINE - 1); box(-124, -18, 248, 50, 25, '#fff', LINE - 2); oval(0, -132, 34, 34); G.fillStyle = '#fff'; G.fill(); line(LINE - 3); }); wrap(b, 0.13, 0.24, '#e8403a'); } };
const inSack = LOOK.inside.sack; LOOK.inside.sack = (b, t) => { inSack?.(b, t); };

/** The sickbed: pillow, hand, thermometer, blanket. */
function sickbed(t, x = 640, y = 900) {
  box(x - 330, y - 480, 780, 700, 60, '#8f4a28', LINE + 4); box(x - 270, y - 200, 660, 330, 110, '#fff', LINE + 2);
  const shiver = 5 * Math.sin(t * 34) * (Math.sin(t * 2.3) > 0.2);
  G.save(); G.translate(x + 40 + shiver, y - 10); cook(-10, -150, -1.42 + 0.03 * Math.sin(t * 2), 0.98, 'droop', { sick: 1, long: 700 });
  // a thermometer, tucked under the thumb, and an ice pack
  G.save(); G.translate(-150, -250); G.rotate(-0.7); box(-20, -190, 40, 220, 20, '#fff', LINE - 2); box(-8, -160, 16, 170, 8, '#e8403a', 0); oval(0, 24, 26, 26); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 4); G.restore();
  G.restore();
  for (let i = 0; i < 3; i++) { G.beginPath(); for (let j = 0; j <= 8; j++) G.lineTo(x - 210 + i * 230 + 20 * Math.sin(j * 1.1 - t * 4 + i * 2), y - 400 - j * 24); line(22); line(9, '#7da32a'); }
  G.beginPath(); G.moveTo(x - 400, y + 130); G.quadraticCurveTo(x, y + 60, x + 520, y + 130); G.lineTo(x + 560, y + 1000); G.lineTo(x - 440, y + 1000); G.closePath(); G.fillStyle = '#6f7fe0'; G.fill(); line(LINE + 3); for (const d of [-220, 60, 330]) { G.beginPath(); G.moveTo(x + d, y + 190); G.quadraticCurveTo(x + d + 40, y + 300, x + d - 10, y + 420); line(9, '#4c5bbd'); }
}
const doughBowl = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); G.beginPath(); G.moveTo(-330, 0); G.bezierCurveTo(-300, -150, -120, -110, -60, -160); G.bezierCurveTo(40, -220, 160, -130, 330, 0); G.closePath(); G.fillStyle = DOUGH; G.fill(); line(LINE); for (const [u, v] of [[-180, -60], [-60, -100], [70, -120], [190, -60], [10, -45]]) { oval(u, v, 24, 20); G.fillStyle = '#5a2b14'; G.fill(); line(6); } G.beginPath(); G.moveTo(-380, -10); G.lineTo(380, -10); G.quadraticCurveTo(350, 330, 130, 340); G.lineTo(-130, 340); G.quadraticCurveTo(-350, 330, -380, -10); G.closePath(); G.fillStyle = '#5cc4ff'; G.fill(); line(LINE + 3); box(-400, -44, 800, 62, 30, '#8fd8ff', LINE + 1); G.restore(); };
const bin = (x, y, k, open) => { G.save(); G.translate(x, y); G.scale(k, k); if (open > 0.02) { oval(0, -520, 250, 60); G.fillStyle = '#120c22'; G.fill(); line(LINE + 2); } poly([[-250, -520], [250, -520], [205, 0], [-205, 0]], '#8fa0bf'); G.beginPath(); G.moveTo(-250, -520); G.bezierCurveTo(-240, -446, 240, -446, 250, -520); G.lineTo(205, 0); G.lineTo(-205, 0); G.closePath(); G.fillStyle = '#8fa0bf'; G.fill(); line(LINE + 3); for (const d of [-110, 0, 110]) { G.beginPath(); G.moveTo(d * 1.1, -420); G.lineTo(d * 0.9, -50); line(12, '#5f7096'); } box(-150, -330, 300, 120, 16, '#fff', LINE - 2); say('TRASH', 0, -240, 90, '#e8325a'); G.save(); G.translate(250, -540); G.rotate(1.25 * open); G.beginPath(); G.moveTo(-540, 10); G.quadraticCurveTo(-250, -130, 30, 10); G.closePath(); G.fillStyle = '#b7c5de'; G.fill(); line(LINE + 2); box(-290, -90, 80, 34, 14, '#5f7096', LINE - 3); G.restore(); G.restore(); };
/** One bulb, one table. */
function grill(t) { LOOK.set('lamp', t); poly([[470, 100], [610, 100], [1050, 1240], [30, 1240]], '#ffe9a8'); G.beginPath(); G.moveTo(540, -400); G.lineTo(540, 20); line(14); G.beginPath(); G.moveTo(390, 110); G.quadraticCurveTo(540, -90, 690, 110); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE + 2); oval(540, 112, 60, 36); G.fillStyle = '#fff7c2'; G.fill(); line(LINE - 3); }
const table = (y = 1190) => { box(-200, y, 1500, 74, 12, '#c98a4b', LINE + 2); poly([[-200, y + 74], [1300, y + 74], [1300, 2400], [-200, 2400]], '#12262e'); };
/** Flour comes off him whenever he moves. */
const dust = (x, y, t, n = 7) => { for (let i = 0; i < n; i++) { const u = (t * 0.35 + i / n) % 1; G.save(); G.globalAlpha = 0.8 * (1 - u); oval(x + (rnd(i) - 0.5) * 620, y - 260 * u, 16 + 20 * u, 14 + 18 * u); G.fillStyle = '#fff'; G.fill(); G.restore(); } };
const cloud = (x, y, q, r = 1) => { if (q <= 0 || q > 1.1) return; for (let i = 0; i < 14; i++) { const a = i * 0.45, d = (90 + 330 * snap(q)) * (0.6 + 0.5 * rnd(i)) * r, k = clamp(1.25 - q * 1.05); oval(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 - 90 * q, 105 * k * r, 96 * k * r); G.fillStyle = '#fff'; G.fill(); line(LINE - 2); } };
const FLOUR = { x: 540, y: 1200, lh: [-1.1, 0.2], rh: [1.1, 0.2] };
const sway = (t, a) => ({ rot: a * Math.sin(t * 9) });

const LIST = [
  ['sick', 0, function sick(t) {
    camera(mix(0.98, 1.05, ease(t, 0, over(0))), 560, 850, () => { LOOK.set('sick', t); sickbed(t, 660, 880);
      place(225, 1310, 0.76, () => actor('bruno', t, [[0, { ...PIP, lid: 0, bh: 0.9, ba: 0.4, smile: -0.8, lx: 0.8, ly: 0.4, sq: 0.06, lh: [-0.85, 0.86], rh: [0.9, 0.86] }], [part(0)(0.55), { lh: [-0.88, 0.8], rh: [0.88, 0.8], rot: -0.08 }]], { mw: 1.3, loud: 1.3 })); });
  }],
  ['eat', () => L(1) - 0.05, function whatDidItEat(t) {
    const l = L(1);
    camera(1.22, 540, 850, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.05, bh: 0.6 }], [l, { sq: 0.08, mw: 1.2, loud: 1.2, lh: [-1.18, 0.12], lg: 'hip', rh: [1.35, 0.6], rot: 0.05 }]]); });
  }],
  ['dough', () => L(2) - 0.18, function cookieDough(t) {
    const l = L(2), m = part(2);
    camera(1.14, 540, 830, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [l, { rh: [1.4, 0.45], rg: 'open', rot: -0.04 }], [m(0.28), { lid: 0.7, rot: 0.03 }]]); });
  }],
  ['lick', () => part(2)(0.42), function straightOff(t, q, s) { // last night, in happier times
    const u = ease(t, s, s + 0.7);
    camera(1.0 + 0.04 * q, 540, 860, () => { LOOK.set('night', t); const y = mix(900, 700, u) + 6 * Math.sin(t * 5), x = 800; // the bowl end goes in the dough, and comes out loaded
      cook(x, y, -2.75, 0.86, 'fist', { flip: -1, hold: inFist(x, y, -2.75, 0.86, -1, () => { G.save(); G.translate(x - 80, y - 33); G.rotate(-2.10); ladle(0, 0, 0, 1.15, 130); G.translate(0, -402); oval(0, 6, 60, 80); G.fillStyle = DOUGH; G.fill(); line(LINE - 2); for (const [u2, v] of [[-24, -26], [22, 8], [-14, 44]]) { oval(u2, v, 15, 13); G.fillStyle = '#5a2b1a'; G.fill(); line(6); } G.restore(); }) }); doughBowl(400, 1160, 0.95); if (u > 0.5) for (const [x, y2] of [[250, 520], [330, 400], [180, 390]]) say('\u2665', x, y2 + 10 * Math.sin(t * 6 + x), 100, '#ff5d73', 'Lilita', 26); });
  }],
  ['itwas', () => L(3) - 0.20, function itWasTheEgg(t, q) {
    const l = L(3), m = part(3);
    camera(1.16 + 0.10 * q, 540, 840, () => { LOOK.set('red', t); actor('pearl', t, [[l - 0.4, { ...PIP, lid: 0.35, lx: -0.6, lh: [-1.18, 0.12], lg: 'hip', rh: [1.0, 0.15] }], [m(0.55), { lx: 0.95, lid: 0.48, ba: -0.2, rh: [1.42, 0.52], rg: 'point', rot: 0.05 }]]); });
  }],
  ['stare', () => over(3) + 0.08, function everybodyLooks(t, q, s) {
    camera(0.98 + 0.05 * q, 540, 880, () => { LOOK.set('red', t); for (const [who, x, y, k, d] of [['pearl', 175, 1080, 0.66, 0], ['milk', 540, 930, 0.66, 0.05], ['bruno', 905, 1080, 0.66, 0.1]]) place(x, y, k, () => actor(who, t, [[s - 0.2, { ...PIP, ...HIP, y: 1190, floor: 1300, lid: 0.3, lx: 0, ly: 0 }], [s + d, { lid: 0.45, ba: -0.3, lx: x < 500 ? 0.6 : x > 600 ? -0.6 : 0, ly: -0.8, smile: -0.5 }]]));
      place(540, 1400, 0.66, () => actor('pip', t, [[s, { ...PIP, y: 1190, floor: 1300, lid: 0, bh: 0.6, lx: -0.8, smile: 0.1, lh: [-0.9, 0.15], rh: [0.9, 0.15] }], [s + 0.26, { lx: 0.8 }]])); });
  }],
  ['why', () => L(4) - 0.05, function whyAlways(t) {
    const l = L(4), m = part(4);
    camera(1.22, 540, 850, () => { LOOK.set('pip', t, 'bare'); rays(540, 760, t, '#2fcabb', '#189a90'); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.14, mw: 1.35, loud: 1.35, bh: 0.7, ba: 0.3, smile: -0.6, lh: [-1.4, 0.85], rh: [1.4, 0.85] }], [m(0.55), { rot: 0.08, lh: [-1.35, 0.5], rh: [1.35, 0.6] }]]); }, 9, t);
  }],
  ['because', () => L(5) - 0.03, function because(t) {
    const l = L(5);
    camera(1.24, 540, 850, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.7, ba: -0.2, lx: 0.7, rh: [1.42, 0.55], rg: 'point', lh: [-1.3, 0.7] }]]); });
  }],
  ['youre', () => L(6) - 0.03, function youreAnEgg(t) {
    const l = L(6), m = part(6), n = L(7);
    camera(1.02, 540, 880, () => { LOOK.set('gold', t);
      place(830, 1240, 0.92, () => actor('bruno', t, [[l - 0.2, { ...PIP, lx: -0.8, lid: 0.2 }], [m(0.6), { ly: -0.9, lx: 0, lid: 0.1, bh: 0.6, smile: -0.2 }], [n - 0.06, { ly: 0, lx: -0.7, sq: 0.13, mw: 1.35, loud: 1.4, bh: 1, ba: 0.5, lh: [-0.85, 0.86], rh: [0.85, 0.86] }]]));
      place(265, 1240, 0.92, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.8 }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, lx: 0.9, rot: 0.06, lh: [-1.2, 0.15], lg: 'hip' }], [m(0.35), { rh: [1.25, 0.50], rg: 'point', ba: -0.3 }], [n - 0.05, { lid: 0.45, sq: 0 }]])); });
  }],
  ['trash', () => L(8) - 0.20, function trashCan(t, q, s) {
    const l = L(8), m = part(8);
    camera(1.0 + 0.04 * q, 560, 880, () => { LOOK.set('plum', t); bin(790, 1330, 1.15, snap(t - m(0.55)) * 1.0); place(290, 1290, 0.92, () => actor('pearl', t, [[s, { ...PIP, lid: 0.45, lx: -0.2, ...HIP }], [m(0.45), { lx: 0.9, rh: [1.30, 0.40], rg: 'open', lid: 0.55 }]])); });
  }],
  ['wait', () => L(9) - 0.04, function waitOneMinute(t) {
    const l = L(9), m = part(9);
    camera(1.0, 540, 830, () => { LOOK.set('red', t, 'bare'); rays(540, 800, t, '#f0505f', '#cc2c42'); // standing on the edge of it
      const ledge = 1010, b = 0.5 + 0.5 * Math.sin(t * 9); oval(540, 1030, 420, 90); G.fillStyle = '#120c22'; G.fill(); line(LINE + 3);
      place(540, ledge + 20, 0.86, () => actor('pip', t, [[l - 0.2, { ...PIP, y: 1070, floor: 1190 }], [l, { sq: 0.10, mw: 1.35, loud: 1.35, bh: 0.9, ba: 0.4, lid: 0, lh: [-1.5, 0.7], rh: [1.5, 0.7] }], [m(0.18), { rh: [1.3, 0.9], rg: 'point', lh: [-1.45, 0.5] }], [m(0.5), { ba: -0.2, rot: -0.05, rh: [0.35, 0.22], rg: 'point' }]], { rot: 0.05 * Math.sin(t * 7) * (1 - b * 0.3) }));
      G.beginPath(); G.moveTo(120, 1030); G.bezierCurveTo(140, 1150, 940, 1150, 960, 1030); G.lineTo(890, 2200); G.lineTo(190, 2200); G.closePath(); G.fillStyle = '#8fa0bf'; G.fill(); line(LINE + 4); box(330, 1200, 420, 170, 20, '#fff', LINE); say('TRASH', 540, 1330, 130, '#e8325a'); });
    const k = snap(t - m(0.18)); if (k > 0.02) { G.save(); G.translate(210, 330); G.scale(k, k); G.rotate(-0.06); oval(0, 0, 150, 150); G.fillStyle = '#fff'; G.fill(); line(LINE + 5); say('1:00', 0, 34, 108, '#e8325a'); G.restore(); }
  }],
  ['butter', () => L(10) - 0.20, function butterWhere(t) {
    const l = L(10), m = part(10), a = L(11), b2 = L(12), c = L(13);
    const face2 = t > a - 0.12 && t < b2 - 0.05 || t > c - 0.12;
    camera(face2 ? 1.16 : 1.0, face2 ? 670 : 540, face2 ? 900 : 860, () => { grill(t);
      place(265, 1190, 0.90, () => actor('pip', t, [[l - 0.3, { ...PIP, y: 1070, floor: 1190, lx: 0.9, lid: 0.2 }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, ba: -0.4, rot: 0.10, lh: [-1.2, 0.2], lg: 'hip', rh: [1.3, 0.55], rg: 'point' }], [a - 0.1, { rot: 0.03, sq: 0, lid: 0.3, rh: [1.0, 0.10], rg: 'open' }], [b2 - 0.04, { rot: 0.12, lid: 0.4, br: 0.8 }]]));
      const low = 0.10 + 0.12 * ease(t, l, over(13)); // less of him every time we look
      G.beginPath(); G.ellipse(760, 1186, 330 + 260 * low, 30, 0, 0, 7); G.fillStyle = '#ffe066'; G.fill(); line(LINE);
      place(760, 1186, 0.98, () => actor('butter', t, [[l - 0.3, { x: 540, y: 1190, lx: -0.7, lid: 0.35, smile: -0.2, ba: 0.2, lh: [-1.15, 0.30], rh: [1.15, 0.30] }], [a, { lid: 0.55, ly: -0.2 }], [b2, { lid: 0.4 }], [c, { lid: 0.65, lx: 0.2, ly: 0.5, ba: 0.4 }]], { wide: 1 + low * 0.6, h: 1 }));
      for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i * 0.33) % 1; oval(600 + i * 150, 830 + 340 * u * u, 13, 19); G.fillStyle = '#ffe066'; G.fill(); line(7); } table(); });
  }],
  ['quiet', () => over(13) + 0.22, function veryQuiet(t, q, s) {
    const l = L(14), m = part(14);
    camera(1.04 + 0.05 * q, 540, 870, () => { grill(t); place(830, 1130, 0.62, () => actor('sack', t, [[s, { ...FLOUR, lid: 0.2, lx: -0.5, smile: 0.5 }], [m(0.35), { lx: -0.9, bh: 0.6, smile: 0.1 }], [m(0.8), { lx: 0.9, ly: -0.5 }]]));
      place(360, 1240, 1.0, () => actor('pip', t, [[s, { ...PIP, lx: -0.6, lid: 0.3, ...HIP }], [l, { lx: 0.9, lid: 0.45, rot: 0.05 }], [m(0.5), { br: 0.9 }]])); });
  }],
  ['asks', () => L(15) - 0.20, function nobodyAsks(t, q) {
    const l = L(15);
    camera(1.12 + 0.05 * q, 540, 870, () => { LOOK.set('sack', t, 'bare'); actor('sack', t, [[l - 0.3, { ...FLOUR, lid: 0.3, lx: 0.5 }], [l, { ba: 0.5, bh: 0.3, smile: -0.4, ly: -0.3, lh: [-0.80, 0.42], rh: [0.80, 0.42] }]]); dust(540, 1180, t); });
  }],
  ['asking', () => L(16) - 0.16, function okayAsking(t) {
    const l = L(16);
    camera(1.26, 540, 840, () => { LOOK.set('lamp', t); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.35, ...HIP }], [part(16)(0.5), { lid: 0.2, ba: 0.15, rot: 0.07, bend: 0.06 }]]); });
  }],
  ['raw', () => L(17) - 0.50, function ifIWasRaw(t, q, s) { // the slow one
    const l = L(17), m = part(17);
    camera(mix(1.02, 1.42, ease(t, s, over(17) + 0.3)), 540, mix(880, 850, q), () => { LOOK.set('hush', t, 'bare'); actor('sack', t, [[s, { ...FLOUR, lid: 0.55, ly: 0.7, lx: 0, smile: -0.4, ba: 0.4, lh: [-0.80, 0.42], rh: [0.80, 0.42] }], [m(0.10), { ly: 0.1, lid: 0.3 }], [m(0.80), { lid: 0.12, ly: -0.1, ba: 0.1, smile: 0.3 }]]); dust(540, 1180, t, 5); });
  }],
  ['israw', () => L(18) - 0.06, function flourIsRaw(t) {
    const l = L(18), m = part(18);
    camera(1.26, 540, 850, () => { G.fillStyle = '#e8325a'; G.fillRect(-400, -400, 1900, 2800); rays(540, 820, t, '#ff5d73', '#e8325a'); actor('pip', t, [[l - 0.2, { ...PIP, lid: 0 }], [l, { sq: 0.18, mw: 1.5, loud: 1.5, bh: 1, ba: 0.4, lid: 0, lh: [-0.90, 0.84], rh: [0.90, 0.84] }], [m(0.6), { lh: [-1.4, 0.8], rh: [1.4, 0.8] }]]); }, 12, t);
  }],
  ['field', () => L(19) - 0.06, function inAField(t) { // when he was wheat
    const l = L(19), m = part(19), plop = m(0.80);
    camera(1.0, 540, 880, () => { LOOK.set('field', t); oval(880, 330, 110, 110); G.fillStyle = '#ffd84d'; G.fill(); line(LINE);
      poly([[-300, 900], [1400, 860], [1400, 2400], [-300, 2400]], '#e9b23c'); for (let i = 0; i < 26; i++) { const x = -80 + i * 50, y = 1000 + 60 * rnd(i), a = 0.10 * Math.sin(t * 3 + i * 0.6); G.save(); G.translate(x, y + 260); G.rotate(a); G.beginPath(); G.moveTo(0, 0); G.lineTo(0, -300); line(18); line(8, '#c98a1e'); for (let j = 0; j < 4; j++) for (const s of [-1, 1]) { oval(s * 16, -250 - j * 34, 14, 24, s * 0.5); G.fillStyle = '#ffd84d'; G.fill(); line(7); } G.restore(); }
      place(540, 1330, 1.0, () => actor('sack', t, [[l - 0.2, { ...FLOUR }], [l, { sq: 0.10, mw: 1.3, loud: 1.3, bh: 0.6, ba: 0.5, smile: -0.4, lh: [-1.35, 0.6], rh: [1.35, 0.6] }], [m(0.42), { ly: -0.95, rh: [1.3, 1.0], rg: 'point' }], [plop + 0.12, { lid: 0.99, sq: -0.12, ba: -0.4, smile: -1 }]]));
      for (let i = 0; i < 4; i++) { const x = mix(-150, 1250, ((t - l) * 0.30 + i * 0.24 + 0.15) % 1), y = 330 + 70 * i % 190 + 24 * Math.sin(t * 5 + i), f = Math.sin(t * 17 + i); if (t > m(0.30)) { G.beginPath(); G.moveTo(x - 80, y - 60 * f); G.quadraticCurveTo(x - 30, y - 30, x, y); G.quadraticCurveTo(x + 30, y - 30, x + 80, y - 60 * f); line(30); oval(x, y + 6, 34, 24); G.fillStyle = INK; G.fill(); poly([[x + 30, y], [x + 62, y + 10], [x + 30, y + 16]], '#ff8a3d'); } }
      if (t > m(0.62)) { const u = clamp((t - m(0.62)) / (plop - m(0.62))); if (u < 1) { oval(560, mix(420, 760, u * u), 20, 30); G.fillStyle = '#fff'; G.fill(); line(9); } else { G.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.283, r = (i % 2 ? 74 : 48) * snap(t - plop); G.lineTo(560 + r * 1.3 * Math.cos(a), 758 + r * 0.7 * Math.sin(a)); } G.closePath(); G.fillStyle = '#fff'; G.fill(); line(LINE - 3); } } });
  }],
  ['small', () => L(20) - 0.24, function smallWorld(t, q, s) { // out of the top of him
    const l = L(20), k = snap(t - l + 0.12);
    camera(0.96, 540, 800, () => { LOOK.set('sack', t, 'bare');
      if (k > 0.02) place(540, mix(1060, 760, k), 0.92, () => actor('sal', t, [[s, { x: 540, y: 1190, lid: 0.1, smile: 1.2, bh: 0.6, lh: [-1.5, 1.0], rh: [1.5, 1.0] }]], { ...sway(t, 0.10), mw: 1.3, loud: 1.3 }));
      place(540, 1300, 1.0, () => actor('sack', t, [[s, { ...FLOUR, lid: 0.2, smile: -0.2 }], [l - 0.12, { sq: -0.12, lid: 0, bh: 1, ly: 0.95, smile: -0.8, ba: 0.5 }]])); cloud(540, 700, t - l + 0.12, 0.9); });
  }],
  ['inthe', () => L(21) - 0.03, function inTheFlour(t) {
    const l = L(21);
    camera(1.26, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.15, mw: 1.4, loud: 1.4, bh: 0.8, ba: -0.4, rh: [1.38, 0.62], rg: 'point', lh: [-1.35, 0.75] }]]); }, 9, t);
  }],
  ['winter', () => L(22) - 0.05, function winterPlace(t) {
    const l = L(22), m = part(22);
    camera(1.0, 540, 870, () => { LOOK.set('ice', t); poly([[-300, 700], [200, 420], [560, 760], [900, 380], [1400, 800], [1400, 2400], [-300, 2400]], '#dff1ff'); // hills of flour, and a small chalet
      G.save(); G.translate(830, 900); box(-150, -130, 300, 230, 8, '#a5552a', LINE); poly([[-200, -120], [0, -290], [200, -120]], '#fff'); G.beginPath(); G.moveTo(-200, -120); G.lineTo(0, -290); G.lineTo(200, -120); G.closePath(); line(LINE); box(-44, -40, 88, 140, 8, '#ffd84d', LINE - 3); G.restore();
      poly([[-300, 1000], [1400, 960], [1400, 2400], [-300, 2400]], '#fff'); G.beginPath(); G.moveTo(-300, 1000); G.quadraticCurveTo(540, 900, 1400, 970); line(LINE);
      for (let i = 0; i < 20; i++) { const u = (t * 0.25 + rnd(i)) % 1; oval(1080 * rnd(i + 9) + 30 * Math.sin(t + i), 1500 * u, 12, 12); G.fillStyle = '#fff'; G.fill(); line(4, '#9fc8e8'); }
      place(420, 1290, 1.30, () => actor('sal', t, [[l - 0.2, { x: 540, y: 1190, ski: 1, lid: 0.35, smile: 1, ...HIP }], [m(0.35), { rh: [1.55, 0.75], rg: 'open', br: 0.7, rot: -0.05 }]])); });
  }],
  ['even', () => L(23) - 0.16, function evenNoEgg(t) { // the one fact
    const l = L(23), m = part(23);
    camera(1.04, 540, 890, () => { LOOK.set('pip', t); place(720, 1270, 0.90, () => actor('pip', t, [[l - 0.3, { ...PIP, lx: -0.6 }], [l, { sq: 0.10, mw: 1.25, loud: 1.25, bh: 0.6, ba: -0.1, lx: -0.8, lh: [-1.3, 0.35], lg: 'point', rh: [1.3, 0.7] }], [m(0.55), { lx: 0, rh: [0.55, 0.20], rg: 'point', lh: [-1.25, 0.6], lg: 'open' }]])); doughBowl(260, 1230, 0.66);
      if (t > m(0.45)) place(270, 1090, 0.42, () => actor('sal', t, [[l, { x: 540, y: 1190, lid: 0.2, smile: 1.2, lh: [-1.4, 1], rh: [1.4, 1] }]], sway(t, 0.12))); });
    note(t < m(0.25) ? ['raw dough'] : ['raw dough,', 'even with no egg'], t, m(0.02), 540, 330);
  }],
  ['bake', () => L(24) - 0.20, function bakeIt(t) {
    const l = L(24);
    camera(1.14, 540, 830, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [l, { rh: [1.38, 0.55], rg: 'point', rot: -0.04, lid: 0.4 }]]); });
  }],
  ['oven', () => part(24)(0.44), function oven(t, q, s) {
    const l = L(25), e = over(25), pop = e + 0.10;
    camera(1.0 + 0.04 * q, 540, 880, () => { LOOK.set('stove', t); box(70, 330, 940, 1010, 50, '#dfe6f2', LINE + 5); box(130, 390, 820, 100, 30, '#b7c5de', LINE); for (const x of [230, 380, 700, 850]) { oval(x, 440, 32, 32); G.fillStyle = '#fff'; G.fill(); line(LINE - 3); } box(150, 540, 780, 720, 40, '#ff7a2f', LINE + 2); G.save(); G.globalAlpha = 0.4 + 0.2 * Math.sin(t * 14); box(180, 570, 720, 660, 30, '#ffd84d', 0); G.restore();
      box(170, 1120, 740, 26, 10, '#5f7096', LINE - 4); for (const x of [270, 540, 810]) { oval(x, 1100, 110, 42 + 8 * q); G.fillStyle = '#dca061'; G.fill(); line(LINE - 1); for (const d of [-46, 6, 50]) { oval(x + d, 1090 + d * 0.1, 13, 10); G.fillStyle = '#5a2b14'; G.fill(); } }
      if (t < pop) place(540, 1085, 0.86, () => actor('sal', t, [[s, { x: 540, y: 1190, lid: 0.1, ba: 0.4, smile: -0.4, bh: 0.6, lh: [-1.2, 0.5], rh: [1.2, 0.5] }], [l - 0.05, { lid: 0.6, ba: -0.1, bh: 0, smile: -0.6, ...HIP }]])); else cloud(540, 900, t - pop, 0.6);
      G.beginPath(); G.moveTo(190, 610); G.lineTo(330, 580); line(20, '#fff'); box(230, 1275, 620, 34, 17, '#5f7096', LINE - 2); });
  }],
  ['not', () => L(26) - 0.10, function notAlways(t) {
    const l = L(26), m = part(26);
    camera(1.18, 540, 850, () => { LOOK.set('gold', t); actor('pip', t, [[l - 0.3, { ...PIP }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.7, smile: 0.9, lh: [-1.35, 0.95], rh: [1.35, 0.95] }], [m(0.55), { rot: 0.07 }]]); });
  }],
  ['some', () => L(27) - 0.24, function sometimes(t) {
    const l = L(27);
    camera(1.0, 540, 870, () => { LOOK.set('gold', t); place(290, 1200, 0.94, () => actor('milk', t, [[l - 0.4, { x: 540, ...FRONT, lid: 0.45, lx: 0.8, ...HIP }], [l, { lid: 0.6, rot: 0.04, br: 0.6 }]])); place(810, 1270, 0.90, () => actor('pip', t, [[l - 0.4, { ...PIP, smile: 0.9, lx: -0.7, bh: 0.6, lh: [-1.3, 0.8], rh: [1.3, 0.8] }], [part(27)(0.6), { smile: -0.4, lid: 0.4, bh: 0, lh: [-1.1, 0.1], rh: [1.1, 0.1], sq: -0.06 }]])); });
  }],
  ['give', () => over(27) + 0.42, function theSpoon(t, q, s) { // it is still a bit green. It gets out of bed for this
    const l = L(28), come = ease(t, s + 0.1, s + 1.15), took = t > l - 0.35, sp = [mix(1300, 770, come), mix(420, 800, come)];
    camera(1.0 + 0.07 * q, 540, 870, () => { LOOK.set('hush', t, 'bare'); poly([[380, -400], [800, -400], [860, 1300], [40, 1300]], '#6464a8');
      const has = ease(t, l - 0.35, l + 0.05), hand = [mix(sp[0], 740, has), mix(sp[1], 860, has)], back = ease(t, l + 0.05, l + 0.9);
      if (!took) cook(sp[0] + 60, sp[1] - 60, 2.55, 0.74, 'fist', { sick: 0.4, flip: -1, hold: inFist(sp[0] + 60, sp[1] - 60, 2.55, 0.74, -1, () => ladle(sp[0] - 10, sp[1] + 10, 0.12, 0.9, 170)) });
      else cook(sp[0] + 60 + 620 * back, sp[1] - 60 - 420 * back, 2.55, 0.74, 'open', { sick: 0.4, flip: -1 });
      place(360, 1290, 0.98, () => actor('pip', t, [[s, { ...PIP, lid: 0.15, lx: 0.9, ly: 0.8, bh: 0.6, smile: 0, lh: [-1.0, 0.15], rh: [1.0, 0.15] }], [l - 0.5, { rh: [1.2, 0.5], rg: 'open' }], [l - 0.33, { rg: 'fist' }], [l, { lid: 0.1, ly: 0.4, ba: 0.4, smile: 0.4 }]], took ? { grab: { r: [540 + (hand[0] - 360) / 0.98, 1190 + (hand[1] - 1290) / 0.98] }, held: (b, _l, r) => ladle(...r, 0.12, 0.92, 170) } : {})); });
  }],
  ['never', () => L(29) - 0.24, function neverLets(t) {
    const l = L(29);
    camera(1.22, 540, 850, () => { LOOK.set('hush', t); actor('bruno', t, [[l - 0.4, { ...PIP, lid: 0.05, lx: 0.8, bh: 0.6, smile: -0.1 }], [l, { ba: 0.4, lh: [-0.4, 0.12], rh: [0.4, 0.12] }]]); });
  }],
  ['lickit', () => L(30) - 0.40, function dontLickIt(t, q, s) {
    const l = L(30);
    camera(1.0, 540, 860, () => { LOOK.set('green', t); place(850, 1200, 0.90, () => actor('milk', t, [[s, { x: 540, ...FRONT, lid: 0.45, lx: -0.8, ...HIP }], [l, { lid: 0.62, rot: -0.04 }]]));
      place(265, 1270, 0.92, () => actor('pip', t, [[s, { ...PIP, lid: 0.3, smile: 1, lx: 0.4, ly: 0.2, rh: [0.98, 0.34], rg: 'fist', lh: [-1.18, 0.12], lg: 'hip' }], [l + 0.1, { lx: 0.9 }], [over(30) - 0.1, { rh: [1.22, 0.30], lx: 0.3, smile: 0, lid: 0.2 }]], { held: (b, _l, r) => ladle(...r, 0.12, 0.9, 170) })); });
  }],
  ['grudge', () => L(31) - 0.34, function noHardFeelings(t, q) {
    const l = L(31), m = part(31), up = snap(t - m(0.52));
    camera(1.04 + 0.08 * q, 540, 880, () => { LOOK.set('night', t); actor('sack', t, [[l - 0.4, { ...FLOUR, lid: 0.45, ba: -0.45, smile: -0.4 }], [l, { smile: 0.9 }], [m(0.5), { lid: 0.35, smile: 1.2, lh: [-0.80, 0.06], lg: 'fist', rh: [0.80, 0.06], rg: 'fist' }]], up > 0.02 ? { held: (b, a, r) => { const [x, y] = [(a[0] + r[0]) / 2, (a[1] + r[1]) / 2]; gift(x, y + 140, 0.60 * Math.min(1.05, up), 0, ''); } } : {}); dust(540, 1180, t, 5); });
  }],
  ['year', () => L(32) - 0.95, function whatYear(t, q, s) {
    const l = L(32), lift = ease(t, s + 0.35, l) * 0.9, shut = 0.10 * Math.sin(t * 30) * (t < s + 0.35);
    camera(1.08 + 0.10 * q, 540, 940, () => { LOOK.set('night', t); G.save(); G.translate(540, 1240); G.rotate(shut * 0.3); G.translate(-540, -1240);
      gift(540, 1240, 1.45, lift, 'PIP', () => { const o = ease(t, l - 0.35, l - 0.1), w = 0.6 * mouthTalk(t); for (const d of [-1, 1]) { oval(d * 82, -400, 52, Math.max(4, 48 * o)); G.fillStyle = '#ffd84d'; G.fill(); line(LINE - 4); oval(d * 82, -400, 14, Math.max(2, 34 * o)); G.fillStyle = INK; G.fill(); } void w; }); G.restore();
      if (t > s + 0.35) for (let i = 0; i < 6; i++) { const u = clamp((t - s - 0.35) * 0.8 - i * 0.06); if (u > 0 && u < 1) { G.save(); G.globalAlpha = 0.7 * (1 - u); oval(240 + i * 120, 760 - 170 * u, 50 + 40 * u, 40 + 30 * u); G.fillStyle = '#b8aecb'; G.fill(); G.restore(); } } });
  }],
  ['no', () => L(33) - 0.30, function receipt(t, q, s) {
    const l = L(33), e = over(33);
    camera(mix(1.16, 1.02, ease(t, l + 0.2, e + 0.9)), 540, 870, () => { LOOK.set('pip', t); gift(850, 1300, 0.62, 0.35 + 0.1 * Math.sin(t * 5), 'PIP', () => { for (const d of [-1, 1]) { oval(d * 82, -400, 50, 40); G.fillStyle = '#ffd84d'; G.fill(); line(LINE - 4); oval(d * 82 - 18, -400, 14, 30); G.fillStyle = INK; G.fill(); } });
      place(400, 1270, 1.0, () => actor('pip', t, [[s, { ...PIP, lid: 0.05, lx: 0.9, bh: 0.7, smile: -0.2, rh: [1.12, 0.32], rg: 'fist', lh: [-1.18, 0.12], lg: 'hip' }], [l - 0.05, { lid: 0.3, bh: 0.2, ba: 0.15, smile: -0.3, lx: 0.9, lh: [-1.35, 0.55], lg: 'open' }], [e + 0.6, { lx: 0, lid: 0.5, bh: 0, ba: -0.14, lh: [-1.18, 0.12], lg: 'hip' }], [e + 1.3, { lid: 0.99 }], [e + 1.6, { lid: 0.5, lx: 0.9 }]], { held: (b, _l, r) => ladle(...r, 0.10, 0.85, 170) })); });
  }],
];
const mouthTalk = (t) => mouthOf(t, 'cake'); // eslint-disable-line no-undef
roll(LIST);
