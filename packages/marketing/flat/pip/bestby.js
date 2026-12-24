/**
 * Best By, in the bold cartoon. New Year's Eve, and Milk's date is tonight.
 * Needs props.js, and xmas.js for the lights. Words and silences are in scene3d/toon_bestby.lines.json, facts in facts/pip-n2-bestby.md.
 */
/* global pearls, ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, rnd, snap, L, over, part, box, say, place, pin, wrap, note, rays, confetti, fridge, PIP, HIP, FRONT, roll, crease */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; LIT.splice(LIT.indexOf('hush'), 1); // the party has its own string

const solo = window.mouthOf; window.mouthOf = (t, who) => Math.max(solo(t, who), ['pip', 'bruno', 'pearl'].includes(who) ? solo(t, 'both') : 0); // the countdown is everybody

/** Rays over a filled ground. */
const burst = (y, t, a, b) => { G.fillStyle = b; G.fillRect(-400, -400, 1900, 2800); rays(540, y, t, a, a); };

// ── Dressed for midnight ──────────────────────────────────────────────────
const cone = (b, c, c2, v = 0.955, k = 1) => pin(b, 0, v, () => { const edge = () => { G.beginPath(); G.moveTo(-78, 12); G.lineTo(4, -176); G.lineTo(80, 8); G.quadraticCurveTo(0, 40, -78, 12); G.closePath(); }; G.rotate(0.12); G.scale(k, k); edge(); G.fillStyle = c; G.fill(); G.save(); G.clip(); for (const y of [-20, -78, -132]) { G.beginPath(); G.moveTo(-90, y + 8); G.lineTo(90, y - 10); line(18, c2); } G.restore(); edge(); line(LINE); oval(4, -182, 26, 26); G.fillStyle = c2; G.fill(); line(LINE - 2); });
const salTie = (b, v, c, k = 1) => pin(b, 0, v, () => { G.scale(k, k); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(0, 0); G.quadraticCurveTo(s * 50, -62, s * 98, -46); G.quadraticCurveTo(s * 84, 0, s * 98, 46); G.quadraticCurveTo(s * 50, 62, 0, 0); G.closePath(); G.fillStyle = c; G.fill(); line(LINE - 1); } oval(0, 0, 24, 28); G.fillStyle = c; G.fill(); line(LINE - 1); });
LOOK.over.milk = (b) => { crease(b); if (b.p.bare) return; pin(b, 0, 0.81, () => { G.rotate(-0.05); box(-138, -44, 276, 88, 14, '#fffaf0', LINE - 3); say('DEC 31', 0, 30, 82, '#e8325a'); }); };
LOOK.over.bruno = (b) => { if (!b.p.bare) cone(b, '#3f8cff', '#ffd84d'); };
LOOK.over.pearl = (b) => { pearls(b); cone(b, '#e8403a', '#fff'); };
LOOK.over.pip = (b) => { if (!b.p.bare) cone(b, '#8a4bc0', '#ffd84d'); };
LOOK.over.sal = (b) => { salTie(b, 0.14, '#e8325a', 0.8); if (b.p.kiss > 0.5) pin(b, 0.02, 0.33, () => { for (const [y, h] of [[-17, 24], [17, 20]]) { oval(0, y, 40, h); G.fillStyle = '#ff5d8f'; G.fill(); line(9); } }); };
Object.assign(WALL, { eve: ['#3a2a8c', '#33247e', '#1d1450'], hush: ['#2a2360', '#2a2360', '#191440'] });
PLAIN.push('hush');

/** A string of party lights; `low` is how far they are turned down. */
const lights = (t, low = 0) => {
  const at = (i) => [-120 + i * 110, 250 + 70 * Math.sin((((i % 4) + 4) % 4) / 4 * Math.PI)];
  G.beginPath(); for (let i = 0; i <= 12; i++) G[i ? 'lineTo' : 'moveTo'](...at(i)); line(9);
  for (let i = 0; i <= 12; i++) { const [x, y] = at(i), c = ['#ffd84d', '#ff5d73', '#5cc4ff'][i % 3], on = low ? 0.35 : (Math.floor(t * 3) + i) % 3 ? 1 : 0; if (on) { G.save(); G.globalAlpha = 0.28 * on; oval(x, y + 32, 52, 56); G.fillStyle = c; G.fill(); G.restore(); } oval(x, y + 32, 20, 27); G.fillStyle = on ? c : '#5a3b6e'; G.fill(); line(7); }
};
const eve = (t, fall = true) => { LOOK.set('eve', t); lights(t); if (fall) confetti(t, 0, 16); };
/** A wall clock, `left` seconds before midnight. */
const clock = (x, y, r, left) => { G.save(); G.translate(x, y); G.scale(r / 190, r / 190); oval(0, 0, 190, 190); G.fillStyle = '#fff'; G.fill(); line(LINE + 6); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; G.beginPath(); G.moveTo(146 * Math.cos(a), 146 * Math.sin(a)); G.lineTo(168 * Math.cos(a), 168 * Math.sin(a)); line(12); } for (const [n, w, a, c] of [[86, 26, -left / 43200 * 6.283, INK], [138, 18, -left / 3600 * 6.283, INK], [150, 9, -left / 60 * 6.283, '#e8325a']]) { G.beginPath(); G.moveTo(0, 0); G.lineTo(n * Math.sin(a), -n * Math.cos(a)); line(w, c); } oval(0, 0, 18, 18); G.fillStyle = INK; G.fill(); G.restore(); };
const ledge = (y, c = '#e8403a') => { box(-200, y, 1500, 1500, 46, c, LINE + 4); box(-200, y, 1500, 54, 27, '#ff9a8f', LINE - 2); };
const mustard = (x, y, k, t) => { G.save(); G.translate(x, y); G.scale(k, k); poly([[-34, -300], [34, -300], [12, -400], [-12, -400]], '#c98f1c'); G.beginPath(); G.moveTo(-34, -300); G.lineTo(34, -300); G.lineTo(12, -400); G.lineTo(-12, -400); G.closePath(); line(LINE - 1); box(-112, -300, 224, 440, 60, '#e0ab22', LINE + 2); box(-112, -60, 224, 130, 0, '#8a5a12', LINE - 3); say('MUSTARD', 0, 22, 50, '#fff1c0'); for (const s of [-1, 1]) { oval(s * 44, -160, 42, 46); G.fillStyle = '#fff'; G.fill(); line(LINE - 2); oval(s * 44 + 8, -148, 14, 16); G.fillStyle = INK; G.fill(); box(s * 44 - 46, -212, 92, 54, 10, '#c98f1c', LINE - 2); } G.beginPath(); G.moveTo(-30, -88); G.quadraticCurveTo(0, -104, 30, -88); line(LINE - 2); oval(74, 120, 60, 22); G.fillStyle = '#a87410'; G.fill(); G.beginPath(); for (let i = 0; i < 4; i++) { G.moveTo(112, -290 + i * 50); G.quadraticCurveTo(190 + 6 * Math.sin(t * 2), -250 + i * 34, 300, -330 + i * 10); } line(5, '#ffffffaa'); G.restore(); };
/** The stamp, big enough to argue about. */
const stamp = (x, y, k, a) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-330, -200, 660, 400, 40, '#fffaf0', LINE + 3); say('BEST BY', 0, -40, 150, INK); say('DEC 31', 0, 130, 160, '#e8325a'); G.restore(); };
const under = (x, y, w, u) => { if (u > 0) { G.beginPath(); G.moveTo(x - w, y); G.quadraticCurveTo(x, y + 22, x - w + 2 * w * u, y - 8); line(22, '#1fa873'); } };

const LIST = [
  ['two', 0, function twoMinutes(t) { // the whole volley in one picture
    const l = L(0), m = part(0), a = L(1), b = L(2), c = L(3);
    camera(mix(0.98, 1.08, ease(t, 0, over(3))), 550, 870, () => {
      eve(t); clock(800, 500, 140, 120 - t);
      place(320, 1250, 0.92, () => actor('milk', t, [[0, { x: 540, ...FRONT, ...HIP, lid: 0.35, lx: 0.5, smile: 0.4 }], [l + 0.25, { lx: 0.9, lid: 0.15, rot: -0.03 }], [a, { rot: 0.05, br: 0.8, lid: 0.30 }], [c, { rot: -0.04, br: 0, lid: 0.05, bh: 0.6 }]]));
      place(805, 1330, 0.74, () => actor('bruno', t, [[0, { ...PIP, lx: -0.9, lid: 0, mw: 1.3, loud: 1.3, bh: 0.9, ba: 0.4, lh: [-1.10, 0.20], lg: 'point', rh: [1.2, 0.75] }], [m(0.55), { rh: [1.20, 0.95], rg: 'point', rot: -0.05 }], [a, { rot: 0, rh: [1.0, 0.2], rg: 'open', lh: [-1.0, 0.2], lg: 'open' }], [b, { sq: 0.12, lh: [-1.2, 0.8], rh: [1.2, 0.8] }], [c, { sq: 0, lh: [-0.9, 0.35], rh: [0.9, 0.35] }]]));
    });
  }],
  ['cheese', () => L(4) - 0.04, function cheese(t) {
    const l = L(4);
    camera(1.34, 540, 840, () => { burst(860, t, '#ffd84d', '#ffb01f'); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.17, mw: 1.45, loud: 1.45, bh: 1, ba: 0.5, smile: -0.8, lh: [-0.85, 0.72], rh: [0.85, 0.72] }]]); }, 12, t);
  }],
  ['wish', () => L(5) - 0.20, function iWish(t) {
    const l = L(5), m = part(5);
    camera(1.16, 540, 840, () => { eve(t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.45, lx: 0.7 }], [l, { lid: 0.99 }], [m(0.45), { lid: 0.45, lx: 0.2, ly: -0.5, smile: 0.7, rot: 0.05 }]]); });
  }],
  ['run', () => L(6) - 0.12, function goodRun(t, q) { // the eulogy, with the deceased behind her
    const l = L(6), m = part(6);
    camera(1.00 + 0.04 * q, 560, 860, () => { LOOK.set('plum', t);
      place(790, 1190, 0.90, () => actor('milk', t, [[l - 0.2, { x: 540, ...FRONT, ...HIP, lid: 0.4, lx: -0.9 }], [over(6), { lid: 0.62, br: 0.6 }]]));
      place(330, 1260, 0.88, () => actor('pearl', t, [[l - 0.2, { ...PIP, lid: 0.5, lh: [-0.9, 0.2], rh: [0.3, 0.13], rg: 'open' }], [l, { lid: 0.99, rot: -0.06 }], [m(0.7), { lid: 0.5, ly: -0.8 }], [L(7) + 0.1, { lx: 0.95, ly: 0, lid: 0.05, bh: 0.6 }]]));
    });
  }],
  ['bestby', () => L(8) - 0.04, function bestBy(t) {
    const l = L(8), m = part(8);
    camera(1.12, 540, 860, () => { LOOK.set('pip', t);
      place(540, 1210, 1.0, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.8, lh: [-1.35, 0.85], rh: [1.35, 0.85] }], [m(0.30), { lh: [-1.2, 0.2], rh: [1.2, 0.95], rg: 'point', rot: 0.05, ly: -0.6 }]]));
    });
  }],
  ['stamp', () => part(8)(0.42), function theStamp(t, q, s) {
    const m = part(8);
    camera(1.0 + 0.05 * q, 540, 880, () => { burst(860, t * 0.4, '#23b57d', '#17965f'); stamp(540, 800, 0.4 + 1.0 * snap(t - s) , -0.05); under(500, 768, 340, clamp((t - m(0.55)) / 0.22)); });
  }],
  ['diff', () => L(9) - 0.04, function difference(t) {
    const l = L(9), m = part(9);
    camera(1.22, 540, 850, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, mw: 1.3, loud: 1.3, bh: 0.8, ba: 0.3, lh: [-1.40, 0.62], rh: [1.40, 0.62] }], [m(0.6), { rot: 0.09, lh: [-1.45, 0.75] }]]); });
  }],
  ['peaked', () => L(10) - 0.06, function peaked(t) { // the one fact, drawn: a hill, and nobody falls off it
    const m = part(10), up = clamp((t - m(0.02)) / Math.max(0.4, m(0.62) - m(0.02))), H = (u) => 1010 - 420 * Math.sin(Math.min(1, u / 0.62) * 1.571) + (u > 0.62 ? 150 * ((u - 0.62) / 0.38) ** 2 : 0), X = (u) => 130 + 820 * u;
    camera(1.0, 540, 860, () => {
      LOOK.set('pip', t); G.save(); G.translate(540, 800); G.rotate(-0.02); G.translate(-540, -800); box(70, 400, 940, 760, 40, '#fffaf0', LINE + 3);
      const go = Math.max(0.02, up * 0.62 + 0.38 * clamp((t - m(0.80)) / 0.7)); G.beginPath(); for (let i = 0; i <= 40; i++) { const u = go * i / 40; G[i ? 'lineTo' : 'moveTo'](X(u), H(u)); } line(24, '#1fa873');
      if (t > m(0.55)) { const k = snap(t - m(0.55)); G.save(); G.translate(X(0.62), H(0.62) + 190); G.scale(k, k); say('tastes best', 0, 0, 92, '#e8325a', 'Caveat'); G.restore(); }
      const u = go, y = H(u); G.restore(); place(X(u), y - 6, 0.36, () => actor('milk', t, [[L(10) - 0.2, { x: 540, ...FRONT, lid: 0.1, smile: 0.8, floor: 40000, lh: [-1.2, 0.5], rh: [1.2, 0.5] }], [m(0.80), { lh: [-1.3, 0.9], rh: [1.3, 0.9], bh: 0.6 }]]));
      if (t > m(0.86)) { const k = snap(t - m(0.86)); G.save(); G.translate(690, 1075); G.rotate(-0.05); G.scale(k, k); say('still fine', 0, 0, 130, '#1fa873', 'Caveat'); G.restore(); }
    });
  }],
  ['excuse', () => L(11) - 0.22, function excuseMe(t) {
    const l = L(11);
    camera(1.34, 540, 800, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.55, lx: 0.9, rot: 0.03 }], [l - 0.02, { lx: 0, lid: 0.42, rot: -0.03, br: 0.4, smile: -0.4 }]]); });
  }],
  ['wrong', () => L(12) - 0.20, function cameOutWrong(t) {
    const l = L(12);
    camera(1.18, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP, wide: 1.1, lid: 0, bh: 0.8, smile: -0.9, lh: [-0.5, 0.05], rh: [0.5, 0.05] }], [l, { lx: -0.8, lid: 0.2 }], [over(12), { lx: 0.8, sq: -0.06 }]]); });
  }],
  ['after', () => over(12) + 0.30, function afterYourDate(t, q) { // the quiet one
    const l = L(13), m = part(13);
    camera(1.06 + 0.08 * q, 540, 850, () => { LOOK.set('hush', t); lights(t, 1); actor('milk', t, [[l - 0.6, { x: 540, ...FRONT, lid: 0.45, ly: 0.6, smile: -0.1, lh: [-1.15, 0.04], rh: [1.15, 0.04], ba: 0.3 }], [l, { ly: 0.2, lx: -0.3 }], [m(0.55), { ly: 0.7, lx: 0, sq: -0.04 }]]); });
  }],
  ['back', () => part(13)(0.62), function theBack(t, q, s) {
    const go = ease(t, s, s + 1.3);
    camera(1.04, 540, 860, () => { fridge(t); G.save(); G.globalAlpha = 0.45 + 0.25 * go; G.fillStyle = '#16204d'; G.fillRect(-300, -300, 1700, 2600); G.restore();
      place(mix(600, 560, go), mix(1300, 1120, go), mix(0.86, 0.40, go), () => actor('milk', t, [[s - 0.2, { x: 540, ...FRONT, lid: 0.45, ly: 0.5, smile: -0.3, ba: 0.4, lh: [-1.15, 0.04], rh: [1.15, 0.04] }]]));
      for (const [x, c, c2, w] of [[150, '#d6293e', 'JAM', 230], [900, '#2fae62', 'PICKLES', 260]]) { box(x - w / 2, 1330 - 440, w, 480, 46, c, LINE + 3); box(x - w / 2 - 10, 1330 - 500, w + 20, 80, 20, '#ffd84d', LINE); box(x - w / 2, 1330 - 300, w, 150, 0, '#fffaf0', LINE - 3); say(c2, x, 1330 - 205, w === 230 ? 80 : 62, INK); }
    });
  }],
  ['there', () => L(14) - 0.20, function backThere(t) {
    const l = L(14);
    camera(1.18, 540, 850, () => { LOOK.set('hush', t); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.15, bh: 0.5, ba: 0.4, smile: -0.3, lh: [-0.35, 0.10], rh: [0.35, 0.10] }], [l, { rot: 0.06 }]]); });
  }],
  ['mustard', () => L(15) - 0.30, function mustardOne(t) {
    const l = L(15);
    camera(1.30, 540, 800, () => { LOOK.set('hush', t); actor('milk', t, [[l - 0.4, { x: 540, ...FRONT, lid: 0.5, ly: 0.2, smile: -0.2, lh: [-1.15, 0.04], rh: [1.15, 0.04] }], [l, { lid: 0.7, lx: 0.9, ba: 0.3 }]]); });
  }],
  ['him', () => over(15) + 0.05, function him(t) { // there he is
    camera(1.10, 540, 880, () => { fridge(t); G.save(); G.globalAlpha = 0.62; G.fillStyle = '#16204d'; G.fillRect(-300, -300, 1700, 2600); G.restore(); mustard(540, 1080, 1.5, t); });
  }],
  ['count', () => L(16) - 0.04, function countdown(t) {
    const m = part(16), SPOKEN = [0, 0.265, 0.49, 0.69, 0.85], i = SPOKEN.filter((k) => t >= m(k) - 0.02).length - 1 < 0 ? 0 : SPOKEN.filter((k) => t >= m(k) - 0.02).length - 1, on = m(SPOKEN[i]), k = snap(t - on);
    camera(0.94 + 0.05 * i, 540, 880, () => { burst(700, t, ['#e8325a', '#7b3fc0', '#1fa873', '#ff8a3d', '#e8325a'][i], ['#d12850', '#6a31ab', '#17965f', '#f57526', '#d12850'][i]);
      G.save(); G.translate(540, 640); G.scale(0.5 + 0.5 * k, 0.5 + 0.5 * k); say(String(5 - i), 0, 0, 460, '#ffd84d', 'Lilita', 56); G.restore();
      place(200, 1350, 0.66, () => actor('bruno', t, [[on - 0.1, { ...PIP, lid: 0, bh: 0.9, ba: 0.5, lh: [-1.0, 0.85], rh: [1.0, 0.85], lx: 0.6 }]]));
      place(880, 1350, 0.66, () => actor('pearl', t, [[on - 0.1, { ...PIP, lid: 0.1, lh: [-1.3, 0.8], rh: [1.2, 0.3], lx: -0.6 }]]));
      place(400, 1410, 0.68, () => actor('pip', t, [[on - 0.1, { ...PIP, lid: 0, bh: 0.7, lh: [-1.15, 0.12], rh: [1.2, 0.3], lx: 0.5 }]]));
      place(660, 1400, 0.70, () => actor('milk', t, [[on - 0.1, { x: 540, ...FRONT, lid: 0.99 - 0.0 * i, smile: -0.5, lh: [-0.4, 0.2], rh: [0.4, 0.2], lg: 'fist', rg: 'fist' }]]));
    });
  }],
  ['silence', () => over(16) + 0.10, function silence(t, q, s) { // one eye, then the other
    const l = L(17), fall = clamp((t - s - 0.1) / 1.05);
    camera(1.16, 540, 830, () => { LOOK.set('hush', t); const b = actor('milk', t, [[s - 0.2, { x: 540, ...FRONT, lid: 0.99, smile: -0.5, lh: [-0.4, 0.2], rh: [0.4, 0.2], lg: 'fist', rg: 'fist' }], [s + 0.95, { lid: 0.5, lx: -0.7 }], [l - 0.05, { lid: 0.2, lx: 0.2, ly: 0.8, lh: [-1.18, 0.12], rh: [1.18, 0.12], lg: 'hip', rg: 'hip' }], [l + 0.35, { ly: 0, smile: 0.3, bh: 0.4 }]]);
      const [hx, hy] = b.at(0.55, 0.735); G.save(); G.translate(mix(hx + 120, hx, fall) + 60 * Math.sin(fall * 9) * (1 - fall), mix(150, hy - 12, fall)); G.rotate(fall < 1 ? t * 3 : 0.2); box(-26, -15, 52, 30, 6, '#ffd84d', 8); G.restore(); });
  }],
  ['over', () => L(18) - 0.10, function isItOver(t) { // from behind the toaster
    const l = L(18), m = part(18);
    camera(1.12, 540, 880, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.3, { x: 540, y: 1560, floor: 4000, lid: 0.3, lx: -0.8, lg: 'fist', rg: 'fist' }], [l, { y: 1290, lid: 0, bh: 0.9, ba: 0.4, mw: 1.3, loud: 1.3, lx: 0.7 }], [m(0.5), { lx: -0.7, y: 1250 }]], { grab: { l: [250, 1236], r: [830, 1236] }, held: () => ledge(1240) }); });
  }],
  ['smell', () => L(19) - 0.04, function smellHer(t) {
    const l = L(19);
    camera(1.24, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.8, lh: [-1.40, 0.7], rh: [1.40, 0.55], rg: 'point' }]]); });
  }],
  ['drink', () => L(20) - 0.16, function drinkFirst(t) {
    const l = L(20);
    camera(1.26, 540, 810, () => { eve(t, false); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.3, lx: -0.7 }], [l, { lid: 0.5, smile: 0.4, rot: 0.05, br: 0.7 }]]); });
  }],
  ['iHaveTo', () => L(21) - 0.05, function iHaveTo(t, q) { // a chef smells the milk
    const l = L(21), m = part(21);
    camera(1.14 + 0.05 * q, 540, 860, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, rg: 'fist', rh: [1.25, 0.42] }], [l, { lid: 0.35, br: 0.7, smile: 0.2, lh: [-0.42, 0.07], rh: [1.4, 0.55] }], [m(0.5), { rot: 0.06, lx: 0.8, lid: 0.15, ba: 0.4 }]], { held: (_b, _l, [x, y]) => ladle(x, y, 0.16 + 0.10 * Math.sin(t * 9), 0.95) }); });
  }],
  ['sniff', () => over(21) + 0.14, function sniff(t, q, s) {
    const l = L(22), up = 0.05 * Math.max(0, Math.sin((t - s) * 13)) * (t < s + 0.9 ? 1 : 0);
    camera(mix(0.96, 1.10, ease(t, s, l)), 570, 840, () => { LOOK.set('love', t);
      place(770, 1200, 1.0, () => actor('milk', t, [[s - 0.2, { x: 540, ...FRONT, ...HIP, lid: 0.35, lx: -0.9 }], [s + 0.9, { ly: -0.7, lx: 0 }], [l + 0.2, { lx: -0.8, ly: 0, smile: 0.9, lid: 0.4 }]]));
      place(330, 1250, 0.92, () => actor('pip', t, [[s - 0.2, { ...PIP, rot: 0.16, lid: 0.99, lx: 0.8, smile: 0, lh: [-1.1, 0.1], rh: [0.9, 0.2] }], [s + 1.0, { lid: 0.5, lx: 0, ly: -0.6, rot: 0.02 }], [l, { lid: 0.12, lx: 0.8, ly: -0.2, smile: 0.9, lh: [-0.4, 0.08], rh: [0.4, 0.08] }]], { sq: up }));
      if (t > l) for (let i = 0; i < 6; i++) { const a = i * 1.05 + t, r = 1 + 0.4 * Math.sin(t * 6 + i); G.save(); G.translate(790 + 270 * Math.cos(a), 800 + 380 * Math.sin(a)); G.scale(r, r); poly([[0, -34], [9, -9], [34, 0], [9, 9], [0, 34], [-9, 9], [-34, 0], [-9, -9]], '#fff'); G.restore(); }
    });
  }],
  ['how', () => L(23) - 0.10, function howKnow(t) {
    const l = L(23);
    camera(1.22, 540, 860, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.2, { ...PIP, ...HIP, lid: 0.25 }], [l, { lx: -0.7, rot: 0.06, br: 0.8, lid: 0.35 }]]); });
  }],
  ['cold', () => L(24) - 0.08, function keepCold(t) {
    const l = L(24), m = part(24);
    camera(0.98, 500, 860, () => { fridge(t); place(700, 1180, 0.86, () => actor('milk', t, [[l - 0.2, { x: 540, ...FRONT, ...HIP, lid: 0.35, smile: 0.7, lx: -0.6 }], [m(0.45), { rh: [1.15, 0.80], rg: 'open', lid: 0.2, bh: 0.5 }], [m(0.72), { lid: 0.5, smile: 0.3 }]]));
      place(260, 1320, 0.80, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.8, rh: [1.3, 0.75], rg: 'point' }], [m(0.45), { lx: 0, rh: [0.15, 0.62], rg: 'point', smile: -0.5 }], [m(0.80), { rh: [1.4, 0.7], rg: 'open', rot: 0.06 }]]));
    });
    note(t < m(0.42) ? ['keep it cold'] : ['smells off? out'], t, t < m(0.42) ? m(0.05) : m(0.42), 540, 300);
  }],
  ['fair', () => L(25) - 0.16, function myRule(t) {
    const l = L(25), m = part(25);
    camera(1.24, 540, 820, () => { LOOK.set('green', t); actor('milk', t, [[l - 0.3, { x: 540, ...FRONT, ...HIP, lid: 0.4, lx: -0.5 }], [l, { ly: 0.5 }], [m(0.45), { ly: 0, lx: 0.3, lid: 0.5, smile: 0.7, rot: 0.05, br: 0.7 }]]); });
  }],
  ['kiss', () => over(25) + 0.35, function theKiss(t, q, s) { // late, and hopeful
    const l = L(26), open = snap(t - s - 0.05);
    camera(1.00 + 0.08 * q, 540, 860, () => { LOOK.set('pink', t); G.fillStyle = '#ffe9a8'; G.fillRect(200, 90, 680, 1130); box(200, 90, 680, 1130, 0, null, LINE + 40); box(200, 90, 680, 1130, 0, null, 0); G.beginPath(); G.rect(200, 90, 680, 1130); line(34, '#fff3d6');
      place(540, 1210, 1.36, () => actor('sal', t, [[s, { x: 540, y: 1190, kiss: 0, lid: 0.3, smile: 0.9, lh: [-1.6, 0.6], rh: [1.6, 0.6], lg: 'open', rg: 'open' }], [l, { bh: 0.6, rot: -0.08 }], [over(26) + 0.05, { rot: 0.10, lid: 0.99, lx: 0, kiss: 1 }]]));
      const w = mix(680, 90, open); G.beginPath(); G.moveTo(200, 90); G.lineTo(200 + w, 90 + 50 * open); G.lineTo(200 + w, 1220 + 60 * open); G.lineTo(200, 1220); G.closePath(); G.fillStyle = '#a5552a'; G.fill(); line(LINE);
    });
  }],
  ['no', () => over(26) + 0.20, function nobodyIsKissing(t, q, s) {
    const l = L(27), e = over(27), lean = ease(t, e + 0.35, e + 1.3);
    camera(mix(1.06, 0.98, ease(t, l, e + 0.6)), 585, 860, () => { LOOK.set('pip', t); confetti(t, s, 10);
      place(430, 1220, 1.0, () => actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.1, bh: 0.6, lx: 0.8 }], [l - 0.05, { lid: 0.48, bh: 0, ba: -0.14, smile: -0.4, lx: 0.4, lh: [-1.30, 0.72], rh: [1.30, 0.72], lg: 'open', rg: 'open', sq: 0.06 }], [e + 0.2, { lx: 0, sq: 0, ...HIP }], [e + 0.7, { lx: 0.95, lid: 0.35 }], [e + 1.5, { rot: -0.10 * 1, lid: 0.6 }]]));
      const b = { x: mix(1330, 905, lean) }; place(b.x, 1240, 1.05, () => actor('sal', t, [[s, { x: 540, y: 1190, rot: -0.16, lid: 0.99, smile: 0.2, kiss: 1, lh: [-1.5, 0.5], rh: [1.4, 0.4] }]], { sq: 0.04 * Math.sin(t * 9) }));
    });
  }],
];
roll(LIST);
