/**
 * Don't Microwave the Egg, in the bold cartoon. Pearl thinks it is a stage, Bruno is right for once, and the closest one has to run.
 * Needs props.js and xmas.js. Follows spaghetti.js and leads into coffee.js. Words and silences are in scene3d/toon_microwave.lines.json, facts in facts/pip-x6-microwave.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, LIT, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, mouthOf, rnd, snap, egg, L, over, part, box, say, place, pin, wrap, rays, confetti, drops, cook, inFist, ladle, micro, crease, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = () => false; // later the same night
LIT.push('onion');

Object.assign(WALL, { stage: ['#ffd76b', '#ffe08a', '#e0a030'], blaze: ['#ff9a3d', '#ffb25c', '#d9691a'] });
PLAIN.push('stage', 'blaze');
LOOK.over.milk = crease;

// ── Popcorn, before and after ─────────────────────────
const puffy = (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) ** 0.8 * (0.96 + 0.08 * Math.sin(v * 22 + 1));
Object.assign(KIND, {
  corn: { w: 225, h: 540, prof: (v) => (v < 0.62 ? mix(0.30, 1, Math.sin(Math.min(1, v / 0.62) * 1.57)) * Math.min(1, 0.55 + v * 6) : Math.sqrt(Math.max(0, 1 - ((v - 0.62) / 0.38) ** 2.4))), eye: 0.63, er: 68, gap: 74, mouth: 0.40 },
  popped: { w: 262, h: 580, prof: puffy, eye: 0.58, er: 72, gap: 76, mouth: 0.38 },
});
Object.assign(SKIN, { corn: ['#ffc42e', '#e39512', '#ffe78a'], popped: ['#fffaf0', '#e8d9b8', '#ffffff'] });
const helmet = (b, u) => { // a stunt rider's: white, one red stripe, one star
  const q = []; for (let i = 0; i <= 12; i++) { const v = u + (1.06 - u) * Math.sin(i / 12 * 1.57), w = 1.06 * Math.cos(i / 12 * 1.57); q.push(b.at(w * 1.04, v)); } const l = []; for (let i = 12; i >= 0; i--) { const v = u + (1.06 - u) * Math.sin(i / 12 * 1.57), w = 1.06 * Math.cos(i / 12 * 1.57); l.push(b.at(-w * 1.04, v)); }
  trace([...q, ...l]); G.fillStyle = '#fff'; G.fill(); line(LINE); { const m = []; for (let i = 0; i <= 8; i++) { const a = -1.12 + i * 0.28; m.push(b.at(a, u + 0.015 - 0.02 * (1 - a * a))); } trace(m, false); line(40); trace(m, false); line(20, '#e8403a'); } pin(b, 0, u + 0.135, () => { G.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.57 + i * 0.6283, r = i % 2 ? 17 : 40; G.lineTo(r * Math.cos(a), r * Math.sin(a)); } G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 5); });
};
LOOK.inside.corn = (b) => { const q = [b.at(-1.2, 0.17), b.at(-0.5, 0.21), b.at(0, 0.17), b.at(0.5, 0.21), b.at(1.2, 0.17), b.at(1.2, -0.1), b.at(-1.2, -0.1)]; trace(q); G.fillStyle = '#fff3cf'; G.fill(); line(LINE - 4); };
LOOK.over.corn = (b) => { helmet(b, 0.775); pin(b, 0, 0.135, () => { G.rotate(-0.03); box(-138, -42, 276, 84, 14, '#fffaf0', LINE - 3); say('POPCORN', 0, 23, 62, '#e8325a'); }); };
LOOK.inside.popped = (b) => { for (const [u, v, r, a] of [[-0.62, 0.72, 56, 0.4], [0.60, 0.78, 50, 2.0], [-0.70, 0.30, 52, 5.2], [0.72, 0.34, 54, 3.6], [0.02, 0.92, 46, 1.4]]) { const [x, y] = b.at(u, v); G.beginPath(); G.arc(x, y, r, a, a + 2.4); line(9, '#d9b56a'); } const [x, y] = b.at(0, 0.03); oval(x, y, 80, 34); G.fillStyle = '#e39512'; G.fill(); };
LOOK.over.popped = (b) => pin(b, 0, 0.14, () => { G.rotate(-0.03); box(-138, -42, 276, 84, 14, '#fffaf0', LINE - 3); say('POPCORN', 0, 23, 62, '#e8325a'); });

// ── Things ────────────────────────────────────────────────────────────────
const spoon = (_b, _l, r) => ladle(...r, 0.12, 0.85, 170), BRAVE = { rh: [1.12, 0.32], rg: 'fist' };
/** Somebody standing on the turntable of micro(). */
const within = (k, draw) => (x, y) => { G.save(); G.translate(x, y); G.scale(k, k); G.translate(-540, -1190); draw(); G.restore(); };
/** Inside it: a warm wall, a round glass floor that turns, and a lamp. */
function stage(t, { hot = 0, spin = 0 } = {}) {
  LOOK.set(hot > 0.5 ? 'blaze' : 'stage', t); G.save(); G.globalAlpha = 0.45; poly([[420, -400], [660, -400], [1010, 1230], [70, 1230]], '#fffbe0'); G.restore();
  oval(540, 1250, 470, 96); G.fillStyle = '#bfe6ff'; G.fill(); line(LINE + 3); oval(540, 1242, 380, 68); line(8, '#fff'); for (let i = 0; i < 6; i++) { const a = i * 1.047 + spin * 2.2; G.beginPath(); G.moveTo(540 + 250 * Math.cos(a), 1244 + 44 * Math.sin(a)); G.lineTo(540 + 420 * Math.cos(a), 1244 + 80 * Math.sin(a)); line(8, '#fff'); }
}
const glass = () => { G.save(); G.globalAlpha = 0.10; for (let i = -6; i < 36; i++) { G.beginPath(); G.moveTo(i * 42, -400); G.lineTo(i * 42, 2300); line(7); } for (let i = -8; i < 52; i++) { G.beginPath(); G.moveTo(-300, i * 42); G.lineTo(1400, i * 42); line(7); } G.restore(); };
const wisps = (x, y, t, n = 5, w = 100) => { for (let i = 0; i < n; i++) { const u = (t * 0.55 + i / n) % 1; G.save(); G.globalAlpha = 0.85 * (1 - u); oval(x + (i - (n - 1) / 2) * w + 26 * Math.sin(t * 2 + i), y - 260 * u, 30 + 34 * u, 28 + 30 * u); G.fillStyle = '#fff'; G.fill(); line(6, '#c9d4ea'); G.restore(); } };
const flake = (x, y, r, a = 0) => { G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); for (let i = 0; i <= 20; i++) { const an = i / 20 * 6.283, q = r * (1 + 0.22 * Math.sin(an * 5)); G.lineTo(q * Math.cos(an), q * Math.sin(an)); } G.closePath(); G.fillStyle = '#fffaf0'; G.fill(); line(LINE - 4); oval(0, r * 0.2, r * 0.3, r * 0.2); G.fillStyle = '#ffc42e'; G.fill(); G.restore(); };
const bucket = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); for (let i = 0; i < 11; i++) flake(-190 + (i % 6) * 76 + (i > 5 ? 38 : 0), -190 - (i > 5 ? 62 : 0) + 10 * Math.sin(i * 3), 54, i); G.beginPath(); G.moveTo(-230, -190); G.lineTo(230, -190); G.lineTo(180, 190); G.lineTo(-180, 190); G.closePath(); G.fillStyle = '#fff'; G.fill(); G.save(); G.clip(); for (let i = -2; i <= 2; i++) poly([[i * 92 - 24, -190], [i * 92 + 24, -190], [i * 74 + 20, 190], [i * 74 - 20, 190]], '#e8403a'); G.restore(); G.beginPath(); G.moveTo(-230, -190); G.lineTo(230, -190); G.lineTo(180, 190); G.lineTo(-180, 190); G.closePath(); line(LINE + 2); G.restore(); };
/** An egg cut open to look in: `q` 0..1 turns its water to steam, `push` swells it. */
function cutaway(x, y, k, t, q, push) {
  G.save(); G.translate(x + push * 7 * Math.sin(t * 60), y); G.scale(k * (1 + 0.07 * push), k * (1 + 0.05 * push)); const shell = (s) => { G.beginPath(); G.moveTo(0, -230 * s); G.bezierCurveTo(125 * s, -230 * s, 190 * s, -20 * s, 178 * s, 76 * s); G.bezierCurveTo(164 * s, 220 * s, -164 * s, 220 * s, -178 * s, 76 * s); G.bezierCurveTo(-190 * s, -20 * s, -125 * s, -230 * s, 0, -230 * s); G.closePath(); };
  shell(1); G.fillStyle = '#f0a765'; G.fill(); line(LINE); shell(0.86); G.fillStyle = push > 0.3 ? '#ffd0c2' : '#fffdf6'; G.fill(); line(LINE - 5); oval(0, 74, 74, 66); G.fillStyle = '#ffb01f'; G.fill(); line(LINE - 5);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, dx = 104 * Math.cos(a), dy = 20 + 122 * Math.sin(a) * (Math.sin(a) < 0 ? 1.0 : 0.75), s = clamp(q * 1.7 - i * 0.1);
    if (s < 0.5) { G.beginPath(); G.moveTo(dx, dy - 28); G.quadraticCurveTo(dx + 26, dy + 12, dx, dy + 18); G.quadraticCurveTo(dx - 26, dy + 12, dx, dy - 28); G.closePath(); G.fillStyle = '#5cc4ff'; G.fill(); line(7); } else { const r = 24 + 14 * push + 5 * Math.sin(t * 9 + i); for (const [ox, oy, m] of [[-0.6, 0.1, 0.75], [0.6, 0.1, 0.75], [0, -0.3, 1]]) { oval(dx * 0.92 + ox * r, dy * 0.92 + oy * r, r * m, r * m); G.fillStyle = '#fff'; G.fill(); line(6, '#6b7ba8'); } } }
  G.restore();
  if (push > 0.05) for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, r0 = 262 * k + 10 * Math.sin(t * 12), r1 = r0 + 58 * push * k; G.beginPath(); G.moveTo(x + r0 * Math.cos(a), y + r0 * Math.sin(a)); G.lineTo(x + r1 * Math.cos(a), y + r1 * Math.sin(a)); line(15, '#e8325a'); }
}
const streaks = (t) => { for (let i = 0; i < 14; i++) { const y = 80 + 100 * i, u = (t * 2.6 + rnd(i)) % 1; G.save(); G.globalAlpha = 0.75; G.beginPath(); G.moveTo(1500 - 2300 * u, y); G.lineTo(1500 - 2300 * u + 260 + 200 * rnd(i + 5), y); line(16, '#fff'); G.restore(); } };
const STAR = { x: 540, y: 1120, floor: 1240, lid: 0.45, smile: 0.8 }, KERNEL = { x: 540, y: 1190, lid: 0.25, smile: 0.9 };
const night = (t) => LOOK.set('night', t);

const LIST = [
  ['donot', 0, function doNotGetIn(t) {
    const m = part(0);
    camera(mix(0.95, 1.0, ease(t, 0, over(0))), 540, 880, () => { night(t); micro(690, 1300, 0.76, t, { door: 1, inside: within(0.70, () => actor('pearl', t, [[0, { ...STAR, y: 1110, floor: 1190, lx: -0.5, lh: [-1.0, 0.2], rh: [1.0, 0.2] }], [over(0) - 0.1, { lid: 0.6 }]])) }); place(180, 1310, 0.78, () => actor('bruno', t, [[0, { ...PIP, lx: 0.8, lid: 0, bh: 0.8, ba: 0.4, smile: -0.7, lh: [-0.9, 0.85], rh: [1.1, 0.6] }], [m(0.1), { sq: 0.13, mw: 1.35, loud: 1.35 }], [m(0.55), { sq: 0.10, rot: 0.06, rh: [1.25, 0.72] }]])); });
  }],
  ['picked', () => L(1) - 0.24, function pickedMe(t) {
    const l = L(1), m = part(1);
    camera(1.10, 540, 890, () => { stage(t); actor('pearl', t, [[l - 0.3, { ...STAR, lh: [-1.18, 0.12], lg: 'hip' }], [l, { lx: 0.3, ly: -0.4, rh: [1.2, 0.6], rg: 'open' }], [m(0.76), { rh: [0.35, 0.20], rg: 'point', lx: 0, ly: 0, lid: 0.55, br: 0.9 }]]); });
  }],
  ['kills', () => L(2) - 0.05, function itKills(t) {
    const l = L(2);
    camera(1.22, 540, 850, () => { LOOK.set('red', t, 'bare'); rays(540, 780, t, '#f0505f', '#cc2c42'); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.14, mw: 1.4, loud: 1.4, bh: 1, ba: 0.4, smile: -0.8, lh: [-1.45, 0.75], rh: [1.45, 0.75] }]]); });
  }],
  ['moon', () => L(3) - 0.24, function theMoon(t) {
    const l = L(3), m = part(3);
    camera(1.12, 540, 890, () => { stage(t); actor('pearl', t, [[l - 0.3, { ...STAR, lid: 0.5, lx: -0.6, ...HIP }], [m(0.3), { lx: 0, br: 1, lh: [-1.18, 0.12] }], [over(3), { lid: 0.65, lx: -0.5, smile: 0.4 }]]); });
  }],
  ['checked', () => L(4) - 0.05, function nobodyHasChecked(t) { // it is right there
    const l = L(4);
    camera(1.0, 540, 880, () => { LOOK.set('night', t, 'bare'); G.fillStyle = '#1a2358'; G.fillRect(-400, -400, 1900, 1500); for (let i = 0; i < 16; i++) { oval(1080 * rnd(i), 80 + 700 * rnd(i + 30), 7, 7); G.fillStyle = '#ffe9a8'; G.fill(); } G.save(); G.translate(760, 420); G.rotate(0.12); G.beginPath(); G.moveTo(0, -200); G.bezierCurveTo(105, -200, 166, -20, 156, 66); G.bezierCurveTo(144, 190, -144, 190, -156, 66); G.bezierCurveTo(-166, -20, -105, -200, 0, -200); G.closePath(); G.fillStyle = '#ffe9a8'; G.fill(); line(LINE + 2); for (const [x, y, r] of [[-60, -40, 30], [50, 50, 40], [40, -90, 20]]) { oval(x, y, r, r * 0.9); G.fillStyle = '#e8c878'; G.fill(); } G.restore(); LOOK.floor?.(); poly([[-400, 1130], [1500, 1096], [1500, 2400], [-400, 2400]], '#5b2a86'); place(370, 1290, 0.92, () => actor('bruno', t, [[l - 0.2, { ...PIP, lx: 0.4 }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.9, lx: 0.3, lh: [-1.3, 0.6], rh: [1.2, 0.86], rg: 'point' }]])); });
  }],
  ['why', () => L(5) - 0.26, function whyAreYouInThere(t) {
    const l = L(5), m = part(5);
    camera(1.0, 540, 880, () => { night(t); micro(700, 1300, 0.74, t, { door: 1, inside: within(0.68, () => actor('pearl', t, [[l - 0.3, { ...STAR, y: 1110, floor: 1190, lx: -0.7, ...HIP }]])) }); place(180, 1310, 0.78, () => actor('pip', t, [[l - 0.3, { ...PIP, ...BRAVE, lx: 0.8, lid: 0.1 }], [l, { bh: 0.4 }], [m(0.4), { rot: 0.05, lh: [-1.2, 0.6], ba: 0.2 }]], { held: spoon })); });
  }],
  ['stage', () => L(6) - 0.24, function itsAStage(t) { // it turns, so she does
    const l = L(6), m = part(6), sp = clamp((t - m(0.30)) / 0.75), f = Math.cos(sp * 6.283), turn = Math.sign(f || 1) * Math.max(0.10, Math.abs(f));
    camera(1.04, 540, 890, () => { stage(t, { spin: sp * 3 }); if (t > m(0.70)) confetti(t, m(0.70), 18); G.save(); G.translate(540, 0); G.scale(sp > 0 && sp < 1 ? turn : 1, 1); G.translate(-540, 0); actor('pearl', t, [[l - 0.3, { ...STAR }], [l, { ly: -0.9, rh: [1.1, 0.82], rg: 'point', lid: 0.2 }], [m(0.30), { ly: 0, lh: [-0.85, 0.9], rh: [0.85, 0.9], rg: 'open', lid: 0.98 }], [m(0.70), { lid: 0.3, lh: [-1.45, 0.62], rh: [1.45, 0.62], smile: 1.2, bh: 0.5 }]]); G.restore(); });
  }],
  ['right', () => L(7) - 0.24, function isHeRight(t) {
    const l = L(7), m = part(7);
    camera(1.0, 540, 880, () => { LOOK.set('green', t); place(290, 1290, 0.88, () => actor('pip', t, [[l - 0.3, { ...PIP, ...BRAVE, lx: 0.8, smile: 0.5 }], [m(0.4), { lid: 0.35, br: 0.8, rot: 0.04 }]], { held: spoon })); place(790, 1290, 0.84, () => actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.45, lx: -0.6 }], [m(0.7), { lx: 0, ly: -0.5, lid: 0.3 }]])); });
  }],
  ['foronce', () => L(8) - 0.36, function forOnceYes(t, q) {
    const l = L(8);
    camera(1.16 + 0.10 * q, 540, 830, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.4, { x: 540, ...FRONT, ...HIP, lid: 0.45, ly: -0.6 }], [l, { ly: 0, lid: 0.98 }], [part(8)(0.55), { lid: 0.35, smile: 0 }]]); });
  }],
  ['bruno', () => L(9) - 0.12, function brunoIsRight(t) { // nobody is more surprised than he is
    const l = L(9), m = part(9);
    camera(1.0, 540, 870, () => { LOOK.set('gold', t); place(265, 1290, 0.88, () => actor('pip', t, [[l - 0.2, { ...PIP, ...BRAVE, lx: 0.4 }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.9, lx: 0.8, lid: 0 }]], { held: spoon })); place(815, 1290, 0.88, () => actor('bruno', t, [[l - 0.2, { ...PIP, lx: -0.8, lid: 0.1, smile: -0.2 }], [m(0.7), { sq: 0.10, bh: 1, lid: 0, lx: 0, rh: [0.25, 0.25], rg: 'point', smile: 0 }]])); });
  }],
  ['steam', () => L(10) - 0.24, function theFact(t, q, s) { // the one fact
    const l = L(10), m = part(10), n = part(11), k = snap(t - s), hot = ease(t, m(0.55), m(0.95)), push = ease(t, n(0.15), n(0.9)), hum = t > m(0.45);
    camera(1.0, 540, 890, () => { LOOK.set('green', t); place(540, 1350, 0.68, () => actor('milk', t, [[s, { x: 540, ...FRONT, lid: 0.45, ...HIP }], [m(0.05), { lh: [-1.3, 0.62], lg: 'open', lx: -0.4, ly: -0.6 }], [m(0.98), { lh: [-1.18, 0.12], lg: 'hip' }], [L(11), { rh: [1.3, 0.62], rg: 'open', lx: 0.4, ly: -0.5 }], [over(11), { lid: 0.2 }]])); });
    G.save(); G.translate(540, 490); G.scale(k, k); box(-455, -300, 910, 600, 34, hum ? '#fff0b0' : '#fffaf0', LINE + 1); cutaway(-170, 6, 1.0, t, hot, push);
    const w = t < m(0.55) ? 0 : t < L(11) ? 1 : 2, at = [m(0.12), m(0.62), n(0.25)][w], z = 122 * snap(t - at); if (w === 0) say('water', 240, 30, z, '#2f8fd8', 'Caveat'); if (w === 1) say('steam', 240, 30, z, '#6b7ba8', 'Caveat'); if (w === 2) { say('no way', 240, -20, z, '#e8325a', 'Caveat'); say('out!', 240, 100, z, '#e8325a', 'Caveat'); } G.restore();
  }],
  ['whathappens', () => L(12) - 0.08, function whatHappens(t) {
    const l = L(12);
    camera(1.20, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, ...BRAVE }], [l, { sq: 0.12, mw: 1.35, loud: 1.3, bh: 0.9, ba: 0.4, lid: 0, lh: [-1.3, 0.6], rh: [1.2, 0.5] }]], { held: spoon }); });
  }],
  ['boom', () => L(13) - 0.36, function boomBaby(t, q, s) { // he makes an entrance
    const l = L(13), m = part(13), y = 1190 + 700 * (1 - snap(t - s));
    camera(1.06, 540, 890, () => { LOOK.set('chop', t); actor('corn', t, [[s, { ...KERNEL, lh: [-1.2, 0.4], rh: [1.2, 0.4] }], [l, { lid: 0.1, smile: 1 }], [m(0.42), { sq: 0.17, mw: 1.35, loud: 1.3, bh: 0.7, lh: [-1.7, 1.0], rh: [1.7, 1.0] }], [m(0.80), { lidB: 0.8, rh: [1.4, 0.7], rg: 'point' }]], { y }); });
  }],
  ['living', () => L(14) - 0.24, function forALiving(t) {
    const l = L(14), m = part(14);
    camera(1.14, 540, 930, () => { LOOK.set('plum', t); actor('corn', t, [[l - 0.3, { ...KERNEL, lh: [-1.25, 0.10], lg: 'hip' }], [l, { rh: [0.4, 0.28], rg: 'point' }], [m(0.45), { rh: [1.45, 0.62], rg: 'open', lid: 0.4, rot: -0.04 }], [over(14), { lidB: 0.9 }]]); });
  }],
  ['start', () => L(15) - 0.42, function pressedStart(t, q, s) { // nobody asked the hand
    const l = L(15), hit = s + 0.34, back = ease(t, hit + 0.25, hit + 0.7), on = t > hit ? 1 : 0, X = 480, Y = 1300, K = 0.80, hx = X + 375 * K, hy = Y - 212 * K;
    camera(1.0, 540, 890, () => { night(t); micro(X, Y, K, t, { door: 0, on, press: t > hit - 0.06 && t < hit + 0.25 ? 1 : 0, clock: on ? '0:' + String(30 - Math.floor(Math.max(0, t - hit) * 1.0)).padStart(2, '0') : '0:30', inside: within(0.74, () => actor('pearl', t, [[s, { ...STAR, y: 1110, floor: 1190, lx: 0.4, ...HIP }], [hit + 0.1, { ly: -0.8, lid: 0.2, bh: 0.6 }], [hit + 0.6, { ly: 0, lid: 0.4, rh: [1.1, 0.75], rg: 'open', smile: 1.1 }]])) });
      const x = hx + 158 + 60 * (1 - ease(t, s, hit)) + 420 * back, y = hy + 11 + 90 * back; cook(x, y, 2.95, 0.66, 'point', { flip: -1 });
      if (t > l - 0.1) place(150 , 1420, 0.62 * snap(t - l + 0.12), () => actor('bruno', t, [[s, { ...PIP, lx: 0.8 }], [l, { sq: 0.14, mw: 1.4, loud: 1.4, bh: 1, ba: 0.4, smile: -0.8, lh: [-0.88, 0.88], rh: [0.88, 0.88] }]])); });
  }],
  ['hot', () => L(16) - 0.62, function isItHot(t, q, s) { // round she goes
    const l = L(16), m = part(16);
    camera(1.04 + 0.06 * q, 540, 890, () => { stage(t, { hot: t > m(0.2) ? 1 : 0, spin: t - s }); wisps(540, 640, t, 4, 120); actor('pearl', t, [[s, { ...STAR, lx: -0.6, rh: [1.1, 0.7], lh: [-1.1, 0.7] }], [l, { lx: 0.3, lid: 0.3, bh: 0.4, lh: [-1.18, 0.12], lg: 'hip', rh: [0.95, 0.45] }], [m(0.5), { lid: 0.1, ba: 0.4, smile: -0.2, lx: 0 }], [over(16), { bh: 0.9, lid: 0 }]], { rot: 0.05 * Math.sin(t * 3), sx: 0, wide: 1 + 0.03 * ease(t, m(0.5), over(16)) * Math.sin(t * 40) }); glass(); });
  }],
  ['stopit', () => L(17) - 0.05, function howDoWeStop(t) {
    const l = L(17);
    camera(1.22, 540, 850, () => { LOOK.set('red', t, 'bare'); rays(540, 780, t, '#f0505f', '#cc2c42'); actor('pip', t, [[l - 0.2, { ...PIP, ...BRAVE }], [l, { sq: 0.14, mw: 1.4, loud: 1.4, bh: 1, ba: 0.5, lid: 0, lh: [-0.88, 0.85], rh: [1.2, 0.75] }]], { held: spoon }); });
  }],
  ['door', () => L(18) - 0.14, function openTheDoor(t) {
    const l = L(18), m = part(18);
    camera(1.16, 540, 830, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.3 }], [l, { lid: 0.1, bh: 0.4, rh: [1.38, 0.5], rg: 'point' }], [m(0.6), { rot: 0.04 }]]); });
  }],
  ['closest', () => L(19) - 0.12, function youreTheClosest(t, q, s) { // everybody looks
    const l = L(19), m = part(19);
    camera(1.0, 540, 880, () => { night(t); micro(890, 1270, 0.50, t, { on: 1, clock: '0:19', inside: within(0.74, () => actor('pearl', t, [[s, { ...STAR, y: 1110, floor: 1190, lid: 0, bh: 0.8, ba: 0.4, smile: -0.4, lh: [-1.2, 0.8], rh: [1.2, 0.8] }]], { rot: 0.05 * Math.sin(t * 9) })) }); place(200, 1310, 0.78, () => actor('pip', t, [[s, { ...PIP, lx: 0.8, lid: 0, rh: [1.2, 0.5] }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.8, rh: [1.3, 0.52], rg: 'point' }]])); place(560, 1310, 0.74, () => actor('bruno', t, [[s, { ...PIP, lx: -0.7, lid: 0, bh: 0.6, smile: -0.5 }], [m(0.55), { lx: 0.8, bh: 1 }], [over(19), { lx: -0.8, rh: [0.3, 0.25], rg: 'point' }]])); });
  }],
  ['afraid', () => L(20) - 0.05, function afraidOfEverything(t) {
    const l = L(20);
    camera(1.22, 540, 850, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.2, { ...PIP, lid: 0 }], [l, { sq: 0.10, mw: 1.35, loud: 1.35, bh: 1, ba: 0.7, smile: -0.9, lh: [-0.5, 0.18], rh: [0.5, 0.18], lg: 'fist', rg: 'fist' }]], { x: 540 + 5 * Math.sin(t * 50) }); });
  }],
  ['metoo', () => L(21) - 0.05, function meTooGo(t) {
    const l = L(21), m = part(21);
    camera(1.26, 540, 850, () => { LOOK.set('chop', t); actor('pip', t, [[l - 0.2, { ...PIP, ...BRAVE }], [l, { lid: 0, ba: 0.3, bh: 0.6, mw: 1.3, loud: 1.3 }], [m(0.55), { sq: 0.16, ba: -0.5, mw: 1.45, loud: 1.45, lh: [-1.45, 0.7], lg: 'point', rh: [1.2, 0.8] }]], { held: spoon }); });
  }],
  ['run', () => over(21) + 0.12, function heRuns(t, q, s) { // no words. He just goes
    const st = (t - s) * 21, hop = Math.abs(Math.sin(st));
    camera(1.10, 540, 870, () => { LOOK.set('red', t, 'bare'); streaks(t); actor('bruno', t, [[s, { ...PIP, lx: 0.9, lid: 0, ba: -0.4, bh: 0.2, smile: -0.4, lh: [-1.3, 0.55], rh: [1.4, 0.55], lg: 'fist', rg: 'fist' }]], { x: 480 + 60 * q, y: 1110 - 60 * hop, floor: 1240 - 46 * hop, rot: 0.20, seated: 1, mw: 0.9 }); G.save(); G.translate(480 + 60 * q, 0); for (const d of [0, 3.14]) { const fx = 130 * Math.sin(st + d), fy = 1240 - 60 * Math.max(0, Math.cos(st + d)); G.beginPath(); G.moveTo(-20, 1080 - 60 * hop); G.quadraticCurveTo(fx * 0.7 + 40, 1160 - 30 * hop, fx, fy); line(27); G.save(); G.translate(fx, fy); LOOK.shoe(t); G.restore(); } G.restore(); });
  }],
  ['yank', () => over(21) + 1.22, function heOpensIt(t, q, s) {
    const o = snap(t - s - 0.10) * 1.0, open = clamp(o), X = 835, Y = 1300, K = 0.56, w = (90 + 250 * Math.sin(Math.min(1, open) * 1.57)) * K;
    camera(1.0, 540, 890, () => { night(t); micro(X, Y, K, t, { door: Math.max(0.06, open), on: open < 0.2 ? 1 : 0, clock: '0:16', inside: within(0.74, () => actor('pearl', t, [[s, { ...STAR, y: 1110, floor: 1190, lid: 0, bh: 1, ba: 0.4, smile: -0.5, lh: [-1.2, 0.8], rh: [1.2, 0.8] }], [s + 0.6, { lx: -0.8, lid: 0.2, bh: 0.5 }]])) }); wisps(670, 900, t, 5, 80);
      const hx = X - 470 * K - w, hy = Y - 330 * K; place(hx - 40, 1390, 0.76, () => actor('bruno', t, [[s, { ...PIP, lx: 0.9, lid: 0.99, ba: 0.5, smile: -0.8, rot: -0.12 }], [s + 0.62, { lid: 0, bh: 0.9, rot: -0.03 }]], { grab: { r: [(hx - (hx - 40)) / 0.76 + 540, (hy - 1390) / 0.76 + 1190] } })); });
  }],
  ['ruined', () => L(22) - 0.40, function ruinedMyMoment(t, q, s) {
    const l = L(22);
    camera(1.16, 540, 860, () => { LOOK.set('plum', t); wisps(540, 600, t, 4, 90); actor('pearl', t, [[s, { ...PIP, ...HIP, lid: 0.99, bh: 0.2 }], [l, { lid: 0.45, lx: -0.6, smile: -0.4 }], [part(22)(0.6), { rh: [1.25, 0.55], rg: 'open' }]]); });
  }],
  ['ran', () => L(23) - 0.44, function youRan(t, q, s) { // she works it out
    const l = L(23), m = part(23);
    camera(1.0 + 0.10 * ease(t, s, over(23)), 540, 890, () => { LOOK.set('hush', t); place(290, 1290, 0.88, () => actor('pearl', t, [[s, { ...PIP, ...HIP, lx: 0.7, lid: 0.45, smile: 0 }], [l, { br: 0.6 }], [m(0.55), { lid: 0.15, ba: 0.35, br: 0, smile: 0.4, lh: [-1.0, 0.15], rh: [0.35, 0.22], rg: 'open' }]])); place(790, 1290, 0.88, () => actor('bruno', t, [[s, { ...PIP, lx: -0.6, lid: 0.3, smile: -0.4 }], [m(0.4), { bh: 0.5, lid: 0.1 }], [m(0.95), { lx: 0, ly: 0.8, smile: 0.2, bh: 0.7 }]])); });
  }],
  ['sit', () => L(24) - 0.36, function sitDown(t, q, s) { // and she sits down with him
    const l = L(24), n = L(25), down = ease(t, over(24) - 0.25, over(24) + 0.05), join = ease(t, over(24) + 0.12, n - 0.05);
    camera(1.04 + 0.12 * ease(t, n - 0.3, over(25)), 540, 940, () => { LOOK.set('hush', t); const legs = (x, y) => { for (const d of [-1, 1]) { G.beginPath(); G.moveTo(x + d * 60, y - 40); G.quadraticCurveTo(x + d * 90, y + 10, x + d * 92, y + 46); line(25); G.save(); G.translate(x + d * 92, y + 52); G.scale(d * 0.9, 0.9); LOOK.shoe(t); G.restore(); } };
      const bx = 760, by = mix(1210, 1290, down), px = mix(90, 300, join), py = mix(1210, 1290, join); if (down > 0.5) legs(bx, 1290); if (join > 0.5) legs(px, 1290);
      place(bx, by + 60, 0.86, () => actor('bruno', t, [[s, { ...PIP, lid: 0.4, smile: -0.3, ba: 0.4 }], [over(24) - 0.25, { lid: 0.6, sq: -0.06, lh: [-0.98, 0.09], rh: [0.98, 0.08] }], [n + 0.1, { lx: -0.7, lid: 0.25, smile: 0 }], [over(25) + 0.05, { smile: 0.9, lid: 0.4 }]], { seated: down > 0.5 ? 1 : 0, floor: 1190 + (1335 - by - 60) / 0.86 }));
      if (px > 96) place(px, py + 60, 0.86, () => actor('pearl', t, [[s, { ...PIP, lx: 0.6, lid: 0.35, smile: 0.2 }], [n, { lx: 0.7, lid: 0.3, ba: 0.25, smile: 0.4 }], [over(25) + 0.05, { lid: 0.98, smile: 0.7 }]], { seated: join > 0.5 ? 1 : 0, floor: 1190 + (1335 - py - 60) / 0.86, grab: join > 0.9 ? { r: [(575 - px) / 0.86 + 540, (1262 - py - 60) / 0.86 + 1190] } : undefined })); });
  }],
  ['usehim', () => L(26) - 0.30, function useHim(t, q, s) { // to the hand itself
    const l = L(26), m = part(26), go = snap(t - m(0.74));
    camera(1.0, 540, 880, () => { LOOK.set('pip', t); place(330, 1290, 0.92, () => actor('pip', t, [[s, { ...PIP, ...BRAVE, lx: 0.8, ly: -0.4, lid: 0.1 }], [l, { sq: 0.14, mw: 1.4, loud: 1.4, ba: -0.5, rh: [1.2, 0.8] }], [m(0.3), { rot: 0.05, lh: [-1.18, 0.12], lg: 'hip' }], [m(0.74), { sq: 0.10, lh: [-1.35, 0.35], lg: 'point', lx: 0.3 }]], { held: spoon })); cook(1010, 700 + 30 * ease(t, l, l + 0.3), 2.80, 0.62, t < l + 0.1 ? 'open' : 'droop', { flip: -1 }); if (go > 0.02) place(815, 1310 + 300 * (1 - go), 0.62, () => actor('corn', t, [[s, { ...KERNEL, lh: [-1.4, 0.8], rh: [1.4, 0.8], lx: 0 }], [over(26), { lidB: 0.8 }]])); });
  }],
  ['mystage', () => L(27) - 0.20, function finallyMyStage(t, q, s) {
    const l = L(27), m = part(27);
    camera(1.06, 540, 900, () => { stage(t, { spin: t - s }); place(540, 1240, 0.92, () => actor('corn', t, [[s, { ...KERNEL, lid: 0.5 }], [l, { sq: 0.12, mw: 1.3, loud: 1.25, bh: 0.7, lid: 0, lh: [-1.5, 0.9], rh: [1.5, 0.9] }], [m(0.55), { rot: 0.06, smile: 1.3, lid: 0.3 }]])); });
  }],
  ['popping', () => over(27) + 0.16, function showtime(t, q, s) { // ding, hum, and there he goes
    const go = s + 0.62; camera(1.0 + (t > go ? 0.008 * Math.sin(t * 50) : 0), 540, 890, () => { night(t); const big = clamp((t - go - 0.75) / 0.12);
      micro(540, 1300, 0.94, t, { on: 1, clock: '0:' + String(9 - Math.floor((t - s) * 3)).padStart(2, '0'), inside: (x, y) => { for (let i = 0; i < 26; i++) { const a = go + i * 0.052, u = t - a; if (u < 0) continue; const vx = (rnd(i) - 0.5) * 620, vy = 700 + 420 * rnd(i + 20), X = clamp(x + vx * u, -430, 190), Y = Math.min(y - 20 - 34 * (i % 3) - 26 * Math.floor(i / 12), y - 30 - vy * u + 1500 * u * u); flake(X, Y, 34, u * 6 + i); } within(0.92, () => (big < 0.5 ? actor('corn', t, [[s, { ...KERNEL, lid: 0.35 }], [s + 0.3, { lid: 0.1, bh: 0.6, sq: -0.08 }], [go + 0.4, { lid: 0.98, ba: -0.4, sq: -0.14 }]], { x: 540 + (t > go ? 7 * Math.sin(t * 90) : 0) }) : place(540, 1190, 0.80 + 0.16 * snap(t - go - 0.8), () => actor('popped', t, [[s, { x: 540, y: 1190, lid: 0, smile: 1.3, bh: 0.9, lh: [-1.15, 0.8], rh: [1.15, 0.8] }]]))))(x, y); } }); if (big > 0 && big < 1) { G.save(); G.globalAlpha = 1 - big; G.fillStyle = '#fff'; G.fillRect(-400, -400, 1900, 2800); G.restore(); } });
  }],
  ['same', () => L(28) - 0.34, function sameSteam(t) {
    const l = L(28), m = part(28);
    camera(1.10, 540, 910, () => { LOOK.set('plum', t); wisps(540, 700, t, 3, 130); actor('popped', t, [[l - 0.4, { x: 540, y: 1190, lid: 0.3, smile: 1 }], [l, { rh: [1.2, 0.55], rg: 'open', lh: [-1.12, 0.12], lg: 'hip' }], [m(0.5), { lid: 0.5, smile: 1.2, rot: -0.05 }], [over(28), { lidB: 0.8 }]]); });
  }],
  ['listened', () => L(29) - 0.34, function itListened(t, q, s) {
    const l = L(29), m = part(29);
    camera(1.0, 540, 880, () => { LOOK.set('gold', t, 'bare'); rays(540, 800, t, '#ffd76b', '#ffb01f'); confetti(t, l, 24); bucket(745, 1240, 0.80); cook(1010, 720, 2.95, 0.66, 'thumb', { flip: -1 }); place(290, 1300, 0.88, () => actor('pip', t, [[s, { ...PIP, ...BRAVE, lx: 0.8, ly: -0.6, lid: 0, bh: 0.5 }], [l, { bh: 0.9, smile: 0.9, ly: 0, lx: 0 }], [m(0.5), { sq: 0.14, mw: 1.35, loud: 1.3, smile: 1.2, lh: [-1.35, 0.8], rh: [1.2, 0.75] }]], { held: spoon })); });
  }],
  ['chef', () => L(30) - 0.26, function youAreTheChef(t) {
    const l = L(30), m = part(30);
    camera(1.0, 540, 880, () => { LOOK.set('green', t); place(290, 1290, 0.88, () => actor('pip', t, [[l - 0.3, { ...PIP, ...BRAVE, lx: 0.8, smile: 0.8 }], [m(0.7), { lid: 0, bh: 0.9, smile: 1.1, sq: 0.08, ba: 0.4 }]], { held: spoon })); place(790, 1290, 0.84, () => actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.45 }], [m(0.25), { lx: -0.7, lid: 0.35, smile: 0.7 }], [over(30), { lidB: 0.6 }]])); });
  }],
  ['three', () => L(31) - 0.36, function threeHours(t, q, s) { // it is already Monday
    const l = L(31), m = part(31);
    camera(1.0, 540, 880, () => { night(t); micro(745, 1010, 0.60, t, { clock: '3:00' }); box(-300, 1010, 1700, 60, 0, '#ffd9a0', LINE + 2); box(-300, 1066, 1700, 1400, 0, '#c98a4b', LINE + 2); place(300, 1300, 0.94, () => actor('bruno', t, [[s, { ...PIP, lx: 0.8, ly: 0.4, lid: 0.1, bh: 0.5 }], [l, { rh: [1.35, 0.62], rg: 'point' }], [m(0.45), { lx: 0.2, ly: 0, lid: 0, bh: 1, ba: 0.35, smile: -0.6 }]])); });
  }],
  ['need', () => L(32) - 0.36, function youNeedMe(t, q, s) { // see tomorrow
    const l = L(32), m = part(32), k = snap(t - s);
    camera(1.06, 540, 850, () => { LOOK.set('noir', t, 'bare'); G.save(); G.globalAlpha = 0.30; poly([[430, -400], [650, -400], [1000, 1290], [80, 1290]], '#ffe9b0'); G.restore(); oval(540, 1290, 460, 70); G.save(); G.globalAlpha = 0.30; G.fillStyle = '#ffe9b0'; G.fill(); G.restore(); actor('coffee', t, [[s, { x: 540, y: 1280, lid: 0.55, smile: 0.7, lx: -0.6, rot: -0.05, lh: [-1.18, 0.30], lg: 'hip' }], [m(0.30), { lx: 0, rh: [1.42, 0.62], rg: 'open' }], [m(0.72), { rot: 0.05, br: 1, lid: 0.45, rh: [0.55, 0.26], rg: 'point' }], [over(32), { lidB: 0.55 }]], { x: 540 + 900 * (1 - k) }); });
  }],
  ['no', () => L(33) - 0.42, function noNight(t, q, s) {
    const l = L(33), e = over(33);
    camera(mix(1.20, 1.06, ease(t, l + 0.2, e + 0.9)), 540, 870, () => { LOOK.set('pip', t); actor('pip', t, [[s, { ...PIP, lid: 0.0, bh: 0.6, lx: 0.7, ...BRAVE, lh: [-1.18, 0.12], lg: 'hip' }], [l - 0.05, { lid: 0.35, bh: 0.3, lx: 0.5, ba: 0.1, smile: -0.4 }], [part(33)(0.30), { lid: 0.05, bh: 0.7, lx: 0, sq: 0.08, mw: 1.2, lh: [-1.35, 0.80], lg: 'open' }], [e + 0.2, { lid: 0.55, bh: 0, sq: -0.04, lh: [-1.18, 0.12], lg: 'hip' }], [e + 0.7, { lx: 0.8, lid: 0.3 }], [e + 1.5, { lx: 0, lid: 0.99 }]], { held: spoon }); });
  }],
];
roll(LIST);
