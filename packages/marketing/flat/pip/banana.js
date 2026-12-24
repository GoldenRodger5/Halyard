/**
 * The Banana, in the bold cartoon. Somebody in the fruit bowl is making everybody old, and he is very relaxed about it.
 * Needs props.js, and xmas.js for the lights. Words and silences are in scene3d/toon_banana.lines.json, facts in facts/pip-st4-banana.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, L, over, part, box, say, place, pin, rays, note, confetti, PIP, HIP, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = () => true;
const pear = (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) * (1.22 - 0.62 * v), globe = (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2));
const AVO = { w: 255, h: 610, prof: pear, eye: 0.56, er: 74, gap: 74, mouth: 0.31, feet: 1 };
Object.assign(KIND, {
  baby: { ...AVO, w: 190, h: 400, er: 72, gap: 68, eye: 0.54, mouth: 0.27, lash: 1 }, grown: AVO, rock: AVO,
  peach: { w: 285, h: 540, prof: globe, eye: 0.55, er: 74, gap: 80, mouth: 0.29, lash: 1, feet: 1 },
  banana: { w: 158, h: 860, prof: (v) => (v < 0.09 ? mix(0.30, 0.74, v / 0.09) : v < 0.80 ? 0.74 + 0.26 * Math.sin((v - 0.09) / 0.71 * 3.14) : v < 0.90 ? mix(0.74, 0.26, ease(v, 0.80, 0.90)) : 0.26), eye: 0.60, er: 68, gap: 70, mouth: 0.425, feet: 1 },
});
Object.assign(SKIN, { baby: ['#a4e05a', '#74b534', '#dcffa0'], grown: ['#4c6b3a', '#334a29', '#7d9e62'], rock: ['#7cc043', '#55922b', '#c0ee86'], peach: ['#ff9d6b', '#ef6f52', '#ffd3a0'], banana: ['#ffd93b', '#f0b11d', '#fff2a0'] });
Object.assign(WALL, { olive: ['#8a7bd8', '#7667c8', '#4a3c98'], haze: ['#4b8f5a', '#3f8050', '#245535'], lilac: ['#c58bff', '#b374f5', '#7c3fc4'] });
PLAIN.push('lilac');

// ── Wardrobe ──────────────────────────────────────────────────────────────
const bumps = (c) => (b) => { for (let i = 0; i < 22; i++) { const [x, y] = b.at(-1.0 + 2 * rnd(i), 0.05 + 0.88 * rnd(i + 30)); oval(x, y, 9, 7); G.fillStyle = c; G.fill(); } };
Object.assign(LOOK.inside, {
  baby: bumps('#74b534'), grown: bumps('#26381f'), rock: bumps('#4c8426'),
  peach(b) { trace([b.at(0.10, 1), b.at(0.30, 0.88), b.at(0.36, 0.76)], false); line(LINE - 2); for (const s of [-1, 1]) { const [x, y] = b.at(s * 0.66, 0.40); oval(x, y, 40, 26); G.fillStyle = '#ff6f7d'; G.fill(); } if (b.p.old) for (const [u, v] of [[-0.55, 0.70], [0.52, 0.68], [-0.62, 0.22], [0.6, 0.2]]) { trace([b.at(u - 0.16, v), b.at(u, v + 0.02), b.at(u + 0.16, v)], false); line(8); trace([b.at(u - 0.12, v - 0.035), b.at(u, v - 0.015), b.at(u + 0.12, v - 0.035)], false); line(8); } },
  banana(b) { for (const u of [-0.42, 0.50]) { trace([b.at(u * 0.7, 0.06), b.at(u, 0.30), b.at(u, 0.70), b.at(u * 0.4, 0.88)], false); line(9, '#d8941a'); } for (const [u, v, r] of [[-0.75, 0.22, 17], [0.70, 0.28, 22], [0.1, 0.14, 15], [-0.72, 0.52, 13], [0.78, 0.72, 14], [-0.2, 0.80, 12]]) { const [x, y] = b.at(u, v); oval(x, y, r * 0.7, r * 1.3); G.fillStyle = '#7a4a1c'; G.fill(); } trace([b.at(-1.2, -0.05), b.at(-1.2, 0.035), b.at(0, 0.05), b.at(1.2, 0.035), b.at(1.2, -0.05)]); G.fillStyle = '#6b4420'; G.fill(); line(8); },
});
const stem = (b, c = '#7a4a24') => pin(b, 0, 0.985, () => { box(-18, -54, 36, 62, 12, c, LINE - 2); });
LOOK.over.baby = (b, t) => pin(b, 0, 0.93, () => { box(-110, -24, 220, 40, 18, '#e8403a', LINE - 2); G.beginPath(); G.arc(0, -14, 92, 3.14, 0); G.closePath(); G.fillStyle = '#3f8cff'; G.fill(); line(LINE); box(-6, -140, 12, 40, 4, INK, 0); const k = Math.cos(t * 22); G.beginPath(); G.ellipse(-44 * k, -140, Math.abs(48 * k) + 6, 15, 0, 0, 7); G.fillStyle = '#ffd84d'; G.fill(); line(8); G.beginPath(); G.ellipse(44 * k, -140, Math.abs(48 * k) + 6, 15, 0, 0, 7); G.fillStyle = '#ff5d73'; G.fill(); line(8); });
LOOK.over.grown = (b) => {
  stem(b); pin(b, 0, KIND.grown.eye, () => { for (const s of [-1, 1]) { box(s * 74 - 82, -78, 164, 156, 34, null, 15); } line(12); });
  pin(b, 0, 0.375, () => { G.beginPath(); G.moveTo(0, -14); G.quadraticCurveTo(-70, -34, -100, 22); G.quadraticCurveTo(-50, 26, 0, 10); G.quadraticCurveTo(50, 26, 100, 22); G.quadraticCurveTo(70, -34, 0, -14); G.closePath(); G.fillStyle = '#2b1c33'; G.fill(); line(6); });
  pin(b, 0, 0.185, () => { poly([[-34, -26], [34, -26], [20, 14], [-20, 14]], '#e8403a'); G.beginPath(); G.moveTo(-34, -26); G.lineTo(34, -26); G.lineTo(20, 14); G.lineTo(46, 128); G.lineTo(0, 168); G.lineTo(-46, 128); G.lineTo(-20, 14); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 2); G.beginPath(); G.moveTo(-20, 14); G.lineTo(20, 14); line(8); });
};
LOOK.over.rock = (b, t) => { stem(b); if (b.p.soft) for (const [u, v, d] of [[-0.8, 0.8, 0], [0.9, 0.62, 0.35], [0.7, 0.16, 0.7]]) { const [x, y] = b.at(u, v), k = Math.sin(((t * 1.2 + d) % 1) * 3.14); G.save(); G.translate(x, y); G.beginPath(); for (let i = 0; i < 8; i++) { const r = (i % 2 ? 0.26 : 1) * 62 * k, n = i * 0.785; G.lineTo(r * Math.cos(n), r * Math.sin(n)); } G.closePath(); G.fillStyle = '#fff3a8'; G.fill(); line(8); G.restore(); } };
LOOK.over.peach = (b) => {
  if (!b.p.old) return pin(b, 0.05, 0.99, () => { box(-14, -46, 28, 54, 10, '#7a4a24', LINE - 3); G.beginPath(); G.moveTo(10, -30); G.quadraticCurveTo(80, -110, 170, -60); G.quadraticCurveTo(110, 10, 10, -30); G.closePath(); G.fillStyle = '#3fae5a'; G.fill(); line(LINE - 1); });
  pin(b, 0, 0.94, () => { for (const [x, y, r] of [[-140, 34, 56], [-84, -14, 64], [0, -40, 72], [84, -14, 64], [140, 34, 56]]) { oval(x, y, r, r); line(LINE * 2); } for (const [x, y, r] of [[-140, 34, 56], [-84, -14, 64], [0, -40, 72], [84, -14, 64], [140, 34, 56]]) { oval(x, y, r, r); G.fillStyle = '#e6e4f2'; G.fill(); } });
  pin(b, 0.13 * b.p.lx, KIND.peach.eye - 0.05, () => { for (const s of [-1, 1]) { oval(s * 82, 14, 70, 60); line(12, '#5a3bd1'); } G.beginPath(); G.moveTo(-14, 6); G.lineTo(14, 6); line(12, '#5a3bd1'); });
};
const COOL = 0.24; // how he stands: like a parenthesis

// ── His breath ────────────────────────────────────────────────────────────
const puff = (x, y, r, a = 0.9, c = '#b8f05a') => { if (r < 12) return; G.save(); G.globalAlpha = a; for (const pass of [0, 1]) for (const [dx, dy, k] of [[-0.8, 0.12, 0.62], [-0.25, -0.36, 0.78], [0.42, -0.24, 0.70], [0.88, 0.16, 0.52], [0, 0.26, 0.80]]) { oval(x + dx * r, y + dy * r, r * k, r * k * 0.86); if (pass) { G.fillStyle = c; G.fill(); } else line(LINE * 2); } G.restore(); };
/** It leaves him in rings, and keeps going until it finds somebody. */
const breath = (t, x, y, dx, dy, n = 5, size = 120) => { for (let i = 0; i < n; i++) { const u = (t * 0.55 + i / n) % 1; puff(x + dx * u + 24 * Math.sin(t * 3 + i * 2), y + dy * u, size * (0.30 + 0.8 * u), 0.92 * clamp((1 - u) * 3) * clamp(u * 8)); } };
const pop = (x, y, q, r = 330) => { if (q > 0 && q < 0.5) for (let i = 0; i < 9; i++) { const a = i * 0.7, d = r * snap(q) * 0.9; puff(x + d * Math.cos(a), y + d * 0.9 * Math.sin(a), 120 * (1 - q * 2), 1, i % 2 ? '#fff' : '#d9ff9a'); } };
const bowl = (y, back) => { if (back) { oval(540, y, 610, 76); G.fillStyle = '#2f62c9'; G.fill(); line(LINE + 1); } else { G.beginPath(); G.moveTo(-70, y); G.bezierCurveTo(-40, y + 330, 220, y + 420, 540, y + 420); G.bezierCurveTo(860, y + 420, 1120, y + 330, 1150, y); G.bezierCurveTo(1000, y + 110, 80, y + 110, -70, y); G.closePath(); G.fillStyle = '#4c8cff'; G.fill(); line(LINE + 2); for (let i = 0; i < 7; i++) { oval(120 + i * 140, y + 175 + 44 * Math.sin(i * 3.14 / 6), 28, 28); G.fillStyle = '#fff'; G.fill(); line(8); } } };
const bagBack = (x, y) => { poly([[x - 330, y - 560], [x + 330, y - 560], [x + 300, y], [x - 300, y]], '#8a5c30'); };
const bagFront = (x, y, h = 330, words2 = true) => { const p = [[x - 330, y - h]]; for (let i = 0; i <= 12; i++) p.push([x - 330 + i * 55, y - h - (i % 2 ? 34 : 0)]); p.push([x + 300, y], [x - 300, y]); G.beginPath(); p.forEach((q, i) => G[i ? 'lineTo' : 'moveTo'](...q)); G.closePath(); G.fillStyle = '#d09a5c'; G.fill(); line(LINE + 1); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(x + s * 220, y - h + 20); G.lineTo(x + s * 200, y - 20); line(7, '#a8743c'); } if (words2) say('DO NOT DISTURB', x, y - h / 2 + 24, 74, '#7a4a24'); };
/** The bag, seen from inside. Very intimate. */
const inBag = (t) => { LOOK.set('sack', t); G.fillStyle = '#b57b42'; G.fillRect(-400, -400, 1900, 2800); for (let i = 0; i < 6; i++) { G.beginPath(); G.moveTo(i * 220 - 40, -400); G.lineTo(i * 220 + 40 * Math.sin(i * 7), 1500); line(10, '#98612f'); } poly([[-400, 1200], [1500, 1200], [1500, 2400], [-400, 2400]], '#8a5628'); G.save(); G.globalAlpha = 0.35; poly([[330, -400], [750, -400], [1000, 1210], [80, 1210]], '#ffe3a8'); G.restore(); };
const heart = (x, y, r, c = '#ff5d8f') => { G.beginPath(); G.moveTo(x, y + r); G.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.45); G.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); G.closePath(); G.fillStyle = c; G.fill(); line(9); };
const BAN = { x: 540, y: 1150, floor: 1250, bend: COOL, lid: 0.52, smile: 0.7, lh: [-1.8, 0.22], rh: [1.9, 0.20] };

const LIST = [
  ['dream', 0, function whenIGrowUp(t, q) {
    const l = L(0), m = part(0);
    camera(0.96 + 0.10 * q, 540, 940, () => { LOOK.set('love', t); breath(t, -120, 760, 420, 120, 4, 90); place(540, 1240, 1.38, () => actor('baby', t, [[0, { ...PIP, y: 1130, lid: 0, bh: 0.5, smile: 1.1, lh: [-1.6, 0.9], rh: [1.6, 0.9] }], [m(0.35), { rot: -0.08, lx: 0.5, ly: -0.8, rh: [1.7, 1.1], rg: 'point' }], [m(0.7), { rot: 0.08, bh: 0.9, lh: [-1.7, 1.1], rh: [1.7, 0.7] }]])); });
  }],
  ['mortgage', () => over(0) + 0.10, function mortgage(t, q, s) { // mid-sentence
    const l = L(1);
    camera(1.10 + 0.10 * ease(t, l, over(1)), 540, 880, () => { LOOK.set('olive', t); actor('grown', t, [[s, { ...PIP, lid: 0.35, smile: -0.3, lh: [-1.3, 0.18], rh: [1.3, 0.18] }], [l, { lid: 0.48, smile: -0.5, ba: 0.25 }]]); pop(540, 840, t - s); });
  }],
  ['baby', () => L(2) - 0.05, function heWasABaby(t, q) {
    const l = L(2), m = part(2);
    camera(0.92 + 0.05 * q, 590, 880, () => { LOOK.set('pip', t); place(840, 1200, 0.90, () => actor('grown', t, [[l - 0.2, { ...PIP, lid: 0.45, smile: -0.4, lx: -0.5 }]])); place(300, 1210, 0.98, () => actor('pip', t, [[l - 0.2, { ...PIP, lid: 0, lx: 0.8 }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.9, smile: -0.4, rh: [1.6, 0.50], rg: 'point', lh: [-1.3, 0.95] }], [m(0.5), { rot: 0.09, lx: 0, lh: [-1.55, 1.0], rh: [1.5, 1.0], rg: 'open' }]])); }, 6, t);
    note(['a baby', '10 seconds ago'], t, m(0.45), 790, 330);
  }],
  ['knees', () => L(3) - 0.10, function myKnees(t, q, s) {
    const l = L(3), old = t > s + 0.16 ? 1 : 0;
    camera(1.12 + 0.08 * q, 540, 890, () => { LOOK.set('gold', t); breath(t, 1240, 700, -420, 100, 4, 100); actor('peach', t, [[s - 0.2, { ...PIP, lid: 0, smile: 0.8, bh: 0.6 }], [l, { sq: -0.14, mw: 1.35, loud: 1.35, smile: -0.8, ba: 0.5, lh: [-0.65, 0.02], rh: [0.65, 0.02] }], [l + 0.35, { rot: 0.10 }]], { old }); pop(540, 860, t - s - 0.10, 380); }, 5, t);
  }],
  ['who', () => L(4) - 0.05, function whosDoingThis(t, q) {
    const l = L(4), m = part(4); camera(1.26 + 0.05 * q, 540, 850, () => { LOOK.set('chop', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.14, ba: -0.4, mw: 1.35, loud: 1.4, smile: -0.7, lx: -0.9, lh: [-1.5, 0.8], rh: [1.5, 0.8] }], [m(0.5), { lx: 0.9, rot: 0.08 }]]); }, 8, t);
  }],
  ['hey', () => L(5) - 0.38, function heyyy(t, q, s) { // the slow pan he thinks he deserves
    const l = L(5);
    camera(mix(1.24, 1.10, q), 560, mix(1010, 830, ease(t, s, l + 0.1)), () => { LOOK.set('haze', t); rays(540, 800, t * 0.4, '#4b8f5a', '#5aa36a'); breath(t, 700, 760, 520, -420, 5, 150); breath(t + 0.4, 480, 760, -560, -300, 5, 150); actor('banana', t, [[s, { ...BAN, lid: 0.75 }], [l, { lid: 0.5, br: 0.7, rh: [1.9, 0.62] }], [over(5) - 0.1, { rot: 0.03 }]]); });
  }],
  ['what', () => L(6) - 0.05, function whatIsThat(t, q) {
    const l = L(6), m = part(6);
    camera(0.92 + 0.06 * q, 570, 870, () => { LOOK.set('haze', t); breath(t, 760, 740, -330, -330, 5, 130); place(820, 1210, 0.88, () => actor('banana', t, [[l - 0.2, { ...BAN, lx: -0.5 }]])); place(270, 1210, 0.94, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.8 }], [l, { rot: -0.12, sq: 0.10, mw: 1.35, loud: 1.35, lid: 0, bh: 0.9, smile: -0.6, rh: [1.62, 0.78], rg: 'point' }], [m(0.5), { rot: 0.08, ly: -0.7 }]])); }, 6, t);
  }],
  ['breath', () => L(7) - 0.08, function justMyBreath(t, q) {
    const l = L(7), m = part(7); camera(1.22 + 0.06 * q, 580, 790, () => { LOOK.set('haze', t); breath(t, 640, 800, 520, -520, 6, 160); actor('banana', t, [[l - 0.2, { ...BAN }], [l, { lx: -0.5, rot: -0.03, rh: [1.7, 0.50] }], [m(0.65), { lx: 0.3, lid: 0.58, smile: 1.0 }]]); });
  }],
  ['gas', () => L(8) - 0.05, function ethylene(t, q) {
    const l = L(8), m = part(8);
    camera(1.04 + 0.04 * q, 540, 880, () => { LOOK.set('plum', t); puff(540, 560, 390 * snap(t - m(0.36)), 1); say('ETHYLENE', 540, 540, 190 * snap(t - m(0.55)), '#fff', 'Lilita', 60); say('a gas ripe fruit gives off', 540, 640, 78 * snap(t - m(0.62)), INK, 'Caveat'); place(540, 1370, 0.66, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { mw: 1.35, loud: 1.3, ly: -0.9, sq: 0.08, lh: [-1.7, 0.75], rh: [1.7, 0.75], lg: 'point', rg: 'point' }], [m(0.5), { rot: 0.07 }]])); });
  }],
  ['tells', () => L(9) - 0.04, function tellsFruit(t, q) { // one cloud, one row of children
    const l = L(9), m = part(9), x = mix(-260, 1330, ease(t, l + 0.1, over(9) + 0.05));
    camera(1.0 + 0.04 * q, 540, 880, () => { LOOK.set('gold', t); [190, 540, 890].forEach((cx, i) => { const aged = x > cx - 30; place(cx, 1215 - (aged ? 0 : 26 * Math.abs(Math.sin(t * 9 + i))), aged ? 0.62 : 0.80, () => actor(aged ? 'grown' : 'baby', t, [[l - 0.2, { ...PIP, y: 1130, lid: aged ? 0.5 : 0, smile: aged ? -0.6 : 1.1, bh: 0.4, lx: aged ? 0 : -0.8, lh: aged ? [-1.2, 0.2] : [-1.5, 0.9], rh: aged ? [1.2, 0.2] : [1.5, 0.9] }]])); }); puff(x, 960, 250, 0.94); });
    say('RIPEN!', 540, 420, 190 * snap(t - m(0.45)), '#fff', 'Lilita', 60);
  }],
  ['growup', () => L(10) - 0.10, function growUp(t, q) {
    const l = L(10); camera(1.16 + 0.08 * q, 570, 810, () => { LOOK.set('haze', t); breath(t, 660, 790, 480, -480, 5, 140); actor('banana', t, [[l - 0.2, { ...BAN }], [l, { lh: [-1.7, 0.48], rh: [1.7, 0.48], br: 0.8, rot: 0.03 }], [over(10) - 0.2, { lid: 0.6, smile: 1.0 }]]); });
  }],
  ['dreams', () => L(11) - 0.05, function iHadDreams(t, q) {
    const l = L(11); camera(1.14 + 0.10 * q, 540, 880, () => { LOOK.set('love', t); actor('peach', t, [[l - 0.2, { ...PIP, old: 1 }], [l, { sq: 0.13, tear: 1, mw: 1.35, loud: 1.4, smile: -1, ba: 0.6, lid: 0.1, lh: [-1.35, 0.98], rh: [1.35, 0.98] }]], { old: 1 }); }, 8, t);
  }],
  ['out', () => L(12) - 0.05, function outOfTheBowl(t, q) {
    const l = L(12), m = part(12), go = ease(t, m(0.62), over(12) + 0.12);
    camera(0.90 + 0.03 * q, 540, 860, () => {
      LOOK.set('pip', t); bowl(1090, true); place(230, 1120, 0.56, () => actor('grown', t, [[l - 0.2, { ...PIP, lx: 0.7, lid: 0.4 }]])); place(500, 1120, 0.58, () => actor('peach', t, [[l - 0.2, { ...PIP, lx: 0.8, ba: -0.4, rh: [1.4, 0.9], rg: 'fist' }]], { old: 1 }));
      G.save(); G.translate(700 * go, -260 * Math.sin(go * 3.14)); G.translate(810, 900); G.rotate(go * 2.4); G.translate(-810, -900); place(810, 1130, 0.62, () => actor('banana', t, [[l - 0.2, { ...BAN, lx: -0.5 }], [m(0.62), { lid: 0.3 }]])); G.restore(); bowl(1090, false);
      place(140, 1530, 0.70, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.35, loud: 1.4, ba: -0.45, smile: -0.7, lx: 0.9, rh: [1.9, 1.0], rg: 'point', lh: [-1.1, 0.5], lg: 'fist' }], [m(0.6), { rot: 0.14, rh: [2.1, 0.85] }]]));
    }, 8, t);
  }],
  ['cold', () => over(12) + 0.12, function coldMan(t, q, s) {
    const l = L(13); camera(1.06 + 0.05 * q, 540, 850, () => { LOOK.set('navy', t); const y = 1150 - 200 * (1 - ease(t, s, s + 0.10)); breath(t, 600, 780, 330, -440, 3, 80); actor('banana', t, [[s, { ...BAN, y, lid: 0.4, smile: 0 }], [s + 0.10, { sq: -0.14 }], [s + 0.2, { sq: 0 }], [l, { lx: -0.8, lid: 0.6, smile: -0.4, lh: [-1.4, 0.14], rh: [1.4, 0.14] }]], { y }); });
  }],
  ['ready', () => over(13) + 0.18, function neverReady(t, q, s) { // new problem: she has been in the bowl a week
    const l = L(14);
    camera(1.12 + 0.07 * q, 540, 880, () => { LOOK.set('olive', t); actor('rock', t, [[s, { ...PIP, lid: 0.1, lx: 0.6 }], [s + 0.22, { sq: -0.02, lx: 0 }], [l, { lid: 0.40, smile: -0.6, ba: 0.3, lh: [-0.42, 0.20], rh: [0.42, 0.20], lg: 'fist', rg: 'fist' }]]); const k = t - s - 0.05; if (k < 0.55) { G.save(); G.translate(mix(980, 860, ease(k, 0, 0.12)), 700); G.rotate(-0.3); box(0, -26, 330, 52, 26, '#ffd3a0', LINE); G.restore(); } if (k > 0.10) say('TOK', 830, 520, 150 * snap(k - 0.10) * clamp((0.8 - k) * 5), '#fff', 'Lilita', 50); });
  }],
  ['tacos', () => L(15) - 0.05, function theTacos(t, q) {
    const l = L(15), m = part(15);
    camera(1.08 + 0.05 * q, 540, 880, () => { LOOK.set('chop', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.35, loud: 1.35, bh: 0.9, ba: 0.35, smile: -0.6, lh: [-0.98, 0.70], rh: [1.22, 0.74], rg: 'fist' }], [m(0.6), { rot: -0.08 }]], { held: (_b, _l, [x, y]) => {
    const k = snap(t - m(0.12)); G.save(); G.translate(x + 14, y - 150 * k); G.rotate(0.07); G.scale(k, k); box(-190, -170, 380, 340, 26, '#fff', LINE); box(-190, -170, 380, 90, 26, '#e8403a', LINE); say('TACOS', 0, -100, 72, '#fff'); G.beginPath(); G.arc(0, 90, 110, 3.14, 0); G.closePath(); G.fillStyle = '#ffc53d'; G.fill(); line(LINE - 2); for (let i = -3; i < 4; i++) { oval(i * 32, 10 + i * i * 7 - 34, 24, 22); G.fillStyle = i % 2 ? '#8fe04a' : '#ff5d53'; G.fill(); line(6); } G.beginPath(); G.arc(0, 100, 100, 3.14, 0); G.closePath(); G.fillStyle = '#ffd87a'; G.fill(); line(LINE - 2); G.restore(); } }); }, 6, t);
  }],
  ['theChef', () => L(16) - 0.05, function theChef(t, q) { // and he is the one cooking
    const l = L(16), m = part(16);
    camera(1.14 + 0.05 * q, 540, 860, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, rg: 'fist', rh: [1.25, 0.42] }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.9, ba: 0.4, smile: -0.5, lh: [-0.42, 0.07], rh: [1.4, 0.66] }], [m(0.5), { rot: -0.07 }]], { held: (_b, _l, [x, y]) => ladle(x, y, 0.16 + 0.10 * Math.sin(t * 9), 0.95) }); });
  }],
  ['guy', () => over(16) + 0.14, function breathGuy(t, q, s) { // she stops. She turns. She has had an idea
    const l = L(17); camera(1.22 + 0.10 * q, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[s, { ...PIP, lid: 0.1, lx: -0.6, bh: 0.3 }], [s + 0.30, { lx: 0.9, lid: 0.45, br: 0.9, ba: -0.25, smile: 0.5 }], [l, { rot: 0.07, rh: [1.3, 0.62], rg: 'point' }]]); });
  }],
  ['bag', () => over(17) + 0.10, function getInTheBag(t, q, s) {
    const l = L(18);
    camera(0.98 + 0.05 * q, 560, 900, () => { LOOK.set('navy', t); bagBack(730, 1290); bagFront(730, 1290, 520, false); const k = snap(t - s - 0.02); place(260, 1240, 0.92, () => actor('pip', t, [[s, { ...PIP, lx: 0.8, lid: 0.45, br: 0.8, ba: -0.2 }], [s + 0.12, { rh: [1.5, 0.55] }], [l, { lx: 0, rot: 0.05, rh: [1.62, 0.44], rg: 'point', smile: 0.2 }]])); say('POP', 760, 560, 130 * k * clamp((0.5 - (t - s)) * 6), '#fff', 'Lilita', 44); });
  }],
  ['date', () => L(19) - 0.26, function isThisADate(t, q, s) {
    const l = L(19);
    camera(0.98 + 0.07 * q, 520, 870, () => { LOOK.set('lilac', t); bagBack(540, 1330); place(370, 1290, 0.80, () => actor('banana', t, [[s, { ...BAN, lx: 0.8, lid: 0.55, lh: [-0.6, 0.2], rh: [0.6, 0.2] }], [l, { br: 0.9, rot: 0.05, lid: 0.45 }]])); place(680, 1290, 0.76, () => actor('rock', t, [[s, { ...PIP, lx: -0.7, lid: 0.3, smile: -0.3, lh: [-0.42, 0.2], rh: [0.42, 0.2] }], [over(19) - 0.1, { lid: 0.05, lx: 0, bh: 0.7 }]])); bagFront(540, 1350, 330); });
  }],
  ['hard', () => L(20) - 0.20, function hardToGetToKnow(t, q) {
    const l = L(20); camera(0.92 + 0.06 * q, 500, 860, () => { inBag(t); breath(t, 420, 760, 420, -120, 5, 110); place(240, 1240, 0.94, () => actor('banana', t, [[l - 0.3, { ...BAN, lx: 0.9 }]])); place(760, 1230, 0.94, () => actor('rock', t, [[l - 0.3, { ...PIP, lx: 0.4, lid: 0.35, smile: -0.4, lh: [-0.42, 0.2], rh: [0.42, 0.2], lg: 'fist', rg: 'fist' }], [l, { lx: -0.6, rot: 0.06, ba: 0.3 }]])); });
  }],
  ['breathe', () => L(21) - 0.08, function justBreathe(t, q) {
    const l = L(21); camera(1.10 + 0.10 * q, 560, 810, () => { inBag(t); actor('banana', t, [[l - 0.3, { ...BAN, lx: 0.5 }], [l, { lid: 0.72, smile: 0.9, rot: 0.05 }]]); breath(t, 600, 800, 420, -60, 7, 170); for (let i = 0; i < 3; i++) heart(860 + 40 * Math.sin(t * 2 + i), 560 - i * 130 - 40 * (t - l), 34 + i * 6); });
  }],
  ['days', () => over(21) + 0.10, function twoDays(t, q, s) { // outside the bag. It rustles. We do not ask
    const half = (L(22) - 0.20 - s) / 2, d = t < s + half ? 1 : 2, w = 0.025 * Math.sin(t * 40) * (Math.sin(t * 7) > 0 ? 1 : 0.2);
    camera(1.04 + 0.04 * q, 540, 880, () => { LOOK.set(d === 1 ? 'navy' : 'pip', t); G.save(); G.translate(620, 1290); G.rotate(w); G.translate(-620, -1290); bagBack(620, 1290); bagFront(620, 1290, 560); breath(t, 620, 730, 0, -330, 4, 90); G.restore(); place(170, 1330, 0.62, () => actor('pip', t, [[s, { ...PIP, lx: 0.9, lid: 0.3 }], [s + half, { lid: 0, bh: 0.9, lx: 0.6 }]])); });
    note([`day ${d}`, 'the bag traps the gas'], t, s, 540, 330);
  }],
  ['iamready', () => L(22) - 0.20, function imReady(t, q, s) {
    const l = L(22), was = SKIN.rock; SKIN.rock = ['#4f7a35', '#35552a', '#8fbb62'];
    camera(1.10 + 0.10 * q, 540, 870, () => { LOOK.set('lilac', t); rays(540, 860, t, '#c58bff', '#b374f5'); for (let i = 0; i < 5; i++) heart(120 + i * 210, 420 + 60 * Math.sin(t * 2 + i * 2), 30 + 8 * (i % 3)); actor('rock', t, [[s, { ...PIP, soft: 1, lid: 0.99, smile: 0.8, lh: [-0.5, 0.2], rh: [0.5, 0.2] }], [l, { lid: 0.35, br: 0.7, sq: 0.05, lh: [-1.3, 0.55], rh: [1.05, 0.12], rg: 'hip', rot: -0.06 }]], { soft: 1 }); }); SKIN.rock = was;
  }],
  ['worked', () => L(23) - 0.05, function itWorked(t, q) {
    const l = L(23), m = part(23); camera(1.10 + 0.05 * q, 540, 860, () => { LOOK.set('gold', t); rays(540, 860, t, '#ffc53d', '#ffb01f'); confetti(t, l); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.15, mw: 1.35, loud: 1.4, smile: 1.1, bh: 1, lh: [-1.45, 0.74], rh: [1.45, 0.74] }], [m(0.6), { rot: 0.10 }]]); }, 6, t);
    note(["one test kitchen's result:", 'under 2 days'], t, l + 0.12, 540, 280);
  }],
  ['change', () => L(24) - 0.12, function iChangePeople(t, q) {
    const l = L(24); camera(1.16 + 0.07 * q, 570, 810, () => { LOOK.set('haze', t); breath(t, 660, 790, 480, -480, 5, 140); actor('banana', t, [[l - 0.3, { ...BAN }], [l, { lx: 0, br: 0.8, lh: [-1.2, 0.30], lg: 'hip' }]]); });
  }],
  ['growingup', () => L(25) - 0.30, function growingUp(t, q, s) { // and he turns to look at her
    const l = L(25), x = mix(620, 420, q);
    camera(0.88 + 0.10 * q, 530, 860, () => { LOOK.set('haze', t); place(800, 1210, 0.90, () => actor('banana', t, [[s, { ...BAN, lx: 0 }], [l, { lx: -0.9, rot: -0.07, lid: 0.45, br: 0.7 }]])); breath(t, 690, 740, -300, 60, 6, 130); puff(x, 720, 120, 0.9); place(230, 1210, 0.92, () => actor('pip', t, [[s, { ...PIP, lx: 0.8, smile: 0.6 }], [l + 0.4, { lid: 0, bh: 0.6, smile: 0 }], [over(25) - 0.35, { rot: -0.12, lx: 0.9, smile: -0.4, sq: -0.04 }]])); });
  }],
  ['no', () => L(26) - 0.12, function aChicken(t, q, s) {
    const l = L(26), e = over(26);
    camera(1.20 + 0.12 * ease(t, s, e), 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.25, smile: -0.1, lh: [-0.95, 0.1], rh: [0.95, 0.1] }], [l - 0.03, { lid: 0.40, ba: -0.14, smile: -0.4, lx: 0.7 }], [part(26)(0.48), { lid: 0, bh: 0.9, ba: 0.3, lx: 0, sq: 0.12, mw: 1.3, loud: 1.2, lh: [-1.3, 0.8], rh: [1.3, 0.8] }], [e + 0.2, { lid: 0.2, bh: 0.3, sq: 0, lh: [-0.95, 0.1], rh: [0.95, 0.1] }], [e + 0.35, { lx: 0.9 }], [e + 0.85, { lx: 0, lid: 0.99, sq: -0.05 }], [e + 1.05, { lid: 0.50, sq: 0 }]]); const k = e + 0.45; if (t > k) puff(mix(1230, 900, ease(t, k, k + 0.9)), 560, 150, 0.92); });
  }],
];
roll(LIST);
