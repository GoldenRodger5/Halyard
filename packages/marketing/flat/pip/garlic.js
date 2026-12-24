/**
 * Garlic, in the bold cartoon. One night together, and he never leaves: he is in the blood, so he is on the breath.
 * Needs props.js, and xmas.js for the lights: this is the night Breakfast ended on. Words and silences are in scene3d/toon_garlic.lines.json, facts in facts/pip-n1-garlic.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, L, over, part, box, say, place, pin, note, rays, PIP, HIP, FRONT, roll, crease */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = (t) => t > over(6) + 0.2; // the same snowy night, then the morning after

// ── Garlic: small, pale, and far too fond of you ──────────────────────────
const clove = (v) => Math.max(v < 0.72 ? Math.sqrt(Math.max(0, 1 - ((v - 0.35) / 0.37) ** 2)) : 0, v > 0.58 ? mix(0.46, 0.13, ease(v, 0.58, 0.84)) : 0);
KIND.garlic = { w: 285, h: 560, prof: clove, eye: 0.425, er: 76, gap: 78, mouth: 0.185 };
const BULB = ['#fbf1e4', '#d9bfe0', '#ffffff'], BREATH = ['#a8e05a', '#6fb236', '#e2ffae'];
SKIN.garlic = BULB;
Object.assign(WALL, { bedroom: ['#27306f', '#202860', '#141a45'], blood: ['#c81f3c', '#b01631', '#7d0d24'], alone: ['#1b1f4d', '#1b1f4d', '#11143a'], hall: ['#ff8fb8', '#ff79a8', '#d94f86'] });
PLAIN.push('blood', 'alone', 'hall');
LOOK.inside.garlic = (b) => {
  for (const u of [-0.86, -0.46, 0.02, 0.50, 0.88]) { const q = []; for (let i = 0; i <= 12; i++) { const v = 0.02 + i / 12 * 0.94; q.push(b.at(u * clove(v), v)); } if (Math.abs(u) > 0.1) { trace(q, false); line(7, b.p.ghost ? '#6fb236' : '#b98ac6'); } }
  if (!b.p.ghost) for (const s of [-1, 1]) { const [x, y] = b.at(s * 0.66, 0.24); oval(x, y, 40, 24); G.fillStyle = '#ffb3cf'; G.fill(); }
};
const strap = (b) => { for (const s of [-1, 1]) { trace([b.at(s * 0.50, 0.62), b.at(s * 0.74, 0.42), b.at(s * 0.80, 0.18)], false); line(44); line(24, '#ff7a59'); } };
LOOK.over.garlic = (b) => { if (b.p.bag) strap(b); };
LOOK.over.milk = (b) => crease(b);
LOOK.over.pearl = (b) => pin(b, 0, 0.09, () => { for (let i = -4; i <= 4; i++) { oval(i * 40, 26 - i * i * 2.4, 22, 22); G.fillStyle = '#fff'; G.fill(); line(7); } });

/** Breath: a fat ribbon from a mouth to wherever he has got to. */
function ribbon(pts, t, w0 = 14, w1 = 88) {
  const out = [], back = []; for (let i = 0; i <= 16; i++) { const u = i / 16, a = (1 - u) ** 2, b = 2 * u * (1 - u), c = u * u, x = a * pts[0][0] + b * pts[1][0] + c * pts[2][0], y = a * pts[0][1] + b * pts[1][1] + c * pts[2][1], dx = 2 * (1 - u) * (pts[1][0] - pts[0][0]) + 2 * u * (pts[2][0] - pts[1][0]), dy = 2 * (1 - u) * (pts[1][1] - pts[0][1]) + 2 * u * (pts[2][1] - pts[1][1]), n = Math.hypot(dx, dy) || 1, w = mix(w0, w1, u) + 9 * Math.sin(i * 1.5 - t * 6) * u; out.push([x - dy / n * w, y + dx / n * w]); back.unshift([x + dy / n * w, y - dx / n * w]); }
  trace([...out, ...back]); G.fillStyle = BREATH[0]; G.fill(); line(LINE);
}
const puffs = (x, y, t, n = 5, k = 1) => { for (let i = 0; i < n; i++) { const u = (t * 0.45 + i / n) % 1, r = (18 + 34 * Math.sin(u * 3.14)) * k; oval(x + (i - n / 2) * 74 * k + 26 * Math.sin(t * 2 + i), y - 170 * u * k, r, r * 0.9); G.fillStyle = BREATH[i % 2 ? 0 : 2]; G.fill(); line(9); } };
/** Him, as breath. Draws like any actor, in green, and floats. */
function ghost(t, keys, opt = {}) { SKIN.garlic = BREATH; const b = actor('garlic', t, keys, { ghost: 1, floor: 4000, ...opt }); SKIN.garlic = BULB; return b; }

const slab = (x, y, a, k, body) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); body(); G.restore(); };
const phone = (x, y, a, k = 1) => slab(x, y, a, k, () => { box(-80, -130, 160, 270, 30, '#120c22', LINE); box(-62, -108, 124, 212, 14, '#4b6bff', 0); box(-50, -60, 100, 66, 14, '#fff', 7); });
const brush = (x, y, a, k = 1) => slab(x, y, a, k, () => { box(-16, -40, 32, 330, 16, '#ff5d73', LINE - 1); box(-24, -140, 48, 112, 18, '#ff5d73', LINE - 1); box(20, -134, 46, 98, 10, '#fff', LINE - 2); for (const [i, c] of ['#5cc4ff', '#fff', '#5cc4ff'].entries()) { box(24, -128 + i * 30, 38, 24, 4, c, 0); } });
const bed = (y = 1080) => { G.beginPath(); G.moveTo(-300, y); G.quadraticCurveTo(200, y - 70, 540, y + 6); G.quadraticCurveTo(880, y + 60, 1400, y - 30); G.lineTo(1500, 2400); G.lineTo(-400, 2400); G.closePath(); G.fillStyle = '#6f7fe0'; G.fill(); line(LINE + 2); for (const [x, d] of [[80, 60], [430, 90], [820, 70]]) { G.beginPath(); G.moveTo(x, y + 70); G.quadraticCurveTo(x + 50, y + 190, x - 10, y + 190 + d); line(9, '#4c5bbd'); } };
const glow = (x, y, k = 1) => { G.save(); G.globalAlpha = 0.28; oval(x, y, 430 * k, 470 * k); G.fillStyle = '#9fc8ff'; G.fill(); G.restore(); };
const bubble = (t, a, name, text, x, y, k0 = 1, c = '#e8325a') => { if (t < a) return; const k = snap(t - a) * k0; G.save(); G.translate(x, y); G.rotate(-0.04); G.scale(k, k); box(-260, -120, 520, 240, 54, '#fff', LINE); say(name, -30, -46, 60, '#8a7ab8'); say(text, 0, 70, 128, c); G.restore(); };
const plant = (x, y, k, faint, t) => { G.save(); G.translate(x, y); G.scale(k, k); const a = 1.75 * faint; for (const [l, d] of [[250, -0.5], [310, 0], [240, 0.5]]) { G.save(); G.rotate(d * (1 - faint) + a + 0.03 * Math.sin(t * 3)); G.beginPath(); G.moveTo(0, 0); G.quadraticCurveTo(-90, -l * 0.55, 0, -l); G.quadraticCurveTo(90, -l * 0.55, 0, 0); G.closePath(); G.fillStyle = faint > 0.6 ? '#b5a043' : '#2fae62'; G.fill(); line(LINE); G.restore(); } G.beginPath(); G.moveTo(-105, -30); G.lineTo(105, -30); G.lineTo(76, 170); G.lineTo(-76, 170); G.closePath(); G.fillStyle = '#e8703a'; G.fill(); line(LINE); box(-122, -54, 244, 56, 16, '#ff8f52', LINE); for (const s of [-1, 1]) { if (faint > 0.6) { for (const d of [-1, 1]) { G.beginPath(); G.moveTo(s * 36 - 15, 50 - 15 * d); G.lineTo(s * 36 + 15, 50 + 15 * d); line(10); } } else { oval(s * 36, 50, 22, 25); G.fillStyle = '#fff'; G.fill(); line(7); oval(s * 36 + 5, 50 + 4, 9, 10); G.fillStyle = INK; G.fill(); } } G.beginPath(); if (faint > 0.6) G.ellipse(0, 110, 17, 20, 0, 0, 7); else G.arc(0, 96, 22, 0.2, 2.9); line(8); G.restore(); };
const ring = (x, y, k, c) => { G.save(); G.translate(x, y); G.scale(k, k); oval(0, 0, 300, 92); line(120); line(92, '#fff'); for (let i = 0; i < 8; i += 2) { G.beginPath(); G.ellipse(0, 0, 300, 92, 0, i * 0.785, (i + 1) * 0.785); G.lineCap = 'butt'; G.strokeStyle = c; G.lineWidth = 92; G.stroke(); } G.restore(); };
const river = (y, t, c, amp = 34) => { G.beginPath(); G.moveTo(-300, y); for (let x = -300; x <= 1400; x += 40) G.lineTo(x, y + amp * Math.sin(x / 130 - t * 4)); G.lineTo(1400, 2500); G.lineTo(-300, 2500); G.closePath(); G.fillStyle = c; G.fill(); line(LINE); };
const cell = (x, y, r, a) => { G.save(); G.translate(x, y); G.rotate(a); oval(0, 0, r, r * 0.66); G.fillStyle = '#ff5468'; G.fill(); line(LINE - 2); oval(0, 0, r * 0.5, r * 0.28); G.fillStyle = '#c81f3c'; G.fill(); G.restore(); };
const heart = (x, y, r, c = '#ff3d6e') => { G.beginPath(); G.moveTo(x, y + r); G.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.45); G.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); G.closePath(); G.fillStyle = c; G.fill(); line(9); };
const fruit = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); G.beginPath(); G.moveTo(0, -60); G.bezierCurveTo(60, -110, 130, -60, 112, 20); G.bezierCurveTo(96, 100, 40, 112, 0, 90); G.bezierCurveTo(-40, 112, -96, 100, -112, 20); G.bezierCurveTo(-130, -60, -60, -110, 0, -60); G.closePath(); G.fillStyle = '#e8303f'; G.fill(); line(LINE); G.beginPath(); G.moveTo(0, -60); G.quadraticCurveTo(4, -110, 26, -128); line(14); oval(56, -112, 36, 16, -0.4); G.fillStyle = '#3fb56b'; G.fill(); line(8); oval(-60, -16, 16, 30, 0.5); G.fillStyle = '#ff98a0'; G.fill(); G.restore(); };
const yogurt = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); G.beginPath(); G.moveTo(-118, -80); G.lineTo(118, -80); G.lineTo(92, 110); G.lineTo(-92, 110); G.closePath(); G.fillStyle = '#fff'; G.fill(); line(LINE); box(-132, -104, 264, 40, 12, '#5cc4ff', LINE - 2); say('YOGURT', 0, 4, 58, '#3f8cff'); G.restore(); };
/** Outside the bedroom, looking in, from the bed. */
function windowAt(t, draw) { LOOK.set('alone', t); box(170, 190, 740, 960, 20, '#3b55c9', LINE + 4); G.save(); G.beginPath(); G.rect(170, 190, 740, 960); G.clip(); oval(760, 360, 92, 92); G.fillStyle = '#ffe9a8'; G.fill(); for (let i = 0; i < 9; i++) { oval(220 + 640 * rnd(i), 230 + 380 * rnd(i + 30), 7, 7); G.fill(); } draw(); G.restore(); box(170, 190, 740, 960, 20, null, LINE + 40); G.beginPath(); G.roundRect(170, 190, 740, 960, 20); line(34, '#fff3d6'); box(110, 1140, 860, 74, 16, '#fff3d6', LINE); for (const s of [-1, 1]) { const x = 540 + s * 470; G.beginPath(); G.moveTo(x - 130, 110); G.lineTo(x + 130, 110); G.quadraticCurveTo(x + s * 60, 700, x + s * 130, 1300); G.lineTo(x - s * 60, 1300); G.quadraticCurveTo(x - s * 150, 700, x - 130, 110); G.closePath(); G.fillStyle = '#e8325a'; G.fill(); line(LINE); } }

const YAWN = over(6) + 0.62;
T.lines.push({ who: 'pip', at: YAWN, m: [0.1, 0.25, 0.5, 0.75, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 0.95, 0.8, 0.5, 0.2] }); // a yawn has no words

const LIST = [
  ['dont', 0, function dontAnswer(t) {
    const l = L(0);
    camera(mix(0.94, 1.02, ease(t, 0, over(0))), 560, 860, () => {
      LOOK.set('bedroom', t); glow(430, 900);
      place(810, 1200, 0.86, () => actor('bruno', t, [[0, { ...PIP, seated: 1, lid: 0.1, lx: -0.9, ba: 0.4, bh: 0.6, smile: -0.7, rot: -0.10 }], [l + 0.1, { rot: -0.17, sq: 0.06, lh: [-1.35, 0.5], lg: 'open' }]], { armsBack: true }));
      actor('pip', t, [[0, { ...PIP, x: 380, seated: 1, lid: 0.05, bh: 0.7, ly: -0.7, lx: 0.2, smile: -0.1, lh: [-0.44, 0.10], rh: [0.34, 0.10], rg: 'fist', lg: 'fist' }], [over(0) - 0.05, { lx: 0.9, ly: 0 }]], { held: (_b, a, c) => { bed(1130); phone((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + 6, -0.06, 1.05); } });
    });
    bubble(t, 0.02, 'Garlic', 'u up?', 420, 300);
  }],
  ['notgoing', () => L(1) - 0.05, function notGoing(t) {
    const l = L(1), m = part(1);
    camera(1.20, 540, 850, () => { LOOK.set('bedroom', t); glow(540, 1000); actor('pip', t, [[l - 0.2, { ...PIP, seated: 1, lid: 0.35, lx: 0.8 }], [l, { rot: 0.05, lid: 0.45, ba: -0.25, smile: -0.2, lh: [-1.1, 0.2], rh: [1.15, 0.55], rg: 'open' }], [m(0.72), { lx: -0.4, ly: -0.9, lid: 0.30, rh: [0.7, 0.22] }]]); bed(1140); });
  }],
  ['tap', () => over(1) + 0.10, function tap(t, q, s) {
    const hit = s + 0.30, sent = t > hit;
    camera(1.06 + 0.06 * q, 540, 880, () => {
      LOOK.set('bedroom', t); box(110, 40, 860, 1500, 96, '#120c22', LINE + 6); box(160, 100, 760, 1380, 56, '#dfe6ff', 0); box(160, 100, 760, 170, 56, '#4b6bff', 0); say('Garlic', 540, 220, 100, '#fff');
      box(210, 340, 430, 190, 50, '#fff', LINE); say('u up?', 425, 470, 120, '#e8325a');
      if (sent) { const k = snap(t - hit); G.save(); G.translate(700, 730); G.scale(k, k); box(-180, -95, 360, 190, 50, '#3fb56b', LINE); say('hey', 0, 36, 124, '#fff'); G.restore(); }
      const y = 1010 + 260 * (1 - ease(t, s, hit)) + 70 * ease(t, hit + 0.05, hit + 0.25); slab(640, y, -1.75, 2.0, () => { G.beginPath(); G.moveTo(-40, 0); G.lineTo(-420, 60); line(66); LOOK.hand('point', t); });
    });
  }],
  ['say', () => L(2) - 0.05, function whatDidYouSay(t) {
    const l = L(2), m = part(2);
    camera(1.20, 540, 850, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, mw: 1.3, loud: 1.3, bh: 0.8, ba: 0.2, lx: -0.7, smile: -0.6, lh: [-1.40, 0.62], rh: [1.35, 0.72] }], [m(0.6), { rot: -0.10, lh: [-0.75, 0.86], rh: [0.75, 0.86] }]]); }, 9, t);
  }],
  ['hey', () => over(2) + 0.10, function hey(t) {
    const l = L(3);
    camera(1.24, 540, 850, () => { LOOK.set('bedroom', t); glow(540, 1000); actor('pip', t, [[l - 0.4, { ...PIP, seated: 1, lid: 0.5, lx: -0.9, ly: 0.3, smile: 0.2, sq: -0.08, lh: [-0.5, 0.15], rh: [0.5, 0.15] }], [l, { lx: 0.6, ba: 0.3, smile: 0.4 }]]); bed(1150); });
  }],
  ['outside', () => L(4) - 0.28, function outside(t, q, s) {
    const l = L(4), k = snap(t - s - 0.02);
    camera(1.04 + 0.08 * q, 540, 800, () => { windowAt(t, () => actor('garlic', t, [[s, { x: 540, y: 1160, bag: 1, lid: 0.30, smile: 0.9, lh: [-0.85, 0.62], rh: [0.85, 0.62] }], [l, { lid: 0.42, rot: 0.05, ba: 0.1 }], [over(4) + 0.02, { lid: 0.2, smile: 1.1, bh: 0.5 }]], { y: 1620 - 440 * k, armsBack: false })); });
  }],
  ['how', () => L(5) - 0.04, function how(t) {
    const l = L(5);
    camera(0.92, 540, 880, () => { LOOK.set('chop', t);
      place(800, 1210, 0.86, () => actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { rot: 0.14, lid: 0, bh: 0.9, sq: 0.08, lx: -0.6, smile: -1, lh: [-0.75, 0.85], rh: [0.8, 0.85] }]]));
      place(330, 1220, 1.0, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { rot: -0.12, sq: 0.15, mw: 1.35, loud: 1.4, bh: 0.9, lx: 0.4, lh: [-1.4, 0.9], rh: [1.3, 0.9] }]])); }, 10, t);
  }],
  ['onenight', () => L(6) - 0.12, function oneNight(t, q, s) {
    const l = L(6), m = part(6);
    camera(1.12 + 0.06 * q, 540, 800, () => windowAt(t, () => actor('garlic', t, [[s - 0.2, { x: 540, y: 1180, bag: 1, lid: 0.3, smile: 0.8, lh: [-0.85, 0.12], rh: [0.85, 0.12] }], [l, { rot: -0.07, lid: 0.45, rh: [0.95, 0.70], rg: 'point' }], [m(0.36), { rot: 0.07, ba: 0.35, bh: 0.4, lid: 0.15, lh: [-0.25, 0.10], rh: [0.35, 0.08], rg: 'open' }], [over(6) + 0.04, { lidB: 0.85, smile: 1.2 }]])));
  }],
  ['morning', () => YAWN - 0.34, function morning(t, q, s) {
    const go = ease(t, YAWN + 0.20, YAWN + 0.75), f = ease(t, YAWN + 0.78, YAWN + 0.95);
    camera(1.02 + 0.03 * q, 540, 880, () => {
      LOOK.set('dawn', t); plant(880, 1090, 1.0, f, t);
      const b = place(330, 1220, 0.98, () => actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.8, smile: 0.2, lh: [-1.0, 0.2], rh: [1.0, 0.2] }], [YAWN, { lid: 0.99, sq: 0.13, mw: 1.35, loud: 1.4, smile: 0, bh: 0.4, rot: -0.07, lh: [-1.3, 1.02], rh: [0.95, 1.06], lg: 'fist', rg: 'fist' }], [YAWN + 0.72, { lid: 0.15, sq: 0, rot: 0.03, lx: 0.9, smile: -0.2, lh: [-1.0, 0.2], rh: [1.0, 0.2] }]])); void b;
      if (go > 0) { const x = mix(350, 690, go), y = mix(1000, 760, go); ribbon([[350, 1012], [500, 1080], [x, y + 60]], t, 16, 20 + 80 * go); place(x, y + 90, 0.22 + 0.60 * go, () => ghost(t, [[s, { x: 540, y: 1190, lid: 0.35, smile: 1.2, lh: [-1.2, 0.7], rh: [1.2, 0.7] }]])); }
    });
  }],
  ['company', () => L(7) - 0.08, function company(t, q) {
    const l = L(7), m = part(7);
    camera(1.18 + 0.05 * q, 540, 860, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.2, { ...PIP, ...HIP, lid: 0.3 }], [l, { lid: 0.5, lx: -0.8, smile: 0.5, rot: 0.06, br: 0.8 }], [m(0.6), { rot: -0.05, lx: 0.2, br: 1.2, smile: 0.8 }]]); });
  }],
  ['brushed', () => L(8) - 0.04, function brushed(t) {
    const l = L(8), m = part(8);
    camera(1.14, 540, 870, () => { LOOK.set('pip', t); const b = actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.7, ba: 0.3, smile: -0.4, lh: [-1.3, 0.5], rh: [1.32, 0.60], rg: 'fist' }], [m(0.62), { rot: 0.08, rh: [1.45, 0.72] }]], { held: (_b, _l, [x, y]) => brush(x + 34, y - 116, 0.28, 1.0) }); for (const [u, v, r] of [[-0.36, 0.20, 26], [-0.15, 0.155, 34], [0.12, 0.15, 30], [0.36, 0.19, 24]]) { const [fx, fy] = b.at(u, v); oval(fx, fy, r, r * 0.9); G.fillStyle = '#fff'; G.fill(); line(8); } });
    for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1; G.save(); G.globalAlpha = 1 - u; oval(330 + 60 * i, 640 - 260 * u, 20 + 34 * u, 20 + 30 * u); G.fillStyle = BREATH[0]; G.fill(); line(8); G.restore(); }
  }],
  ['honey', () => L(9) - 0.18, function honey(t, q) {
    const l = L(9), m = part(9);
    camera(1.14 + 0.05 * q, 540, 850, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.4, lx: -0.6 }], [l, { lid: 0.99, rot: -0.03 }], [m(0.28), { lid: 0.45, lx: -0.4, rot: 0.05, br: 0.7, rh: [1.4, 0.40], rg: 'open' }], [m(0.72), { lx: 0, ly: -0.5, rh: [1.35, 0.30] }]]); });
  }],
  ['where', () => L(10) - 0.04, function where(t) {
    const l = L(10), m = part(10);
    camera(1.20, 540, 860, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.8, ba: 0.4, smile: -0.6, lx: -0.8, rot: -0.07, lh: [-0.80, 0.88], rh: [0.80, 0.88] }], [m(0.5), { lx: 0.8, rot: 0.07, lh: [-0.8, 0.12], rh: [0.8, 0.12] }]]); });
  }],
  ['inblood', () => over(10) + 0.12, function inBlood(t, q, s) {
    const l = L(11);
    camera(1.16 + 0.20 * ease(t, s, over(11) + 0.3), 540, 800, () => { LOOK.set('blood', t); actor('milk', t, [[s - 0.2, { x: 540, ...FRONT, lid: 0.45, smile: 0, lh: [-1.1, 0.10], rh: [1.1, 0.10] }], [l, { lid: 0.18, ba: 0.1, bh: 0.2 }], [over(11), { lid: 0.30, br: 0.9 }]]); });
  }],
  ['river', () => over(11) + 0.24, function rider(t, q, s) { // down he goes, on a pool ring
    const l = L(12), m = part(12);
    camera(1.00 + 0.06 * q, 540, 880, () => {
      LOOK.set('blood', t); for (const [i, y] of [180, 330].entries()) { G.beginPath(); for (let x = -300; x <= 1400; x += 60) G[x > -300 ? 'lineTo' : 'moveTo'](x, y + 34 * Math.sin(x / 190 + i * 2 + t)); line(30 - 8 * i, '#7d0d24'); }
      for (const [i, [x0, y, k, c]] of [[150, 650, 0.34, '#5cc4ff'], [900, 720, 0.40, '#ffd84d']].entries()) { const x = x0 + 70 * (t - s) + 14 * Math.sin(t * 3 + i), Y = y + 16 * Math.sin(t * 4 + i * 2); place(x, Y + 40 * k, k, () => actor('garlic', t, [[s, { x: 540, y: 1190, lid: 0.2, smile: 1.2, lh: [-1.2, 0.3], rh: [1.35, 0.85] }]], { mw: 0.01, ra: 0.5 * Math.sin(t * 10 + i) })); ring(x, Y, k, c); }
      river(760, t, '#e8304c'); for (let i = 0; i < 6; i++) { const u = (0.13 * t + rnd(i + 3)) % 1; cell(-150 + 1400 * u, 860 + 110 * (i % 3) + 20 * Math.sin(t * 3 + i), 62 + 20 * rnd(i), 0.3 * Math.sin(t * 2 + i)); }
      const X = mix(400, 560, ease(t, s, s + 1.0)), Y = 1120 + 22 * Math.sin(t * 4); actor('garlic', t, [[s, { x: X, y: Y, lid: 0.4, smile: 0.9, rot: -0.05, lh: [-1.1, 0.35], rh: [1.1, 0.35] }], [l, { lx: -0.8, ly: 0.4, lh: [-1.45, 0.72], rot: 0.05 }], [m(0.55), { lx: 0.7, rh: [1.45, 0.78], rot: -0.06, lid: 0.3 }]], { x: X, y: Y }); ring(X, Y - 40, 1.02, '#ff8fd0');
      river(1230, t + 1, '#ff3f58', 26); for (let i = 0; i < 4; i++) { const u = (0.2 * t + rnd(i + 23)) % 1; cell(-200 + 1500 * u, 1340 + 40 * (i % 2), 80, 0.3 * Math.sin(t * 2 + i)); }
    });
  }],
  ['lungs', () => L(13) - 0.08, function lungs(t, q, s) { // the lift from the blood to the breath
    camera(1.0 + 0.05 * q, 540, 880, () => {
      LOOK.set('blood', t); poly([[-400, 1000], [1500, 1000], [1500, 2400], [-400, 2400]], '#b01631'); const br = 1 + 0.05 * Math.sin((t - s) * 5);
      for (const d of [-1, 1]) { G.save(); G.translate(540 + d * 60, 760); G.scale(d * br, br); G.beginPath(); G.moveTo(70, -330); G.bezierCurveTo(230, -420, 430, -60, 420, 260); G.bezierCurveTo(400, 440, 190, 380, 90, 300); G.bezierCurveTo(40, 200, 40, -200, 70, -330); G.closePath(); G.fillStyle = '#ff9db4'; G.fill(); line(LINE + 3); for (const [y, l] of [[-120, 150], [30, 210], [180, 190]]) { G.beginPath(); G.moveTo(90, y); G.quadraticCurveTo(90 + l * 0.5, y + 10, 90 + l, y + 70); line(16, '#e8607f'); } G.restore(); }
      box(430, 60, 220, 1500, 40, '#ffd3de', LINE + 3); river(1290, t, '#e8304c');
      for (let i = 0; i < 4; i++) { const y = 1500 - ((t - s) * 640 + i * 400) % 1600, g = y < 620; box(445, y - 180, 190, 250, 18, '#ffd84d', LINE); place(540, y + 48, 0.32, () => (g ? ghost : (a, b) => actor('garlic', a, b))(t, [[s, { x: 540, y: 1190, lid: 0.35, smile: 1.1, lh: [-0.7, 0.05], rh: [0.7, 0.05] }]], { mw: 0.01 })); }
    });
    note(['blood, then lungs,', 'then breath'], t, s + 0.18, 540, 300);
  }],
  ['thinkofme', () => L(14) - 0.10, function thinkOfMe(t, q, s) {
    const l = L(14), k = ease(t, s, s + 0.28);
    camera(0.94 + 0.05 * q, 520, 860, () => {
      LOOK.set('love', t); const x = mix(480, 730, k), y = mix(1030, 1080, k);
      place(270, 1220, 0.92, () => actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.1, lx: 0.6 }], [s + 0.2, { lid: 0, lx: 0.95, bh: 0.7, ba: 0.4, smile: -0.8, rot: -0.09, lh: [-1.1, 0.4], rh: [0.7, 0.10] }]]));
      ribbon([[330, 1020], [440, 1180], [x, y + 20]], t); place(x, y + 60, 0.96 * k + 0.04, () => ghost(t, [[s, { x: 540, y: 1190, lid: 0.35, smile: 0.8, lx: -0.9 }], [l, { rot: -0.12, lid: 0.45, ba: 0.15, lh: [-1.02, 0.12], lg: 'open', rh: [0.95, 0.66] }], [over(14) - 0.05, { lidB: 0.9 }]]));
      for (let i = 0; i < 4; i++) { const u = (t * 0.6 + i / 4) % 1; heart(560 + 120 * i + 20 * Math.sin(t * 3 + i), 560 - 330 * u, 34 * Math.sin(u * 3.1)); }
    });
  }],
  ['stop', () => L(15) - 0.04, function stop(t) {
    const l = L(15), m = part(15);
    camera(1.20, 540, 850, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.15, mw: 1.4, loud: 1.4, bh: 0.9, ba: 0.3, smile: -0.7, lh: [-1.45, 0.90], rh: [1.45, 0.90] }], [m(0.45), { rot: -0.08, rh: [1.5, 0.50], rg: 'point' }]]); }, 9, t);
  }],
  ['howlong', () => over(15) + 0.06, function howLong(t, q, s) { // tries it. Cannot
    const l = L(16), m = part(16), held = t < l;
    camera(1.18, 540, 860, () => { LOOK.set('pip', t); actor('pip', t, [[s - 0.1, { ...PIP, wide: 1.13, lid: 0, bh: 0.8, smile: -0.9, sq: -0.05, lh: [-0.42, 0.28], rh: [0.42, 0.28] }], [l, { wide: 1, sq: 0.14, mw: 1.35, loud: 1.35, ba: -0.2, smile: -0.5, lh: [-1.35, 0.7], rh: [1.35, 0.7] }], [m(0.6), { rot: 0.07, lx: 0.8 }]]); if (!held) puffs(560, 560, t, 5, 1.1); });
  }],
  ['day', () => L(17) - 0.05, function day(t, q, s) {
    const l = L(17), m = part(17);
    camera(1.02 + 0.05 * q, 570, 850, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.2, { x: 390, ...FRONT, ...HIP, lid: 0.4 }], [l, { lx: 0.7, rh: [1.35, 0.62], rg: 'fist', rot: -0.04 }], [m(0.6), { lx: 0, lid: 0.55, br: 0.7 }]], { grab: { r: [815, 850] }, held: () => {
      G.save(); G.translate(815, 640); const k = snap(t - m(0.10)); G.scale(k, k); oval(0, 0, 190, 190); G.fillStyle = '#fff'; G.fill(); line(LINE + 4); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; G.beginPath(); G.moveTo(150 * Math.cos(a), 150 * Math.sin(a)); G.lineTo(168 * Math.cos(a), 168 * Math.sin(a)); line(10); } for (const [r, w, a] of [[90, 22, (t - s) * 1.6], [140, 13, (t - s) * 14]]) { G.beginPath(); G.moveTo(0, 0); G.lineTo(r * Math.sin(a), -r * Math.cos(a)); line(w); } G.restore(); } });
      for (let i = 0; i < 3; i++) { const u = clamp((t - m(0.62 + 0.10 * i)) / 1.7); if (u > 0 && u < 1) place(690 + 130 * i + 24 * Math.sin(t * 3 + i), 1330 - 250 * u, 0.30 * Math.min(1, u * 6), () => ghost(t, [[s, { x: 540, y: 1190, lid: 0.35, smile: 1.1, lh: [-1.2, 0.7], rh: [1.2, 0.7] }]], { mw: 0.01, ra: 0.5 * Math.sin(t * 10 + i) })); } });
    note(['up to 24 hours'], t, m(0.10), 540, 290);
  }],
  ['imCooking', () => L(18) - 0.05, function imCooking(t, q) { // the job he got yesterday starts today
    const l = L(18), m = part(18);
    camera(1.14 + 0.05 * q, 540, 860, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, rg: 'fist', rh: [1.25, 0.42] }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.9, ba: 0.4, smile: -0.6, lh: [-0.75, 0.86], rh: [1.4, 0.62] }], [m(0.6), { rot: 0.07, lx: 0.8, ba: 0.6 }]], { held: (_b, _l, [x, y]) => ladle(x, y, 0.16 + 0.10 * Math.sin(t * 9), 0.95) }); puffs(700, 640, t, 4, 0.8); });
  }],
  ['toothbrush', () => L(19) - 0.14, function toothbrush(t, q, s) {
    const l = L(19), m = part(19);
    camera(1.10 + 0.04 * q, 540, 860, () => { LOOK.set('love', t); ribbon([[-120, 1150], [260, 1330], [540, 1120]], t, 20, 110); ghost(t, [[s - 0.2, { x: 540, y: 1150, lid: 0.3, smile: 0.9, lh: [-1.0, 0.1], rh: [0.6, 0.05], rg: 'fist' }], [l, { rh: [1.12, 0.66], rot: 0.05, bh: 0.5, lid: 0.1 }], [m(0.7), { rot: -0.04, smile: 1.3 }]], { held: (_b, _l, [x, y]) => brush(x + 20, y - 118, 0.16, 1.0) }); for (let i = 0; i < 3; i++) heart(210 + 60 * i, 560 - 70 * i + 14 * Math.sin(t * 4 + i), 26 + 8 * i); });
  }],
  ['nobody', () => over(19) + 0.30, function nobodyWantsMe(t, q, s) { // the quiet one
    const l = L(20), m = part(20);
    camera(1.02 + 0.20 * ease(t, s, over(20) + 0.4), 540, 900, () => {
      LOOK.set('alone', t); G.save(); G.globalAlpha = 0.20; poly([[430, -300], [650, -300], [1000, 1300], [80, 1300]], '#c9d4ff'); G.restore(); oval(540, 1230, 470, 80); G.fillStyle = '#6a55b8'; G.fill();
      ghost(t, [[s - 0.2, { x: 540, y: 1200, sq: -0.07, lid: 0.35, ly: -0.7, smile: -0.2, ba: 0.4, lh: [-0.55, 0.02], rh: [0.55, 0.02], rg: 'fist', lg: 'fist' }], [m(0.50), { lid: 0.55, ba: 0.65, smile: -0.7, sq: -0.10, lx: -0.3 }], [over(20) + 0.12, { lid: 0.98 }], [over(20) + 0.26, { lid: 0.40 }]], { held: (_b, _l, [x, y]) => brush(x + 66, y - 52, 0.9, 0.7) });
    });
  }],
  ['sad', () => L(21) - 0.22, function sad(t, q) {
    const l = L(21);
    camera(1.22 + 0.06 * q, 540, 850, () => { LOOK.set('alone', t); actor('pip', t, [[l - 0.4, { ...PIP, lid: 0.2, ba: 0.45, smile: -0.4, lh: [-0.35, 0.18], rh: [0.35, 0.18] }], [l, { rot: 0.05, ba: 0.65, bh: 0.4, lx: 0.4 }]], { tear: 0.03 }); });
  }],
  ['stay', () => L(22) - 0.12, function canStay(t, q, s) {
    const l = L(22);
    camera(1.10 + 0.14 * q, 540, 850, () => { LOOK.set('love', t); rays(540, 860, t, '#ff8fb8', '#ff79a8'); ghost(t, [[s - 0.2, { x: 540, y: 1180, lid: 0.4, ba: 0.4, smile: -0.4 }], [l - 0.04, { sq: 0.12, lid: 0, bh: 0.9, ba: 0.3, smile: 1.4, ly: 0.4, lh: [-0.30, 0.05], rh: [0.30, 0.05], lg: 'fist', rg: 'fist' }]]); for (const s2 of [-1, 1]) heart(540 + s2 * 330, 620 + 20 * Math.sin(t * 6), 50); });
  }],
  ['nope', () => L(23) - 0.03, function nope(t) {
    const l = L(23);
    camera(1.24, 540, 850, () => { LOOK.set('chop', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.17, mw: 1.45, loud: 1.45, ba: -0.4, smile: -0.7, lh: [-1.3, 0.8], rh: [1.3, 0.8] }]]); }, 10, t);
  }],
  ['apple', () => L(24) - 0.16, function apple(t, q, s) {
    const l = L(24), m = part(24), one = m(0.26), two = m(0.68);
    camera(1.06 + 0.05 * q, 540, 850, () => { LOOK.set('green', t); actor('milk', t, [[s - 0.2, { x: 540, ...FRONT, ...HIP, lid: 0.4 }], [l, { rot: -0.03, lid: 0.45 }], [one, { lh: [-1.55, 0.42], lg: 'fist', lx: -0.7, rot: 0.03 }], [two, { rh: [1.55, 0.42], rg: 'fist', lx: 0.7, rot: -0.03 }]], { held: (_b, a, c) => { if (t > one) fruit(a[0] - 6, a[1] - 92, snap(t - one)); if (t > two) yogurt(c[0] + 6, c[1] - 104, snap(t - two)); } }); });
  }],
  ['protection', () => L(25) - 0.10, function protection(t, q) { // he has one of each in his hands, and thinks about it
    const l = L(25);
    camera(1.10 + 0.06 * q, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.2, lx: -0.8, ly: 0.3, lh: [-1.45, 0.36], rh: [1.45, 0.36], lg: 'fist', rg: 'fist' }], [l, { rot: 0.06, lid: 0.35, br: 1.0, lx: 0.5, ly: 0, smile: -0.1 }], [over(25) + 0.02, { lx: 0, lid: 0.1, bh: 0.4 }]], { held: (_b, a, c) => { fruit(a[0] - 4, a[1] - 88, 0.92); yogurt(c[0] + 4, c[1] - 100, 0.92); } }); });
  }],
  ['exactly', () => L(26) - 0.12, function exactly(t, q) {
    const l = L(26);
    camera(1.20 + 0.08 * q, 540, 820, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.45, lx: -0.5 }], [l, { lx: 0, lid: 0.55, smile: 0.2 }], [over(26), { lidB: 0.45, smile: 0.6, rot: 0.04 }]]); });
  }],
  ['knock', () => over(26) + 0.42, function knock(t, q, s) { // three heads, one door
    camera(0.96 + 0.04 * q, 560, 880, () => { LOOK.set('hall', t); const n = s + 0.24;
      place(230, 1210, 0.72, () => actor('milk', t, [[s - 0.2, { x: 540, ...FRONT, lid: 0.4, lx: 0.2, lh: [-1.1, 0.1], rh: [1.1, 0.1] }], [n + 0.10, { lx: 0.95, br: 0.8 }]]));
      ribbon([[590, 1040], [690, 1130], [800, 1000]], t, 12, 70); place(820, 1040, 0.66, () => ghost(t, [[s - 0.2, { x: 540, y: 1190, lid: 0.3, smile: 0.9, lx: -0.8 }], [n + 0.22, { lx: 0.95, lid: 0, bh: 0.9, smile: -0.6, sq: 0.08, lh: [-0.5, 0.10], rh: [0.5, 0.10] }]]));
      place(540, 1240, 0.84, () => actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.35, lx: -0.4, lh: [-0.55, 0.10], rh: [0.55, 0.10] }], [n + 0.05, { lx: 0.95, lid: 0, bh: 0.8, smile: -0.5, sq: 0.06, lh: [-0.55, 0.14], rh: [0.55, 0.14] }]])); });
  }],
  ['cousin', () => L(27) - 0.62, function cousin(t, q, s) { // he brought flowers
    const l = L(27), m = part(27), open = ease(t, s, s + 0.35);
    camera(1.0 + 0.12 * ease(t, s, over(27)), 540, 860, () => {
      LOOK.set('alone', t); poly([[200, 90], [880, 90], [880, 1180], [200, 1180]], '#ff5d73'); G.save(); G.globalAlpha = 0.5 * open; poly([[200, 1180], [880, 1180], [1560, 2400], [-480, 2400]], '#ff8f9c'); G.restore();
      G.save(); G.beginPath(); G.rect(-200, 90, 1500, 1090); G.clip(); const droop = ease(t, m(0.60), m(0.80)); actor('onion', t, [[s - 0.2, { x: 510, y: 1200, lid: 0.45, smile: 0.7, lh: [-0.70, 0.16], rh: [0.52, 0.12], rg: 'fist', br: 0.5 }], [l - 0.05, { smile: -0.1, lid: 0.35, lx: -0.5, ba: 0.2, rot: -0.03 }], [m(0.62), { lid: 0.10, bh: 0.6, ba: 0.4, smile: -0.5, rot: 0.04 }]], { held: (_b, _l, [x, y]) => {
      G.save(); G.translate(x, y); G.scale(0.86, 0.86); G.rotate(0.42 + 0.5 * droop); for (const [i, [a, c]] of [[-0.45, '#ffd84d'], [0, '#fff'], [0.45, '#5cc4ff']].entries()) { G.save(); G.rotate(a); G.beginPath(); G.moveTo(0, 0); G.lineTo(0, -150); line(22); line(9, '#3fb56b'); for (let j = 0; j < 6; j++) { oval(38 * Math.cos(j * 1.047), -175 + 38 * Math.sin(j * 1.047), 27, 27); G.fillStyle = c; G.fill(); line(7); } oval(0, -175, 22, 22); G.fillStyle = '#ff8f2b'; G.fill(); line(7); G.restore(); void i; } poly([[-80, -90], [80, -90], [16, 90], [-16, 90]], '#efc98f'); G.beginPath(); G.moveTo(-80, -90); G.lineTo(80, -90); G.lineTo(16, 90); G.lineTo(-16, 90); G.closePath(); line(LINE - 2); G.restore(); } }); G.restore();
      box(200, 90, 680, 1100, 0, null, LINE + 40); G.beginPath(); G.rect(200, 90, 680, 1100); line(34, '#fff3d6'); const w = mix(680, 90, open); poly([[200, 90], [200 + w, 90 + 50 * open], [200 + w, 1180 + 60 * open], [200, 1180]], '#a5552a'); G.beginPath(); G.moveTo(200, 90); G.lineTo(200 + w, 90 + 50 * open); G.lineTo(200 + w, 1180 + 60 * open); G.lineTo(200, 1180); G.closePath(); line(LINE);
    });
  }],
  ['no', () => over(27) + 0.16, function whatCousin(t, q, s) { // and out he comes with the words
    const l = L(28), e = over(28), go = ease(t, l + 0.25, e + 0.25);
    camera(mix(1.18, 1.02, ease(t, l + 0.2, e + 0.3)), 540, 860, () => {
      LOOK.set('pip', t); place(mix(540, 330, go), 1220, 1.0, () => actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.1, bh: 0.6, smile: -0.2, lh: [-1.15, 0.12], rh: [0.3, 0.3] }], [l - 0.05, { lid: 0.08, bh: 0.8, ba: 0.3, smile: 0.5, lx: -0.7, ly: 0.3, lh: [-1.35, 0.60], lg: 'open' }], [e + 0.40, { lx: 0.95, ly: 0, lid: 0.3, bh: 0, smile: -0.4, lh: [-1.15, 0.12] }], [e + 1.05, { lx: 0, lid: 0.55, ba: -0.14 }], [e + 1.55, { lid: 0.99 }]], { armsBack: true }));
      if (go > 0.02) { const x = mix(560, 770, go), y = mix(1040, 940, go), px = mix(560, 350, go); ribbon([[px, 1030], [mix(px, x, 0.4), 1170], [x, y + 30]], t, 14, 20 + 76 * go); place(x, y + 80, 0.10 + 0.72 * go, () => ghost(t, [[s, { x: 540, y: 1190, lid: 0.3, smile: 1.1, lx: 0.4, lh: [-0.8, 0.1], rh: [1.2, 0.4] }], [e + 0.45, { rh: [1.30, 0.95], lid: 0.1, bh: 0.5 }], [e + 1.05, { lx: -0.9, lid: 0.4, rot: -0.12 }]], { ra: t > e + 0.45 ? 0.5 * Math.sin(t * 14) : 0 })); }
    });
  }],
];
roll(LIST);
