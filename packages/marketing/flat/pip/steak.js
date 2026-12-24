/**
 * The Steak, in the bold cartoon. A red puddle, a detective with a hat, and a victim who talks too much.
 * Needs props.js, and xmas.js for the lights and the ladle. Words and silences are in scene3d/toon_steak.lines.json, facts in facts/pip-st5-steak.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, mouthOf, rnd, snap, L, over, part, box, say, place, pin, wrap, rays, note, confetti, PIP, HIP, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; globalThis.DAY = () => true; // the Christmas lights come down after January 6
const slab = (v) => Math.pow(Math.max(0, 1 - Math.abs(2 * v - 1) ** 2.7), 0.42) * (0.97 + 0.14 * Math.sin(v * 7.2 + 2.9));
Object.assign(KIND, { steak: { w: 285, h: 570, prof: slab, eye: 0.62, er: 74, gap: 80, mouth: 0.36 }, burnt: { w: 272, h: 545, prof: slab, eye: 0.62, er: 70, gap: 78, mouth: 0.36 } });
const DONE = [['#e23a4b', '#b81f35', '#ff8b93'], ['#c9705c', '#a04c3c', '#f0a895'], ['#8e5236', '#6a3821', '#c08a62']];
Object.assign(SKIN, { steak: DONE[0], burnt: ['#35272b', '#1f1519', '#6b555b'] });
Object.assign(WALL, { noir: ['#2f3f8f', '#263478', '#161d4d'], lamp: ['#1b1440', '#1b1440', '#120d2e'], blood: ['#e23b50', '#cc2c42', '#931a30'] });
PLAIN.push('lamp');

// ── Wardrobe ──────────────────────────────────────────────────────────────
const rim = (b, c) => { trace(b.edge); line(82, INK); trace(b.edge); line(60, c); };
const bone = (b, c) => { for (const w of [50, 26]) { trace([b.at(-0.42, 0.955), b.at(0.02, 0.885), b.at(0.46, 0.95)], false); line(w, w > 30 ? INK : c); trace([b.at(0.02, 0.90), b.at(0.03, 0.85), b.at(0.05, 0.815)], false); line(w, w > 30 ? INK : c); } };
Object.assign(LOOK.inside, {
  steak(b) { rim(b, '#ffe9d2'); for (const [u, v, a, l] of [[-0.55, 0.42, 0.5, 60], [0.50, 0.22, -0.6, 70], [-0.30, 0.15, 0.2, 80], [0.62, 0.48, 1.2, 50], [-0.62, 0.72, 1.1, 46], [0.20, 0.80, 0.1, 56]]) { const [x, y] = b.at(u, v); G.beginPath(); G.moveTo(x - l * Math.cos(a) / 2, y - l * Math.sin(a) / 2); G.quadraticCurveTo(x + 10, y - 14, x + l * Math.cos(a) / 2, y + l * Math.sin(a) / 2); line(12, '#ffc9c4'); } bone(b, '#fffaf0'); },
  burnt(b) { rim(b, '#5a4148'); for (const v of [0.12, 0.28, 0.46, 0.78]) { trace([b.at(-1, v), b.at(0, v + 0.06), b.at(1, v + 0.10)], false); line(20, '#120b0e'); } bone(b, '#8a7378'); },
  pip(b) { if (b.p.coat === 0) return; wrap(b, -0.1, 0.27, '#d8ab6e'); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(...b.at(0, 0.10)); G.lineTo(...b.at(s * 0.18, 0.29)); G.lineTo(...b.at(s * 0.62, 0.27)); G.lineTo(...b.at(s * 0.46, 0.17)); G.closePath(); G.fillStyle = '#efc98f'; G.fill(); line(LINE - 3); } trace([b.at(0, 0.10), b.at(0, -0.02)], false); line(LINE - 3); },
});
const fedora = (t) => { G.beginPath(); G.moveTo(-130, -8); G.quadraticCurveTo(-122, -160, -52, -168); G.quadraticCurveTo(0, -140, 48, -170); G.quadraticCurveTo(126, -160, 132, -8); G.closePath(); G.fillStyle = '#8a5a34'; G.fill(); line(LINE); G.beginPath(); G.moveTo(-134, -52); G.quadraticCurveTo(0, -22, 134, -52); G.lineTo(134, -6); G.quadraticCurveTo(0, 26, -134, -6); G.closePath(); G.fillStyle = '#2b1c33'; G.fill(); line(LINE - 3); G.beginPath(); G.moveTo(-222, 4); G.quadraticCurveTo(-120, 58, 0, 46); G.quadraticCurveTo(120, 58, 222, -10); G.quadraticCurveTo(232, 14, 196, 40); G.quadraticCurveTo(0, 104, -200, 48); G.quadraticCurveTo(-236, 26, -222, 4); G.closePath(); G.fillStyle = '#a06c40'; G.fill(); line(LINE); void t; };
LOOK.over.pip = (b, t) => { if (!b.p.bare) pin(b, 0, 0.83, () => { G.rotate(-0.05); fedora(t); }); };
LOOK.over.pearl = (b) => pin(b, 0, 0.09, () => { for (let i = -4; i <= 4; i++) { oval(i * 40, 26 - i * i * 2.4, 22, 22); G.fillStyle = '#fff'; G.fill(); line(7); } }); // of course she does

// ── The scene of the crime ────────────────────────────────────────────────
const puddle = (x, y, k, t) => { G.save(); G.translate(x, y); G.scale(k, k); const s = 1 + 0.012 * Math.sin(t * 3); G.scale(s, 1); G.beginPath(); G.moveTo(-420, 0); G.bezierCurveTo(-440, -80, -180, -70, -120, -92); G.bezierCurveTo(40, -130, 200, -60, 330, -80); G.bezierCurveTo(500, -70, 470, 60, 320, 62); G.bezierCurveTo(200, 110, 60, 70, -90, 104); G.bezierCurveTo(-260, 120, -430, 90, -420, 0); G.closePath(); G.fillStyle = '#ff3d58'; G.fill(); line(LINE); oval(-190, -22, 90, 16, -0.1); G.fillStyle = '#ffa3ad'; G.fill(); oval(150, 20, 46, 10, 0.05); G.fill(); G.restore(); };
const tape = (y, a, t, shift = 0) => { G.save(); G.translate(540, y); G.rotate(a); box(-900, -46, 1800, 92, 0, '#ffd84d', LINE); G.save(); G.beginPath(); G.rect(-900, -46, 1800, 92); G.clip(); for (let i = -3; i < 4; i++) say('DO NOT EAT', i * 480 + shift + 6 * Math.sin(t), 26, 70, INK); G.restore(); G.restore(); };
const tray = (x, y, w = 330) => { box(x - w, y - 34, w * 2, 78, 34, '#fff', LINE + 1); box(x - w + 26, y - 20, w * 2 - 52, 24, 12, '#d5dcee', 0); };
const marker = (x, y, n) => { G.save(); G.translate(x, y); poly([[-58, 44], [0, -78], [58, 44]], '#ffd84d'); G.beginPath(); G.moveTo(-58, 44); G.lineTo(0, -78); G.lineTo(58, 44); G.closePath(); line(LINE - 2); say(String(n), 0, 32, 74, INK); G.restore(); };
const beam = (x, y, a, spread, c = '#fff3b0', al = 0.28) => { G.save(); G.globalAlpha = al; poly([[x, y], [x + 2200 * Math.cos(a - spread), y + 2200 * Math.sin(a - spread)], [x + 2200 * Math.cos(a + spread), y + 2200 * Math.sin(a + spread)]], c); G.restore(); };
/** The interrogation room: one bulb, and it swings. */
function cell(t, heat = 0) {
  LOOK.set('lamp', t); const a = 0.13 * Math.sin(t * 2.6), x = 540 + 420 * Math.sin(a), y = 215;
  G.save(); G.globalAlpha = 1; poly([[x - 90, y], [x + 90, y], [1130 + 200 * a, 1400], [-50 + 200 * a, 1400]], heat ? '#e0562f' : '#4a3aa0'); G.restore(); poly([[-400, 1130], [1500, 1130], [1500, 2400], [-400, 2400]], heat ? '#8a2f3a' : '#5b2a86'); oval(540 + 100 * a, 1215, 560, 110); G.fillStyle = heat ? '#ff8a3d' : '#8a5fd0'; G.fill();
  G.beginPath(); G.moveTo(540, -300); G.lineTo(x, y - 70); line(12); G.save(); G.translate(x, y); G.rotate(-a); G.beginPath(); G.moveTo(-34, -78); G.lineTo(34, -78); G.lineTo(130, 22); G.lineTo(-130, 22); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE); oval(0, 30, 52, 48); G.fillStyle = heat ? '#fff' : '#fff3b0'; G.fill(); line(LINE - 2); G.restore();
}
const sweat = (b, t, spots = [[-0.7, 0.62], [0.72, 0.66], [0.5, 0.52]]) => { for (const [i, [u, v]] of spots.entries()) { const q = (t * 0.8 + i * 0.37) % 1, [x, y] = b.at(u, v), Y = y + 170 * q; G.beginPath(); G.moveTo(x, Y - 28); G.quadraticCurveTo(x + 24, Y + 12, x, Y + 18); G.quadraticCurveTo(x - 24, Y + 12, x, Y - 28); G.fillStyle = '#d6f6ff'; G.fill(); line(8); } };
const lens = (x, y, a, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-20, 100, 40, 190, 20, '#e8403a', LINE - 1); oval(0, 0, 104, 104); G.save(); G.globalAlpha = 0.45; G.fillStyle = '#bfe8ff'; G.fill(); G.restore(); line(40); line(20, '#ffd84d'); G.beginPath(); G.arc(0, 0, 70, 3.5, 4.5); line(13, '#fff'); G.restore(); };
const probe = (x, y, a, k, deg) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-10, 0, 20, 360, 10, '#dfe8f5', LINE - 2); oval(0, -70, 128, 128); G.fillStyle = '#fff'; G.fill(); line(LINE + 2); G.rotate(-a); say(`${deg}\u00b0`, 8, -32, 108, '#e8403a'); G.restore(); };
const STEAK = { x: 540, y: 1185, lid: 0.15, smile: -0.3, lh: [-1.25, 0.3], rh: [1.25, 0.3] };

const LIST = [
  ['move', 0, function nobodyMove(t, q) {
    const l = L(0), m = part(0);
    camera(mix(0.94, 1.08, ease(t, 0, over(0) + 0.4)), 590, 890, () => {
      LOOK.set('noir', t); tray(780, 1210, 250);
      place(885, 1180, 0.68, () => actor('steak', t, [[0, { ...STEAK, lid: 0, bh: 0.8, lx: -0.7, lh: [-1.35, 0.95], rh: [1.35, 0.95], smile: -0.5 }]]));
      puddle(590, 1290, 0.95, t); marker(118, 1290, 1);
      actor('pip', t, [[0, { ...PIP, x: 285, y: 1100, floor: 1215, lid: 0.35, rot: -0.03, lh: [-1.0, 0.18], rh: [1.25, 0.48], rg: 'fist', lx: 0.3 }], [l, { lid: 0.48, ba: -0.35, lx: 0.7, rot: 0.05, bend: 0.05 }], [m(0.55), { rh: [1.45, 0.60] }]], { held: (_b, _l, [x, y]) => { beam(x + 40, y, 0.15 + 0.05 * Math.sin(t * 3), 0.24); G.save(); G.translate(x, y); G.rotate(0.15); box(-40, -26, 140, 52, 14, '#2b1c33', LINE - 2); box(90, -40, 44, 80, 12, '#fff3b0', LINE - 2); G.restore(); } });
    }); tape(mix(-200, 330, snap(t - 0.04)), -0.07, t, 0);
  }],
  ['hat', () => L(1) - 0.12, function theHatAgain(t, q) { // this is the third case this week
    const l = L(1);
    camera(1.18 + 0.05 * q, 540, 860, () => { LOOK.set('plum', t); actor('pearl', t, [[l - 0.3, { ...PIP, lid: 0.35, lx: -0.8, smile: -0.2 }], [l, { lid: 0.48, br: 0.9, rot: 0.04, ...HIP }], [over(1) - 0.05, { lx: 0, lid: 0.55 }]]); });
  }],
  ['notblood', () => over(1) + 0.14, function notBlood(t, q) {
    const l = L(2);
    camera(1.10 + 0.05 * q, 540, 910, () => { LOOK.set('blood', t); tray(540, 1200); actor('steak', t, [[0, { ...STEAK, lid: 0.1, lx: -0.9, smile: 0, lh: [-1.2, 0.95], rh: [1.2, 0.95] }], [over(1) + 0.36, { lx: 0, ly: -0.8 }], [l - 0.04, { lx: 0.1, ly: 0, ba: 0.25, br: 0.6, smile: 0.2, lh: [-1.2, 0.35], rh: [1.42, 0.45] }]]); puddle(540, 1300, 1.0, t); });
  }],
  ['murderer', () => L(3) - 0.05, function murderer(t, q) {
    const l = L(3), m = part(3);
    camera(0.94 + 0.06 * q, 600, 870, () => {
      LOOK.set('chop', t);
      place(890, 1200, 0.78, () => actor('steak', t, [[l - 0.2, { ...STEAK, lx: -0.8 }], [l + 0.06, { rot: 0.16, bend: 0.12, lid: 0, bh: 0.9, lh: [-1.1, 0.12], rh: [1.2, 0.8] }]]));
      place(300, 1220, 0.96, () => { actor('pip', t, [[l - 0.2, { ...PIP, lx: 0.8 }], [l, { rot: 0.16, bend: 0.16, sq: 0.10, mw: 1.35, loud: 1.35, ba: -0.4, smile: -0.5, lx: 0.9, rh: [1.42, 0.52], rg: 'point' }], [m(0.55), { rot: 0.22, sq: 0.13, rh: [1.55, 0.58] }]]); });
    }, 7 * (mouthOf(t, 'pip') > 0.5), t);
  }],
  ['victim', () => L(4) - 0.05, function victim(t) {
    const l = L(4), m = part(4);
    camera(1.18, 540, 900, () => { LOOK.set('blood', t); tray(540, 1200); actor('steak', t, [[l - 0.2, { ...STEAK }], [l, { sq: 0.12, bh: 0.7, ba: 0.45, mw: 1.3, loud: 1.25, smile: -0.7, lh: [-0.30, 0.12], rh: [0.35, 0.10] }], [m(0.5), { rot: -0.09, lid: 0.95, sq: 0.02, lh: [-1.35, 0.9] }]]); puddle(540, 1300, 1, t); }, 5, t);
  }],
  ['witness', () => L(5) - 0.05, function witness(t, q, s) {
    const l = L(5), m = part(5);
    camera(1.14 + 0.04 * q, 540, 860, () => { LOOK.set('noir', t); actor('pearl', t, [[l - 0.2, { ...PIP, lid: 0 }], [l, { sq: 0.12, ba: 0.4, bh: 0.8, mw: 1.3, loud: 1.25, smile: -0.6, lx: 0.7, rh: [1.5, 0.52], rg: 'point', lh: [-1.1, 0.35] }], [m(0.55), { rot: -0.10, lx: 0, rh: [0.55, 0.92], rg: 'open', sq: 0.06 }], [m(0.80), { rot: -0.16, lid: 0.7 }]]); }, 4 * (mouthOf(t, 'pearl') > 0.5), t);
    for (const f of [0.02, m(0.52) - s]) { const u = t - s - f; if (u > 0 && u < 0.10) { G.fillStyle = `rgba(255,255,255,${0.75 - u * 7})`; G.fillRect(0, 0, 1080, 1920); } } // the press is here
  }],
  ['sick', () => L(6) - 0.10, function sick(t, q) {
    const l = L(6), m = part(6), was = SKIN.bruno; SKIN.bruno = t > m(0.35) ? ['#93b04e', '#6d8a35', '#c9dd8c'] : was;
    camera(1.18 + 0.05 * q, 540, 860, () => { LOOK.set('onion', t); actor('bruno', t, [[l - 0.2, { ...PIP, lid: 0.2, smile: -0.3, ly: -0.8 }], [l, { rot: 0.05, ba: 0.4, bh: 0.3 }], [m(0.35), { lid: 0.45, rot: -0.07, sq: -0.05, lh: [-0.5, 0.20], rh: [0.5, 0.16] }], [over(6) - 0.02, { lid: 0.1, bh: 0.9, wide: 1.06, lh: [-0.12, 0.36], rh: [0.14, 0.34], smile: -1 }]]); });
    SKIN.bruno = was;
  }],
  ['acrime', () => L(7) - 0.06, function acrime(t, q) { // this is lunch
    const l = L(7), m = part(7);
    camera(1.12 + 0.05 * q, 540, 860, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, rg: 'fist', rh: [1.3, 0.42] }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.8, ba: 0.3, smile: -0.5, lh: [-1.35, 0.72], rh: [1.4, 0.62] }], [m(0.5), { rot: 0.06, lx: 0.8, lh: [-1.3, 0.45] }]], { held: (_b, _l, [x, y]) => ladle(x, y, 0.16 + 0.08 * Math.sin(t * 7), 0.95) }); });
  }],
  ['water', () => L(8) - 0.05, function water(t, q) {
    const l = L(8), m = part(8);
    camera(1.06 + 0.05 * q, 540, 890, () => {
      LOOK.set('cold', t); tray(540, 1200); puddle(540, 1300, 1, t);
      actor('steak', t, [[l - 0.2, { ...STEAK }], [l, { sq: 0.08, bh: 0.5, mw: 1.2, lh: [-1.35, 0.72], rh: [1.2, 0.3] }], [m(0.48), { lx: 0.8, lid: 0.25, ly: 0.6, rh: [0.75, 0.62], rg: 'point' }], [m(0.72), { lx: 0, ly: 0, bh: 0.9, rh: [1.35, 0.72], rg: 'open', smile: 0.4 }]]);
    });
    if (t > m(0.05)) { G.save(); G.translate(170, 400); const k = snap(t - m(0.05)); G.scale(k, k); G.beginPath(); G.moveTo(0, -140); G.quadraticCurveTo(120, 20, 0, 60); G.quadraticCurveTo(-120, 20, 0, -140); G.fillStyle = '#3aa8f0'; G.fill(); line(LINE); G.restore(); }
    if (t > m(0.45)) { const k = snap(t - m(0.45)); G.save(); G.translate(900, 390); G.scale(k, k); oval(0, 0, 92, 92); G.fillStyle = '#ff3d58'; G.fill(); line(LINE); say('?', 0, 50, 150, '#fff', 'Lilita', 24); G.restore(); }
  }],
  ['which', () => L(9) - 0.20, function which(t, q) {
    const l = L(9);
    camera(1.16 + 0.08 * q, 540, 860, () => { cell(t); actor('pip', t, [[l - 0.4, { ...PIP, lid: 0.45, ba: -0.3, lh: [-1.0, 0.2], rh: [1.0, 0.2] }], [l, { rot: 0.07, bend: 0.08, lidB: -0.25, br: 0.8, lx: 0.4, smile: -0.2 }]]); });
  }],
  ['myoglobin', () => over(9) + 0.10, function myoglobin(t, q, s) {
    const l = L(10), e = over(10);
    camera(1.04 + 0.14 * ease(t, s, e), 540, 900, () => { cell(t); tray(540, 1190); const b = actor('steak', t, [[s - 0.2, { ...STEAK, lid: 0.05, smile: 0, lx: -0.7, sq: -0.05, lh: [-0.7, 0.18], rh: [0.7, 0.18] }], [s + 0.24, { lx: 0.7 }], [l, { lx: 0, lid: 0.2, ba: 0.3, smile: 0.2, sq: 0.02 }], [e + 0.06, { smile: 0.9, bh: 0.5 }]]); sweat(b, t); });
  }],
  ['madeup', () => L(11) - 0.18, function madeUp(t, q) {
    const l = L(11);
    camera(1.18 + 0.04 * q, 540, 860, () => { cell(t); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.48, rot: 0, ba: -0.1, smile: -0.2, lh: [-0.4, 0.26], rh: [0.4, 0.22], lg: 'fist', rg: 'fist' }], [l, { rot: -0.08, bend: -0.05, lid: 0.55, br: 0.7 }]]); });
  }],
  ['lookup', () => L(12) - 0.05, function lookUp(t) {
    const l = L(12);
    camera(1.16, 540, 890, () => { cell(t); tray(540, 1190); const b = actor('steak', t, [[l - 0.2, { ...STEAK, lh: [-1.3, 0.8], rh: [1.3, 0.8], lg: 'fist', rg: 'fist' }], [l, { sq: 0.14, ba: -0.35, bh: 0.2, mw: 1.35, loud: 1.35, smile: -0.7, lh: [-1.15, 0.05], rh: [1.15, 0.05] }]]); sweat(b, t); }, 10 * Math.exp(-7 * Math.max(0, t - l)) * (t > l) + 3, t);
  }],
  ['real', () => over(12) + 0.10, function real(t, q, s) { // the light of a telephone on a changed mind
    const l = L(13), m = part(13);
    camera(1.18 + 0.04 * q, 540, 860, () => {
      cell(t); G.save(); G.globalAlpha = 0.25; oval(560, 860, 420, 460); G.fillStyle = '#8fd8ff'; G.fill(); G.restore();
      actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.45, ly: -0.8, lx: 0.2, smile: -0.2, lh: [-1.0, 0.2], rh: [0.62, 0.10], rg: 'fist' }], [s + 0.30, { lx: -0.2 }], [s + 0.48, { lx: 0.3 }], [l, { lid: 0.05, bh: 0.8, smile: 0.1 }], [m(0.55), { ly: 0, lx: -0.6, lid: 0.3, br: 0.7 }]], { held: (_b, _l, [x, y]) => { G.save(); G.translate(x - 10, y - 70); G.rotate(-0.08); box(-74, -120, 148, 250, 26, '#2b1c33', LINE); box(-54, -98, 108, 190, 12, '#d6f6ff', 0); for (let i = 0; i < 4; i++) box(-42, -78 + i * 40, 84 - 26 * (i % 2), 16, 8, '#ff3d58', 0); G.restore(); } });
    });
  }],
  ['oxygen', () => L(14) - 0.05, function oxygen(t, q) { // the little red ones, each minding a bubble
    const m = part(14), red = t > m(0.68);
    camera(1.0 + 0.07 * q, 540, 880, () => {
      LOOK.set('plum', t); rays(540, 860, t, red ? '#ff3d58' : '#8f50d6', red ? '#cc2c42' : '#5f2a9c');
      for (let i = 0; i < 7; i++) { const row = i < 3 ? 0 : 1, x = row ? 150 + (i - 3) * 260 : 280 + i * 260, y = 700 + row * 330 + 26 * Math.sin(t * 6 + i * 1.3), k = snap(t - m(0.03 * i)); if (k <= 0) continue; G.save(); G.translate(x, y); G.scale(k, k); G.rotate(0.10 * Math.sin(t * 5 + i)); oval(0, 0, 106, 100); G.fillStyle = '#ff3d58'; G.fill(); line(LINE); oval(-46, -46, 24, 14, -0.6); G.fillStyle = '#ffa3ad'; G.fill(); for (const d of [-1, 1]) { oval(d * 34, -8, 25, 28); G.fillStyle = '#fff'; G.fill(); line(7); oval(d * 34 + 4, -12, 10, 12); G.fillStyle = INK; G.fill(); } G.beginPath(); G.arc(0, 28, 28, 0.2, 2.94); line(9); G.beginPath(); G.moveTo(60, -80); G.quadraticCurveTo(76, -120, 62, -150); line(16); oval(62, -190, 56, 54); G.fillStyle = '#bfe8ff'; G.fill(); line(LINE - 3); say('O\u2082', 62, -168, 64, INK); G.restore(); }
    });
    say('MYOGLOBIN', 540, 330, 150 * snap(t - m(0.05)), '#fff', 'Lilita', 52);
  }],
  ['whereblood', () => L(15) - 0.05, function whereBlood(t) {
    const l = L(15), m = part(15);
    camera(1.18, 540, 860, () => { LOOK.set('onion', t); actor('bruno', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, mw: 1.35, loud: 1.3, bh: 0.6, ba: 0.2, smile: -0.6, lh: [-1.5, 0.75], rh: [1.5, 0.75] }], [m(0.6), { rot: 0.10, lx: 0.7 }]]); }, 5, t);
  }],
  ['juice', () => L(16) - 0.05, function juice(t, q) {
    const l = L(16), m = part(16), up = t > m(0.62);
    camera(1.10 + 0.05 * q, 540, 870, () => {
      LOOK.set('noir', t);
      const cup = (_b, _l, [x, y]) => { if (!up) return; const k = snap(t - m(0.62)); G.save(); G.translate(x + 14, y + 20); G.rotate(0.06); G.scale(k, k); poly([[-84, -160], [84, -160], [62, 90], [-62, 90]], '#fff'); poly([[-76, -90], [76, -90], [60, 82], [-60, 82]], '#ff3d58'); G.beginPath(); G.moveTo(-84, -160); G.lineTo(-62, 90); G.lineTo(62, 90); G.lineTo(84, -160); G.closePath(); line(LINE); G.beginPath(); G.moveTo(10, -80); G.lineTo(44, -240); G.lineTo(96, -258); line(30); line(14, '#ffd84d'); G.restore(); };
      actor('pip', t, [[l - 0.2, { ...PIP, lid: 0.3 }], [l, { rot: -0.05, lh: [-1.4, 0.62], rh: [1.0, 0.2] }], [m(0.30), { lx: -0.7, lh: [-1.5, 0.45], lg: 'open' }], [m(0.62), { lx: 0.7, lid: 0.45, rot: 0.06, rh: [1.18, 0.55], rg: 'fist', br: 0.8, lh: [-1.0, 0.2] }]], { held: cup });
    });
    note(['water + protein'], t, m(0.70), 540, 300);
  }],
  ['juiceback', () => L(17) - 0.04, function juiceBack(t, q) {
    const l = L(17), was = SKIN.bruno; SKIN.bruno = ['#93b04e', '#6d8a35', '#c9dd8c'];
    camera(1.26 + 0.10 * q, 540, 850, () => { LOOK.set('sack', t); actor('bruno', t, [[l - 0.2, { ...PIP, lid: 0.3 }], [l, { sq: 0.10, lid: 0, bh: 0.9, ba: 0.5, mw: 1.1, loud: 1.2, smile: -1, lh: [-0.8, 0.62], rh: [0.8, 0.62] }], [over(17) - 0.05, { lid: 0.7, rot: 0.12, sq: -0.08 }]]); }, 5, t); SKIN.bruno = was;
  }],
  ['hot', () => over(17) + 0.12, function hot(t, q, s) {
    const l = L(18), m = part(18);
    camera(0.90 + 0.08 * q, 590, 880, () => {
      cell(t, t > l + 0.05); tray(790, 1200, 220);
      place(790, 1180, 0.80, () => { const b = actor('steak', t, [[s - 0.2, { ...STEAK, lx: -0.8, lid: 0.1 }], [m(0.5), { lx: 0, ly: 0.9, bh: 0.6, sq: -0.06 }]]); sweat(b, t); });
      place(300, 1210, 0.96, () => actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.45, lx: 0.9, ba: -0.2, smile: 0.1, lh: [-1.0, 0.15] }], [l, { rot: 0.08, bend: 0.10, rh: [1.10, 0.98], rg: 'fist', br: 0.8 }], [m(0.55), { rh: [1.25, 1.08], smile: 0.7 }]]));
    });
  }],
  ['brown', () => L(19) - 0.22, function brown(t, q, s) {
    const l = L(19), m = part(19); SKIN.steak = DONE[t < m(0.30) ? 0 : t < m(0.62) ? 1 : 2];
    camera(1.10 + 0.14 * q, 540, 900, () => { cell(t, 1); tray(540, 1190); const b = actor('steak', t, [[s - 0.2, { ...STEAK, lid: 0.1, lx: -0.6, smile: 0, lh: [-0.7, 0.2], rh: [0.7, 0.2] }], [l, { lid: 0.3, ba: 0.4, smile: -0.4 }], [m(0.55), { sq: 0.14, lid: 0, bh: 0.9, mw: 1.35, loud: 1.35, smile: -0.8, lh: [-1.35, 0.95], rh: [1.35, 0.95] }], [over(19), { sq: -0.10, lid: 0.5, lh: [-1.1, 0.1], rh: [1.1, 0.1] }]], { shake: 3 }); sweat(b, t); }, 5 * (t > m(0.55)), t); SKIN.steak = DONE[0];
  }],
  ['done', () => L(20) - 0.08, function done(t, q) {
    const l = L(20);
    camera(1.18 + 0.04 * q, 540, 860, () => { cell(t, 1); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.45, ly: -0.7, lh: [-0.50, 0.16], lg: 'fist', rh: [0.34, 0.18], rg: 'fist' }], [l, { rot: 0.05, ra: 0.3 }], [part(20)(0.6), { ly: 0, lidB: -0.25, br: 0.9 }]], { held: (_b, [x0, y0], [x1, y1]) => { G.save(); G.translate((x0 + x1) / 2, (y0 + y1) / 2 + 10); G.rotate(-0.10); box(-100, -90, 200, 220, 16, '#fffaf0', LINE - 1); for (let i = 0; i < 4; i++) box(-72, -48 + i * 40, 140 - 40 * rnd(i), 12, 6, '#8a7ab8', 0); G.restore(); } }); });
  }],
  ['lies', () => L(21) - 0.05, function lies(t, q) {
    const l = L(21), m = part(21), k = snap(t - m(0.52)); SKIN.steak = DONE[2];
    camera(1.06 + 0.05 * q, 540, 890, () => {
      LOOK.set('chop', t); tray(480, 1200, 300);
      actor('steak', t, [[l - 0.2, { ...STEAK, x: 480 }], [l, { x: 480, sq: 0.13, mw: 1.35, loud: 1.35, ba: -0.3, bh: 0.5, smile: -0.7, lh: [-1.35, 0.85], rh: [1.35, 0.85] }], [m(0.28), { rot: -0.08, lx: 0.4, lh: [-1.3, 0.4], lg: 'point' }], [m(0.52), { rot: 0.06, sq: 0.10, rh: [1.22, 0.60], rg: 'fist' }]], { held: (_b, _l, [x, y]) => { if (k > 0) probe(x + 14, y - 170 * k, 0.12 + 0.05 * Math.sin(t * 9), k, 145); } });
    }, 6 * (mouthOf(t, 'steak') > 0.5), t); SKIN.steak = DONE[0];
    note(['145\u00b0F, then a', '3 minute rest'], t, m(0.62), 380, 300);
  }],
  ['whysay', () => over(21) + 0.12, function whySay(t, q, s) { // the thermometer turns round
    const l = L(22), e = over(22); SKIN.steak = DONE[2];
    camera(1.02 + 0.12 * q, 575, 900, () => { cell(t, 1); tray(540, 1190); const d = ease(t, l, e + 0.3); probe(mix(960, 790, d), mix(300, 500, d), 0.45 + 0.03 * Math.sin(t * 20), 1.0, 145); const b = actor('steak', t, [[s - 0.2, { ...STEAK, smile: 0.6, lid: 0 }], [s + 0.26, { smile: 0, lx: 0.9, ly: 0.7 }], [l, { lx: -0.2, ly: 0, lid: 0.35, ba: 0.4, smile: -0.4, sq: -0.05 }], [e, { lx: 0.9, ly: 0.7, bh: 0.6, sq: -0.09 }]]); sweat(b, t); }); SKIN.steak = DONE[0];
  }],
  ['innocent', () => L(23) - 0.05, function innocent(t, q) {
    const l = L(23), m = part(23), rip = Math.max(0, t - m(0.52));
    camera(1.08 + 0.04 * q, 540, 860, () => { LOOK.set('noir', t); actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.13, mw: 1.3, loud: 1.3, smile: 0.6, bh: 0.6, lh: [-1.45, 0.95], rh: [1.45, 0.95] }], [m(0.52), { rot: -0.06, lh: [-1.6, 0.5], rh: [1.6, 0.5], lg: 'fist', rg: 'fist', sq: 0.08 }]]); });
    for (const d of [-1, 1]) { G.save(); G.beginPath(); G.rect(d < 0 ? -200 : 540, 0, 740, 1920); if (!rip) G.clip(); G.translate(540 + d * 1500 * rip, 1010 + 1400 * rip * rip); G.rotate(d * rip * 2.2); G.translate(-540, -1010); if (!rip || true) { G.save(); G.beginPath(); G.rect(d < 0 ? -400 : 540, 700, 940, 600); G.clip(); tape(1010, -0.05, t); G.restore(); } G.restore(); }
  }],
  ['medium', () => over(23) + 0.18, function medium(t, q, s) { // someone has been standing in the doorway
    const l = L(24), open = ease(t, s, s + 0.45);
    camera(1.0 + 0.10 * q, 540, 880, () => {
      LOOK.set('lamp', t); G.save(); G.globalAlpha = open; poly([[250, 150], [830, 150], [1150, 1500], [-70, 1500]], '#4a3aa0'); poly([[250, 150], [830, 150], [830, 1160], [250, 1160]], '#ffcf6a'); G.restore(); box(240, 140, 600, 1026, 0, null, LINE + 6); const w = mix(300, 60, open); for (const d of [-1, 1]) { const x = d < 0 ? 250 : 830; poly([[x, 150], [x - d * w, 150 + 60 * open], [x - d * w, 1160 + 40 * open], [x, 1160]], '#a5552a'); G.beginPath(); G.moveTo(x - d * w, 150 + 60 * open); G.lineTo(x - d * w, 1160 + 40 * open); line(LINE - 2); }
      if (open > 0.3) place(540, 1180, 0.86, () => { const b = actor('burnt', t, [[s - 0.2, { x: 540, y: 1190, lid: 0.55, ba: 0.45, smile: -0.7, lh: [-1.0, 0.08], rh: [1.0, 0.08], rot: 0.04 }], [l, { lid: 0.40, rot: -0.05, rh: [1.2, 0.35], rg: 'open' }], [over(24), { lid: 0.6, ly: -0.5 }]]); for (let i = 0; i < 5; i++) { const u = (t * 0.45 + i / 5) % 1, [x, y] = b.at(-0.5 + i * 0.25, 0.98); G.save(); G.globalAlpha = 0.8 * (1 - u); oval(x + 40 * Math.sin(u * 5 + i), y - 300 * u, 26 + 60 * u, 24 + 54 * u); G.fillStyle = '#b9adc4'; G.fill(); G.restore(); } });
    });
  }],
  ['murder', () => over(24) + 0.16, function murder(t, q, s) { // hat off
    const l = L(25), e = over(25);
    camera(1.16 + 0.05 * q, 540, 860, () => {
      LOOK.set('noir', t); const off = t > s + 0.26;
      actor('pip', t, [[s - 0.2, { ...PIP, lid: 0, bh: 0.8, smile: 0, bare: off, lh: [-1.0, 0.1], rh: [0.9, 0.95] }], [s + 0.26, { rh: [0.48, 0.08], rg: 'fist', lid: 0.3, ba: 0.45, smile: -0.5 }], [l, { rot: 0.03 }], [e, { lid: 0.98 }]], { bare: off, held: (_b, _l, [x, y]) => { if (!off) return; G.save(); G.translate(x - 70, y + 6); G.rotate(0.12); G.scale(0.9, 0.9); fedora(t); G.restore(); } });
    });
  }],
  ['ketchup', () => L(26) - 0.20, function ketchup(t, q) {
    const l = L(26);
    camera(1.20 + 0.06 * q, 540, 890, () => { LOOK.set('love', t); tray(540, 1200); const b = actor('burnt', t, [[l - 0.3, { x: 540, y: 1185, lid: 0.5, ba: 0.4, smile: -0.4, lh: [-1.0, 0.1], rh: [1.0, 0.1] }], [l, { lid: 0.2, bh: 0.5, smile: 0.5, lx: 0.3, rot: 0.06, lh: [-0.45, 0.24], rh: [0.45, 0.24] }], [over(26), { smile: 0.9 }]]); for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i / 4) % 1, [x, y] = b.at(-0.4 + i * 0.27, 0.98); G.save(); G.globalAlpha = 0.7 * (1 - u); oval(x + 30 * Math.sin(u * 5 + i), y - 220 * u, 22 + 44 * u, 20 + 40 * u); G.fillStyle = '#8a7a94'; G.fill(); G.restore(); } });
  }],
  ['no', () => L(27) - 0.24, function no(t, q, s) {
    const l = L(27), e = over(27);
    camera(1.18 + 0.12 * ease(t, s, e), 540, 850, () => { LOOK.set('noir', t); actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.25, smile: -0.1, lh: [-0.95, 0.1], rh: [0.95, 0.1] }], [l - 0.05, { lid: 0.48, ba: -0.14, smile: -0.4 }], [e + 0.45, { rh: [0.80, 0.80], rg: 'fist', rot: 0.03 }], [e + 0.75, { ly: -0.2, lid: 0.60 }], [e + 1.4, { lid: 0.99 }], [e + 1.55, { lid: 0.55 }]]); });
  }],
];
roll(LIST);
