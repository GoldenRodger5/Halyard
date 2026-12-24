/**
 * Sink or Float, in the bold cartoon. An old egg has a bath, and a mob with forks takes it badly.
 * Needs props.js, and xmas.js for the lights. Words and silences are in scene3d/toon_float.lines.json, facts in facts/pip-q1-sink-or-float.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, mouthOf, rnd, snap, spring, L, over, part, egg, box, say, place, pin, rays, drops, note, confetti, PIP, HIP, FRONT, crease, roll, LIT */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = () => true; LIT.push('onion', 'bath', 'spy');
Object.assign(KIND, { gus: egg({ w: 236, h: 590, eye: 0.60, mouth: 0.335, feet: 0 }) });
Object.assign(SKIN, { gus: ['#e9d3ae', '#c9a878', '#fff0d2'] });
Object.assign(WALL, { bath: ['#58c7d8', '#43b4c7', '#2a8699'], spy: ['#27306f', '#202860', '#141a45'] });
LOOK.over.milk = crease;

// Gus has been around a while: a white moustache, three hairs, and a few lines
const curl = (s) => { G.beginPath(); G.moveTo(0, -20); G.quadraticCurveTo(s * 70, -46, s * 128, 14); G.quadraticCurveTo(s * 148, 30, s * 158, 0); G.quadraticCurveTo(s * 162, 62, s * 92, 56); G.quadraticCurveTo(s * 30, 50, 0, 22); G.closePath(); };
LOOK.inside.gus = (b) => { for (const [u, v] of [[-0.45, 0.80], [0.05, 0.83], [-0.1, 0.77]]) { trace([b.at(u, v), b.at(u + 0.2, v + 0.012), b.at(u + 0.42, v)], false); line(8, '#a98654'); } for (const [u, v] of [[-0.75, 0.25], [-0.5, 0.12], [0.3, 0.17], [0.6, 0.38], [-0.2, 0.06]]) { const [x, y] = b.at(u, v); oval(x, y, 11, 9); G.fillStyle = '#b8925c'; G.fill(); } };
LOOK.over.gus = (b, t) => {
  pin(b, 0.11 * b.p.lx, 0.405, () => { const w = 1 + 0.10 * mouthOf(t, 'gus'); G.scale(w, 1); for (const s of [-1, 1]) { curl(s); G.fillStyle = '#fff'; G.fill(); line(LINE - 2); } });
  for (const [u, a] of [[-0.10, -0.5], [0, 0], [0.10, 0.6]]) pin(b, u, 0.985, () => { G.rotate(a + 0.12 * Math.sin(t * 6 + u * 9)); G.beginPath(); G.moveTo(0, 8); G.quadraticCurveTo(14, -34, -6, -74); line(11); });
};

const fork = (x, y, a, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-13, -40, 26, 420, 13, '#dfe8f5'); G.beginPath(); G.moveTo(-62, -230); for (const u of [-62, -26, 10, 46]) { G.lineTo(u, -230); G.lineTo(u, -120); G.lineTo(u + 18, -120); G.lineTo(u + 18, -230); } G.lineTo(64, -90); G.quadraticCurveTo(56, -20, 0, -10); G.quadraticCurveTo(-56, -20, -62, -90); G.closePath(); G.fillStyle = '#dfe8f5'; G.fill(); line(LINE); G.restore(); };
const duck = (x, y, t, k = 1) => { G.save(); G.translate(x, y); G.rotate(0.10 * Math.sin(t * 4)); G.scale(k, k); G.beginPath(); G.moveTo(-86, -10); G.quadraticCurveTo(-116, -64, -72, -48); G.quadraticCurveTo(-20, -40, 0, -56); G.quadraticCurveTo(70, -40, 78, 12); G.quadraticCurveTo(50, 62, -20, 58); G.quadraticCurveTo(-76, 52, -86, -10); G.fillStyle = '#ffd84d'; G.fill(); line(LINE); oval(34, -92, 56, 54); G.fillStyle = '#ffd84d'; G.fill(); line(LINE); G.beginPath(); G.moveTo(80, -100); G.lineTo(130, -84); G.lineTo(82, -66); G.closePath(); G.fillStyle = '#ff8a3d'; G.fill(); line(LINE - 2); oval(46, -104, 11, 13); G.fillStyle = INK; G.fill(); G.restore(); };
/** A glass of water with somebody in it: `inside` is drawn between the back of the glass and the water. */
function glass(t, inside, { level = 860, slosh = 0 } = {}) {
  const top = (x) => level + (10 + slosh) * Math.sin(x * 0.012 + t * 5) + slosh * Math.sin(x * 0.02 - t * 9), shape = () => { G.beginPath(); G.moveTo(90, 600); G.lineTo(990, 600); G.lineTo(925, 1420); G.quadraticCurveTo(920, 1455, 880, 1455); G.lineTo(200, 1455); G.quadraticCurveTo(160, 1455, 155, 1420); G.closePath(); };
  G.save(); G.globalAlpha = 0.35; shape(); G.fillStyle = '#fff'; G.fill(); G.restore();
  inside();
  G.save(); shape(); G.clip(); const wet = () => { G.beginPath(); G.moveTo(60, 1500); for (let x = 60; x <= 1020; x += 30) G.lineTo(x, top(x)); G.lineTo(1020, 1500); G.closePath(); };
  G.globalAlpha = 0.46; wet(); G.fillStyle = '#3aa8f0'; G.fill(); G.globalAlpha = 1; G.beginPath(); for (let x = 60; x <= 1020; x += 30) G[x > 60 ? 'lineTo' : 'moveTo'](x, top(x)); line(13, '#d6f6ff');
  for (let i = 0; i < 7; i++) { const u = (t * 0.4 + rnd(i)) % 1; oval(220 + 640 * rnd(i + 5) + 12 * Math.sin(t * 4 + i), 1430 - (1430 - level) * u, 11, 11); line(6, '#d6f6ff'); }
  G.restore(); shape(); line(LINE + 5); oval(540, 600, 450, 34); line(LINE + 2); G.beginPath(); G.moveTo(172, 700); G.lineTo(222, 1290); line(24, '#fff');
}
/** Gus in his bath. He bobs whatever he is feeling. */
const bathing = (t, keys, opt = {}) => glass(t, () => { const y = 1190 + 16 * Math.sin(t * 3.4) + (opt.dy || 0); duck(250, (opt.level ?? 860) - 22 + 10 * Math.sin(t * 4 + 1), t, 0.9); actor('gus', t, keys, { y, rot: (opt.rot || 0) + 0.05 * Math.sin(t * 2.6), ...opt.p }); }, opt);
const BATH = { x: 560, y: 1190, floor: 5000, lid: 0.45, smile: 0.4, lh: [-1.6, 0.52], rh: [1.6, 0.52] };
const reek = (x, y, t, k = 1) => { for (let i = 0; i < 3; i++) { G.beginPath(); for (let j = 0; j <= 10; j++) G.lineTo(x + (i - 1) * 74 * k + 20 * k * Math.sin(j * 0.9 - t * 7 + i), y - j * 24 * k); line(28 * k); line(13 * k, '#9ddb3c'); } };
/** The end of the carton: the only part nobody reads. */
function code(t, a, k = 1) { // a: when each digit lands
  box(-470, -330, 940, 700, 40, '#c9a57a', LINE + 4); poly([[-464, -324], [464, -324], [464, -190], [-464, -190]], '#dcbd95'); G.beginPath(); G.moveTo(-464, -190); G.lineTo(464, -190); line(LINE);
  say('LARGE EGGS', 0, -222, 88, '#7a4a22'); say('ONE DOZEN', 0, -120, 54, '#7a4a22');
  for (const [i, d] of ['3', '3', '5'].entries()) if (t > a[i]) { const s = 1 + 1.4 * Math.exp(-22 * (t - a[i])); G.save(); G.translate(-250 + i * 250, 60); box(-108, -130, 216, 262, 26, '#fffaf0', LINE - 2); G.scale(s, s); say(d, 0, 92, 270, INK); G.restore(); }
  say('P1342', -330, 320, 58, '#7a4a22'); void k;
}

const LIST = [
  ['mob', 0, function mob(t, q) {
    const l = L(0), m = part(1);
    camera(0.84 + 0.04 * q, 540, 928, () => {
      LOOK.set('onion', t);
      place(560, 1120, 0.84, () => bathing(t, [[0, { ...BATH, lid: 0.55, lx: -0.5, bh: 0.2 }], [L(1), { lx: 0.6 }]]));
      place(150, 1270, 0.90, () => { actor('bruno', t, [[0, { ...PIP, sq: -0.08, lx: 0.8, ba: -0.5, lh: [-1.15, 0.45], lg: 'fist', rh: [1.1, 0.5] }], [l - 0.04, { sq: 0.13, rot: 0.10, bend: 0.08, mw: 1.35, loud: 1.35, smile: -0.8, rh: [1.55, 0.34], rg: 'point' }], [part(0)(0.55), { rh: [1.65, 0.42], rot: 0.15 }], [L(1), { smile: -0.9, ba: -0.6 }]], { held: (_b, [x, y]) => fork(x, y - 60, -0.12 + 0.10 * Math.sin(t * 12), 0.9) }); });
      if (t > L(1) - 0.10) { const x = mix(1400, 975, snap(t - L(1) + 0.10)); place(x, 1280, 0.88, () => { actor('pearl', t, [[L(1) - 0.3, { ...PIP, lx: -0.8, ba: -0.5, rh: [1.1, 0.6], rg: 'fist' }], [L(1), { sq: 0.12, rot: -0.10, mw: 1.35, loud: 1.35, smile: -0.8, lh: [-1.5, 0.36], lg: 'point' }], [m(0.5), { rot: -0.16 }]], { held: (_b, _l, [x, y]) => fork(x, y - 60, 0.12 + 0.12 * Math.sin(t * 13), 0.9) }); }); }
    }, 6, t);
  }],
  ['bath', () => L(2) - 0.12, function bath(t, q) {
    const l = L(2), m = part(2);
    camera(1.10 + 0.05 * q, 540, 900, () => { LOOK.set('bath', t); bathing(t, [[l - 0.3, { ...BATH }], [l, { lid: 0.55, br: 0.6, ba: 0.2 }], [m(0.7), { lid: 0.98, smile: 0.6 }], [over(2), { lid: 0.40 }]]); });
  }],
  ['stop', () => L(3) - 0.06, function stop(t, q, s) {
    const l = L(3), m = part(3);
    camera(1.10 + 0.05 * q, 540, 860, () => {
      LOOK.set('pip', t); const x = mix(-260, 540, snap(t - s));
      actor('pip', t, [[s - 0.2, { ...PIP, rot: -0.2, lid: 0, bh: 0.5, lh: [-1.4, 0.4], rh: [1.4, 0.4] }], [l, { rot: 0, sq: 0.13, mw: 1.3, loud: 1.3, lh: [-1.75, 0.62], rh: [1.75, 0.62] }], [m(0.25), { rot: 0.06, sq: 0.03, ba: 0.3, lh: [-1.45, 0.42], rh: [1.45, 0.62] }], [m(0.60), { rot: -0.12, bend: -0.10, lx: 0.8, lid: 0.25, br: 0.6, rh: [1.02, 0.36], rg: 'open', smile: 0.4 }]], { x });
    }, 8 * Math.exp(-7 * (t - s)), t);
  }],
  ['excuse', () => L(4) - 0.16, function excuse(t, q) {
    const l = L(4);
    camera(1.14 + 0.10 * q, 555, 880, () => { LOOK.set('bath', t); bathing(t, [[l - 0.4, { ...BATH, lid: 0.40, lx: -0.5 }], [l, { lx: -0.7, lid: 0.30, lidB: 0.22, br: 1.1, ba: -0.2, smile: -0.4 }]]); });
  }],
  ['why', () => L(5) - 0.05, function why(t) {
    const l = L(5), m = part(5);
    camera(1.16, 540, 860, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.2, { ...PIP, sq: -0.1, ba: -0.4 }], [l, { sq: 0.12, mw: 1.35, loud: 1.3, ba: -0.45, bh: 0.4, smile: -0.7, lh: [-1.45, 0.62], rh: [1.18, 0.55], rg: 'fist' }], [m(0.55), { rot: 0.10, sq: 0.04, lh: [-1.5, 0.9] }]], { held: (_b, _l, [x, y]) => fork(x, y - 60, 0.14 + 0.1 * Math.sin(t * 13)) }); }, 5 * (mouthOf(t, 'bruno') > 0.5), t);
  }],
  ['holes', () => L(6) - 0.05, function holes(t, q) { // a magnifying glass goes over him, and there they are
    const m = part(6), k = ease(t, m(0.0), m(0.45)), x = mix(150, 560, k), y = mix(1080, 830, k), z = 1.9;
    camera(1.0 + 0.06 * q, 540, 880, () => {
      LOOK.set('bath', t);
      const him = () => place(540, 1290, 1.25, () => actor('gus', t, [[0, { ...BATH, x: 540, lx: -0.6, lid: 0.2, bh: 0.4, smile: -0.2 }], [m(0.5), { lx: 0.2, ly: -0.5, lid: 0 }]]));
      him();
      G.save(); G.beginPath(); G.arc(x, y, 330, 0, 7); G.clip(); G.fillStyle = '#e9d3ae'; G.fillRect(x - 340, y - 340, 680, 680); oval(x + 220, y + 60, 260, 420, 0.3); G.fillStyle = '#d9bd90'; G.fill();
      for (let i = 0; i < 60; i++) { const px = 40 + 1000 * rnd(i) + 0, py = 480 + 760 * rnd(i + 60), r = 17 + 13 * rnd(i + 9); oval(px, py, r, r * 0.85); G.fillStyle = '#5b3a1c'; G.fill(); line(7, '#a98654'); const u = (t * 0.9 + rnd(i + 3)) % 1; oval(px + 16 * Math.sin(u * 9 + i), py - 150 * u, 15 * (1 - u * 0.4), 15 * (1 - u * 0.4)); G.fillStyle = '#d6f6ff'; G.fill(); line(6); }
      G.restore(); G.save(); G.translate(x, y); G.rotate(0.75); box(330, -38, 420, 76, 38, '#e8403a', LINE + 3); G.restore(); G.beginPath(); G.arc(x, y, 330, 0, 7); line(56); line(30, '#ffd84d'); G.beginPath(); G.arc(x, y, 268, 3.5, 4.4); line(20, '#fff'); void z;
    });
    if (t > m(0.62)) say('17,000 OF THEM', 540, 420, 120 * snap(t - m(0.62)), '#fff', 'Lilita', 44);
  }],
  ['telling', () => L(7) - 0.04, function telling(t) {
    const l = L(7), m = part(7);
    camera(1.10, 555, 900, () => { LOOK.set('love', t); bathing(t, [[l - 0.2, { ...BATH, lid: 0.1, lh: [-0.5, 0.42], rh: [0.5, 0.42] }], [l, { sq: 0.12, bh: 0.9, lid: 0, ba: 0.4, mw: 1.3, loud: 1.25, smile: -0.7, lx: -0.6, lh: [0.10, 0.55], rh: [-0.10, 0.20] }], [m(0.5), { rot: 0.10, lx: 0.6 }]], { slosh: 14, p: { shake: 4 } }); for (const s of [-1, 1]) { G.save(); G.globalAlpha = 0.55; oval(560 + s * 150, 905, 46, 26); G.fillStyle = '#ff5d73'; G.fill(); G.restore(); } }, 5, t);
  }],
  ['air', () => L(8) - 0.05, function air(t, q, s) { // cut open like a diagram: water goes out, air comes in, up he goes
    const m = part(8), age = ease(t, m(0.15), over(9)), up = ease(t, L(9) - 0.05, L(9) + 0.75), y = mix(1165, 860, up), tilt = mix(1.25, 0, ease(t, m(0.5), L(9) + 0.5));
    camera(1.0, 540, 880, () => {
      LOOK.set('cold', t);
      glass(t, () => {}, { level: 830, slosh: 40 * up * (1 - up) });
      G.save(); G.translate(540, y + 14 * up * Math.sin(t * 5)); G.rotate(tilt); G.scale(1.12, 1.12); const e = (k) => { G.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = 1 - 0.13 * Math.cos(a); G.lineTo(215 * k * Math.sin(a) * r, -270 * k * Math.cos(a)); } G.closePath(); };
      e(1); G.fillStyle = '#e9d3ae'; G.fill(); line(LINE + 3); e(0.88); G.fillStyle = '#fffaf0'; G.fill();
      G.save(); e(0.88); G.clip(); const h = mix(36, 215, age); G.fillStyle = '#8fd8ff'; G.fillRect(-300, -300, 600, 60 + h); G.beginPath(); G.moveTo(-300, -240 + h); G.quadraticCurveTo(0, -200 + h, 300, -240 + h); line(LINE - 3); G.restore();
      oval(0, mix(20, 70, age), 98, 92); G.fillStyle = '#ffb01f'; G.fill(); line(LINE - 2); for (const d of [-1, 1]) { oval(d * 32, mix(6, 56, age), 13, 15 * (up > 0.2 ? 1 : 1)); G.fillStyle = INK; G.fill(); } G.beginPath(); G.arc(0, mix(30, 80, age), 26, 0.3, 2.84); line(9);
      e(0.88); line(8, '#c9a878');
      for (let i = 0; i < 8; i++) { const u = (t * 1.1 + i / 8) % 1, a = 0.8 + i * 0.67; if (Math.sin(a) * 1 !== 0 && age < 0.98) { const r = 250 + 150 * u; oval(Math.sin(a) * r * 0.86, -Math.cos(a) * r, 17 * (1 - u), 22 * (1 - u)); G.fillStyle = '#3aa8f0'; G.fill(); line(6); } }
      G.restore();
      if (t > m(0.24) && t < L(9)) { say('WATER OUT', 290, 520, 104 * snap(t - m(0.24)), '#3aa8f0', 'Lilita', 34); } if (t > m(0.66) && t < L(9)) say('AIR IN', 830, 520, 104 * snap(t - m(0.66)), '#fff', 'Lilita', 34);
      if (t > part(9)(0.55)) say('OLD EGG', 540, 540, 150 * snap(t - part(9)(0.55)), '#ffd84d', 'Lilita', 50);
      const day = Math.round(mix(1, 35, age)); G.save(); G.translate(540, 300); G.rotate(-0.03); box(-190, -92, 380, 160, 30, '#fffaf0', LINE); say(`day ${day}`, 0, 28, 116, INK, 'Caveat'); G.restore();
    });
  }],
  ['hotair', () => L(10) - 0.22, function hotAir(t, q) {
    const l = L(10), n = over(10) + 0.05;
    camera(1.00 + 0.05 * q, 500, 890, () => {
      LOOK.set('bath', t); place(400, 1170, 0.86, () => bathing(t, [[l - 0.4, { ...BATH, lid: 0.3, smile: -0.2, lx: 0 }], [l, { lid: 0.55, ba: 0.4, smile: -0.5, ly: -0.3 }], [n, { lx: 0.9, lid: 0.35, ba: -0.2, br: 0.8 }]]));
    });
  }],
  ['rotten', () => L(11) - 0.05, function rotten(t, q) {
    const l = L(11), m = part(11);
    camera(0.96 + 0.05 * q, 590, 870, () => {
      LOOK.set('sack', t);
      place(350, 1200, 0.95, () => actor('bruno', t, [[l - 0.2, { ...PIP, lx: 0.7, ba: -0.4 }], [l, { sq: 0.10, rot: 0.12, bend: 0.12, mw: 1.35, loud: 1.3, ba: -0.45, smile: -0.7, rh: [1.4, 0.55], rg: 'point' }], [m(0.55), { rot: 0.18, sq: 0.14 }]]));
      place(820, 1200, 0.86, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: -0.7, lh: [-0.9, 0.5], rh: [1.1, 0.3] }], [l + 0.05, { rot: 0.12, bend: 0.12, bh: 0.5, lh: [-1.1, 0.7], smile: -0.2 }], [m(0.6), { lid: 0.3 }]]));
    }, 5 * (mouthOf(t, 'bruno') > 0.5), t);
  }],
  ['crack', () => L(12) - 0.05, function crack(t, q) {
    const l = L(12), m = part(12);
    camera(0.92 + 0.05 * q, 560, 880, () => {
      LOOK.set('pip', t);
      place(805, 1090, 0.62, () => bathing(t, [[l - 0.2, { ...BATH, lid: 0.5, smile: 0.5, lx: -0.5 }], [m(0.52), { lid: 0, bh: 0.9, smile: -0.3, lh: [-1.5, 0.8], rh: [1.5, 0.8] }], [m(0.80), { sq: 0.1, ba: 0.6, bh: 1 }]]));
      place(290, 1240, 0.98, () => actor('pip', t, [[l - 0.2, { ...PIP, lid: 0.1 }], [l, { rot: -0.05, lh: [-1.35, 0.6], rh: [1.35, 0.6] }], [m(0.36), { rot: 0.04, br: 0.5, lh: [-0.35, 0.50], rh: [0.35, 0.50], lg: 'fist', rg: 'fist' }], [m(0.52), { sq: 0.10, lh: [-1.05, 0.62], rh: [1.05, 0.62], lg: 'open', rg: 'open' }], [m(0.80), { rot: 0.14, bend: 0.12, lid: 0.95, bh: 0.6, smile: 0.2, lh: [-0.9, 0.3], rh: [0.95, 0.32] }]]));
    });
    note(['in a separate bowl'], t, m(0.52), 400, 300);
  }],
  ['what', () => L(13) - 0.05, function what(t, q, s) {
    const l = L(13), m = part(13);
    camera(1.12 + 0.10 * q, 555, 890, () => { LOOK.set('chop', t); bathing(t, [[l - 0.2, { ...BATH, lid: 0 }], [l, { sq: 0.14, bh: 1, lid: 0, ba: 0.5, mw: 1.4, loud: 1.4, smile: -0.8, lh: [-1.6, 0.95], rh: [1.6, 0.95] }], [m(0.6), { rot: 0.10, lh: [-0.8, 0.75], rh: [0.8, 0.75] }]], { slosh: 26, p: { shake: 6 } }); drops(540, 860, t - s, '#5cc4ff', 26, 1300); }, 9, t);
  }],
  ['howold', () => L(14) - 0.05, function howOld(t, q) {
    const l = L(14), m = part(14);
    camera(1.12 + 0.08 * q, 540, 870, () => {
      LOOK.set('spy', t);
      actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.2, lx: 0.7 }], [l, { rot: -0.08, lid: 0.45, br: 1.2, lx: 0.9, ba: -0.1, smile: 0.3, rh: [1.1, 0.5], rg: 'point' }], [m(0.6), { rot: 0.10, bend: 0.10, br: 1.4 }]], { x: 540 });
    });
  }],
  ['gentleman', () => L(15) - 0.08, function gentleman(t, q) {
    const l = L(15), m = part(15);
    camera(1.12 + 0.08 * q, 555, 890, () => { LOOK.set('love', t); bathing(t, [[l - 0.3, { ...BATH, lid: 0.5, smile: 0.7 }], [l, { lid: 0.85, smile: 1.0, br: 0.5, lh: [-1.6, 0.52], rh: [0.35, 0.60], rg: 'open' }], [m(0.65), { lid: 0.55, lx: -0.9, br: 1.0 }]]); });
  }],
  ['carton', () => L(16) - 0.05, function carton(t, q) {
    const l = L(16), m = part(16), a = [m(0.50), m(0.58), m(0.66)];
    if (t < m(0.40)) {
      camera(1.08 + 0.10 * q, 540, 870, () => {
        LOOK.set('pip', t);
        actor('pip', t, [[l - 0.2, { ...PIP, lid: 0 }], [l, { sq: 0.12, bh: 0.7, lh: [-1.18, 0.13], rh: [1.18, 0.13], lg: 'fist', rg: 'fist', mw: 1.3, loud: 1.3 }]], { held: (b) => {
        const k = snap(t - l); G.save(); G.translate(b.at(0, 0.20)[0], b.at(0, 0.20)[1]); G.rotate(b.p.rot); G.scale(k, k); box(-250, -80, 500, 200, 24, '#c9a57a', LINE + 1); for (let i = 0; i < 6; i++) { oval(-205 + i * 82, -80, 34, 42); G.fillStyle = i % 2 ? '#e9c79c' : '#f6e4cb'; G.fill(); line(8); } box(-262, -66, 524, 60, 14, '#dcbd95', LINE - 1); say('EGGS', 0, 88, 84, '#7a4a22'); G.restore(); } });
      }, 6, t);
    } else {
      camera(mix(0.98, 1.10, ease(t, m(0.40), m(1))), 540, 880, () => { LOOK.set('dark', t); rays(540, 860, t, '#3a1f6a', '#2b1650'); G.save(); G.translate(540, 830); G.rotate(-0.03); code(t, a); const ring = ease(t, m(0.72), m(0.98)); if (ring > 0) { G.beginPath(); G.ellipse(0, 62, 450, 190, -0.03, -2.2, -2.2 + 6.9 * ring); line(26, '#e8403a'); } G.restore(); });
      note(['on many US cartons'], t, m(0.66), 540, 330);
    }
  }],
  ['looked', () => L(17) - 0.05, function looked(t, q, s) {
    const l = L(17), m = part(17);
    camera(1.12 + 0.10 * q, 555, 890, () => { LOOK.set('chop', t); bathing(t, [[l - 0.2, { ...BATH, lid: 0 }], [l, { sq: 0.14, bh: 1, lid: 0, ba: 0.5, mw: 1.4, loud: 1.4, smile: -0.8, lh: [-0.7, 0.55], rh: [0.7, 0.55] }], [m(0.7), { rot: 0.10, lid: 0.3 }]], { slosh: 24, p: { shake: 5 } }); drops(540, 860, t - s, '#5cc4ff', 22, 1300); }, 8, t);
  }],
  ['checksEverybody', () => L(18) - 0.05, function checksEverybody(t, q) { // he is going to run this kitchen
    const l = L(18), m = part(18);
    camera(1.14 + 0.05 * q, 540, 860, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, rg: 'fist', rh: [1.25, 0.42] }], [l, { sq: 0.12, mw: 1.3, loud: 1.25, bh: 0.5, smile: 0.8, lh: [-0.42, 0.07], rh: [1.4, 0.60] }], [m(0.45), { rot: 0.07, lid: 0.25, lx: 0.7 }]], { held: (_b, _l, [x, y]) => ladle(x, y, 0.16 + 0.10 * Math.sin(t * 9), 0.95) }); });
  }],
  ['calendar', () => L(19) - 0.05, function calendar(t, q) {
    const l = L(19), m = part(19), run = ease(t, m(0.58), m(0.84)), n = t < m(0.58) ? 1 : Math.round(mix(1, 335, run)), days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], names = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']; let d = n, k = 0; while (d > days[k]) { d -= days[k]; k++; }
    const flip = run > 0 && run < 1 ? Math.abs(Math.sin(t * 40)) : 0, done = t > m(0.84);
    camera(0.94 + 0.06 * q, 505, 880, () => {
      LOOK.set('sack', t);
      place(200, 1290, 0.66, () => actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.8, ly: 0.5, lh: [-1.1, 0.2] }], [l, { sq: 0.12, rh: [1.35, 0.95], rg: 'point', mw: 1.25, loud: 1.2, bh: 0.6 }], [m(0.58), { rot: 0.08, lid: 0.1 }], [m(0.84), { sq: 0.13, rh: [1.5, 1.05], smile: 0.8 }]]));
      G.save(); G.translate(640, 740); G.rotate(0.03); box(-300, -330, 640, 640, 40, INK, 0); box(-320, -350, 640, 640, 40, '#fffaf0', LINE + 3); G.save(); G.beginPath(); G.roundRect(-320, -350, 640, 640, 40); G.clip(); G.fillStyle = done ? '#1fa873' : '#e8403a'; G.fillRect(-330, -360, 660, 190); G.restore(); G.beginPath(); G.moveTo(-320, -170); G.lineTo(320, -170); line(LINE); say(names[k], 0, -205, 150, '#fff');
      G.save(); G.translate(0, 60); G.scale(1, 1 - 0.7 * flip); const s = done ? 1 + 0.7 * Math.exp(-18 * (t - m(0.84))) : 1; G.scale(s, s); say(String(d), 0, 160, 400, INK); G.restore(); for (const s2 of [-1, 1]) { box(s2 * 170 - 18, -400, 36, 100, 18, '#dfe8f5', LINE - 2); } G.restore();
    });
    G.save(); G.translate(560, 300); G.rotate(-0.03); box(-235, -118, 470, 190, 28, '#c9a57a', LINE + 1); say(String(n).padStart(3, '0'), 0, 42, 190, INK); G.restore();
  }],
  ['nine', () => L(20) - 0.08, function nine(t, q) {
    const l = L(20), m = part(20);
    camera(0.92 + 0.08 * q, 600, 880, () => {
      LOOK.set('spy', t);
      place(800, 1160, 0.62, () => bathing(t, [[l - 0.3, { ...BATH, lid: 0.3, lx: -0.6 }], [m(0.3), { lid: 0.8, smile: 0.3, lx: 0.9, lh: [-1.6, 0.52], rh: [1.6, 0.52] }]]));
      place(330, 1240, 0.98, () => actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.2 }], [l, { lx: 0.95, lid: 0.55, ba: -0.45, smile: -0.4, rh: [1.05, 0.55], rg: 'point', rot: 0.05 }], [m(0.5), { rot: 0.12, lid: 0.4 }]]));
    });
  }],
  ['weeks', () => L(21) - 0.04, function weeks(t, q) { // the whole month on the fridge door
    const m = part(21);
    camera(1.0 + 0.05 * q, 540, 880, () => {
      LOOK.set('cold', t); box(90, 130, 900, 1330, 70, '#f6f9ff', LINE + 5); box(880, 560, 40, 420, 20, '#c5d3ee', LINE - 1); G.save(); G.translate(490, 650); G.rotate(-0.015); box(-340, -480, 690, 960, 24, INK, 0); box(-355, -495, 690, 960, 24, '#fffaf0', LINE); box(-355, -495, 690, 130, 24, '#e8403a', LINE); say('DECEMBER', -10, -400, 96, '#fff');
      for (let w = 0; w < 5; w++) { const at = m(0.05 + w * 0.10), y = -300 + w * 145; for (let i = 0; i < 7; i++) { const n = w * 7 + i + 1, x = -300 + i * 92; box(x - 37, y - 45, 74, 90, 12, t > at + i * 0.018 ? (w < 4 ? '#8fe04a' : '#ffd84d') : '#eee6d6', 7); say(String(n > 31 ? n - 31 : n), x, y + 19, 50, n > 31 ? '#8a7a5a' : INK); } }
      if (t > m(0.80)) { const k = snap(t - m(0.80)); G.beginPath(); G.ellipse(252, 135, 62, 66, 0, 0, 7); line(16, '#e8403a'); G.save(); G.translate(232, 135); G.scale(k, k); say('TODAY', 0, 136, 78, '#fff', 'Lilita', 34); G.restore(); }
      if (t > m(0.03)) { G.beginPath(); G.ellipse(-300, -300, 58, 62, 0, 0, 7); line(14, '#e8403a'); }
      G.restore();
      if (t > m(0.62)) { const k = snap(t - m(0.62)); G.save(); G.translate(620, 1255); G.rotate(-0.05); G.scale(k, k); box(-290, -80, 580, 150, 26, '#3f8cff', LINE); say('IN THE FRIDGE', 0, 28, 84, '#fff'); G.restore(); }
    });
  }],
  ['fine', () => L(22) - 0.06, function fine(t, q) {
    const l = L(22);
    camera(1.06 + 0.05 * q, 540, 900, () => { LOOK.set('love', t); rays(540, 800, t, '#ffd84d', '#ff8fb8'); confetti(t + 3, l, 20); bathing(t, [[l - 0.2, { ...BATH, lid: 0.2 }], [l, { sq: 0.12, lid: 0, bh: 0.8, smile: 1.2, mw: 1.3, loud: 1.2, lh: [-1.6, 1.05], rh: [1.6, 1.05] }]], { slosh: 14, rot: 0.14 * Math.sin(t * 9) }); });
  }],
  ['great', () => L(23) - 0.05, function great(t, q) {
    const l = L(23), m = part(23);
    camera(1.14 + 0.06 * q, 540, 860, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, smile: 0.8 }], [l, { sq: 0.10, smile: 1.1, bh: 0.6, rh: [1.4, 0.72], rg: 'open', lh: [-1.4, 0.72] }], [m(0.45), { sq: 0, smile: 0.2, lx: 0.95, lid: 0.35, rot: 0.06, lh: [-1.0, 0.2], rh: [1.02, 0.36] }]]); });
  }],
  ['week', () => L(24) - 0.10, function aWeek(t, q, s) {
    const l = L(24), e = over(24);
    camera(1.12 + 0.12 * q, 555, 890, () => { LOOK.set('chop', t); bathing(t, [[s - 0.2, { ...BATH, lid: 0.1, smile: 1.1, lh: [-1.6, 1.05], rh: [1.6, 1.05] }], [l, { sq: 0.15, lid: 0, bh: 1, ba: 0.55, mw: 1.4, loud: 1.4, smile: -0.9, lh: [-0.85, 0.85], rh: [0.85, 0.85] }], [e + 0.12, { sq: -0.06, bh: 0.3, smile: -0.6, lh: [-1.6, 0.52], rh: [1.6, 0.52] }]], { slosh: 22 * (t < e + 0.1), p: { shake: t < e ? 6 : 0 } }); }, 9 * (t < e), t);
  }],
  ['smell', () => L(25) - 0.42, function smell(t, q, s) {
    const l = L(25), m = part(25);
    camera(1.06 + 0.05 * q, 540, 870, () => {
      LOOK.set('night', t);
      actor('milk', t, [[s - 0.2, { x: mix(1500, 600, snap(t - s)), ...FRONT, lid: 0.45, lx: -0.6, smile: 0.2, lh: [-1.75, 0.30], lg: 'fist', rh: [1.18, 0.12], rg: 'hip' }], [l, { lid: 0.30, br: 0.7, rot: -0.05 }], [m(0.45), { lh: [-1.75, 0.48], rot: -0.10, bend: -0.06, lid: 0.2 }]], { x: mix(1500, 730, snap(t - s)), held: (_b, [x0, y0]) => { const x = x0 - 82, y = y0 - 20; reek(x - 40, y - 150, t, 0.9); G.save(); G.translate(x - 40, y); G.rotate(-0.06); poly([[-150, -110], [150, -110], [116, 110], [-116, 110]], '#fffaf0'); G.beginPath(); G.moveTo(-150, -110); G.lineTo(150, -110); G.lineTo(116, 110); G.lineTo(-116, 110); G.closePath(); line(LINE + 1); poly([[-150, -110], [-60, -190], [60, -190], [150, -110]], '#e2d6bf'); G.beginPath(); G.moveTo(-150, -110); G.lineTo(-60, -190); G.lineTo(60, -190); G.lineTo(150, -110); G.closePath(); line(LINE); say('nov?', 0, 40, 104, '#e8403a', 'Caveat'); G.restore(); } });
    });
  }],
  ['no', () => L(26) - 0.45, function no(t, q, s) {
    const l = L(26), e = over(26);
    camera(1.18 + 0.12 * ease(t, s, e), 540, 850, () => {
      LOOK.set('pip', t); G.save(); G.globalAlpha = 0.85; reek(mix(-100, 210, ease(t, s, e)), 900, t, 1.0); G.restore();
      actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.1, lx: -0.8, smile: 0, lh: [-0.95, 0.1], rh: [0.95, 0.1] }], [l - 0.05, { lx: 0, lid: 0.48, ba: -0.12, smile: -0.35 }], [e + 0.45, { lx: -0.9, sq: 0 }], [e + 0.80, { lx: 0, lid: 0.55, rh: [0.16, 0.42], rg: 'fist', smile: -0.6 }], [e + 1.5, { lid: 0.98 }], [e + 1.68, { lid: 0.5 }]]);
    });
  }],
];
roll(LIST);
