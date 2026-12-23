/**
 * What every drawn film shares: finding a line, small shapes, notes, and the kitchen's regulars.
 * A scene file that names props.js gets this loaded before it (see shoot.mjs).
 */
/* global LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, clamp, ease, mix, rnd, snap */
const L = (n) => T.lines[n].at, over = (n) => L(n) + T.lines[n].m.length / 24, part = (n) => (k) => mix(L(n), over(n), k);
window.END = T.end;
/** Hand the scenes over: [name, when it starts (seconds, or a function), draw(t, how far through, start)]. */
let LEAD = 0; // a new picture is on screen this long before anybody in it speaks, where the silence allows
function early(a) {
  const next = T.lines.find((l) => l.at >= a - 1e-6), said = T.lines.filter((l) => l.at < a - 1e-6).map((l) => l.at + l.m.length / 24);
  if (!next || next.at - a >= LEAD || said.some((e) => e > a + 0.02)) return a;
  return Math.min(a, Math.max(next.at - LEAD, Math.max(0, ...said) + 0.04));
}
function roll(list) { const at = list.map((s) => Math.round(early(typeof s[1] === 'function' ? s[1]() : s[1]) * 24) / 24); window.CUT = at; window.SHOTS = list.map(([, , draw], i) => (t, q) => draw(t, q, at[i])); }

// ── The regulars ──────────────────────────────────────────────────────────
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
Object.assign(WALL, { mint: ['#2fc4a0', '#22ad8c', '#13775f'], ice: ['#8fd8ff', '#74c8f7', '#3c93cf'] });
PLAIN.push('plum', 'pink', 'stove', 'ice');

// ── Shapes ────────────────────────────────────────────────────────────────
const box = (x, y, w, h, r, c, w2 = LINE) => { G.beginPath(); G.roundRect(x, y, w, h, r); if (c) { G.fillStyle = c; G.fill(); } if (w2) line(w2); };
const say = (text, x, y, size, c, font = 'Lilita', edge = 0) => { if (size < 3) return; G.font = `${size}px ${font}`; G.textAlign = 'center'; G.lineJoin = 'round'; if (edge) { G.strokeStyle = INK; G.lineWidth = edge; G.strokeText(text, x, y + 6); G.strokeText(text, x, y); } G.fillStyle = c; G.fillText(text, x, y); };
/** Draw what is made for the middle of the frame somewhere else, at another size. */
const place = (x, y, k, draw, flip = 1) => { G.save(); G.translate(x, y); G.scale(k * flip, k); G.translate(-540, -1190); draw(); G.restore(); };
/** Draw in the space of a body: across, up, turned with it. */
const pin = (b, u, v, draw) => { const [x, y] = b.at(u, v); G.save(); G.translate(x, y); G.rotate(b.turn(v)); draw(); G.restore(); };
function wrap(b, v0, v1, c) { const q = []; for (let i = 0; i <= 10; i++) q.push(b.at(-1.2 + i * 0.24, v1)); for (let i = 10; i >= 0; i--) q.push(b.at(-1.2 + i * 0.24, v0)); trace(q); G.fillStyle = c; G.fill(); line(LINE - 3); }

const crease = (b) => { trace([b.at(-1, 0.735), b.at(0, 0.735), b.at(1, 0.735)], false); line(LINE - 2); trace([b.at(-0.76, 0.89), b.at(0, 0.89), b.at(0.76, 0.89)], false); line(LINE - 2); };
Object.assign(LOOK.inside, {
  milk(b) { wrap(b, -0.1, 0.20, '#3f8cff'); pin(b, 0, 0.055, () => say('MILK', 0, 26, 104, '#fff')); },
  sal(b) { for (const [u, v, r] of [[-0.55, 0.20, 20], [0.35, 0.13, 26], [0.62, 0.42, 16], [-0.1, 0.87, 14]]) { const [x, y] = b.at(u, v); oval(x, y, r, r); G.fillStyle = '#58a92c'; G.fill(); } },
  speck(b) { for (let i = 0; i < 16; i++) { const [x, y] = b.at(-0.8 + 1.6 * rnd(i), 0.08 + 0.85 * rnd(i + 20)); oval(x, y, 9, 11); G.fillStyle = '#a06a3c'; G.fill(); } },
});

/** Pearl is never without them. A film that dresses her calls this too. */
const pearls = (b) => pin(b, 0, 0.09, () => { for (let i = -4; i <= 4; i++) { oval(i * 40, 26 - i * i * 2.4, 22, 22); G.fillStyle = '#fff'; G.fill(); line(7); } });
LOOK.over.pearl = pearls;

function confetti(t, s, n = 34) { for (let i = 0; i < n; i++) { const u = ((t - s) * (0.30 + 0.25 * rnd(i + 9)) + rnd(i)) % 1; G.save(); G.translate(1080 * rnd(i + 50) + 40 * Math.sin(t * 3 + i), -60 + 1500 * u); G.rotate(t * 4 * (rnd(i) - 0.5) + i); box(-15, -9, 30, 18, 4, ['#ffd84d', '#ff5d73', '#5cc4ff', '#fff', '#8fe04a'][i % 5], 6); G.restore(); } }
function rays(x, y, t, a, b, n = 24) { for (let i = 0; i < n; i++) { const an = i / n * 6.283 + t * 0.25; poly([[x, y], [x + 2200 * Math.cos(an), y + 2200 * Math.sin(an)], [x + 2200 * Math.cos(an + 0.14), y + 2200 * Math.sin(an + 0.14)]], i % 2 ? a : b); } }
/** Swimming tails, behind him. He never stops. */
const tails = (x, y, t, k = 1) => { for (let j = 0; j < 4; j++) { G.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12, X = x + (j - 1.5) * 52 * k + 26 * k * Math.sin(u * 6 - t * 15 + j) * u, Y = y + 190 * u * k; G[i ? 'lineTo' : 'moveTo'](X, Y); } line(26 * k); line(10 * k, '#8fe04a'); } };
const drops = (x, y, q, c, n = 22, up = 1100) => { if (q > 0 && q < 0.9) for (let i = 0; i < n; i++) { const a = -1.57 + (rnd(i) - 0.5) * 2.2, v = up * (0.5 + 0.6 * rnd(i + 40)), r = (14 + 20 * rnd(i + 80)) * clamp(1.1 - q); oval(x + Math.cos(a) * v * q, y + Math.sin(a) * v * q + 1700 * q * q, r * 0.8, r * 1.1); G.fillStyle = c; G.fill(); line(8); } };
function note(rows, t, a, x = 540, y = 330) { if (t < a) return; const k = snap(t - a); G.save(); G.translate(x, y); G.rotate(-0.045); G.scale(k, k); G.font = '88px Caveat'; const w = Math.max(...rows.map((r) => G.measureText(r).width)) + 90, h = 96 * rows.length + 50; box(-w / 2 + 12, -h / 2 + 14, w, h, 22, INK, 0); box(-w / 2, -h / 2, w, h, 22, '#fffaf0', LINE - 2); rows.forEach((r, i) => say(r, 0, -h / 2 + 96 + 96 * i, 88, INK, 'Caveat')); G.restore(); }

/** Inside the fridge, looking out. */
function fridge(t, frozen = 0) { LOOK.set('ice', t); G.fillStyle = frozen ? '#9fd4f7' : '#dff1ff'; G.fillRect(-400, -400, 1900, 2800); for (const [y, h] of [[330, 26], [1180, 34]]) { box(-300, y, 1700, h, 10, '#fff', LINE); } poly([[-300, 1214], [1400, 1214], [1400, 2400], [-300, 2400]], frozen ? '#5f9fd4' : '#a9cdea'); G.save(); G.globalAlpha = 0.5; poly([[200, -400], [520, -400], [260, 1180], [-160, 1180]], '#fff'); G.restore(); if (!frozen) { G.save(); G.translate(150, 330); box(-60, -170, 120, 170, 18, '#ffd84d', LINE); box(-40, -205, 80, 40, 10, '#e8403a', LINE - 3); G.translate(720, 0); oval(0, -70, 78, 74); G.fillStyle = '#e8403a'; G.fill(); line(LINE); G.restore(); } else for (let i = 0; i < 12; i++) { const x = -60 + i * 105, l = 70 + 130 * rnd(i); poly([[x - 34, -100], [x + 34, -100], [x, 60 + l]], '#fff'); G.beginPath(); G.moveTo(x - 34, -100); G.lineTo(x, 60 + l); G.lineTo(x + 34, -100); line(9); } }
const snow = (t) => { for (let i = 0; i < 22; i++) { const u = (t * 0.22 + rnd(i)) % 1; oval(1080 * rnd(i + 9) + 40 * Math.sin(t + i), 1500 * u, 11, 11); G.fillStyle = '#fff'; G.fill(); } };

const HIP = { lh: [-1.18, 0.12], lg: 'hip', rh: [1.18, 0.12], rg: 'hip' };
const PIP = { x: 540, y: 1120, floor: 1240 };
const FRONT = { y: 1190 };
