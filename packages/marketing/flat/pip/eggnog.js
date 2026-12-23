/**
 * The Eggnog, in the bold cartoon. Pip is on the guest list. It is not a guest list.
 * Poses hang off spoken lines (`L(n)`, plus seconds). Words and silences are in scene3d/xmas_01.py.
 */
/* global LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, mouthOf, rnd, snap, spring */
const L = (n) => T.lines[n].at, over = (n) => L(n) + T.lines[n].m.length / 24, part = (n) => (k) => mix(L(n), over(n), k);
window.END = T.end;

// ── The guests ────────────────────────────────────────────────────────────
const egg = (more = {}) => ({ ...KIND.bruno, ...more });
const carton = (v) => (v < 0.74 ? 1 : v < 0.89 ? mix(1, 0.74, (v - 0.74) / 0.15) : 0.78);
Object.assign(KIND, {
  milk: { w: 200, h: 700, prof: carton, eye: 0.545, er: 72, gap: 76, mouth: 0.33, lash: 1 },
  nog: { w: 205, h: 700, prof: carton, eye: 0.545, er: 72, gap: 76, mouth: 0.33, lash: 1 },
  bourbon: { w: 200, h: 820, prof: (v) => (v < 0.54 ? 1 : v < 0.70 ? mix(1, 0.34, ease(v, 0.54, 0.70)) : v < 0.86 ? 0.34 : 0.44), eye: 0.435, er: 66, gap: 72, mouth: 0.255 },
  sal: { w: 165, h: 380, prof: (v) => (v < 0.30 ? Math.sqrt(Math.max(0, 1 - ((0.30 - v) / 0.30) ** 2)) : v > 0.70 ? Math.sqrt(Math.max(0, 1 - ((v - 0.70) / 0.30) ** 2)) : 1), eye: 0.62, er: 62, gap: 64, mouth: 0.33 },
  pearl: egg({ w: 240, h: 600, lash: 1 }), blue: egg({ w: 238, h: 590 }), speck: egg({ w: 250, h: 630 }), dot: egg({ w: 236, h: 600 }),
});
Object.assign(SKIN, { milk: ['#f6f9ff', '#c5d3ee', '#ffffff'], nog: ['#ffcf4a', '#eda321', '#fff0ad'], bourbon: ['#c96a1b', '#8f4310', '#ffb35c'], sal: ['#8fe04a', '#58a92c', '#d8ff9c'], pearl: ['#fff3e2', '#e2c9ab', '#ffffff'], blue: ['#9adbe6', '#63aebd', '#dffaff'], speck: ['#e6bf92', '#c4956a', '#fbe3c4'], dot: ['#d99a78', '#b06f50', '#f3c9ae'] });
Object.assign(WALL, { green: ['#1fa873', '#17965f', '#0e6b48'], red: ['#e23b50', '#cc2c42', '#931a30'], gold: ['#ffc53d', '#ffb01f', '#d9860f'], plum: ['#7b3fc0', '#6a31ab', '#43207a'], navy: ['#2c4bb5', '#233d9b', '#152663'], pink: ['#ff8fb8', '#ff79a8', '#d94f86'], stove: ['#ff8a3d', '#f57526', '#c14f12'] });
PLAIN.push('plum', 'pink', 'stove');

const box = (x, y, w, h, r, c, w2 = LINE) => { G.beginPath(); G.roundRect(x, y, w, h, r); if (c) { G.fillStyle = c; G.fill(); } if (w2) line(w2); };
const say = (text, x, y, size, c, font = 'Lilita', edge = 0) => { G.font = `${size}px ${font}`; G.textAlign = 'center'; G.lineJoin = 'round'; if (edge) { G.strokeStyle = INK; G.lineWidth = edge; G.strokeText(text, x, y + 6); G.strokeText(text, x, y); } G.fillStyle = c; G.fillText(text, x, y); };
/** Draw what is made for the middle of the frame somewhere else, at another size. */
const place = (x, y, k, draw, flip = 1) => { G.save(); G.translate(x, y); G.scale(k * flip, k); G.translate(-540, -1190); draw(); G.restore(); };
/** Draw in the space of a body: across, up, turned with it. */
const pin = (b, u, v, draw) => { const [x, y] = b.at(u, v); G.save(); G.translate(x, y); G.rotate(b.turn(v)); draw(); G.restore(); };
function wrap(b, v0, v1, c) { const q = []; for (let i = 0; i <= 10; i++) q.push(b.at(-1.2 + i * 0.24, v1)); for (let i = 10; i >= 0; i--) q.push(b.at(-1.2 + i * 0.24, v0)); trace(q); G.fillStyle = c; G.fill(); line(LINE - 3); }

const partyHat = (b, c, c2, v = 0.955, k = 1) => pin(b, 0, v, () => { G.rotate(0.12); G.scale(k, k); G.beginPath(); G.moveTo(-78, 12); G.lineTo(4, -176); G.lineTo(80, 8); G.quadraticCurveTo(0, 40, -78, 12); G.closePath(); G.fillStyle = c; G.fill(); G.save(); G.clip(); for (const y of [-20, -78, -132]) { G.beginPath(); G.moveTo(-90, y + 8); G.lineTo(90, y - 10); line(18, c2); } G.restore(); G.beginPath(); G.moveTo(-78, 12); G.lineTo(4, -176); G.lineTo(80, 8); G.quadraticCurveTo(0, 40, -78, 12); G.closePath(); line(LINE); oval(4, -180, 24, 24); G.fillStyle = '#fff'; G.fill(); line(LINE - 3); });
const santaHat = (b, t) => pin(b, 0, 0.90, () => { G.rotate(0.10); const s = 14 * Math.sin(t * 5); G.beginPath(); G.moveTo(-120, 4); G.quadraticCurveTo(-90, -190, 60, -176); G.quadraticCurveTo(190, -160, 200 + s, -34); G.quadraticCurveTo(150, -100, 92, -92); G.quadraticCurveTo(120, -50, 122, 4); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE); box(-146, -22, 292, 62, 31, '#fff'); oval(200 + s, -16, 36, 36); G.fillStyle = '#fff'; G.fill(); line(LINE - 1); });
const bow = (b, v, c, k = 1) => pin(b, 0, v, () => { G.scale(k, k); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(0, 0); G.quadraticCurveTo(s * 50, -62, s * 98, -46); G.quadraticCurveTo(s * 84, 0, s * 98, 46); G.quadraticCurveTo(s * 50, 62, 0, 0); G.closePath(); G.fillStyle = c; G.fill(); line(LINE - 1); } oval(0, 0, 24, 28); G.fillStyle = c; G.fill(); line(LINE - 1); });

Object.assign(LOOK.inside, {
  milk(b) { wrap(b, -0.1, 0.20, '#3f8cff'); pin(b, 0, 0.055, () => say('MILK', 0, 26, 104, '#fff')); },
  nog(b) { wrap(b, -0.1, 0.20, '#d6293e'); pin(b, 0, 0.055, () => say('EGGNOG', 0, 24, 84, '#fff')); },
  bourbon(b) { wrap(b, 0.015, 0.165, '#fff1d0'); pin(b, 0, 0.088, () => say('BOURBON', 0, 24, 72, '#7a2f0a')); wrap(b, 0.86, 1.1, '#2b1c33'); const q = []; for (let i = 0; i <= 8; i++) q.push(b.at(-0.78, 0.22 + i * 0.035)); trace(q, false); line(16, '#ffd9a0'); },
  sal(b) { for (const [u, v, r] of [[-0.55, 0.20, 20], [0.35, 0.13, 26], [0.62, 0.42, 16], [-0.1, 0.87, 14]]) { const [x, y] = b.at(u, v); oval(x, y, r, r); G.fillStyle = '#58a92c'; G.fill(); } },
  bruno(b) { if (b.p.towel) { wrap(b, 0.03, 0.27, '#ffd1e3'); for (const v of [0.10, 0.20]) { trace([b.at(-1, v), b.at(0, v - 0.02), b.at(1, v)], false); line(8, '#ff8fb8'); } } },
  speck(b) { for (let i = 0; i < 16; i++) { const [x, y] = b.at(-0.8 + 1.6 * rnd(i), 0.08 + 0.85 * rnd(i + 20)); oval(x, y, 9, 11); G.fillStyle = '#a06a3c'; G.fill(); } },
});
const crease = (b) => { trace([b.at(-1, 0.735), b.at(0, 0.735), b.at(1, 0.735)], false); line(LINE - 2); trace([b.at(-0.76, 0.89), b.at(0, 0.89), b.at(0.76, 0.89)], false); line(LINE - 2); };
Object.assign(LOOK.over, {
  pip(b, t) { santaHat(b, t); bow(b, 0.13, '#1fa873', 0.85); },
  milk(b) { crease(b); pin(b, 0.42, 0.90, () => { G.rotate(0.2); for (const [x, y, a] of [[-34, -8, -0.5], [34, -10, 0.5]]) { G.save(); G.translate(x, y); G.rotate(a); oval(0, 0, 40, 20); G.fillStyle = '#1fa873'; G.fill(); line(8); G.restore(); } for (const [x, y] of [[-12, 0], [12, -2], [0, -18]]) { oval(x, y, 13, 13); G.fillStyle = '#e8403a'; G.fill(); line(6); } }); },
  nog(b, t) {
    crease(b); const p = b.p, down = p.shades || 0; // a boa, and sunglasses that slide down for the important part
    const boa = []; for (let i = 0; i <= 9; i++) { const u = -1.12 + i * 0.249; boa.push(b.at(u, 0.255 - 0.05 * (1 - (u / 1.12) ** 2) + 0.006 * Math.sin(t * 9 + i))); }
    for (const [r, c] of [[46, INK], [35, '#ff8fd0']]) for (const [i, [x, y]] of boa.entries()) { oval(x, y, r + 5 * (i % 2), r); G.fillStyle = c; G.fill(); }
    pin(b, 0.13 * p.lx, KIND.nog.eye - 0.085 * down, () => { for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 8, -44); G.lineTo(s * 172, -56); G.quadraticCurveTo(s * 176, 62, s * 88, 66); G.quadraticCurveTo(s * 14, 60, s * 8, -44); G.closePath(); G.fillStyle = '#2b1c33'; G.fill(); line(LINE); poly([[s * 88 - 34, -34], [s * 88 - 6, -36], [s * 88 - 36, 34], [s * 88 - 56, 26]], '#7a5ab0'); } });
  },
  bourbon(b) { pin(b, 0.11 * b.p.lx, 0.325, () => { for (const s of [-1, 1]) { G.beginPath(); G.moveTo(0, -12); G.quadraticCurveTo(s * 60, -34, s * 112, 6); G.quadraticCurveTo(s * 128, 22, s * 134, -8); G.quadraticCurveTo(s * 136, 46, s * 80, 40); G.quadraticCurveTo(s * 30, 36, 0, 14); G.closePath(); G.fillStyle = '#3a1d10'; G.fill(); line(8); } }); },
  sal(b, t) { partyHat(b, '#ff4d9d', '#ffd84d', 0.955, 0.86); if (b.p.ring) wrap(b, 0.02, 0.17, '#ff5d73'); void t; },
  bruno(b) { if (b.p.towel) { pin(b, 0, 0.90, () => { oval(0, -20, 150, 70); G.fillStyle = '#fff'; G.fill(); line(LINE); G.beginPath(); G.arc(16, -34, 40, 0.3, 5.4); line(LINE - 3); }); } else partyHat(b, '#3f8cff', '#ffd84d'); },
  pearl(b) { partyHat(b, '#e8403a', '#fff'); }, blue(b) { partyHat(b, '#ff8f2b', '#fff'); }, speck(b) { partyHat(b, '#1fa873', '#ffd84d'); }, dot(b) { partyHat(b, '#8a4bc0', '#ff8fb8'); },
});

// ── The room, dressed for the night ───────────────────────────────────────
function room(name, t, lights = true) {
  LOOK.set(name, t);
  if (!PLAIN.includes(name)) { G.save(); G.beginPath(); G.rect(838, 228, 234, 294); G.clip(); G.fillStyle = '#131a4d'; G.fillRect(800, 200, 300, 360); for (let i = 0; i < 18; i++) { const u = (t * 0.22 + rnd(i)) % 1; oval(838 + 234 * rnd(i + 30) + 14 * Math.sin(t * 2 + i), 215 + 320 * u, 8, 8); G.fillStyle = '#fff'; G.fill(); } G.fillStyle = '#fff3d6'; G.fillRect(946, 200, 18, 360); G.fillRect(800, 372, 300, 18); G.restore(); }
  if (!lights) return;
  const at = (i) => [-120 + i * 110, 250 + 70 * Math.sin((((i % 4) + 4) % 4) / 4 * Math.PI)];
  G.beginPath(); for (let i = 0; i <= 12; i++) { const [x, y] = at(i); G[i ? 'lineTo' : 'moveTo'](x, y); } line(9);
  for (let i = 0; i <= 12; i++) { const [x, y] = at(i), on = (Math.floor(t * 3) + i) % 3, c = ['#ffd84d', '#ff5d73', '#5cc4ff'][i % 3]; if (on) { G.save(); G.globalAlpha = 0.28; oval(x, y + 32, 52, 56); G.fillStyle = c; G.fill(); G.restore(); } oval(x, y + 32, 20, 27); G.fillStyle = on ? c : '#5a3b6e'; G.fill(); line(7); }
}
/** The guest list. `ring` draws itself round the bad news. */
function list(x, y, a, k, rows, title, ring = 0, row = 0) {
  G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); const h = 210 + rows.length * 112;
  box(-286, -h / 2 + 14, 600, h, 20, INK, 0); box(-300, -h / 2, 600, h, 20, '#fffaf0', LINE + 1);
  say(title, 0, -h / 2 + 100, 78, '#e23b50'); G.beginPath(); G.moveTo(-230, -h / 2 + 128); G.lineTo(230, -h / 2 + 122); line(8, '#1fa873');
  rows.forEach((r, i) => say(r, 0, -h / 2 + 232 + i * 112 + (i === row ? 16 : 0), i === row ? 118 : 88, INK, 'Caveat'));
  if (ring > 0) { G.beginPath(); G.ellipse(0, -h / 2 + 208 + row * 112, 240, 66, -0.04, -2.2, -2.2 + 6.9 * ring); line(17, '#e23b50'); }
  G.restore();
}
function confetti(t, s, n = 34) { for (let i = 0; i < n; i++) { const u = ((t - s) * (0.30 + 0.25 * rnd(i + 9)) + rnd(i)) % 1; G.save(); G.translate(1080 * rnd(i + 50) + 40 * Math.sin(t * 3 + i), -60 + 1500 * u); G.rotate(t * 4 * (rnd(i) - 0.5) + i); box(-15, -9, 30, 18, 4, ['#ffd84d', '#ff5d73', '#5cc4ff', '#fff', '#8fe04a'][i % 5], 6); G.restore(); } }
function rays(x, y, t, a, b, n = 24) { for (let i = 0; i < n; i++) { const an = i / n * 6.283 + t * 0.25; poly([[x, y], [x + 2200 * Math.cos(an), y + 2200 * Math.sin(an)], [x + 2200 * Math.cos(an + 0.14), y + 2200 * Math.sin(an + 0.14)]], i % 2 ? a : b); } }
/** Swimming tails, behind him. He never stops. */
const tails = (x, y, t, k = 1) => { for (let j = 0; j < 4; j++) { G.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12, X = x + (j - 1.5) * 52 * k + 26 * k * Math.sin(u * 6 - t * 15 + j) * u, Y = y + 190 * u * k; G[i ? 'lineTo' : 'moveTo'](X, Y); } line(26 * k); line(10 * k, '#8fe04a'); } };
const drops = (x, y, q, c, n = 22, up = 1100) => { if (q > 0 && q < 0.9) for (let i = 0; i < n; i++) { const a = -1.57 + (rnd(i) - 0.5) * 2.2, v = up * (0.5 + 0.6 * rnd(i + 40)), r = (14 + 20 * rnd(i + 80)) * clamp(1.1 - q); oval(x + Math.cos(a) * v * q, y + Math.sin(a) * v * q + 1700 * q * q, r * 0.8, r * 1.1); G.fillStyle = c; G.fill(); line(8); } };
const SAL = [SKIN.sal, ['#f2c53d', '#c98f1c', '#fff0a0'], ['#ff7a4d', '#d1442a', '#ffc0a0']], hot = (i) => { SKIN.sal = SAL[i]; };
const spoon = (x, y, a, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-15, 0, 30, 430, 15, '#c98a4b'); oval(0, -44, 62, 82); G.fillStyle = '#dca061'; G.fill(); line(LINE); oval(0, -48, 34, 50); G.fillStyle = '#b87838'; G.fill(); G.restore(); };
function note(rows, t, a, x = 540, y = 330) { if (t < a) return; const k = snap(t - a); G.save(); G.translate(x, y); G.rotate(-0.045); G.scale(k, k); G.font = '88px Caveat'; const w = Math.max(...rows.map((r) => G.measureText(r).width)) + 90, h = 96 * rows.length + 50; box(-w / 2 + 12, -h / 2 + 14, w, h, 22, INK, 0); box(-w / 2, -h / 2, w, h, 22, '#fffaf0', LINE - 2); rows.forEach((r, i) => say(r, 0, -h / 2 + 96 + 96 * i, 88, INK, 'Caveat')); G.restore(); }

const HIP = { lh: [-1.18, 0.12], lg: 'hip', rh: [1.18, 0.12], rg: 'hip' };
const PIP = { x: 540, y: 1120, floor: 1240 };
const FRONT = { y: 1190 };
const MENU = ['cream', 'sugar', 'nutmeg', 'bourbon', '6 EGGS'];

/** Everybody else from the carton, all very pleased to be here. */
function friends(t, s, mood = 'party') {
  const row = [['blue', 105, 1090, 0.60], ['speck', 905, 1080, 0.62], ['dot', 300, 1130, 0.68], ['bruno', 760, 1140, 0.72]];
  for (const [i, [who, x, y, k]] of row.entries()) {
    const hop = mood === 'party' ? 44 * Math.abs(Math.sin(t * (6.5 + i * 0.5) + i * 1.3)) : 0;
    place(x, y - hop, k, () => actor(who, t, [[s - 1, { ...PIP, smile: mood === 'party' ? 1.2 : -0.7, bh: 0.5, lid: mood === 'party' ? 0.05 : 0, ba: mood === 'party' ? 0 : 0.5, lh: [-1.35, 0.95], rh: [1.35, 0.95 + 0.0 * i] }]], { rot: mood === 'party' ? 0.12 * Math.sin(t * 6.5 + i) : 0, ra: 0.4 * Math.sin(t * 13 + i), la: 0.4 * Math.sin(t * 13 + i + 1) }));
  }
}

// ── The scenes ────────────────────────────────────────────────────────────
const LIST = [
  ['guest', 0, function guest(t, q) {
    const m = part(0);
    camera(1.10 + 0.05 * q, 540, 850, () => {
      room('green', t);
      const b = actor('pip', t, [
        [0, { ...PIP, x: 420, sq: -0.06, lid: 0, bh: 0.8, smile: 1.1, lh: [-1.15, 0.30], rh: [1.0, 0.48] }],
        [L(0) - 0.04, { sq: 0.12, mw: 1.3, loud: 1.25, smile: 1.2, rh: [1.18, 0.62], lh: [-1.5, 0.95], rot: -0.06 }],
        [m(0.48), { sq: 0.02, rot: 0.10, bend: 0.08, lx: 0.7, lh: [-1.45, 0.65], lg: 'fist' }],
        [m(0.86), { sq: 0.10, rot: -0.05, lx: 0.1, lh: [-1.5, 1.0] }],
      ]);
      const [x, y] = b.at(1.18, 0.62); list(x + 90, y + 30, 0.10 + b.p.rot, 0.58, ['cream', 'sugar', '6 EGGS'], 'XMAS PARTY', 0, 2);
      G.save(); G.translate(x - 20, y + 10); LOOK.hand('fist', t); G.restore();
    }, 4 * (mouthOf(t, 'pip') > 0.6), t);
  }],
  ['honey', () => L(1) - 0.06, function honey(t, q) {
    const l = L(1), m = part(1);
    camera(1.12 + 0.05 * q, 540, 850, () => {
      room('red', t);
      actor('milk', t, [
        [l - 0.3, { x: 540, ...FRONT, lid: 0.98, smile: 0.1, rot: 0.05, ...HIP }],
        [l + 0.02, { lid: 0.50, ba: 0.25, rot: -0.07, lx: -0.2, rh: [1.42, 0.38], rg: 'open' }],
        [m(0.38), { lid: 0.98, rot: 0, smile: -0.1 }],
        [m(0.48), { lid: 0.42, lx: 0.5, rot: 0.08, bend: 0.06, rh: [1.42, 0.62], ra: 0.4, br: 0.7 }],
        [m(0.92), { lidB: 0.30, smile: 0.2, rh: [1.18, 0.12], rg: 'hip', ra: 0 }],
      ]);
    });
  }],
  ['six', () => L(2) - 0.04, function six(t, q) {
    const l = L(2), m = part(2);
    camera(1.0 + 0.10 * ease(t, m(0.35), m(0.8)), 540, 900, () => {
      room('green', t, false);
      place(540, 800, 0.92, () => actor('pip', t, [[l - 0.2, { ...PIP, lid: 0, bh: 0.7, smile: 1, sq: -0.1, armsBack: true }], [l, { sq: 0.10, mw: 1.2, loud: 1.2, rot: 0.05 }], [m(0.5), { rot: -0.06, ly: -0.7 }]]));
      const k = snap(t - l + 0.04); list(540, mix(1900, 900, k) + 12 * Math.sin(t * 11), -0.03, 1.08, MENU, 'XMAS PARTY', ease(t, m(0.40), m(0.85)), 4);
      for (const d of [-1, 1]) { G.save(); G.translate(540 + d * 330, mix(1900, 700, k)); if (d > 0) G.scale(-1, 1); LOOK.hand('fist', t); G.restore(); }
    });
  }],
  ['howmany', () => L(3) - 0.05, function howMany(t, q) {
    const l = L(3), m = part(3);
    camera(1.04 + 0.05 * q, 540, 880, () => {
      room('red', t);
      place(300, 1190, 0.92, () => actor('milk', t, [
        [l - 0.2, { x: 540, ...FRONT, lid: 0.45, lx: 0.8, rot: 0.03, ...HIP }],
        [l + 0.02, { rot: 0.10, bend: 0.06, rh: [1.42, 0.45], rg: 'open', br: 0.6 }],
        [m(0.50), { rot: 0.02, lid: 0.40, rh: [1.45, 0.70], rg: 'point', ra: -0.2, lx: 1 }],
        [over(3), { lid: 0.55, smile: 0.4 }],
      ]));
      place(815, 1190, 0.70, () => actor('pip', t, [
        [l - 0.2, { ...PIP, smile: 1.1, bh: 0.7, lx: -0.7, lh: [-1.1, 0.2], rh: [1.1, 0.2] }],
        [m(0.75), { smile: 0.1, bh: 0.2, sq: -0.04, lx: 0 }],
      ]));
    });
  }],
  ['five', () => over(3) + 0.10, function five(t, q, s) {
    const l = L(4), turn = s + 0.30;
    camera(1.02 + 0.06 * q, 540, 880, () => {
      room('gold', t); friends(t, s); confetti(t, s, 16);
      actor('pip', t, [
        [s - 0.2, { x: 540, y: 1250, floor: 1370, lid: 0.1, smile: 0.1, lh: [-1.0, 0.1], rh: [1.0, 0.1] }],
        [turn, { lx: -1, rot: -0.09, bend: -0.10, bh: 0.5 }],
        [turn + 0.24, { lx: 1, rot: 0.09, bend: 0.10 }],
        [l - 0.04, { lx: 0, rot: 0, bend: 0, lid: 0, bh: 0.2, ba: 0.45, smile: -0.6, sq: -0.08 }],
      ]);
    });
  }],
  ['want', () => L(5) - 0.05, function want(t, q) {
    const l = L(5), m = part(5);
    camera(1.12 + 0.10 * q, 540, 850, () => {
      LOOK.set('plum', t); rays(540, 760, t, '#8f50d6', '#5f2a9c');
      actor('pip', t, [
        [l - 0.2, { ...PIP, sq: -0.15, ba: 0.4, lh: [-0.6, 0.4], rh: [0.6, 0.4] }],
        [l + 0.01, { sq: 0.14, ba: 0.5, bh: 0.6, mw: 1.35, loud: 1.35, smile: -0.7, lh: [-1.4, 0.90], rh: [1.4, 0.90] }],
        [m(0.45), { rot: 0.10, sq: 0.03, lh: [-0.85, 0.72], rh: [0.85, 0.72] }],
        [m(0.75), { rot: -0.08, sq: 0.13, lh: [-1.45, 0.55], rh: [1.45, 0.55] }],
      ], { shake: 4 });
    }, 7 * (mouthOf(t, 'pip') > 0.5), t);
  }],
  ['eggnog', () => L(6) - 0.06, function eggnog(t, q) {
    const l = L(6), m = part(6);
    camera(1.12 + 0.03 * q, 540, 850, () => {
      room('red', t);
      actor('milk', t, [
        [l - 0.2, { x: 540, ...FRONT, lid: 0.45, smile: 0.1, ...HIP }],
        [l + 0.03, { rh: [1.40, 0.50], rg: 'open', rot: -0.06, br: 0.5 }],
        [m(0.22), { lid: 0.60, rot: 0.06, rh: [1.18, 0.12], rg: 'hip' }],
      ]);
    });
  }],
  ['bowl', () => part(6)(0.27), function bowl(t, q, s) { // what she means
    const m = part(6), raw = m(0.80);
    camera(1.02 + 0.08 * q, 540, 860, () => {
      LOOK.set('plum', t); poly([[-400, -400], [1500, -400], [1500, 2400], [-400, 2400]], '#241145'); poly([[330, -400], [750, -400], [1120, 1300], [-40, 1300]], '#4a2a80');
      // Two halves of a shell, gone up. What is left is underdressed
      for (const d of [-1, 1]) { const k = snap(t - m(0.42)); G.save(); G.translate(540 + d * mix(10, 300, k), mix(640, 330, k) + 14 * Math.sin(t * 5 + d)); G.rotate(d * mix(0, 0.7, k)); G.beginPath(); if (d < 0) G.arc(0, 0, 170, 1.57, 4.71); else G.arc(0, 0, 170, -1.57, 1.57); G.lineTo(-20, -60); G.lineTo(26, -10); G.lineTo(-20, 50); G.closePath(); G.fillStyle = '#f0a765'; G.fill(); line(LINE + 2); G.restore(); }
      const drop = ease(t, m(0.42), m(0.62)), y = mix(560, 1000, drop * drop), shy = t > raw;
      G.save(); G.translate(540, y + 8 * Math.sin(t * 6)); G.scale(1 + 0.10 * spring(t - m(0.62), 1), 1 - 0.10 * spring(t - m(0.62), 1));
      if (t > m(0.42)) { oval(0, 60, 330, 120); G.fillStyle = '#fff7e0'; G.fill(); line(LINE); oval(0, 0, 168, 150); G.fillStyle = '#ffb01f'; G.fill(); line(LINE + 2); oval(-66, -76, 34, 18, -0.5); G.fillStyle = '#ffe29a'; G.fill();
        for (const d of [-1, 1]) { oval(d * 56, -20, 46, 52); G.fillStyle = '#fff'; G.fill(); line(LINE - 2); oval(d * 56 + (shy ? 20 * Math.sin(t * 9) : 0), -14, 16, 18); G.fillStyle = INK; G.fill(); G.beginPath(); G.moveTo(d * 24, -100 + (d < 0 ? 10 : 10)); G.lineTo(d * 92, -84); line(18); }
        oval(0, 62, shy ? 16 : 34, shy ? 12 : 26); G.fillStyle = '#5a0b2c'; G.fill(); line(8);
        if (shy) for (const d of [-1, 1]) { G.save(); G.translate(d * 110, 104); G.rotate(d < 0 ? 0.2 : 2.9); LOOK.hand('open', t); G.restore(); } }
      G.restore();
      // The glass bowl is in front of him, and does not help
      G.beginPath(); G.moveTo(60, 800); G.quadraticCurveTo(90, 1300, 400, 1340); G.lineTo(680, 1340); G.quadraticCurveTo(990, 1300, 1020, 800); G.save(); G.globalAlpha = 0.22; G.fillStyle = '#bfe8ff'; G.fill(); G.restore(); line(LINE + 4); oval(540, 800, 480, 62); line(LINE + 2, '#dff4ff'); G.beginPath(); G.moveTo(140, 900); G.quadraticCurveTo(160, 1130, 270, 1240); line(22, '#fff');
      for (let i = 0; i < 9; i++) { const u = ((t - s) * 0.9 + rnd(i)) % 1; oval(330 + 420 * rnd(i + 4), 120 + 700 * u, 9, 9); G.fillStyle = '#fff'; G.fill(); }
    });
    if (t > raw) say('RAW.', 540, 520, 230 * snap(t - raw), '#ff5d73', 'Lilita', 56);
  }],
  ['heated', () => L(7) - 0.22, function heated(t, q, s) {
    const l = L(7), m = part(7);
    camera(1.16 + 0.03 * q, 540, 850, () => {
      room('gold', t);
      actor('bruno', t, [
        [s - 0.2, { ...PIP, towel: 1, lid: 0.3, smile: 0.6, lx: -0.3, lh: [-1.0, 0.2], rh: [1.0, 0.2] }],
        [l, { rot: 0.09, bend: 0.06, lid: 0.1, bh: 0.5, br: 0.8, rh: [1.35, 0.55], rg: 'open', smile: 0.7 }],
        [m(0.60), { rot: -0.05, lid: 0.3, rh: [1.35, 0.70], ra: 0.4 }],
      ]);
    });
  }],
  ['raw', () => L(8) - 0.12, function somebodySaidRaw(t, q) {
    const l = L(8), m = part(8), k = snap(t - l + 0.04), out = clamp(k, 0, 1.3);
    camera(1.06 + 0.06 * q, 540, 860, () => {
      LOOK.set('plum', t); if (out > 0) rays(560, 700, t, '#ff5fb0', '#8f50d6');
      place(300, 1230, 0.80, () => { const b = actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.1, smile: 0.4, lx: 0.4, lh: [-1.1, 0.15], rh: [1.0, 0.15] }], [l - 0.02, { sq: -0.10, lid: 0, bh: 0.9, lx: 0.9, smile: -0.4, rot: -0.10, lh: [-1.35, 0.7] }]]); pin(b, 0.62, 0.45, () => { G.beginPath(); for (const [i, p] of [[-30, -110], [14, -50], [-22, -8], [20, 40], [-16, 100]].entries()) G[i ? 'lineTo' : 'moveTo'](...p); line(16); }); });
      const x = mix(420, 710, out), y = 1060 - 190 * Math.sin(Math.min(1, (t - l + 0.04) / 0.45) * 3.14) * (t > l - 0.04); tails(x, y - 30, t);
      if (out > 0.02) actor('sal', t, [
        [l - 0.1, { x, y, lid: 0, bh: 0.8, smile: 1.2, loud: 1.35, mw: 1.35, lh: [-1.4, 1.0], rh: [1.4, 1.0] }],
        [m(0.40), { rot: 0.14, lh: [-1.6, 0.5], rh: [1.5, 1.15] }],
        [m(0.78), { rot: -0.12, lh: [-1.55, 1.2], rh: [1.6, 1.2], sq: 0.12 }],
      ], { x, y, sq: 0.25 * (1 - Math.min(1, k)) });
      if (t > l) confetti(t + 3, l, 26);
    }, 10 * Math.exp(-5 * Math.max(0, t - l)) * (t > l), t);
  }],
  ['who', () => L(9) - 0.04, function whoIsThat(t) {
    const l = L(9), m = part(9);
    camera(1.18, 540, 860, () => {
      room('green', t);
      actor('pip', t, [
        [l - 0.2, { ...PIP, sq: -0.1, lid: 0, ba: 0.3, lx: 0.6 }],
        [l + 0.01, { sq: 0.13, rot: -0.14, bend: -0.10, mw: 1.35, loud: 1.35, bh: 0.7, lx: 0.9, smile: -0.5, rh: [1.45, 0.52], rg: 'point', ra: -0.1, lh: [-1.35, 0.8] }],
        [m(0.60), { rot: -0.20, rh: [1.55, 0.60] }],
      ], { shake: 3 });
    }, 6 * (mouthOf(t, 'pip') > 0.5), t);
  }],
  ['salmonella', () => L(10) - 0.05, function salmonella(t, q) {
    const l = L(10), m = part(10);
    camera(1.04 + 0.05 * q, 540, 870, () => {
      room('red', t);
      place(330, 1190, 0.96, () => actor('milk', t, [
        [l - 0.2, { x: 540, ...FRONT, lid: 0.5, lx: 0.8, ba: 0.2, ...HIP }],
        [l + 0.02, { rot: -0.05, lid: 0.55, smile: -0.4 }],
        [m(0.34), { lx: 0, lid: 0.98 }], [m(0.42), { lid: 0.40, rh: [1.40, 0.42], rg: 'open', rot: 0.05, br: 0.4 }],
        [m(0.80), { rh: [1.45, 0.62], ra: 0.3 }],
      ]));
      const x = 830 + 20 * Math.sin(t * 7), y = 1090 - 60 * Math.abs(Math.sin(t * 8)); tails(x, y - 24, t, 0.8);
      place(x, y, 0.80, () => actor('sal', t, [[0, { x: 540, y: 1190, lid: 0.05, smile: 1.3, bh: 0.6, lx: -0.6, lh: [-1.5, 1.0], rh: [1.5, 1.0] }]], { rot: 0.22 * Math.sin(t * 8), la: 0.5 * Math.sin(t * 16), ra: 0.5 * Math.sin(t * 16) }));
      if (t > m(0.04)) { G.save(); G.translate(815, 560); G.rotate(0.07); G.scale(0.8 * snap(t - m(0.04)), 0.8 * snap(t - m(0.04))); box(-235, -100, 470, 200, 22, '#fff', LINE); box(-235, -100, 470, 66, 22, '#e23b50', LINE); say('HELLO MY NAME IS', 0, -50, 42, '#fff'); say('Sal', 0, 72, 120, INK, 'Caveat'); G.restore(); }
    });
  }],
  ['plusone', () => L(11) - 0.04, function plusOne(t, q) {
    const l = L(11), m = part(11);
    camera(1.06 + 0.05 * q, 540, 870, () => {
      LOOK.set('pink', t); confetti(t, l, 22);
      const x = 700; tails(x, 1040, t);
      actor('sal', t, [
        [l - 0.2, { x, y: 1080, lid: 0, smile: 1.2, bh: 0.6, lh: [-1.3, 0.5], rh: [1.4, 0.9] }],
        [l + 0.02, { rot: -0.14, lx: -0.7, mw: 1.35, loud: 1.3, lh: [-1.75, 0.62], sq: 0.10 }],
        [m(0.55), { rot: 0.06, rh: [1.5, 1.2] }],
      ]);
      place(300, 1230, 0.88, () => actor('pearl', t, [[l - 0.2, { ...PIP, lid: 0.35, lx: -0.8, ba: 0.4, smile: -0.8, bh: 0.2, lh: [-0.8, 0.12], rh: [0.8, 0.12] }], [m(0.6), { lid: 0.99, smile: -1, sq: -0.05 }]]));
    });
  }],
  ['relax', () => over(11) + 0.12, function relax(t, q, s) {
    const l = L(12), m = part(12), k = ease(t, s, s + 0.34), x = mix(1500, 540, k);
    camera(1.00 + 0.07 * q, 540, 820, () => {
      room('navy', t);
      actor('bourbon', t, [
        [s - 0.2, { x, ...FRONT, lid: 0.5, smile: 0.4, rot: -0.30, lh: [-1.18, 0.10], lg: 'hip', rh: [1.3, 0.3] }],
        [s + 0.34, { rot: 0.10, sq: -0.05 }], [s + 0.50, { rot: 0, sq: 0 }],
        [l, { lid: 0.52, br: 0.9, rot: -0.05, rh: [1.42, 0.42], rg: 'open' }],
        [m(0.42), { lid: 0.98, rot: 0.05 }],
        [m(0.52), { lid: 0.42, ba: -0.25, rot: -0.04, lx: 0, rh: [1.28, 0.55], rg: 'fist', smile: 0.7 }],
        [m(0.92), { lidB: 0.55, smile: 1.0 }],
      ], { x });
      if (t < s + 0.40) for (let i = 0; i < 5; i++) { G.beginPath(); G.moveTo(x + 260 + i * 20, 640 + i * 110); G.lineTo(x + 480 + i * 40, 640 + i * 110); line(16, '#fff'); }
    }, 10 * Math.exp(-7 * Math.max(0, t - s - 0.34)) * (t > s + 0.34), t);
  }],
  ['vanilla', () => over(12) + 0.26, function vanilla(t, q, s) { // a glass of what kills everything
    const l = L(13), m = part(13), hitAt = over(12) + 0.42, fall = ease(t, s, hitAt), y = t < hitAt ? mix(-200, 1050, fall * fall) : 1050 + 14 * Math.sin(t * 4) + 90 * Math.exp(-5 * (t - hitAt)) * Math.sin(12 * (t - hitAt)), top = (x) => 910 + 12 * Math.sin(x * 0.012 + t * 5);
    camera(1.05 + 0.04 * q, 540, 860, () => {
      room('gold', t, false);
      G.beginPath(); G.moveTo(110, 560); G.lineTo(970, 560); G.lineTo(900, 1420); G.lineTo(180, 1420); G.closePath(); G.save(); G.globalAlpha = 0.45; G.fillStyle = '#fff'; G.fill(); G.restore();
      actor('sal', t, [
        [s - 0.2, { x: 540, y, lid: 0, bh: 0.8, smile: 1, ring: 1, lh: [-1.5, 1.2], rh: [1.5, 1.2] }],
        [hitAt + 0.10, { lid: 0.5, smile: 0.9, bh: 0.2, lh: [-1.65, 0.36], rh: [1.65, 0.36] }],
        [l, { lid: 0.05, bh: 0.9, mw: 1.1, rot: 0.08 }],
        [m(0.45), { lid: 0.60, smile: 1.3, rot: -0.08, rh: [1.30, 0.75], rg: 'fist' }],
      ], { y });
      const wet = () => { G.beginPath(); G.moveTo(135, top(135)); for (let x = 135; x <= 945; x += 30) G.lineTo(x, top(x)); G.lineTo(900, 1420); G.lineTo(180, 1420); G.closePath(); };
      G.save(); G.globalAlpha = 0.62; wet(); G.fillStyle = '#d97a22'; G.fill(); G.restore(); G.beginPath(); for (let x = 135; x <= 945; x += 30) G[x > 135 ? 'lineTo' : 'moveTo'](x, top(x)); line(12, '#ffb35c');
      for (let i = 0; i < 8; i++) { const u = (t * 0.5 + rnd(i)) % 1; oval(260 + 560 * rnd(i + 7), 1390 - 440 * u, 12, 12); G.fillStyle = '#ffd9a0'; G.fill(); }
      G.beginPath(); G.moveTo(110, 560); G.lineTo(180, 1420); G.lineTo(900, 1420); G.lineTo(970, 560); line(LINE + 6); G.beginPath(); G.moveTo(180, 660); G.lineTo(225, 1240); line(24, '#fff');
      drops(540, 900, t - hitAt, '#d97a22', 26, 1300);
    }, 14 * Math.exp(-6 * Math.max(0, t - hitAt)) * (t > hitAt), t);
  }],
  ['never', () => over(13) + 0.10, function never(t, q, s) {
    const l = L(14), m = part(14), n = L(15), pat = t > n - 0.05;
    camera(1.02 + 0.05 * q, 540, 850, () => {
      room('navy', t);
      const b = { b: null }; place(350, 1190, 0.92, () => { b.b = actor('bourbon', t, [
        [s - 0.2, { x: 540, ...FRONT, lid: 0.05, bh: 0.9, smile: -0.1, lx: -0.2, ly: -0.6, lh: [-1.1, 0.10], rh: [1.1, 0.10] }],
        [s + 0.30, { lx: 0.4, ly: 0 }],
        [l, { lid: 0.30, lx: -0.8, ba: 0.4, bh: 0.2, smile: -0.4, rh: [0.72, 0.62], rg: 'open' }],
        [m(0.55), { rot: -0.05, sq: -0.05, lid: 0.45 }],
        [n + 0.10, { ba: 0.6, sq: -0.09, smile: -0.8, lx: -0.5 }],
      ]); for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i * 0.33) % 1; const [x, y] = b.b.at([-0.75, 0.80, 0.55][i], 0.50); G.beginPath(); const Y = y + 190 * u; G.moveTo(x, Y - 26); G.quadraticCurveTo(x + 22, Y + 12, x, Y + 16); G.quadraticCurveTo(x - 22, Y + 12, x, Y - 26); G.fillStyle = '#d6f6ff'; G.fill(); line(8); } });
      place(800, 1190, 0.90, () => actor('milk', t, [
        [s - 0.2, { x: 540, ...FRONT, lid: 0.45, lx: -0.8, br: 0.5, smile: 0.3, ...HIP }],
        [n - 0.06, { rot: -0.09, lid: 0.60, smile: 0.7, lh: [-1.72, 0.52], lg: 'open' }],
        [n + 0.28, { lh: [-1.72, 0.44] }], [n + 0.46, { lh: [-1.72, 0.53] }], [n + 0.64, { lh: [-1.72, 0.44] }],
      ], { lx: pat ? 0 : -0.8 }));
    });
  }],
  ['booze', () => L(16) - 0.05, function booze(t) {
    const l = L(16), m = part(16);
    camera(1.18, 540, 860, () => {
      room('green', t);
      actor('pip', t, [
        [l - 0.2, { ...PIP, sq: -0.12, lid: 0, ba: 0.3 }],
        [l + 0.01, { sq: 0.12, bh: 0.6, mw: 1.3, loud: 1.3, lh: [-1.45, 0.70], rh: [1.45, 0.70], smile: -0.5 }],
        [m(0.55), { rot: 0.09, sq: 0.02, lh: [-0.80, 0.80], rh: [0.80, 0.80], ba: 0.5 }],
      ]);
    }, 5 * (mouthOf(t, 'pip') > 0.5), t);
  }],
  ['need', () => L(17) - 0.05, function need(t, q) {
    const l = L(17), m = part(17);
    camera(1.10 + 0.07 * q, 540, 850, () => {
      room('red', t);
      const b = actor('milk', t, [
        [l - 0.2, { x: 540, ...FRONT, lid: 0.5, ...HIP }],
        [l + 0.02, { rot: 0.05, lh: [-1.42, 0.40], lg: 'open', smile: -0.2 }],
        [m(0.30), { rot: -0.07, sq: 0.08, lid: 0.10, ba: -0.3, lh: [-1.18, 0.12], lg: 'hip', rh: [1.38, 0.66], rg: 'fist', smile: 0.4 }],
      ]);
      if (t > m(0.28)) { const [x, y] = b.at(1.38, 0.66); spoon(x, y - 150, 0.10 + 0.10 * Math.sin(t * 12), 1); G.save(); G.translate(x, y + 60); LOOK.hand('fist', t); G.restore(); }
    });
  }],
  ['stove', () => part(17)(0.50), function stove(t, q, s) {
    const l = L(18), m = part(18), heat = ease(t, s, over(18) + 0.1), deg = Math.round(mix(70, 160, heat)), sway = Math.sin(t * 5), red = heat > 0.6;
    camera(1.0 + 0.05 * q, 540, 880, () => {
      LOOK.set('stove', t);
      for (let i = 0; i < 5; i++) { G.beginPath(); for (let j = 0; j <= 10; j++) G.lineTo(250 + i * 120 + 24 * Math.sin(j * 0.8 + t * 6 + i), 640 - j * 38 - 40 * heat); G.save(); G.globalAlpha = 0.6 * heat; line(26, '#fff'); G.restore(); }
      spoon(500 + 270 * sway, 1000 + 30 * Math.cos(t * 5), 3.14 + 0.30 * sway, 1.0); // round and round behind him
      hot(red ? 1 : 0);
      actor('sal', t, [
        [s - 0.2, { x: 500, y: 1000, lid: 0.55, smile: 1.1, ring: 0, lh: [-1.9, 0.42], rh: [1.9, 0.42] }],
        [l, { lid: 0.25, bh: 0.5, smile: 0.3, lx: 0.3 }],
        [m(0.45), { rot: 0.07, lid: 0.10, lx: -0.4, rh: [1.0, 0.75], ra: 0.4 }],
        [m(0.80), { lid: 0, ba: 0.5, bh: 0.8, smile: -0.5, sq: 0.06 }],
      ], { shake: red ? 4 : 0 });
      hot(0);
      G.beginPath(); G.moveTo(130, 930); G.lineTo(870, 930); G.lineTo(845, 1330); G.quadraticCurveTo(840, 1370, 790, 1370); G.lineTo(210, 1370); G.quadraticCurveTo(160, 1370, 155, 1330); G.closePath(); G.fillStyle = '#3f6fe0'; G.fill(); line(LINE + 4); poly([[190, 1000], [240, 1000], [252, 1300], [212, 1300]], '#8fb4ff');
      box(100, 895, 800, 62, 31, '#6f97f5', LINE + 2);
      for (let i = 0; i < 9; i++) { const x = 190 + i * 78, h = (60 + 70 * heat) * (0.8 + 0.3 * Math.sin(t * 17 + i * 2)); G.beginPath(); G.moveTo(x - 32, 1480); G.quadraticCurveTo(x - 34, 1420, x, 1470 - h); G.quadraticCurveTo(x + 34, 1420, x + 32, 1480); G.closePath(); G.fillStyle = i % 2 ? '#ffd84d' : '#5cc4ff'; G.fill(); line(9); }
      // The number that matters, big enough for a phone
      G.save(); G.translate(965, 1010); oval(0, 90, 74, 74); G.fillStyle = '#fff'; G.fill(); line(LINE + 1); box(-42, -540, 84, 610, 42, '#fff', LINE + 1); oval(0, 90, 50, 50); G.fillStyle = '#e8403a'; G.fill(); G.fillRect(-20, mix(-20, -440, heat), 40, mix(110, 530, heat)); for (let i = 0; i < 6; i++) { G.beginPath(); G.moveTo(-40, -440 + i * 78); G.lineTo(-14, -440 + i * 78); line(7); } G.restore();
    });
    const k = snap(t - part(17)(0.62)); if (k > 0) say(`${deg}\u00b0F`, 500, 445, 200 * k, heat > 0.97 ? '#ffd84d' : '#fff', 'Lilita', 54);
    note(['keep stirring'], t, l + 0.05, 500, 175);
  }],
  ['justyou', () => L(19) - 0.22, function justYou(t, q, s) {
    const l = L(19), e = over(19), pop = e + 0.32, gone = t > pop;
    camera(1.08 + 0.06 * q, 540, 870, () => {
      LOOK.set('stove', t);
      place(300, 1080, 0.92, () => actor('pip', t, [
        [s - 0.2, { ...PIP, lid: 0.40, lx: 0.9, ly: -0.2, smile: -0.1, rot: 0.10, bend: 0.08, lh: [-1.0, 0.2], rh: [1.0, 0.2] }],
        [l, { lid: 0.52, br: 0.6 }], [pop, { lid: 0.99, sq: -0.06 }], [pop + 0.35, { lid: 0.35, smile: 0.8 }],
      ]));
      if (!gone) { hot(2); place(790, 1150, 0.92, () => actor('sal', t, [[s - 0.2, { x: 540, y: 1190, lid: 0, bh: 0.9, ba: 0.6, smile: -0.8, lx: -0.7, lh: [-1.3, 0.9], rh: [1.3, 0.9] }], [e, { sq: 0.22, lid: 0.3 }]], { shake: 9, wide: 1 + 0.25 * ease(t, e, pop) })); hot(0); } else {
        const u = t - pop; for (let i = 0; i < 10; i++) { const a = i * 0.63, r = 230 * snap(u) * (0.6 + 0.5 * rnd(i)); oval(790 + Math.cos(a) * r, 850 + Math.sin(a) * r * 0.9 - 120 * u, 95 * clamp(1.2 - u * 1.1), 88 * clamp(1.2 - u * 1.1)); G.fillStyle = i % 2 ? '#fff' : '#eaffd0'; G.fill(); line(LINE); }
        const hy = 640 + 420 * ease(u, 0.15, 0.75); G.save(); G.translate(790 + 40 * Math.sin(u * 7), hy); G.rotate(0.5 * Math.sin(u * 7)); partyHat({ at: () => [0, 0], turn: () => 0 }, '#ff4d9d', '#ffd84d', 0, 0.86); G.restore(); }
      G.beginPath(); G.moveTo(-100, 1140); G.lineTo(1240, 1100); G.lineTo(1240, 2000); G.lineTo(-100, 2000); G.closePath(); G.fillStyle = '#3f6fe0'; G.fill(); line(LINE + 4); G.beginPath(); G.moveTo(-100, 1130); G.lineTo(1240, 1090); line(74); line(46, '#6f97f5');
      if (gone && t < pop + 0.5) say('POOF', 760, 560, 170 * snap(t - pop), '#fff', 'Lilita', 50);
    }, gone ? 12 * Math.exp(-7 * (t - pop)) : 0, t);
  }],
  ['stirwho', () => L(20) - 0.30, function stirWho(t, q, s) {
    const l = L(20), m = part(20);
    camera(1.10 + 0.14 * q, 540, 850, () => {
      room('green', t);
      const b = actor('pip', t, [
        [s - 0.2, { ...PIP, lid: 0.35, smile: 0.9, lx: -0.2, lh: [-1.0, 0.2], rh: [1.22, 0.42], rg: 'fist' }],
        [l, { lid: 0, smile: 0, bh: 0.6 }],
        [m(0.30), { sq: 0.13, ba: 0.45, mw: 1.35, loud: 1.35, smile: -0.8, rot: -0.07, lh: [-1.45, 0.90], rh: [1.40, 0.90] }],
        [m(0.72), { rot: 0.08, sq: 0.06, lh: [-0.9, 0.62], rh: [1.3, 0.6] }],
      ]);
      const [x, y] = b.at(...b.p.rh); spoon(x, y - 130, 0.2 * Math.sin(t * 14), 0.8); G.save(); G.translate(x, y); LOOK.hand('fist', t); G.restore();
    }, 6 * (mouthOf(t, 'pip') > 0.6), t);
  }],
  ['you', () => L(21) - 0.16, function you(t, q, s) {
    const l = L(21), m = part(21);
    camera(1.36 + 0.12 * q, 540, 905, () => {
      room('red', t);
      actor('milk', t, [[s - 0.2, { x: 540, ...FRONT, lid: 0.45, smile: 0.2, lx: 0, ...HIP }], [l, { rot: 0.05, lid: 0.55 }], [m(0.5), { lid: 0.98, rot: 0.02 }], [over(21) - 0.02, { lid: 0.40, smile: 1.1, br: 0.5 }]]);
    });
  }],
  ['late', () => over(21) + 0.14, function late(t, q, s) {
    const l = L(22), m = part(22), open = ease(t, s, s + 0.16), k = snap(t - s - 0.10);
    camera(1.0 + 0.07 * q, 540, 850, () => {
      room('plum', t); rays(540, 760, t, '#ffd84d', '#ff8fd0');
      poly([[200, -300], [880, -300], [880, 1190], [200, 1190]], '#fff7c9');
      for (const d of [-1, 1]) { const w = mix(340, 90, open); poly(d < 0 ? [[200, -300], [200 + w, -300 + 90 * open], [200 + w, 1190 + 60 * open], [200, 1190]] : [[880, -300], [880 - w, -300 + 90 * open], [880 - w, 1190 + 60 * open], [880, 1190]], '#a5552a'); G.beginPath(); G.moveTo(d < 0 ? 200 + w : 880 - w, -300); G.lineTo(d < 0 ? 200 + w : 880 - w, 1190 + 60 * open); line(LINE); }
      G.beginPath(); G.moveTo(200, -300); G.lineTo(200, 1190); G.moveTo(880, -300); G.lineTo(880, 1190); line(LINE + 4);
      if (t > s + 0.10) place(540, 1230, 0.55 + 0.45 * k, () => actor('nog', t, [
        [s - 0.2, { x: 540, ...FRONT, lid: 0.3, smile: 0.8, rot: 0.1, ...HIP }],
        [l, { rot: -0.09, bend: -0.06, lh: [-1.18, 0.12], rh: [1.45, 0.88], rg: 'open', mw: 1.25, loud: 1.2 }],
        [m(0.42), { rot: 0.08, bend: 0.06, rh: [1.18, 0.12], rg: 'hip', lh: [-1.45, 0.62], lg: 'open' }],
        [m(0.80), { rot: -0.05, sq: 0.06, lh: [-1.4, 0.95], smile: 1.2 }],
      ]));
      for (const [x, y, r, d] of [[250, 520, 70, 0], [850, 620, 90, 0.2], [800, 340, 56, 0.4]]) { const a = (t * 1.6 + d) % 1; G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); for (let i = 0; i < 8; i++) { const rr = (i % 2 ? 0.26 : 1) * r * Math.sin(a * 3.14), n = i * Math.PI / 4; G.lineTo(rr * Math.cos(n), rr * Math.sin(n)); } G.closePath(); G.fillStyle = '#fff'; G.fill(); line(8); G.restore(); }
    }, 12 * Math.exp(-8 * Math.max(0, t - s - 0.1)) * (t > s + 0.1), t);
  }],
  ['what', () => L(23) - 0.02, function what(t) {
    const l = L(23);
    camera(1.22, 540, 860, () => { room('green', t); actor('pip', t, [[l - 0.2, { ...PIP, lid: 0.1, lx: 0.5 }], [l, { rot: 0.10, bend: 0.08, bh: 0.4, br: 1.0, lidB: 0.3, smile: -0.3, mw: 0.9, rh: [1.25, 0.72], rg: 'open', lh: [-1.0, 0.2] }]]); });
  }],
  ['heatedme', () => L(24) - 0.04, function heatedMe(t, q) {
    const l = L(24), m = part(24);
    camera(1.04 + 0.05 * q, 540, 840, () => {
      LOOK.set('pink', t);
      actor('nog', t, [
        [l - 0.2, { x: 540, ...FRONT, lid: 0.4, smile: 0.7, shades: 0, ...HIP }],
        [m(0.10), { shades: 1, lid: 0.35, rot: 0.05, rh: [0.86, 0.50], rg: 'fist', br: 0.8 }],
        [m(0.60), { rot: -0.05, lid: 0.45, rh: [1.42, 0.45], rg: 'open' }],
      ]);
    });
    note(['on the carton, look for', 'the word "pasteurized"'], t, l + 0.25, 540, 255);
  }],
  ['nobody', () => over(24) + 0.10, function nobody(t, q, s) {
    const l = L(25), m = part(25), n = L(26);
    camera(1.02 + 0.05 * q, 540, 870, () => {
      room('green', t);
      place(265, 1190, 0.84, () => actor('pip', t, [
        [s - 0.2, { ...PIP, lid: 0.1, lx: 0.8, ba: 0.4, smile: 0, lh: [-0.5, 0.36], rh: [0.5, 0.36], lg: 'fist', rg: 'fist' }],
        [l, { rot: 0.06, bh: 0.6 }], [m(0.6), { smile: 0.4, sq: 0.05 }], [over(26) + 0.05, { sq: 0.10, bh: 1, smile: 0.9 }],
      ]));
      place(800, 1190, 0.92, () => actor('nog', t, [
        [s - 0.2, { x: 540, ...FRONT, shades: 1, lid: 0.45, lx: -0.8, smile: 0.4, ...HIP }],
        [n, { rot: -0.08, lid: 0.55, smile: 0.7, lh: [-1.45, 0.45], lg: 'open' }],
      ]));
    });
  }],
  ['nicest', () => over(26) + 0.22, function nicest(t, q, s) {
    const l = L(27), m = part(27);
    camera(1.14 + 0.12 * q, 540, 850, () => {
      LOOK.set('pink', t); rays(540, 800, t, '#ff9fc4', '#ff7fae');
      for (let i = 0; i < 8; i++) { const u = (t * 0.45 + rnd(i)) % 1, x = 70 + 135 * i, y = 1150 - 1050 * u, k = 36 + 24 * rnd(i + 7); G.save(); G.translate(x, y); G.rotate(0.3 * Math.sin(t * 3 + i)); G.beginPath(); G.moveTo(0, k * 0.9); G.bezierCurveTo(-k * 1.6, -k * 0.2, -k * 0.7, -k * 1.2, 0, -k * 0.4); G.bezierCurveTo(k * 0.7, -k * 1.2, k * 1.6, -k * 0.2, 0, k * 0.9); G.fillStyle = '#e8403a'; G.fill(); line(10); G.restore(); }
      actor('pip', t, [
        [s - 0.2, { ...PIP, lid: 0.1, ba: 0.5, smile: 0.5, lh: [-0.7, 0.3], rh: [0.7, 0.3], tear: 0.02 }],
        [l, { lh: [-0.35, 0.26], rh: [0.35, 0.26], lg: 'open', rg: 'open', bh: 0.7, sq: 0.05 }],
        [m(0.45), { rot: 0.07, smile: 0.9, tear: 0.35 }], [m(0.80), { rot: -0.05, lid: 0.6, tear: 0.6, smile: 1.1 }],
      ]);
    });
  }],
  ['another', () => L(28) - 0.18, function another(t, q, s) {
    const l = L(28), m = part(28), e = over(28);
    camera(1.04 + 0.05 * q, 540, 870, () => {
      room('gold', t); confetti(t, s, 20);
      place(180, 1100, 0.58, () => actor('blue', t, [[0, { ...PIP, smile: 1.2, lh: [-1.3, 0.9], rh: [1.3, 0.9] }]], { rot: 0.12 * Math.sin(t * 7) }));
      place(930, 1100, 0.58, () => actor('dot', t, [[0, { ...PIP, smile: 1.2, lh: [-1.3, 0.9], rh: [1.3, 0.9] }]], { rot: 0.12 * Math.sin(t * 7 + 2) }));
      const x = mix(1300, 520, ease(t, s, s + 0.26)), b = actor('bruno', t, [
        [s - 0.2, { ...PIP, x, rot: -0.2, bh: 0.7, smile: 1.1, lh: [-1.2, 0.3], rh: [1.2, 0.3] }],
        [l, { rot: 0.06, sq: 0.13, mw: 1.4, loud: 1.3, lh: [-1.45, 0.95], rh: [1.30, 0.80], rg: 'fist' }],
        [m(0.50), { rot: -0.07, sq: 0.04, lx: 0.5 }], [m(0.80), { sq: 0.12, rot: 0.05 }],
      ], { x });
      const [hx, hy] = b.at(...b.p.rh); if (t < e + 0.10) { list(hx + 70, hy, 0.12, 0.44, ['cheese', '12 EGGS'], 'BRUNCH', 0, 1); }
    }, 5 * (mouthOf(t, 'bruno') > 0.6), t);
    if (t > e + 0.10) { const k = snap(t - e - 0.10); G.fillStyle = 'rgba(29,16,41,.55)'; G.fillRect(0, 0, 1080, 1920); list(540, 860, -0.05, mix(1.9, 1.22, clamp(k, 0, 1.2)), ['cheese', 'ham', '12 EGGS'], 'XMAS BRUNCH', ease(t, e + 0.22, e + 0.55), 2); }
  }],
  ['no', () => L(29) - 0.24, function absolutelyNot(t, q, s) {
    const l = L(29), e = over(29);
    camera(1.18 + 0.12 * ease(t, s, e), 540, 850, () => {
      room('green', t); confetti(t, s, 14);
      actor('pip', t, [
        [s - 0.2, { ...PIP, lid: 0.10, smile: 0.2, ly: 0.2, lh: [-0.95, 0.10], rh: [0.95, 0.10] }],
        [l - 0.05, { lid: 0.46, ba: -0.12, smile: -0.35, sq: -0.02, ly: 0 }],
        [e + 0.50, { lid: 0.99, sq: -0.05 }], [e + 0.72, { lid: 0.46, lx: 0.9, sq: 0 }],
        [e + 1.35, { lx: 0 }],
      ]);
    });
  }],
];
LIST.forEach((s) => { if (typeof s[1] === 'function') s[1] = s[1](); });
window.CUT = LIST.map((s) => Math.round(s[1] * 24) / 24);
window.SHOTS = LIST.map(([, , draw], i) => (t, q) => draw(t, q, window.CUT[i]));
