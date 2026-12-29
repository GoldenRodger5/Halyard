/**
 * Who and what days 23 to 29 share: substitute.js, twins.js, fine.js, hottub.js, trust.js, both.js, slow.js.
 * Needs props.js and xmas.js. The Substitute, Baking Soda, Baking Powder, Buttermilk, Lemon, Tyler, Dolores, the Pan,
 * Dish Soap; Applesauce, Salt and Garlic come from their own films. Then an apron, a stove, an oven, a sink, a table.
 */
/* global LOOK, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, L, over, part, box, say, place, pin, wrap, crease, note, rays, PIP, HIP, FRONT */
/* exported who, duo, near, shot, solo, STAND, apron, stoveTop, pancakes, pancake, cakeTin, oven, sinkFront, table, steam, soup, bubbles, lowPan, sheet, spot, tick, hot, cold, bandage */
globalThis.LIGHTS = false; LIT.push('navy', 'rose');
const flask = (v) => (v < 0.08 ? mix(0.86, 1, v / 0.08) : v < 0.70 ? 1 : v < 0.84 ? mix(1, 0.42, ease(v, 0.70, 0.84)) : 0.42);
const lemonShape = (v) => Math.max(Math.sqrt(Math.max(0, 1 - ((v - 0.47) / 0.42) ** 2)), v > 0.8 ? 0.26 * Math.sqrt(Math.max(0, 1 - ((v - 0.86) / 0.14) ** 2)) : 0, v < 0.16 ? 0.24 * Math.sqrt(Math.max(0, 1 - ((v - 0.10) / 0.10) ** 2)) : 0);
const lidded = (v) => (v < 0.06 ? mix(0.94, 1, v / 0.06) : 1);
const eggy = KIND.pearl.prof;
const TALL = { w: 292, h: 584, prof: (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)), eye: 0.55, er: 76, gap: 84, mouth: 0.31, lash: 1 };
const LOW = { w: 470, h: 235, prof: (v) => mix(0.80, 1, v), eye: 0.60, er: 48, gap: 58, mouth: 0.27, lash: 1 };
Object.assign(KIND, {
  sub: { w: 225, h: 660, prof: KIND.milk.prof, eye: 0.60, er: 66, gap: 74, mouth: 0.44 },
  soda: { w: 215, h: 560, prof: lidded, eye: 0.66, er: 66, gap: 72, mouth: 0.48, lash: 1 },
  powder: { w: 215, h: 560, prof: lidded, eye: 0.66, er: 66, gap: 72, mouth: 0.48 },
  butterm: { w: 212, h: 680, prof: KIND.milk.prof, eye: 0.545, er: 72, gap: 76, mouth: 0.34, lash: 1 },
  lemon: { w: 305, h: 600, prof: lemonShape, eye: 0.54, er: 76, gap: 82, mouth: 0.31, lash: 1 },
  tyler: { w: 236, h: 600, prof: eggy, eye: 0.565, er: 78, gap: 76, mouth: 0.30, feet: 1 },
  dolores: { w: 248, h: 620, prof: eggy, eye: 0.565, er: 76, gap: 78, mouth: 0.31, feet: 1, lash: 1 },
  pan: TALL,
  soap: { w: 175, h: 640, prof: flask, eye: 0.50, er: 60, gap: 62, mouth: 0.33 },
  sauce: { w: 235, h: 520, prof: (v) => (v < 0.06 ? mix(0.90, 1, v / 0.06) : v < 0.80 ? 1 : v < 0.88 ? mix(1, 0.80, (v - 0.80) / 0.08) : 0.80), eye: 0.60, er: 66, gap: 70, mouth: 0.40 },
  salt: { w: 330, h: 470, prof: (v) => Math.sqrt(Math.max(0, 1 - v ** 1.7)) * (v < 0.05 ? 0.95 : 1), eye: 0.55, er: 72, gap: 76, mouth: 0.32 },
  garlic: { w: 285, h: 560, prof: (v) => Math.max(v < 0.72 ? Math.sqrt(Math.max(0, 1 - ((v - 0.33) / 0.36) ** 2)) : 0, v > 0.60 ? mix(0.40, 0.15, ease(v, 0.60, 0.84)) : 0), eye: 0.425, er: 76, gap: 78, mouth: 0.185 },
});
Object.assign(SKIN, {
  sub: ['#fff1b8', '#e6c96a', '#fffbe4'], soda: ['#ff9d3c', '#e07818', '#ffd09a'], powder: ['#ff9d3c', '#e07818', '#ffd09a'], butterm: ['#fff3d2', '#e5cd98', '#ffffff'],
  lemon: ['#ffe23f', '#eeb91c', '#fff6b0'], tyler: ['#ffffff', '#cddaf0', '#ffffff'], dolores: ['#e6bf92', '#c4956a', '#fbe3c4'], pan: ['#4d5678', '#363d5a', '#8f9ac2'],
  soap: ['#5cc4ff', '#2f93d6', '#c9ecff'], sauce: ['#f0cf7a', '#d3a848', '#fff1c4'], salt: ['#f4f8ff', '#c3d1ee', '#ffffff'], garlic: ['#fbf1e4', '#d9bfe0', '#ffffff'],
});
Object.assign(WALL, { quiet: ['#54508f', '#54508f', '#332f66'], supper: ['#ff9d5c', '#ff8d45', '#c9571f'], dusk: ['#3a3f7a', '#32376c', '#1d2150'], sky: ['#6fc9f2', '#5bbbe8', '#2f86b5'], rose: ['#c23a6b', '#b02e5d', '#7a1c3f'], lime: ['#a8cf45', '#9ac137', '#6d8f1f'] });
PLAIN.push('quiet', 'dusk', 'rose');

// ── What they wear ────────────────────────────────────────────────────────
const nutrition = (b, u, v, k = 1) => pin(b, u, v, () => { G.scale(k, k); box(-62, -84, 124, 168, 8, '#fff', LINE - 5); for (let i = 0; i < 5; i++) { G.beginPath(); G.moveTo(-44, -54 + i * 27); G.lineTo(i % 2 ? 20 : 44, -54 + i * 27); line(i ? 7 : 13); } });
LOOK.inside.sub = (b) => { wrap(b, -0.1, 0.34, '#3b4fa0'); pin(b, 0, 0.215, () => say('EGG', 0, 0, 122, '#fff')); pin(b, 0, 0.10, () => say('SUBSTITUTE', 0, 8, 76, '#ffd84d')); };
/** The kitchen's one apron. On him it is a bib. */
const apron = (b, k = 1, v = 0.2) => pin(b, 0, v, () => { G.scale(k, k); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 100, -118); G.quadraticCurveTo(s * 150, -170, s * 190, -178); line(24); line(11, '#e8403a'); } G.beginPath(); G.moveTo(-104, -126); G.lineTo(104, -126); G.lineTo(150, 30); G.quadraticCurveTo(150, 116, 80, 116); G.lineTo(-80, 116); G.quadraticCurveTo(-150, 116, -150, 30); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE); say('CHEF', 0, 26, 92, '#fff'); });
LOOK.over.sub = (b) => {
  crease(b);
  if (b.p.apron) apron(b, 0.92, 0.19);
  if (!b.p.bare) pin(b, 0, b.k.eye, () => { const u = -(b.p.peek || 0) * 78; G.translate(0, u); for (const s of [-1, 1]) { box(s * 74 - 66, -40, 132, 82, 34, '#1a1226', LINE - 2); G.beginPath(); G.moveTo(s * 74 - 36, -16); G.lineTo(s * 74 - 8, -24); line(10, '#8fd8ff'); } G.beginPath(); G.moveTo(-10, -16); G.lineTo(10, -16); line(14); });
};
const label = (word, c) => (b) => { wrap(b, 0.86, 1.2, '#fff1d0'); wrap(b, 0.05, 0.36, '#fffaf0'); pin(b, 0, 0.265, () => say('BAKING', 0, 14, 74, INK)); pin(b, 0, 0.125, () => say(word, 0, 24, 92, c)); };
LOOK.inside.soda = label('SODA', '#e8325a'); LOOK.inside.powder = label('POWDER', '#3b4fa0');
LOOK.over.soda = (b) => pin(b, 0.55, 1.0, () => { for (const s of [-1, 1]) { G.beginPath(); G.moveTo(0, 0); G.quadraticCurveTo(s * 40, -62, s * 76, -40); G.quadraticCurveTo(s * 66, 0, s * 76, 34); G.quadraticCurveTo(s * 40, 50, 0, 0); G.closePath(); G.fillStyle = '#ff5d9a'; G.fill(); line(LINE - 2); } oval(0, 0, 18, 20); G.fillStyle = '#ff5d9a'; G.fill(); line(LINE - 3); });
LOOK.over.powder = (b) => pin(b, 0, 1.0, () => { box(-230, -40, 460, 66, 20, '#3b4fa0', LINE); });
LOOK.inside.butterm = (b) => { wrap(b, -0.1, 0.20, '#c97b3a'); pin(b, 0, 0.055, () => say('BUTTERMILK', 0, 22, 66, '#fff')); };
LOOK.over.butterm = (b) => { // reading glasses on a chain, and a very good scarf
  crease(b); pin(b, 0, b.k.eye, () => { for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 10, -24); G.quadraticCurveTo(s * 84, -112, s * 176, -96); G.quadraticCurveTo(s * 184, 78, s * 78, 92); G.quadraticCurveTo(s * 6, 84, s * 10, -24); G.closePath(); line(15, '#8c2350'); } G.beginPath(); G.moveTo(-10, -20); G.lineTo(10, -20); line(15, '#8c2350'); });
  wrap(b, 0.205, 0.275, '#e8325a'); pin(b, 0.45, 0.235, () => { for (const a of [-0.5, 0.5]) { G.save(); G.rotate(a); oval(0, -34, 26, 44); G.fillStyle = '#e8325a'; G.fill(); line(LINE - 2); G.restore(); } oval(0, 0, 26, 22); G.fillStyle = '#e8325a'; G.fill(); line(LINE - 2); });
};
LOOK.inside.lemon = (b) => { for (let i = 0; i < 18; i++) { const v = 0.18 + 0.62 * rnd(i + 4), [x, y] = b.at((rnd(i + 60) - 0.5) * 1.6 * lemonShape(v), v); oval(x, y, 7, 7); G.fillStyle = '#e0a60f'; G.fill(); } };
LOOK.over.lemon = (b) => pin(b, 0.05, 0.985, () => { G.beginPath(); G.moveTo(0, 6); G.quadraticCurveTo(54, -96, 156, -62); G.quadraticCurveTo(112, 26, 0, 6); G.closePath(); G.fillStyle = '#2fae62'; G.fill(); line(LINE - 1); G.beginPath(); G.moveTo(10, 2); G.quadraticCurveTo(70, -40, 128, -50); line(7); });
/** Shell that would not let go: three bites out of a very new egg. */
const bandage = (x, y, a, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-74, -24, 148, 48, 24, '#ffbf8f', LINE - 4); box(-24, -24, 48, 48, 4, '#ffdcc0', 0); G.restore(); };
LOOK.inside.tyler = (b) => { if (b.p.torn) for (const [u, v, r] of [[-0.62, 0.36, 60], [0.60, 0.24, 66], [-0.18, 0.12, 48], [0.72, 0.66, 44]]) pin(b, u, v, () => { G.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * 6.283, q = r * (0.75 + 0.4 * rnd(i + r)); G.lineTo(q * Math.cos(a), q * Math.sin(a)); } G.closePath(); G.fillStyle = '#9fb3d8'; G.fill(); line(LINE - 5); }); };
LOOK.over.tyler = (b) => { // a cap, backwards
  if (b.p.taped) { pin(b, -0.55, 0.36, () => bandage(0, 0, 0.5)); pin(b, 0.52, 0.22, () => bandage(0, 0, -0.4)); }
  if (b.p.hatless) return;
  const q = []; for (let i = 0; i <= 10; i++) { const u = -1 + i / 5; q.push(b.at(u * eggy(0.80) * 1.05, 0.80 - 0.03 * (1 - u * u))); } const top = []; for (let i = 0; i <= 10; i++) { const v = 0.80 + 0.22 * Math.sin(i / 10 * Math.PI / 2); top.push(b.at(eggy(Math.min(0.995, v)) * 1.08, v)); } const left = top.map((_, i) => { const v = 0.80 + 0.22 * Math.sin(i / 10 * Math.PI / 2); return b.at(-eggy(Math.min(0.995, v)) * 1.08, v); }).reverse();
  trace([...q, ...top, ...left]); G.fillStyle = '#3f8cff'; G.fill(); line(LINE); pin(b, -0.62, 0.79, () => { G.rotate(0.22); box(-128, -20, 150, 42, 21, '#2c6bd1', LINE - 1); }); pin(b, 0, 1.02, () => { oval(0, 0, 18, 13); G.fillStyle = '#2c6bd1'; G.fill(); line(LINE - 4); });
};
LOOK.inside.dolores = (b) => { if (b.p.bald) { const [x, y] = b.at(-0.35, 0.80); oval(x, y, 60, 26, -0.4); G.fillStyle = '#fff'; G.fill(); return; } for (let i = 0; i < 16; i++) { const [x, y] = b.at(-0.8 + 1.6 * rnd(i), 0.08 + 0.80 * rnd(i + 20)); oval(x, y, 9, 11); G.fillStyle = '#a06a3c'; G.fill(); } };
LOOK.over.dolores = (b) => { // silver hair up, red lips' worth of earrings, a coat over one arm if she is leaving
  pin(b, 0, 0.93, () => { for (const [x, y, r] of [[-86, 24, 52], [86, 24, 52], [-34, -14, 60], [40, -16, 58]]) { oval(x, y, r, r * 0.86); G.fillStyle = '#e3e7f5'; G.fill(); line(LINE - 2); } oval(0, -84, 62, 54); G.fillStyle = '#e3e7f5'; G.fill(); line(LINE - 1); G.beginPath(); G.arc(0, -84, 30, 0.4, 4.2); line(8, '#aab4d6'); });
  for (const s of [-1, 1]) pin(b, s * 0.99, 0.46, () => { oval(0, 0, 20, 26); G.fillStyle = '#e8325a'; G.fill(); line(LINE - 4); });
  if (b.p.robe) { const q = [b.at(-1.02, 0.44), b.at(-0.36, 0.23), b.at(0, 0.13), b.at(0.36, 0.23), b.at(1.02, 0.44), b.at(1.2, 0.2), b.at(1.1, -0.03), b.at(-1.1, -0.03), b.at(-1.2, 0.2)]; trace(q); G.fillStyle = '#ff8fb8'; G.fill(); line(LINE); pin(b, 0, 0.10, () => { box(-60, -18, 120, 40, 18, '#fff', LINE - 3); }); }
};
const bodyBefore = LOOK.body; LOOK.body = (b, t) => {
  if (b.who === 'pan' && !b.p.low) pin(b, 0, 0.94, () => { box(-52, -330, 104, 360, 44, '#4d5678', LINE + 3); box(-52, -330, 34, 340, 30, '#8f9ac2', 0); G.beginPath(); G.roundRect(-52, -330, 104, 360, 44); line(LINE + 3); oval(0, -270, 22, 30); G.fillStyle = '#1d1029'; G.fill(); });
  if (b.who === 'pan' && b.p.low) { const [x, y] = b.at(0.9, 0.84); G.save(); G.translate(x, y); G.rotate(-0.10); box(0, -40, 420, 72, 34, '#4d5678', LINE + 2); G.restore(); }
  bodyBefore.call(LOOK, b, t);
};
LOOK.inside.pan = (b) => { if (b.p.low) return; const [x, y] = b.at(0, 0.5); oval(x, y, b.w * 0.86, b.h * 0.43); line(8, '#363d5a'); if (b.p.rust) for (const [u, v, r] of [[-0.62, 0.70, 46], [0.66, 0.36, 54], [-0.50, 0.18, 40], [0.45, 0.80, 34]]) { const [X, Y] = b.at(u, v); G.save(); G.globalAlpha = b.p.rust; oval(X, Y, r, r * 0.8); G.fillStyle = '#c9632a'; G.fill(); G.restore(); } if (b.p.shine) { G.save(); G.globalAlpha = 0.5; const q = [b.at(-0.9, 0.5), b.at(-0.2, 1), b.at(0.1, 1), b.at(-0.7, 0.3)]; poly(q, '#c3cdf0'); G.restore(); } };
LOOK.over.pan = (b) => { if (b.p.wet) for (let i = 0; i < 9; i++) { const [x, y] = b.at((rnd(i + 2) - 0.5) * 1.5, 0.1 + 0.8 * rnd(i + 12)); G.beginPath(); G.moveTo(x, y - 26); G.quadraticCurveTo(x + 22, y + 10, x, y + 14); G.quadraticCurveTo(x - 22, y + 10, x, y - 26); G.fillStyle = '#d6f6ff'; G.fill(); line(6); } };
LOOK.inside.soap = (b) => { wrap(b, 0.04, 0.24, '#fffaf0'); pin(b, 0, 0.14, () => say('MILD', 0, 26, 90, '#2f93d6')); };
LOOK.over.soap = (b) => { pin(b, 0, 1.0, () => { box(-62, -56, 124, 66, 14, '#ffd84d', LINE); box(-26, -110, 52, 62, 12, '#ffd84d', LINE - 1); }); pin(b, 0, 0.66, () => { void 0; }); };
LOOK.inside.sauce = (b) => { wrap(b, 0.80 - 0.42 * (b.p.gone || 0), 1.2, '#dff1f7'); wrap(b, 0.06, 0.26, '#fff'); pin(b, 0, 0.15, () => say('APPLESAUCE', 0, 16, 60, '#e23b50')); };
LOOK.over.sauce = (b) => { if (!b.p.open) wrap(b, 0.89, 1.2, '#e23b50'); };
LOOK.inside.salt = (b) => { for (let i = 0; i < 26; i++) { const v = 0.06 + 0.8 * rnd(i + 3), u = (rnd(i + 40) - 0.5) * 1.6 * KIND.salt.prof(v), [x, y] = b.at(u, v); G.save(); G.translate(x, y); G.rotate(rnd(i) * 3); box(-8, -8, 16, 16, 3, '#dbe6fb', 0); G.restore(); } wrap(b, 0.02, 0.15, '#3f8cff'); pin(b, 0, 0.085, () => say('SALT', 0, 20, 62, '#fff')); };
LOOK.inside.garlic = (b) => { for (const u of [-0.72, -0.36, 0.36, 0.72]) { const q = []; for (let i = 0; i <= 12; i++) { const v = i / 12 * 0.86; q.push(b.at(u * KIND.garlic.prof(v), v)); } trace(q, false); line(6, '#c9a8d4'); } if (b.p.burn) { G.save(); G.globalAlpha = 0.72 * b.p.burn; const q = [b.at(-1.3, -0.1)]; for (let i = 0; i <= 8; i++) q.push(b.at(-1.2 + i * 0.3, 0.16 + 0.62 * b.p.burn * (0.6 + 0.12 * (i % 2)))); q.push(b.at(1.3, -0.1)); trace(q); G.fillStyle = '#7a3f12'; G.fill(); G.restore(); } for (const s of [-1, 1]) { const [x, y] = b.at(s * 0.60, 0.26); oval(x, y, 34, 22); G.fillStyle = '#ff9cc4'; G.fill(); } };
LOOK.over.garlic = (b) => { if (b.p.taped) pin(b, 0.5, 0.60, () => bandage(0, 0, -0.5, 0.9)); };

// ── Who stands how, and short ways to stage a line ────────────────────────
const STAND = { feet: { ...PIP }, box: { x: 540, ...FRONT } };
const who = (w, t, keys, opt) => { const [[a, p], ...r] = keys; return actor(w, t, [[a, { ...(KIND[w].feet ? STAND.feet : STAND.box), ...p }], ...r], opt); };
/** Somebody at x across the counter, k big. */
const near = (w, x, k, t, keys, opt, y = 1290) => { let b; place(x, y, k, () => { b = who(w, t, keys, opt); }); return b; };
/** Two people who look at each other. */
const duo = (t, a, ka, b, kb, k = 0.86, optA, optB) => { near(a, 285, k, t, [[ka[0][0], { lx: 0.7, ...ka[0][1] }], ...ka.slice(1)], optA); near(b, 795, k, t, [[kb[0][0], { lx: -0.7, ...kb[0][1] }], ...kb.slice(1)], optB); };
/** One line, one picture. `lead` is how early it comes up. */
const shot = (name, n, draw, lead = 0.2) => [name, n === 0 ? 0 : () => L(n) - lead, (t, q, s) => draw(t, { l: L(n), e: over(n), m: part(n), q, s })];
/** One face, filling the frame, with a slow push. */
const solo = (name, n, w, wall, z, first, then = {}, opt, lead, bare) => shot(name, n, (t, o) => camera(z + 0.05 * o.q, 540, KIND[w].feet ? 850 : 860, () => { LOOK.set(wall, t, bare); who(w, t, [[o.l - 0.4, first], [o.l, then]], opt); }), lead);

// ── The kitchen ───────────────────────────────────────────────────────────
const steam = (t, x, y, k = 1, n = 4) => { for (let i = 0; i < n; i++) { G.beginPath(); for (let j = 0; j <= 8; j++) G.lineTo(x + (i - (n - 1) / 2) * 150 * k + 26 * Math.sin(j * 0.9 - t * 4 + i * 2), y - j * 34 * k); G.save(); G.globalAlpha = 0.6; line(22 * k, '#fff'); G.restore(); } };
const stoveTop = (y = 1290) => { box(-60, y, 1200, 1100, 26, '#dfe6f2', LINE + 4); box(60, y + 130, 960, 720, 30, '#8fa0bf', LINE); for (const x of [180, 330, 750, 900]) { oval(x, y + 66, 36, 36); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 2); } };
const flames = (x, y, t, w = 5) => { for (let i = 0; i < w; i++) { const X = x + (i - (w - 1) / 2) * 76, h = 60 * (0.8 + 0.3 * Math.sin(t * 17 + i * 2)); G.beginPath(); G.moveTo(X - 26, y); G.quadraticCurveTo(X - 28, y - 40, X, y - 10 - h); G.quadraticCurveTo(X + 28, y - 40, X + 26, y); G.closePath(); G.fillStyle = i % 2 ? '#ffd84d' : '#5cc4ff'; G.fill(); line(8); } };
const pancake = (x, y, w, a = 0) => { G.save(); G.translate(x, y); G.rotate(a); box(-w, -30, w * 2, 60, 30, '#e0a04a', LINE); G.beginPath(); G.moveTo(-w + 40, -8); G.lineTo(w - 60, -8); line(9, '#ffd98a'); G.restore(); };
const pancakes = (x, y, k, n = 4) => { G.save(); G.translate(x, y); G.scale(k, k); oval(0, 0, 330, 66); G.fillStyle = '#fff'; G.fill(); line(LINE + 2); for (let i = 0; i < n; i++) pancake(8 * Math.sin(i * 4), -34 - i * 54, 220); if (n > 1) { const y2 = -34 - n * 54; G.beginPath(); G.moveTo(-120, y2 + 26); G.quadraticCurveTo(-110, y2 - 6, 0, y2 - 6); G.quadraticCurveTo(110, y2 - 6, 130, y2 + 26); G.quadraticCurveTo(120, y2 + 110, 92, y2 + 60); G.quadraticCurveTo(20, y2 + 34, -40, y2 + 44); G.quadraticCurveTo(-70, y2 + 120, -90, y2 + 50); G.closePath(); G.fillStyle = '#b8621b'; G.fill(); line(LINE - 3); } G.restore(); };
/** A frying pan nobody has introduced. */
const plainPan = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); box(280, -40, 420, 54, 26, '#2b1c33', LINE); G.beginPath(); G.moveTo(-320, -30); G.lineTo(320, -30); G.quadraticCurveTo(300, 80, 230, 84); G.lineTo(-230, 84); G.quadraticCurveTo(-300, 80, -320, -30); G.closePath(); G.fillStyle = '#4a5374'; G.fill(); line(LINE + 3); oval(0, -30, 320, 50); G.fillStyle = '#2f3550'; G.fill(); line(LINE); G.restore(); };
/** A cake on its stand. rise 0 is a coaster, 1 is a birthday. `slice` takes a piece out. */
const cake = (x, y, k, rise = 1, slice = 0) => { G.save(); G.translate(x, y); G.scale(k, k); box(-34, 0, 68, 120, 10, '#dff1ff', LINE - 1); oval(0, 124, 170, 34); G.fillStyle = '#dff1ff'; G.fill(); line(LINE - 1); oval(0, 0, 330, 54); G.fillStyle = '#fff'; G.fill(); line(LINE + 1); const h = 40 + 250 * rise; G.beginPath(); G.moveTo(-250, -8); G.lineTo(-250, -h); G.bezierCurveTo(-240, -h - 80 * rise - 10, 240, -h - 80 * rise - 10, 250, -h); G.lineTo(250, -8); G.quadraticCurveTo(0, 40, -250, -8); G.closePath(); G.fillStyle = '#e0a04a'; G.fill(); line(LINE + 2); if (rise > 0.5) { G.beginPath(); G.moveTo(-256, -h + 40); G.bezierCurveTo(-240, -h - 100, 240, -h - 100, 256, -h + 40); G.bezierCurveTo(220, -h + 110, 190, -h + 20, 140, -h + 50); G.bezierCurveTo(100, -h + 130, 60, -h + 30, 0, -h + 60); G.bezierCurveTo(-60, -h + 130, -90, -h + 30, -140, -h + 50); G.bezierCurveTo(-200, -h + 110, -220, -h + 60, -256, -h + 40); G.closePath(); G.fillStyle = '#fff'; G.fill(); line(LINE); oval(0, -h - 62, 34, 34); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 2); } if (slice) { poly([[60, -h + 30], [250, -h - 6], [250, 0], [100, 22]], '#ffd98a'); G.beginPath(); G.moveTo(60, -h + 30); G.lineTo(100, 22); line(LINE - 2); G.beginPath(); G.moveTo(74, -h / 2); G.lineTo(250, -h / 2 - 18); line(12, '#e8325a'); } G.restore(); };
/** The oven, front on. `inside` is drawn behind the glass, standing on the rack at y = 300. */
const oven = (x, y, k, inside) => { G.save(); G.translate(x, y); G.scale(k, k); box(-480, -420, 960, 960, 40, '#eef2fa', LINE + 4); box(-430, -380, 860, 110, 22, '#3a3f5c', LINE - 1); for (const d of [-330, -200, 200, 330]) { oval(d, -325, 36, 36); G.fillStyle = '#e8403a'; G.fill(); line(LINE - 3); } say('350', 0, -292, 86, '#ffb84d'); box(-360, -225, 720, 40, 20, '#b7c5de', LINE - 1); G.save(); G.beginPath(); G.roundRect(-390, -150, 780, 600, 40); G.clip(); G.fillStyle = '#ffb347'; G.fillRect(-400, -160, 800, 620); poly([[-390, 450], [390, 450], [240, 250], [-240, 250]], '#ff8a3d'); box(-420, 330, 840, 24, 8, '#8a4a1a', LINE - 5); inside?.(); G.globalAlpha = 0.25; poly([[-300, -160], [-140, -160], [-360, 460], [-520, 460]], '#fff'); G.restore(); G.beginPath(); G.roundRect(-390, -150, 780, 600, 40); line(LINE + 3); G.restore(); };
/** The tin and what is in it, standing at y. */
const cakeTin = (x, y, k, rise) => { G.save(); G.translate(x, y); G.scale(k, k); const h = 40 + 210 * rise; G.beginPath(); G.moveTo(-230, -70); G.bezierCurveTo(-250, -80 - h, 250, -80 - h, 230, -70); G.closePath(); G.fillStyle = '#e0a04a'; G.fill(); line(LINE); G.beginPath(); G.moveTo(-256, -110); G.lineTo(256, -110); G.lineTo(230, 0); G.lineTo(-230, 0); G.closePath(); G.fillStyle = '#8fa0bf'; G.fill(); line(LINE + 1); G.restore(); };
const bubbles = (t, x, y, w, n = 16, c = '#ffffff', h = 420) => { for (let i = 0; i < n; i++) { const u = (t * (0.35 + 0.3 * rnd(i)) + rnd(i + 7)) % 1, r = 14 + 24 * rnd(i + 30); oval(x + (rnd(i + 60) - 0.5) * 2 * w + 14 * Math.sin(t * 3 + i), y - h * u, r * (1 - u * 0.4), r * (1 - u * 0.4)); G.save(); G.globalAlpha = 0.85 * (1 - u); G.fillStyle = c; G.fill(); line(6); G.restore(); } };
/** A sink full of suds, seen from the side. Somebody stands in it: draw them between `back` and the front. */
const sinkFront = (t, y = 1200, suds = 1) => { G.beginPath(); G.moveTo(-200, y); G.lineTo(1280, y); G.lineTo(1280, 2300); G.lineTo(-200, 2300); G.closePath(); G.fillStyle = '#c5d3ee'; G.fill(); line(LINE + 2); box(-240, y - 22, 1560, 62, 26, '#eef4ff', LINE + 1); if (suds) for (let i = 0; i < 11; i++) { oval(20 + i * 104, y - 24 + 10 * Math.sin(t * 2 + i), 64 + 12 * (i % 3), 50); G.fillStyle = '#fff'; G.fill(); line(8, '#9fc4e6'); } };
const tap = (x, y, k, t, run = 0) => { G.save(); G.translate(x, y); G.scale(k, k); if (run) { box(-18, 60, 36, 640, 12, '#9fe0ff', LINE - 5); } G.beginPath(); G.moveTo(200, 700); G.lineTo(200, 0); G.quadraticCurveTo(200, -130, 100, -130); G.quadraticCurveTo(0, -130, 0, 50); line(86); line(58, '#b7c5de'); box(-46, 40, 92, 34, 10, '#8fa0bf', LINE - 2); G.restore(); void t; };
/** A pot of soup with people round it. */
const soup = (x, y, k, t, hot = 1) => { G.save(); G.translate(x, y); G.scale(k, k); if (hot) steam(t, 0, -60, 0.8, 3); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 330, 60); G.quadraticCurveTo(s * 450, 60, s * 430, 120); G.quadraticCurveTo(s * 410, 170, s * 330, 150); line(52); line(28, '#1f7a9e'); } G.beginPath(); G.moveTo(-340, 0); G.lineTo(-330, 250); G.quadraticCurveTo(-320, 330, -240, 330); G.lineTo(240, 330); G.quadraticCurveTo(320, 330, 330, 250); G.lineTo(340, 0); G.closePath(); G.fillStyle = '#2f9cc4'; G.fill(); line(LINE + 3); oval(0, 0, 350, 72); G.fillStyle = '#dff1ff'; G.fill(); line(LINE + 1); oval(0, 4, 312, 54); G.fillStyle = '#f0b24a'; G.fill(); line(LINE - 3); for (const [a, b, r, c] of [[-170, 0, 24, '#ff7a2e'], [110, 12, 28, '#fff3c9'], [10, -14, 18, '#5cc85a'], [210, -4, 18, '#ff7a2e']]) { oval(a, b, r, r * 0.55); G.fillStyle = c; G.fill(); line(6); } G.restore(); };
/** A pot of water, and room for one. */
const tubBack = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); oval(0, 0, 400, 86); G.fillStyle = '#c9d4ea'; G.fill(); line(LINE + 2); oval(0, 6, 360, 66); G.fillStyle = '#7fd4f7'; G.fill(); line(LINE - 3); G.restore(); };
const tubFront = (x, y, k) => { G.save(); G.translate(x, y); G.scale(k, k); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 385, 110); G.quadraticCurveTo(s * 510, 110, s * 490, 180); G.quadraticCurveTo(s * 470, 230, s * 380, 210); line(54); line(30, '#8b95b8'); } G.beginPath(); G.moveTo(-400, 0); G.lineTo(-385, 330); G.quadraticCurveTo(-370, 420, -280, 420); G.lineTo(280, 420); G.quadraticCurveTo(370, 420, 385, 330); G.lineTo(400, 0); G.ellipse(0, 0, 400, 86, 0, 0, Math.PI); G.closePath(); G.fillStyle = '#aab4d6'; G.fill(); line(LINE + 3); poly([[-330, 110], [-270, 116], [-250, 350], [-300, 340]], '#dfe6f8'); G.restore(); };
/** The Pan lying down, as a pan does at work: `inside` stands in her. */
function lowPan(t, x, y, k, keys, inside, opt) {
  G.save(); G.translate(x, y); G.scale(k, k);
  oval(0, -232, 474, 76); G.fillStyle = '#4d5678'; G.fill(); line(LINE + 3); oval(0, -224, 426, 56); G.fillStyle = '#2a3048'; G.fill(); line(LINE - 3);
  inside?.();
  KIND.pan = LOW; place(0, 0, 1, () => actor('pan', t, [[keys[0][0], { x: 540, y: 1190, low: 1, lh: [-1.12, 0.35], rh: [1.05, 0.12], ...keys[0][1] }], ...keys.slice(1)], opt)); KIND.pan = TALL;
  G.restore();
}
/** A page or card with a heading and rows of handwriting. */
const sheet = (x, y, k, title, rows, a = -0.04, c = '#e8325a') => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); const h = rows.length * 118 + 170; box(-330, -h / 2 + 14, 680, h, 16, INK, 0); box(-340, -h / 2, 680, h, 16, '#fffaf0', LINE); G.save(); G.beginPath(); G.roundRect(-340, -h / 2, 680, h, 16); G.clip(); G.fillStyle = c; G.fillRect(-340, -h / 2, 680, 118); G.restore(); G.beginPath(); G.roundRect(-340, -h / 2, 680, h, 16); line(LINE); say(title, 0, -h / 2 + 90, 80, '#fff'); rows.forEach(([w, col, z], i) => say(w, 0, -h / 2 + 220 + i * 118, z || 104, col || INK, 'Caveat')); G.restore(); };
const spot = (x, w = 260) => poly([[x - w * 0.55, -500], [x + w * 0.55, -500], [x + w * 1.7, 1260], [x - w * 1.7, 1260]], '#5a63ad');
const tick = (x, y, k, ok = 1) => { G.save(); G.translate(x, y); G.scale(k, k); oval(0, 0, 92, 92); G.fillStyle = ok ? '#2fc46a' : '#e8325a'; G.fill(); line(LINE + 1); G.beginPath(); if (ok) { G.moveTo(-42, 2); G.lineTo(-10, 36); G.lineTo(46, -34); } else { G.moveTo(-36, -36); G.lineTo(36, 36); G.moveTo(36, -36); G.lineTo(-36, 36); } line(26, '#fff'); G.restore(); };
const table = (y = 1240, c = '#c98a4b') => { box(-300, y, 1700, 70, 12, c, LINE + 2); poly([[-300, y + 70], [1400, y + 70], [1400, 2500], [-300, 2500]], '#4a1f72'); };
const candle = (x, y, k, t) => { G.save(); G.translate(x, y); G.scale(k, k); G.save(); G.globalAlpha = 0.22 + 0.05 * Math.sin(t * 9); oval(0, -250, 210, 210); G.fillStyle = '#ffd84d'; G.fill(); G.restore(); box(-26, -170, 52, 170, 8, '#fff3d6', LINE - 1); G.beginPath(); G.moveTo(0, -176); G.quadraticCurveTo(-40, -230, 6 * Math.sin(t * 11), -300); G.quadraticCurveTo(40, -230, 0, -176); G.closePath(); G.fillStyle = '#ffb02e'; G.fill(); line(LINE - 3); oval(0, 4, 90, 24); G.fillStyle = '#e7b25a'; G.fill(); line(LINE - 1); G.restore(); };
const hearts = (t, x, y, n = 7, c = '#ff5d8f') => { for (let i = 0; i < n; i++) { const u = (t * 0.4 + rnd(i)) % 1, X = x + (rnd(i + 5) - 0.5) * 420 + 30 * Math.sin(t * 2 + i), Y = y - 520 * u, k = (0.4 + 0.5 * rnd(i + 9)) * Math.min(1, 4 * u) * (1 - u * 0.4); G.save(); G.translate(X, Y); G.scale(k, k); G.beginPath(); G.moveTo(0, 50); G.bezierCurveTo(-90, -10, -50, -80, 0, -34); G.bezierCurveTo(50, -80, 90, -10, 0, 50); G.closePath(); G.fillStyle = c; G.fill(); line(LINE); G.restore(); } };
