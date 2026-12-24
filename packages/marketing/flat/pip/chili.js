/**
 * The Chili, in the bold cartoon. Everybody agrees that he is hot. Pip would like to see some proof.
 * Needs props.js, and xmas.js for the lights. Words and silences are in scene3d/toon_chili.lines.json, facts in facts/pip-st2-chili.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, L, over, part, box, say, place, pin, rays, note, drops, PIP, HIP, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = () => true;
const pod = (v) => (v < 0.80 ? 0.20 + 0.86 * Math.pow(v / 0.80, 0.62) : 1.06 * Math.sqrt(Math.max(0, 1 - ((v - 0.80) / 0.20) ** 2.4)));
Object.assign(KIND, {
  chili: { w: 200, h: 830, prof: pod, eye: 0.70, er: 72, gap: 74, mouth: 0.51, feet: 1 },
  shishito: { w: 176, h: 760, prof: (v) => pod(v) * (1 + 0.05 * Math.sin(v * 26)), eye: 0.68, er: 68, gap: 70, mouth: 0.48, feet: 1 },
  water: { w: 215, h: 600, prof: (v) => 0.80 + 0.20 * v, eye: 0.52, er: 72, gap: 78, mouth: 0.28, feet: 1 },
});
Object.assign(SKIN, { chili: ['#f0263c', '#b81230', '#ff8a8f'], shishito: ['#6cc04a', '#478f30', '#bdf08c'], water: ['#bfeaff', '#86cdf2', '#ffffff'] });
Object.assign(WALL, { sultry: ['#a01f5c', '#8b184f', '#560d33'], hell: ['#ff5a26', '#f0400f', '#a81f08'], cool: ['#58b7e8', '#45a5d8', '#22709f'], silk: ['#6a4bd1', '#5b3dc0', '#39238a'] });
PLAIN.push('sultry', 'hell', 'mint');

// ── Wardrobe ──────────────────────────────────────────────────────────────
const cap = (b, c, dark) => pin(b, 0, 0.955, () => { G.beginPath(); G.moveTo(-8, -30); G.quadraticCurveTo(-30, -130, 46, -176); line(58); line(34, c); G.beginPath(); G.moveTo(-176, 34); G.quadraticCurveTo(-150, -60, 0, -58); G.quadraticCurveTo(150, -60, 176, 34); G.quadraticCurveTo(120, 14, 96, 62); G.quadraticCurveTo(40, 14, 0, 60); G.quadraticCurveTo(-50, 14, -96, 62); G.quadraticCurveTo(-120, 14, -176, 34); G.closePath(); G.fillStyle = c; G.fill(); line(LINE); void dark; });
LOOK.over.chili = (b, t) => { cap(b, '#3fae5a'); pin(b, 0.55, 0.335, () => { G.rotate(0.3); box(-8, -4, 16, 60, 6, '#3fae5a', 7); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.1 * Math.sin(t * 2); oval(26 * Math.cos(a), -20 + 26 * Math.sin(a), 24, 24); G.fillStyle = '#fff'; G.fill(); line(7); } oval(0, -20, 16, 16); G.fillStyle = '#ffd84d'; G.fill(); line(6); }); };
LOOK.inside.shishito = (b) => { for (const u of [-0.5, 0.45]) for (const v of [0.18, 0.36, 0.84]) { trace([b.at(u - 0.14, v - 0.05), b.at(u + 0.06, v), b.at(u - 0.10, v + 0.05)], false); line(9, '#478f30'); } };
LOOK.over.shishito = (b) => { cap(b, '#2f8f4a'); pin(b, 0, KIND.shishito.eye, () => { G.beginPath(); G.arc(0, -40, 196, 3.5, 5.92); line(46); line(24, '#ffd84d'); for (const s of [-1, 1]) { box(s * 186 - 34, -60, 68, 130, 30, '#e8403a', LINE); } }); };
LOOK.inside.water = (b, t) => { const y = 0.80 + 0.012 * Math.sin((t || 0) * 5); trace([b.at(-1.2, -0.1), b.at(-1.2, y), b.at(-0.5, y + 0.025), b.at(0, y), b.at(0.5, y - 0.025), b.at(1.2, y), b.at(1.2, -0.1)]); G.fillStyle = '#4db9f5'; G.fill(); line(LINE - 4); for (const [u, v, r] of [[-0.6, 0.15, 16], [0.55, 0.22, 22], [0.7, 0.68, 12], [-0.7, 0.66, 18]]) { const [x, q] = b.at(u, v); oval(x, q, r, r); line(7, '#d6f6ff'); } };
LOOK.over.water = (b) => { pin(b, 0, 1, () => { oval(0, 0, 214, 34); G.fillStyle = '#e8f8ff'; G.fill(); line(LINE); G.save(); G.translate(70, 10); G.rotate(0.25); box(-16, -230, 32, 250, 10, '#fff', LINE - 3); for (let i = 0; i < 4; i++) box(-14, -210 + i * 54, 28, 24, 0, '#ff5d73', 0); G.restore(); }); };
const heart = (x, y, r, c = '#ff3d6e') => { G.beginPath(); G.moveTo(x, y + r); G.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.45); G.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); G.closePath(); G.fillStyle = c; G.fill(); line(9); };
const smitten = (b, t) => { if (b.p.love) for (const s of [-1, 1]) { const [x, y] = b.at(0.13 * b.p.lx + s * b.k.gap / b.w, b.k.eye); heart(x, y + 4, 66 + 8 * Math.sin(t * 12)); } };
LOOK.over.pearl = (b, t) => { pin(b, 0, 0.09, () => { for (let i = -4; i <= 4; i++) { oval(i * 40, 26 - i * i * 2.4, 22, 22); G.fillStyle = '#fff'; G.fill(); line(7); } }); smitten(b, t); };
LOOK.over.bruno = smitten;

// ── Heat ──────────────────────────────────────────────────────────────────
const flame = (x, y, k, t, c = '#ffb01f', c2 = '#fff0a0') => { G.save(); G.translate(x, y); G.scale(k, k); const w = 12 * Math.sin(t * 17 + x), q = (s, c3) => { G.beginPath(); G.moveTo(-60 * s, 0); G.bezierCurveTo(-90 * s, -70 * s, -20 * s, -90 * s, -30 * s + w, -190 * s); G.bezierCurveTo(20 * s, -140 * s, 30 * s, -120 * s, 34 * s, -90 * s); G.bezierCurveTo(50 * s, -100 * s, 48 * s, -120 * s, 46 * s + w * 0.5, -140 * s); G.bezierCurveTo(110 * s, -70 * s, 80 * s, 0, 0, 14 * s); G.closePath(); G.fillStyle = c3; G.fill(); }; q(1, c); line(LINE); q(0.52, c2); G.restore(); };
const fires = (t, y = 1240, k = 1) => { for (let i = 0; i < 8; i++) flame(-30 + i * 165, y + 20 * Math.sin(i * 3), k * (1.0 + 0.35 * Math.sin(t * 11 + i * 2)), t + i); };
const RAW = SKIN.pip, tint = (k) => { const f = (a, b) => { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(mix(p(a, i), p(b, i), k))).join(',')})`; }; return [f(RAW[0], '#ff2a1a'), f(RAW[1], '#b80f14'), f(RAW[2], '#ff9a7a')]; };
/** Pip with some amount of pepper inside: the red climbs, the ears steam, the mouth is on fire. */
function burning(t, k, keys, opt = {}) {
  SKIN.pip = tint(k); const b = actor('pip', t, keys, opt); SKIN.pip = RAW;
  if (k > 0.6) { for (const s of [-1, 1]) { const [x, y] = b.at(s * 1.05, 0.60); for (let i = 0; i < 4; i++) { const u = (t * 2.2 + i / 4) % 1; G.save(); G.globalAlpha = 1 - u; oval(x + s * 300 * u, y - 90 * u + 14 * Math.sin(i * 9), 26 + 50 * u, 22 + 40 * u); G.fillStyle = '#fff'; G.fill(); line(9); G.restore(); } } for (let i = 0; i < 5; i++) { const q = (t * 0.9 + i * 0.23) % 1, [x, y] = b.at(-0.8 + i * 0.4, 0.72), Y = y + 260 * q; G.beginPath(); G.moveTo(x, Y - 30); G.quadraticCurveTo(x + 24, Y + 12, x, Y + 17); G.quadraticCurveTo(x - 24, Y + 12, x, Y - 30); G.fillStyle = '#bfeaff'; G.fill(); line(7); } }
  return b;
}
const breathOfFire = (b, t, a = 1) => { const [x, y] = b.at(0, KIND.pip.mouth); for (let i = 0; i < 9; i++) { const u = (t * 2.6 + i / 9) % 1; G.save(); G.translate(x, y + 30); G.rotate(3.14 + 0.5 * Math.sin(i * 5)); G.globalAlpha = a * (1 - u * u); flame(0, -40 - 400 * u, 0.35 + 0.9 * u, t + i, i % 2 ? '#ff8a1f' : '#ffb01f'); G.restore(); } };
/** Inside Pip's mouth: teeth above, and an alarm on the wall that somebody is leaning on. */
function mouthRoom(t, on) {
  LOOK.set('love', t); G.fillStyle = on && Math.sin(t * 26) > 0 ? '#ff5a4d' : '#d9365f'; G.fillRect(-400, -400, 1900, 2800); for (let i = 0; i < 7; i++) { G.beginPath(); G.roundRect(-110 + i * 188, -240, 172, 460, 56); G.fillStyle = '#fff'; G.fill(); line(LINE); }
  G.beginPath(); G.moveTo(-400, 1190); G.quadraticCurveTo(540, 1080, 1500, 1190); G.lineTo(1500, 2400); G.lineTo(-400, 2400); G.closePath(); G.fillStyle = '#ff8fa3'; G.fill(); line(LINE + 1); G.beginPath(); G.moveTo(540, 1160); G.quadraticCurveTo(560, 1500, 540, 2000); line(12, '#e0607c');
}
const alarm = (x, y, t, on, k = 1) => { G.save(); G.translate(x, y); G.scale(k, k); if (on) for (let i = 0; i < 3; i++) { const u = (t * 2 + i / 3) % 1; G.save(); G.globalAlpha = 1 - u; oval(0, 0, 170 + 260 * u, 170 + 260 * u); line(18, '#fff0a0'); G.restore(); } box(-170, -170, 340, 340, 40, '#ffd84d', LINE + 1); oval(0, -14, 116, 116); G.fillStyle = on ? '#b81230' : '#e8403a'; G.fill(); line(LINE); oval(-34, -52, 30, 20, -0.5); G.fillStyle = '#ff9a9f'; G.fill(); say('HEAT', 0, 152, 62, INK); G.restore(); };
const SMOOTH = { x: 540, y: 1140, floor: 1245, lid: 0.50, br: 0.7, smile: 0.8, bend: 0.07, lh: [-1.35, 0.26], lg: 'hip', rh: [1.7, 0.34] };
const MILK = { x: 540, y: 1190, lid: 0.42, smile: 0.4, lh: [-1.25, 0.24], rh: [1.25, 0.24], lg: 'hip' };
const minis = (x, y, label, c, a = 0) => { G.save(); G.translate(x, y); G.rotate(a); poly([[-80, -90], [80, -90], [56, -160], [-56, -160]], '#fff'); G.beginPath(); G.moveTo(-80, -90); G.lineTo(-56, -160); G.lineTo(56, -160); G.lineTo(80, -90); line(LINE - 2); box(-56, -186, 112, 30, 6, '#fff', LINE - 2); box(-80, -90, 160, 230, 10, '#fff', LINE); box(-78, -20, 156, 90, 0, c, 0); say(label, 0, 46, label.length > 4 ? 56 : 68, '#fff'); G.restore(); };

const LIST = [
  ['whois', 0, function whoIsThat(t) { // one picture: her, then who else is staring
    const l = L(0), m = part(0), n = L(1), back = ease(t, over(0) - 0.10, n + 0.15);
    camera(mix(1.18, 1.0, back), mix(300, 540, back), 890, () => {
      LOOK.set('sultry', t);
      place(290, 1200, 0.88, () => actor('pearl', t, [[0, { ...PIP, y: 1190, lid: 0.1, lx: 0.7, smile: 0.6 }], [l + 0.02, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 1, love: 1, lh: [-0.98, 0.42], rh: [0.98, 0.42] }], [m(0.6), { rot: 0.07 }], [n, { lh: [-0.6, 0.2], rh: [0.9, 0.36], rot: 0 }]], { love: t > l + 0.05 ? 1 : 0 }));
      place(mix(1500, 810, back), 1210, 0.94, () => actor('bruno', t, [[0, { ...PIP, y: 1190, love: 1, smile: 0.9, lh: [-1.0, 0.36], rh: [1.0, 0.36] }], [n, { rot: -0.08, bh: 0.7, br: 0.5 }]], { love: 1 }));
      for (let i = 0; i < 6; i++) heart(90 + i * 180, 900 - ((t * 200 + i * 190) % 900), 26 + 6 * (i % 3));
    });
  }],
  ['iknow', () => L(2) - 0.34, function iKnow(t, q, s) { // the entrance
    const l = L(2);
    camera(1.04, 560, mix(1080, 800, ease(t, s, l + 0.05)), () => { LOOK.set('sultry', t); rays(540, 800, t * 0.5, '#c22a6e', '#a01f5c'); for (const x of [130, 560, 760, 960]) flame(x, 1190, 0.7 + 0.2 * Math.sin(t * 9 + x), t); actor('chili', t, [[s, { ...SMOOTH, lid: 0.8 }], [l, { lid: 0.46, rot: 0.05 }], [over(2) - 0.1, { lid: 0.62 }]]); });
  }],
  ['pepper', () => L(3) - 0.04, function heIsAPepper(t) {
    const l = L(3); camera(1.22, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, ba: -0.35, mw: 1.35, loud: 1.35, smile: -0.5, lx: 0.8, rh: [1.55, 0.52], rg: 'point', lh: [-1.2, 0.8] }]]); }, 6, t);
  }],
  ['careful', () => L(4) - 0.10, function careful(t, q) {
    const l = L(4), m = part(4);
    camera(1.12 + 0.12 * q, 560, 800, () => { LOOK.set('sultry', t); for (const x of [110, 940]) flame(x, 1190, 0.8 + 0.2 * Math.sin(t * 9 + x), t); actor('chili', t, [[l - 0.2, { ...SMOOTH }], [l, { rh: [1.2, 0.62], rg: 'point', ly: 0.4 }], [m(0.5), { lid: 0.60, rot: -0.05, rh: [0.4, 0.20], rg: 'open', br: 1 }]]); });
  }],
  ['yeah', () => L(5) - 0.05, function everybodySaysThat(t, q) {
    const l = L(5), m = part(5);
    camera(1.18 + 0.04 * q, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { lid: 0.45, smile: 0.4, rot: -0.07, lh: [-1.45, 0.62], ly: -0.6 }], [m(0.45), { rot: 0.07, rh: [1.45, 0.62], ly: 0 }]]); });
  }],
  ['tastesEverything', () => L(6) - 0.05, function tastesEverything(t, q) { // famous last words
    const l = L(6), m = part(6);
    camera(1.14 + 0.05 * q, 540, 860, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, rg: 'fist', rh: [1.25, 0.42] }], [l, { lid: 0.42, br: 0.8, smile: 0.7, lh: [-0.42, 0.07], rh: [1.4, 0.60], rot: -0.05 }], [m(0.55), { rot: 0.06, lx: 0.8, lid: 0.30 }]], { held: (_b, _l, [x, y]) => ladle(x, y, 0.16 + 0.10 * Math.sin(t * 9), 0.95) }); });
  }],
  ['bite', () => over(6) + 0.04, function bite(t, q, s) { // and takes one
    const l = L(7), k = snap(t - s), gone = t > s + 0.20;
    camera(0.90 + 0.04 * q, 590, 860, () => { LOOK.set('pip', t); place(850, 1210, 0.94, () => { actor('chili', t, [[s, { ...SMOOTH, lx: -0.7, lh: [-1.2, 0.3] }], [s + 0.2, { lid: 0.1, bh: 0.6 }], [l, { lid: 0.55, bh: 0 }]]); if (gone) { for (const [x, y] of [[372, 700], [362, 760], [380, 640]]) { oval(x, y, 44, 40); G.fillStyle = WALL.pip[0]; G.fill(); } G.beginPath(); G.arc(372, 700, 46, -1.2, 1.2); line(LINE); } });
      place(mix(180, 330, gone ? 1 - ease(t, s + 0.24, s + 0.4) : k), 1210, 0.94, () => actor('pip', t, [[s, { ...PIP, lx: 0.8, rot: 0.1, mw: 1.5, loud: 1, bend: 0.2 }], [s + 0.2, { rot: 0, bend: 0, mw: 0.6, smile: 0.9, lid: 0.3 }], [l, { mw: 1, lid: 0.45, rot: -0.05, lx: 0, rh: [1.4, 0.55] }]])); if (gone) say('CHOMP', 470, 420, 150 * snap(t - s - 0.2) * clamp((s + 0.62 - t) * 6), '#fff', 'Lilita', 50); });
  }],
  ['uhoh', () => L(7) + 0.55 * (over(7) - L(7)), function uhOh(t, q, s) { // the moment it arrives
    const k = ease(t, s, L(8) - 0.05);
    camera(1.24 + 0.22 * k, 540, 830, () => { LOOK.set(k > 0.55 ? 'hell' : 'pip', t); burning(t, 0.95 * k, [[s, { ...PIP, lid: 0.35, smile: 0.2 }], [over(7) + 0.04, { lid: 0, bh: 0.9, smile: -0.7, sq: -0.05, tear: 0, lh: [-0.9, 0.1], rh: [0.9, 0.1], lg: 'fist', rg: 'fist' }]], { shake: 9 * k }); }, 3 * k, t);
  }],
  ['water', () => L(8) - 0.05, function waterWaterWater(t, q) {
    const l = L(8), m = part(8);
    camera(0.98 + 0.05 * q, 540, 880, () => { LOOK.set('hell', t); rays(540, 850, t * 3, '#ff7a26', '#f0400f'); fires(t, 1260, 1.1); const b = burning(t, 1, [[l - 0.2, { ...PIP }], [l, { sq: 0.15, mw: 1.45, loud: 1.5, tear: 0.7, smile: -0.8, bh: 1, lh: [-1.6, 1.0], rh: [1.6, 1.0] }], [m(0.34), { x: 420, rot: -0.16, lh: [-1.7, 0.6], rh: [1.4, 1.2] }], [m(0.67), { x: 660, rot: 0.16, lh: [-1.4, 1.2], rh: [1.7, 0.6] }]]); breathOfFire(b, t); }, 16, t);
  }],
  ['told', () => L(9) - 0.05, function iDidTellYou(t, q) {
    const l = L(9); camera(1.16 + 0.06 * q, 560, 800, () => { LOOK.set('sultry', t); actor('chili', t, [[l - 0.3, { ...SMOOTH, lx: -0.6 }], [l, { lx: 0, lid: 0.56, rot: 0.05, rh: [1.5, 0.5] }]]); });
  }],
  ['hi', () => L(10) - 0.12, function hiImWater(t, q, s) {
    const l = L(10), m = part(10), k = snap(t - s);
    camera(1.10 + 0.05 * q, 540, 880, () => { LOOK.set('cool', t); actor('water', t, [[s, { ...PIP, y: 1130 + 300 * (1 - k), lid: 0, smile: 1.2, bh: 0.6, rh: [1.5, 0.9] }], [l, { sq: 0.08, rot: 0.08, mw: 1.2, rh: [1.6, 1.0] }], [m(0.35), { rot: -0.07, lh: [-1.5, 0.7], rh: [1.5, 0.7] }]], { y: 1130 + 300 * (1 - k) }); });
  }],
  ['still', () => L(11) - 0.05, function stillBurning(t, q) { // poured the whole thing in. Nothing
    const l = L(11);
    camera(1.08 + 0.05 * q, 540, 880, () => { LOOK.set('hell', t); fires(t, 1260, 1.0); const b = burning(t, 1, [[l - 0.2, { ...PIP, ly: -0.8 }], [l, { sq: 0.14, mw: 1.45, loud: 1.5, tear: 0.8, smile: -0.9, bh: 1, lh: [-1.5, 0.9], rh: [1.5, 0.9] }]]); breathOfFire(b, t); for (let i = 0; i < 10; i++) { const u = (t * 1.8 + i / 10) % 1; G.save(); G.globalAlpha = 1 - u; oval(540 + (rnd(i) - 0.5) * 360, 500 - 330 * u, 40 + 60 * u, 34 + 50 * u); G.fillStyle = '#fff'; G.fill(); line(9); G.restore(); } }, 14, t);
    say('TSSSS', 540, 330, 150 * clamp((l + 0.8 - t) * 5), '#fff', 'Lilita', 50);
  }],
  ['barely', () => L(12) - 0.08, function iSaidBarely(t, q) {
    const l = L(12); camera(1.24 + 0.05 * q, 540, 870, () => { LOOK.set('cool', t); actor('water', t, [[l - 0.3, { ...PIP, lid: 0.1, smile: 0.5 }], [l, { lid: 0.42, smile: -0.2, br: 0.6, ...HIP }]]); });
  }],
  ['step', () => L(13) - 0.32, function stepAway(t, q, s) { // backlit, for no reason
    const l = L(13);
    camera(1.04 + 0.12 * q, 540, 850, () => { LOOK.set('navy', t); rays(540, 760, t * 0.5, '#4a6be0', '#2c4bb5'); oval(540, 760, 470, 520); G.save(); G.globalAlpha = 0.35; G.fillStyle = '#fff'; G.fill(); G.restore(); actor('milk', t, [[s, { ...MILK, lid: 0.99, lx: -0.6 }], [l, { lid: 0.35, lx: 0, ba: -0.2 }], [over(13) - 0.2, { rot: 0.04 }]]); });
  }],
  ['skim', () => L(14) - 0.12, function skimOrWhole(t, q) {
    const l = L(14), m = part(14);
    camera(1.06 + 0.05 * q, 540, 880, () => { LOOK.set('silk', t); actor('milk', t, [[l - 0.2, { ...MILK, lg: 'fist', rg: 'fist', lh: [-1.35, 0.5], rh: [1.35, 0.5] }], [l, { lh: [-1.40, 0.72], lx: -0.7 }], [m(0.45), { rh: [1.40, 0.72], lh: [-1.35, 0.5], lx: 0.7, br: 0.6 }]], { held: (_b, [x, y], [x2, y2]) => { minis(x - 14, y - 128, 'SKIM', '#3f8cff', -0.08); minis(x2 + 14, y2 - 128, 'WHOLE', '#e8403a', 0.08); } }); });
  }],
  ['matter', () => L(15) - 0.04, function doesItMatter(t) {
    const l = L(15); camera(1.20, 540, 850, () => { LOOK.set('hell', t); rays(540, 850, t * 3, '#ff7a26', '#f0400f'); const b = burning(t, 1, [[l - 0.2, { ...PIP }], [l, { sq: 0.15, mw: 1.45, loud: 1.5, tear: 0.8, ba: -0.4, smile: -0.8, lh: [-1.5, 0.9], rh: [1.5, 0.9] }]]); breathOfFire(b, t); }, 16, t);
  }],
  ['nohoney', () => L(16) - 0.08, function noHoney(t, q) {
    const l = L(16), m = part(16); camera(1.14 + 0.05 * q, 540, 860, () => { LOOK.set('silk', t); actor('milk', t, [[l - 0.3, { ...MILK }], [l, { rot: -0.05, lid: 0.5, rh: [1.4, 0.4], rg: 'open' }], [m(0.5), { rot: 0.04, br: 0.7 }]]); });
    note(['Penn State, 2019:', 'skim = whole'], t, m(0.45), 540, 270);
  }],
  ['glug', () => over(16) + 0.06, function glug(t, q, s) { // the best two seconds of Pip's life
    const k = clamp((t - s - 0.25) / 0.9);
    camera(1.12, 540, 850, () => { LOOK.set('silk', t); burning(t, 1 - k, [[s, { ...PIP, lid: 0.3, ly: -1, smile: 0.3, mw: 1.2, rg: 'fist', lh: [-0.8, 0.3] }], [s + 0.7, { lid: 0.95 }]], { rot: -0.06, grab: { r: [772, 868] }, held: () => minis(722, 868, 'MILK', '#3f8cff', -2.0) }); });
    say('GLUG GLUG', 540, 290, 120 * snap(t - s), '#fff', 'Lilita', 48); note(["milk's protein eases the burn"], t, s + 0.30, 540, 420);
  }],
  ['burned', () => L(17) - 0.14, function amIBurned(t, q) {
    const l = L(17); camera(1.22 + 0.06 * q, 540, 850, () => { LOOK.set('pip', t); burning(t, 0.12, [[l - 0.3, { ...PIP, lid: 0.3, smile: 0.2 }], [l, { ba: 0.45, lid: 0.1, smile: -0.4, lh: [-0.55, 0.36], rh: [0.55, 0.36], rot: 0.05 }]]); });
  }],
  ['alarm', () => L(18) - 0.08, function yourMouthHasAnAlarm(t, q) {
    const l = L(18), m = part(18);
    camera(mix(1.04, 1.10, q), 540, 880, () => { mouthRoom(t, false); alarm(690, 640, t, false, 1.2 * snap(t - m(0.36))); place(250, 1270, 0.80, () => actor('milk', t, [[l - 0.3, { ...MILK, lx: 0.4 }], [m(0.36), { lx: 0.8, rh: [1.6, 0.60], rg: 'point' }]])); });
    note(["Pip's mouth"], t, l + 0.1, 250, 440);
  }],
  ['leans', () => L(19) - 0.08, function heLeansOnIt(t, q) {
    const l = L(19), m = part(19), on = t > m(0.42);
    camera(0.98 + 0.05 * q, 600, 860, () => { mouthRoom(t, on); alarm(270, 640, t, on, 1.2); place(on ? 640 : 760, 1240, 0.92, () => actor('chili', t, [[l - 0.3, { ...SMOOTH, lh: [-1.2, 0.4], lg: 'open' }], [m(0.42), { rot: -0.17, lh: [-1.85, 0.66], lid: 0.55 }]])); if (on) say('BEEEEP', 640, 300, 170 * snap(t - m(0.42)), '#fff', 'Lilita', 54); }, on ? 7 : 0, t);
  }],
  ['everything', () => L(20) - 0.10, function iLeanOnEverything(t, q) {
    const l = L(20); camera(1.00 + 0.06 * q, 480, 830, () => { mouthRoom(t, false); alarm(60, 700, t, false, 0.9); place(640, 1230, 0.98, () => actor('chili', t, [[l - 0.3, { ...SMOOTH, rot: -0.17, lh: [-1.85, 0.62], lg: 'open' }], [l, { lid: 0.44, br: 1 }], [over(20) - 0.1, { lid: 0.62 }]])); });
  }],
  ['noteven', () => L(21) - 0.05, function notEvenHot(t, q) {
    const l = L(21), m = part(21);
    camera(0.90 + 0.05 * q, 560, 870, () => { LOOK.set('chop', t); place(800, 1210, 0.88, () => actor('chili', t, [[l - 0.3, { ...SMOOTH, lx: -0.4 }], [m(0.7), { lid: 0.2, bh: 0.5, smile: 0 }]])); place(280, 1210, 0.96, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.8 }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, ba: -0.35, rh: [1.6, 0.60], rg: 'point', lh: [-1.4, 0.9] }], [m(0.6), { rot: 0.09, lx: 0 }]])); }, 6, t);
    note(['actual fire: none'], t, m(0.55), 540, 280);
  }],
  ['charisma', () => L(22) - 0.10, function charisma(t, q) {
    const l = L(22); camera(1.08 + 0.12 * q, 570, 790, () => { LOOK.set('sultry', t); rays(540, 800, t * 0.5, '#c22a6e', '#a01f5c'); for (let i = 0; i < 5; i++) heart(110 + i * 215, 560 - ((t * 150 + i * 170) % 560) + 200, 26 + 7 * (i % 3)); actor('chili', t, [[l - 0.3, { ...SMOOTH }], [l, { rot: -0.05, br: 1 }], [over(22) - 0.05, { lid: 0.74 }], [over(22) + 0.05, { lid: 0.46 }]]); });
  }],
  ['chill', () => L(23) - 0.14, function wayMoreChill(t, q, s) {
    const l = L(23), m = part(23); camera(1.10 + 0.05 * q, 540, 820, () => { LOOK.set('mint', t); actor('shishito', t, [[s - 0.2, { ...SMOOTH, bend: -0.06, lid: 0.45 }], [l, { rh: [1.6, 0.60], lh: [-1.6, 0.60], lg: 'open' }], [m(0.5), { rot: -0.05, rh: [1.4, 0.3], lx: 0.8 }]]); });
    note(['a shishito pepper'], t, s + 0.2, 400, 290);
  }],
  ['goodness', () => L(24) - 0.05, function thankGoodness(t, q) {
    const l = L(24), e = over(24);
    camera(0.92 + 0.05 * q, 590, 860, () => { LOOK.set('mint', t); place(840, 1210, 0.86, () => actor('shishito', t, [[l - 0.2, { ...SMOOTH, bend: -0.06, lx: -0.5 }]])); place(300, 1210, 0.96, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { lid: 0.7, smile: 1, sq: -0.05, lx: 0.3 }], [e - 0.12, { mw: 1.5, rot: 0.14, lx: 0.9, lid: 0.3, bend: 0.12 }]])); if (t > e - 0.10) say('CHOMP', 470, 380, 140 * snap(t - e + 0.10), '#fff', 'Lilita', 48); });
  }],
  ['nine', () => L(25) - 0.08, function nineTimes(t, q) { // ten little dots, and one of them is not little
    const l = L(25), m = part(25);
    camera(1.08 + 0.05 * q, 540, 840, () => { LOOK.set('mint', t); place(540, 1310, 0.80, () => actor('shishito', t, [[l - 0.3, { ...SMOOTH, bend: -0.06 }], [l, { rh: [1.5, 0.45], lid: 0.55 }], [over(25) - 0.1, { lx: 0.8, br: 1 }]])); for (let i = 0; i < 10; i++) { const k = snap(t - m(i * 0.07)), hot = i === 9, x = 180 + (i % 5) * 180, y = 250 + Math.floor(i / 5) * 200; G.save(); G.translate(x, y); G.rotate(0.35); G.scale(1.45 * k, 1.45 * k); if (hot) flame(0, 70, 0.95, t, '#ff5a1f'); G.beginPath(); G.moveTo(0, 62); G.quadraticCurveTo(-34, 0, -28, -40); G.quadraticCurveTo(0, -64, 28, -40); G.quadraticCurveTo(34, 0, 0, 62); G.closePath(); G.fillStyle = hot ? '#e8263c' : '#6cc04a'; G.fill(); line(LINE - 3); G.restore(); } });
  }],
  ['tenth', () => over(25) + 0.06, function theTenth(t, q, s) { // she was the tenth
    const k = ease(t, s + 0.10, s + 0.55);
    camera(1.24 + 0.16 * q, 540, 840, () => { LOOK.set(k > 0.6 ? 'hell' : 'mint', t); burning(t, k, [[s, { ...PIP, lid: 0.1, smile: 0.5, lx: 0 }], [s + 0.3, { lid: 0, bh: 0.9, smile: -0.8, lh: [-0.9, 0.1], rh: [0.9, 0.1], lg: 'fist', rg: 'fist' }]], { shake: 9 * k }); }, 3 * k, t);
  }],
  ['tomorrow', () => L(26) - 0.12, function sameTime(t, q) {
    const l = L(26); camera(1.14 + 0.08 * q, 560, 790, () => { LOOK.set('sultry', t); for (const x of [110, 940]) flame(x, 1190, 0.8 + 0.2 * Math.sin(t * 9 + x), t); actor('chili', t, [[l - 0.3, { ...SMOOTH }], [l, { rh: [1.5, 0.6], rg: 'point', br: 1, rot: 0.04 }], [over(26) - 0.05, { lid: 0.75 }], [over(26) + 0.08, { lid: 0.46 }]]); });
  }],
  ['no', () => L(27) - 0.10, function bringingMilk(t, q, s) {
    const l = L(27), e = over(27);
    camera(1.18 + 0.12 * ease(t, s, e), 540, 850, () => { LOOK.set('pip', t); const b = burning(t, 0.9, [[s - 0.2, { ...PIP, lid: 0.25, smile: -0.1, lh: [-0.95, 0.1], rh: [0.95, 0.1] }], [l - 0.03, { lid: 0.48, ba: -0.14, smile: -0.4, rh: [1.25, 0.62], rg: 'point' }], [e + 0.2, { rh: [0.95, 0.1], rg: 'open' }], [e + 0.35, { lid: 0.50 }], [e + 0.85, { lid: 0.99, sq: -0.05 }], [e + 1.05, { lid: 0.50, sq: 0 }]]); if (t > e + 0.30 && t < e + 0.62) { const [x, y] = b.at(0, 0.27); flame(x, y + 20, 0.55 * snap(t - e - 0.30), t); } });
  }],
];
roll(LIST);
