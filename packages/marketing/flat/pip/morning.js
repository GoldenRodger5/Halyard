/**
 * The Morning After, in the bold cartoon. New Year's Day. Pizza slept on the counter, and not alone.
 * Needs props.js, and xmas.js for the lights. Words and silences are in scene3d/toon_morning.lines.json, facts in facts/pip-n3-morning.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, L, over, part, box, say, place, pin, wrap, note, rays, fridge, tails, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = () => true;

// ── Pizza, and who came with him ──────────────────────────────────────────
const wedge = (v) => (v < 0.80 ? mix(0.16, 0.92, v / 0.80) : v < 0.90 ? 1 : Math.sqrt(Math.max(0, 1 - ((v - 0.90) / 0.10) ** 2 * 0.75)));
const blob = (v) => Math.sqrt(Math.max(0, 1 - ((v - 0.5) / 0.5) ** 2)) * (1 + 0.05 * Math.sin(v * 25));
Object.assign(KIND, { pizza: { w: 290, h: 640, prof: wedge, eye: 0.615, er: 76, gap: 78, mouth: 0.40 }, slice: { w: 290, h: 640, prof: wedge, eye: 0.615, er: 76, gap: 78, mouth: 0.40 }, staph: { w: 215, h: 400, prof: blob, eye: 0.60, er: 66, gap: 68, mouth: 0.30, lash: 1 } });
Object.assign(SKIN, { pizza: ['#f7bf3f', '#dd9420', '#ffe48f'], slice: ['#ffcf4a', '#efa624', '#fff0ad'], staph: ['#b57bff', '#8748d6', '#e3c9ff'] });
const topping = (b) => { wrap(b, 0.80, 1.1, '#c97a34'); for (const [u, v, r] of [[-0.62, 0.71, 40], [0.70, 0.45, 36], [0.02, 0.16, 34], [-0.50, 0.36, 30]]) { const [x, y] = b.at(u, v); oval(x, y, r, r * 0.92); G.fillStyle = '#e23b34'; G.fill(); line(LINE - 4); oval(x - 10, y - 8, 7, 7); G.fillStyle = '#ff8a7a'; G.fill(); } };
LOOK.inside.pizza = topping; LOOK.inside.slice = topping;
const hat = (k = 1) => { const edge = () => { G.beginPath(); G.moveTo(-78, 12); G.lineTo(4, -176); G.lineTo(80, 8); G.quadraticCurveTo(0, 40, -78, 12); G.closePath(); }; G.scale(k, k); edge(); G.fillStyle = '#ff4d9d'; G.fill(); G.save(); G.clip(); for (const y of [-20, -78, -132]) { G.beginPath(); G.moveTo(-90, y + 8); G.lineTo(90, y - 10); line(18, '#ffd84d'); } G.restore(); edge(); line(LINE); };
LOOK.over.pizza = (b) => { if (!b.p.off) pin(b, 0.35, 0.97, () => { G.rotate(0.38); hat(); }); };
LOOK.over.staph = (b) => pin(b, 0, 0.13, () => { box(-104, -38, 208, 84, 12, '#fff', LINE - 3); say('STAPH', 0, 28, 64, '#8748d6'); });
LOOK.over.sal = (b) => { if (b.p.mayor) { pin(b, 0, 0.95, () => { box(-70, -150, 140, 150, 10, INK, LINE - 2); box(-70, -50, 140, 34, 0, '#e8325a', 0); box(-116, -16, 232, 30, 15, INK, LINE - 2); }); trace([b.at(-0.95, 0.42), b.at(0.5, -0.02)], false); line(58); line(40, '#ffd84d'); } };
Object.assign(WALL, { harsh: ['#ffd36b', '#ffc648', '#e08a2a'], hush: ['#7f8fb8', '#7f8fb8', '#56648c'] });
PLAIN.push('harsh', 'hush');

// ── The scene of it ───────────────────────────────────────────────────────
const crate = (y = 1180) => { poly([[120, y], [960, y], [1030, y + 150], [50, y + 150]], '#e9c48e'); G.beginPath(); G.moveTo(120, y); G.lineTo(960, y); G.lineTo(1030, y + 150); G.lineTo(50, y + 150); G.closePath(); line(LINE + 2); box(50, y + 146, 980, 62, 10, '#cf9f62', LINE + 1); };
const lid = (y = 1180) => { poly([[120, y], [960, y], [920, y - 560], [160, y - 560]], '#d9ad72'); G.beginPath(); G.moveTo(120, y); G.lineTo(960, y); G.lineTo(920, y - 560); G.lineTo(160, y - 560); G.closePath(); line(LINE + 2); say('PIZZA', 540, y - 400, 130, '#e23b34'); };
const sun = (t) => { LOOK.set('harsh', t); G.save(); G.globalAlpha = 0.35; for (let i = 0; i < 5; i++) poly([[980, 60], [-300, 300 + i * 420], [-300, 480 + i * 420]], '#fff7d0'); G.restore(); };
const germ = (x, y, k, t, i, pose = {}, opt = {}) => place(x, y, k, () => actor('sal', t, [[0, { x: 540, y: 1190, lid: 0.15, smile: 1, lh: [-1.4, 0.7], rh: [1.4, 0.7], ...pose }]], { rot: 0.10 * Math.sin(t * 8 + i), ...opt }));
const bag = (x, y, k, c) => { G.save(); G.translate(x, y); G.scale(k, k); G.beginPath(); G.roundRect(-44, -150, 88, 60, 24); line(LINE + 2); box(-120, -110, 240, 180, 24, c, LINE + 1); for (const s of [-1, 1]) box(s * 70 - 14, -110, 28, 180, 0, '#ffffff55', 0); G.restore(); };
const toxin = (x, y, r, t, i) => { G.save(); G.translate(x, y + 8 * Math.sin(t * 4 + i)); oval(0, 0, r, r * 0.9); G.fillStyle = '#ff5dc8'; G.fill(); line(LINE - 2); box(-r * 0.75, -r * 0.42, r * 0.66, r * 0.42, 8, INK, 0); box(r * 0.09, -r * 0.42, r * 0.66, r * 0.42, 8, INK, 0); G.beginPath(); G.moveTo(-r * 0.7, -r * 0.34); G.lineTo(r * 0.7, -r * 0.34); line(8); G.beginPath(); G.moveTo(-r * 0.3, r * 0.34); G.quadraticCurveTo(0, r * 0.52, r * 0.34, r * 0.28); line(9); G.restore(); };
const clock = (x, y, r, h) => { G.save(); G.translate(x, y); G.scale(r / 190, r / 190); oval(0, 0, 190, 190); G.fillStyle = '#fff'; G.fill(); line(LINE + 6); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; G.beginPath(); G.moveTo(146 * Math.cos(a), 146 * Math.sin(a)); G.lineTo(168 * Math.cos(a), 168 * Math.sin(a)); line(12); } for (const [n, w, a] of [[86, 26, h / 12 * 6.283], [138, 18, h * 6.283]]) { G.beginPath(); G.moveTo(0, 0); G.lineTo(n * Math.sin(a), -n * Math.cos(a)); line(w); } G.restore(); };
const juice = (x, y, a) => { G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); G.moveTo(20, -120); G.lineTo(52, -200); line(22); line(9, '#ff5d73'); poly([[-54, -110], [54, -110], [40, 60], [-40, 60]], '#7bd13f'); G.beginPath(); G.moveTo(-54, -110); G.lineTo(54, -110); G.lineTo(40, 60); G.lineTo(-40, 60); G.closePath(); line(LINE - 1); G.restore(); };
const BED = { x: 540, y: 1230, floor: 4000 };
/** Pizza, sitting up in the box he slept in. */
const inBox = (t, keys, opt, between) => { lid(); const b = actor('pizza', t, keys, opt); if (between) between(b); crate(); return b; };

const LIST = [
  ['wake', 0, function wake(t) {
    const l = L(0), m = part(0), up = ease(t, m(0.35), m(0.95));
    camera(mix(1.0, 1.06, ease(t, 0, over(0))), 540, 880, () => { sun(t); lid();
      G.save(); G.beginPath(); G.rect(-400, -400, 1900, 1640); G.clip(); G.translate(mix(230, 0, up), mix(170, 0, up)); G.translate(540, 1180); G.rotate(mix(-1.22, -0.10, up)); G.translate(-540, -1180);
      actor('pizza', t, [[0, { ...BED, lid: 0.99, smile: -0.5, ba: 0.3, lh: [-0.4, 0.42], rh: [1.0, 0.3] }], [l + 0.15, { lid: 0.72, lx: 0.5 }], [m(0.6), { lid: 0.55, lh: [-1.0, 0.3] }]]); G.restore(); crate(); });
  }],
  ['slept', () => L(1) - 0.04, function sleptOut(t) {
    const l = L(1), m = part(1);
    camera(1.20, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, mw: 1.3, loud: 1.3, bh: 0.8, lh: [-1.4, 0.65], rh: [1.4, 0.65] }], [m(0.6), { rot: 0.07, rh: [1.35, 0.35], rg: 'point' }]]); });
  }],
  ['home', () => L(2) - 0.18, function goHome(t) {
    const l = L(2), m = part(2);
    camera(1.10, 540, 860, () => { sun(t); inBox(t, [[l - 0.3, { ...BED, lid: 0.6, lx: 0.5, smile: -0.2, lh: [-1.1, 0.35], rh: [1.1, 0.35] }], [l, { lx: -0.4, rot: 0.04 }], [m(0.6), { ly: 0.6, lid: 0.7 }]]); });
  }],
  ['fine', () => L(3) - 0.04, function itsFine(t) {
    const l = L(3), m = part(3);
    camera(1.20, 540, 850, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.7, smile: 0.7, lh: [-1.4, 0.55], rh: [1.4, 0.55] }], [m(0.5), { lx: 0.8, rot: 0.08 }], [m(0.85), { lx: -0.8 }]]); });
  }],
  ['college', () => L(4) - 0.16, function college(t, q) {
    const l = L(4), m = part(4);
    camera(1.08 + 0.05 * q, 540, 800, () => { sun(t); inBox(t, [[l - 0.3, { ...BED, lid: 0.5, smile: 0.3, lh: [-1.1, 0.35], rh: [1.1, 0.35] }], [l, { ly: -0.7, lid: 0.4 }], [m(0.55), { smile: 0.9, br: 0.8, rh: [0.35, 0.30], lx: 0.2, ly: -0.2 }]]); });
  }],
  ['alone', () => L(5) - 0.24, function wereYouAlone(t, q) {
    const l = L(5);
    camera(1.26 + 0.05 * q, 540, 830, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.4, { ...PIP, ...HIP, lid: 0.1 }], [l, { lid: 0.42, br: 0.9, ba: -0.1, rot: 0.06, smile: -0.4 }]]); });
  }],
  ['yes', () => L(6) - 0.30, function yes(t) {
    const l = L(6);
    camera(1.12, 540, 790, () => { sun(t); inBox(t, [[l - 0.5, { ...BED, lid: 0.3, lx: 0, smile: 0, lh: [-1.1, 0.35], rh: [1.1, 0.35] }], [l - 0.05, { lx: 0.95, lid: 0.35 }], [over(6) + 0.1, { lx: -0.95 }]]); });
  }],
  ['morning', () => L(7) - 0.10, function goodMorning(t, q, s) { // up from under the covers
    const l = L(7), up = snap(t - s);
    camera(1.02, 575, 850, () => { sun(t); inBox(t, [[l - 0.3, { ...BED, x: 440, lid: 0.3, lx: -0.9, smile: -0.2, lh: [-1.1, 0.35], rh: [1.1, 0.35] }], [l + 0.1, { lx: 0.95, lid: 0, bh: 0.8, smile: -0.8 }]], {}, () => place(790, mix(1500, 1260, up), 0.80, () => actor('sal', t, [[s, { x: 540, y: 1190, lid: 0.4, smile: 1, lh: [-1.4, 0.4], rh: [1.4, 1.0] }], [l + 0.1, { lid: 0.1 }]]))); });
  }],
  ['again', () => L(8) - 0.04, function youAgain(t) {
    const l = L(8);
    camera(1.28, 540, 840, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.15, mw: 1.4, loud: 1.4, bh: 0.7, ba: -0.4, rh: [1.35, 0.55], rg: 'point', lh: [-1.35, 0.7] }]]); }, 9, t);
  }],
  ['one', () => L(9) - 0.04, function oneGuy(t) {
    const l = L(9);
    camera(1.08, 540, 820, () => { sun(t); inBox(t, [[l - 0.2, { ...BED }], [l, { sq: 0.1, mw: 1.2, loud: 1.2, bh: 0.8, ba: 0.4, lid: 0.1, lh: [-1.2, 0.75], rh: [1.2, 0.95], rg: 'point' }]]); });
  }],
  ['midnight', () => L(10) - 0.14, function atMidnight(t, q) {
    const l = L(10), m = part(10);
    camera(1.14 + 0.05 * q, 540, 860, () => { LOOK.set('green', t); clock(800, 470, 130, 0); place(520, 1230, 1.40, () => actor('sal', t, [[l - 0.3, { x: 540, y: 1190, lid: 0.4, smile: 0.6, ...HIP }], [l, { rot: -0.06, br: 0.8 }], [m(0.6), { lid: 0.99, rot: 0.05, rh: [1.4, 0.8], rg: 'point' }]])); });
  }],
  ['double', () => over(10) + 0.10, function weDouble(t, q, s) { // one, two, four, eight, and then nobody is counting
    const e = L(12) - s, u = clamp((t - s) / e), step = Math.min(3, Math.floor(u * 4.6)), n = 2 ** step, tick = snap(t - s - step * e / 4.6);
    camera(1.0, 540, 880, () => { LOOK.set('green', t); clock(540, 430, 150, step / 3 + 0.02 * (1 - tick));
      const rows = { 1: [[540, 1240, 1.0]], 2: [[320, 1240, 0.92], [760, 1240, 0.92]], 4: [[180, 1240, 0.72], [420, 1240, 0.72], [660, 1240, 0.72], [900, 1240, 0.72]], 8: [[180, 1000, 0.66], [420, 1000, 0.66], [660, 1000, 0.66], [900, 1000, 0.66], [180, 1290, 0.70], [420, 1290, 0.70], [660, 1290, 0.70], [900, 1290, 0.70]] }[n];
      rows.forEach(([x, y, k], i) => germ(x, y + 30 * Math.abs(Math.sin(t * 9 + i)) * -1, k * (0.6 + 0.4 * tick), t, i, { lh: [-1.3, 0.95], rh: [1.3, 0.95] }));
      G.save(); G.translate(900, 450); G.scale(tick, tick); say('x' + n, 0, 40, 170, '#ffd84d', 'Lilita', 36); G.restore(); });
  }],
  ['eight', () => L(12) - 0.04, function eightOfYou(t) {
    const l = L(12), m = part(12);
    camera(1.18, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, mw: 1.3, loud: 1.3, bh: 0.8, lid: 0, lh: [-1.35, 0.85], rh: [1.35, 0.85] }], [m(0.6), { lx: 0.7, lh: [-0.85, 0.85], rh: [0.85, 0.85] }]]); });
  }],
  ['mayor', () => L(13) - 0.12, function mayor(t, q) {
    const l = L(13);
    camera(1.02 + 0.06 * q, 540, 880, () => { sun(t); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const x = ((i * 220 + r * 90 + t * 160 * (r % 2 ? 1 : -1)) % 1320 + 1320) % 1320 - 120; germ(x, 830 + r * 150 - 26 * Math.abs(Math.sin(t * 9 + i)), 0.44 + 0.06 * r, t, i + r * 3); }
      place(540, 1330, 1.10, () => actor('sal', t, [[l - 0.3, { x: 540, y: 1190, mayor: 1, lid: 0.4, smile: 0.8, lh: [-1.5, 0.75], rh: [1.18, 0.12], rg: 'hip' }], [l + 0.4, { lh: [-1.5, 0.95] }]])); });
  }],
  ['wave', () => L(14) - 0.04, function microwave(t) {
    const l = L(14), m = part(14);
    camera(1.00, 510, 870, () => { LOOK.set('sack', t); place(700, 1220, 0.94, () => actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.8, lx: -0.8, lh: [-1.35, 0.42], lg: 'point', rh: [1.35, 0.8] }], [m(0.55), { rot: -0.06 }]]));
      G.save(); G.translate(235, 1080); G.rotate(-0.03); box(-250, -190, 470, 340, 34, '#dfe6f2', LINE + 3); box(-215, -150, 300, 260, 24, '#ffd84d', LINE - 1); G.save(); G.globalAlpha = 0.5 + 0.4 * Math.sin(t * 20); box(-190, -125, 250, 210, 18, '#fff3a8', 0); G.restore(); box(110, -140, 84, 60, 10, '#1b1f3d', LINE - 4); for (const y of [-40, 20, 80]) box(120, y, 64, 34, 10, '#9fb0cf', LINE - 5); G.restore(); });
  }],
  ['sure', () => L(15) - 0.14, function sureMe(t) {
    const l = L(15), m = part(15);
    camera(1.18, 540, 860, () => { LOOK.set('green', t); place(520, 1230, 1.40, () => actor('sal', t, [[l - 0.3, { x: 540, y: 1190, lid: 0.45, smile: 0.4, ...HIP }], [m(0.25), { lh: [-0.3, 0.12], lg: 'open', bh: 0.4 }], [m(0.55), { lh: [-1.18, 0.12], lg: 'hip', rh: [1.45, 0.55], rg: 'point', lx: 0.9, rot: 0.06 }]])); });
  }],
  ['staph', () => over(15) + 0.16, function hiImStaph(t, q, s) { // she packed for a week
    const l = L(16), go = ease(t, s, s + 0.55);
    camera(1.06 + 0.06 * q, 540, 880, () => { LOOK.set('pink', t); for (const [x, y, k, c] of [[190, 1290, 1.0, '#5cc4ff'], [190, 1110, 0.86, '#ffd84d'], [180, 955, 0.7, '#ff5d73'], [890, 1290, 1.0, '#1fa873'], [900, 1110, 0.86, '#ff8a3d'], [890, 955, 0.7, '#7b3fc0']]) bag(x, y, k, c);
      place(mix(1400, 540, go), 1270, 1.30, () => actor('staph', t, [[s, { x: 540, y: 1190, ...HIP, lid: 0.3, smile: 0.6 }], [l, { rh: [1.4, 0.95], rg: 'open', bh: 0.5, smile: 0.9, rot: -0.05 }]])); });
  }],
  ['staff', () => L(17) - 0.08, function imStaff(t) {
    const l = L(17), m = part(17);
    camera(1.22, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { lid: 0.3, ba: -0.3, bh: 0.2, smile: -0.5, lh: [-1.3, 0.5] }], [m(0.35), { sq: 0.12, mw: 1.3, loud: 1.3, rh: [0.30, 0.20], rg: 'point', lid: 0.1, bh: 0.6 }]]); });
  }],
  ['toxins', () => L(18) - 0.14, function toxins(t) {
    const l = L(18), m = part(18);
    camera(1.04, 540, 870, () => { LOOK.set('pink', t); place(540, 1250, 1.30, () => actor('staph', t, [[l - 0.3, { x: 540, y: 1190, ...HIP, lid: 0.35, smile: 0.5 }], [m(0.10), { rh: [1.35, 0.55], rg: 'open', lx: 0.6 }]])); [[250, 1230, 66], [850, 1240, 72], [940, 1080, 54]].forEach(([x, y, r], i) => { const k = snap(t - m(0.18 + 0.07 * i)); if (k > 0.02) toxin(x, y, r * k, t, i); }); });
  }],
  ['heat', () => part(18)(0.45), function heat(t, q) { // the same three, in the microwave, having a nice time
    camera(1.0 + 0.05 * q, 540, 880, () => { G.fillStyle = '#dfe6f2'; G.fillRect(-300, -300, 1700, 2600); box(60, 420, 960, 900, 60, '#ffd84d', LINE + 6); G.save(); G.globalAlpha = 0.35 + 0.25 * Math.sin(t * 18); box(100, 460, 880, 820, 46, '#fff3a8', 0); G.restore(); for (let i = 0; i < 5; i++) { G.beginPath(); for (let j = 0; j <= 12; j++) G.lineTo(180 + i * 180 + 26 * Math.sin(j * 1.1 - t * 8 + i), 1240 - j * 58); line(13, '#ff8a3d'); } oval(540, 1180, 400, 66); G.fillStyle = '#bfe0ff'; G.fill(); line(LINE); toxin(300, 1050, 120, t, 0); toxin(560, 1010, 150, t, 1); toxin(810, 1060, 110, t, 2); });
  }],
  ['dj', () => L(19) - 0.04, function djays(t) {
    const l = L(19);
    camera(1.08, 540, 810, () => { sun(t); inBox(t, [[l - 0.2, { ...BED }], [l, { sq: 0.1, mw: 1.3, loud: 1.3, bh: 0.8, ba: 0.4, lid: 0, lx: 0.8, lh: [-0.8, 0.95], rh: [0.8, 0.95] }]]); });
  }],
  ['limit', () => L(20) - 0.04, function theLimit(t) { // the one fact
    const l = L(20), m = part(20);
    camera(1.06, 540, 880, () => { LOOK.set('pip', t); place(560, 1290, 0.98, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.6, ba: -0.2, lh: [-1.35, 0.95], lg: 'point', rh: [1.35, 0.3] }], [m(0.38), { lh: [-1.2, 0.2], rh: [1.35, 0.9], rg: 'open' }], [m(0.72), { rh: [1.40, 0.42], rg: 'point', lx: 0.8, rot: 0.06 }]])); });
    note(t < m(0.70) ? ['2 hours out'] : ['2 hours out,', 'then the fridge'], t, m(0.04), 540, 330);
  }],
  ['over', () => over(20) + 0.42, function partyOver(t, q, s) { // the quiet one
    const l = L(21), off = t > s + 0.38;
    camera(1.08 + 0.10 * q, 540, 850, () => { LOOK.set('hush', t); const b = inBox(t, [[s - 0.2, { ...BED, lid: 0.45, ly: 0.4, smile: -0.4, ba: 0.4, lh: [-1.1, 0.35], rh: [1.1, 0.35] }], [s + 0.12, { rh: [0.62, 0.92], rg: 'fist' }], [s + 0.42, { rh: [0.55, 0.12], sq: -0.05 }], [l, { ly: 0.7 }], [l + 1.0, { ly: 0.1, lx: -0.5 }]], { off: off ? 1 : 0 }, (o) => { if (off) { const [x, y] = o.at(...o.p.rh); G.save(); G.translate(x + 6, y + 40); G.rotate(0.25); hat(0.8); G.restore(); } }); void b; });
  }],
  ['ever', () => L(22) - 0.30, function nobodyEver(t) {
    const l = L(22);
    camera(1.24, 540, 850, () => { LOOK.set('hush', t); actor('pip', t, [[l - 0.5, { ...PIP, lid: 0.35, ba: 0.4, bh: 0.3, smile: -0.3, lh: [-0.4, 0.08], rh: [0.4, 0.08] }], [l, { lx: -0.4, ly: 0.4 }], [over(22), { lid: 0.99 }]]); });
  }],
  ['eleven', () => over(22) + 0.36, function wentHome(t, q, s) { // nine hours' sleep
    const l = L(23);
    camera(1.06 + 0.05 * q, 540, 870, () => { fridge(t); for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.7, r = 1 + 0.4 * Math.sin(t * 5 + i); G.save(); G.translate(540 + 420 * Math.cos(a), 800 + 420 * Math.sin(a)); G.scale(r, r); poly([[0, -34], [9, -9], [34, 0], [9, 9], [0, 34], [-9, 9], [-34, 0], [-9, -9]], '#fff'); G.restore(); }
      actor('slice', t, [[s, { x: 540, y: 1170, floor: 1230, lid: 0.45, smile: 0.8, rh: [1.25, 0.60], rg: 'fist', lh: [-1.18, 0.30], lg: 'hip' }], [l, { lid: 0.3, br: 0.8, rot: -0.04 }], [over(23), { lid: 0.5, rh: [0.95, 0.52] }]], { held: (_b, _l, [x, y]) => juice(x + 4, y - 26, -0.08) }); });
  }],
  ['nerd', () => L(24) - 0.24, function nerd(t) {
    const l = L(24);
    camera(1.12, 540, 780, () => { sun(t); inBox(t, [[l - 0.4, { ...BED, lid: 0.5, lx: 0.8, smile: -0.5, lh: [-1.1, 0.35], rh: [1.1, 0.35] }], [l, { lid: 0.62, lx: 0.3, br: 0.6 }]], { off: 1 }); });
  }],
  ['room', () => L(25) - 0.36, function whichRoom(t, q, s) { // they have found the sock drawer
    const l = L(25);
    camera(0.97, 555, 880, () => { LOOK.set('pip', t); for (const [x, y, k, c] of [[110, 1010, 0.8, '#ffd84d'], [960, 1030, 0.8, '#ff5d73'], [860, 1000, 0.62, '#5cc4ff']]) bag(x, y, k, c); [[230, 1010, 0.52], [420, 960, 0.46], [700, 965, 0.48], [900, 960, 0.44]].forEach(([x, y, k], i) => germ(x, y - 20 * Math.abs(Math.sin(t * 7 + i)), k, t, i));
      place(420, 1290, 0.96, () => actor('pip', t, [[s, { ...PIP, lid: 0.2, lx: 0, smile: -0.2 }], [l + 0.15, { lx: 0.95, lid: 0.05, bh: 0.6 }]])); place(845, 1330, 0.92, () => actor('sal', t, [[s, { x: 540, y: 1190, lid: 0.3, lx: -0.8, smile: 0.9, lh: [-1.5, 0.6], rh: [1.18, 0.12], rg: 'hip' }], [l, { rot: -0.08, bh: 0.5 }]])); });
  }],
  ['no', () => over(25) + 0.18, function checkout(t, q, s) {
    const l = L(26), e = over(26);
    camera(mix(1.06, 0.98, ease(t, l + 0.2, e + 0.9)), 540, 870, () => { LOOK.set('pip', t); const out = ease(t, l + 0.2, e + 0.9); [[170, 1060, 0.6], [330, 1000, 0.5], [760, 1000, 0.5], [930, 1060, 0.62]].forEach(([x, y, k], i) => germ(x, y + 260 * (1 - out) - 26 * Math.abs(Math.sin(t * 8 + i)), k, t, i, { lh: [-1.3, 0.95], rh: [1.3, 0.95] }));
      place(540, 1250, 1.0, () => actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.1, bh: 0.6, lx: 0.8 }], [l - 0.05, { lid: 0.48, bh: 0, ba: -0.14, smile: -0.4, lx: 0.6, ...HIP, rh: [1.35, 0.60], rg: 'point' }], [e + 0.25, { lx: 0, ...HIP }], [e + 0.7, { lx: -0.9 }], [e + 1.25, { lx: 0.9 }], [e + 1.8, { lx: 0, lid: 0.99 }]])); });
  }],
];
roll(LIST);
