/** Broken letters in cut paper: Q leaves U on her doorstep, under a paper moon. */
/* global W, H, L, FPS, lerp, ease, track, held, voice, wordAt, blink, settle, turn, sheet, piece, lay, jitter, lights */
const ring = (rx, ry, n = 26, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((i / n) * 2 * Math.PI), cy + ry * Math.sin((i / n) * 2 * Math.PI)]);
const INK = '#221a2e', CREAM = '#f7e8cb', CORAL = '#ee5a3c', TEAL = '#1fa39a', GOLD = '#ffc63f', NIGHT = '#27306b';

// ── What was cut out ─────────────────────────────────────────────────────────
const arc = (r, a, b, n = 9, cx = 0, cy = 0, ry = r) => Array.from({ length: n }, (_, i) => { const k = a + (b - a) * (i / (n - 1)); return [cx + r * Math.cos(k), cy + ry * Math.sin(k)]; });
const P = {
  q: piece([ring(212, 226)], CORAL, { seed: 4 }), qface: piece([ring(146, 158, 22)], CREAM, { seed: 5 }),
  tail: piece([[[-42, -70], [30, -92], [118, 62], [96, 104], [34, 112]]], '#d9472c', { seed: 6 }),
  u: piece([[[-205, -225], [-72, -228], [-70, 20], ...arc(72, Math.PI, 0, 7, 0, 22, 58), [70, -228], [205, -225], [207, 40], ...arc(206, 0, Math.PI, 13, 0, 40, 190)]], TEAL, { seed: 7 }),
  eye: piece([ring(47, 56, 16)], '#fffaf0', { seed: 8, edge: 2 }), eyeU: piece([ring(50, 58, 16)], '#fffaf0', { seed: 9, edge: 2 }),
  pupil: piece([ring(21, 25, 11)], INK, { seed: 10, edge: 1.5 }), dot: piece([ring(6, 6, 7)], '#fff', { seed: 2, edge: 0, rough: 0.5 }),
  lidQ: piece([[...arc(52, Math.PI, 2 * Math.PI, 11, 0, 0, 60), [53, 6], [0, 12], [-53, 6]]], '#f1d9b0', { seed: 11, edge: 2 }), lidU: piece([[...arc(54, Math.PI, 2 * Math.PI, 11, 0, 0, 62), [55, 6], [0, 12], [-55, 6]]], '#17857e', { seed: 12, edge: 2 }),
  brow: piece([[[-44, -9], [0, -14], [44, -7], [42, 9], [0, 5], [-44, 9]]], INK, { seed: 13, edge: 1.5 }),
  arm: piece([[[-15, 0], [15, 0], [13, 150], [-13, 150]]], '#d9472c', { seed: 14 }), armU: piece([[[-15, 0], [15, 0], [13, 150], [-13, 150]]], '#17857e', { seed: 15 }),
  hand: piece([ring(33, 31, 12)], CREAM, { seed: 16 }), pin: piece([ring(10, 10, 9)], '#d8a636', { seed: 17, edge: 2.5, rough: 0.6 }),
  leg: piece([[[-15, 0], [15, 0], [13, 96], [-13, 96]]], INK, { seed: 18 }), shoe: piece([[[-24, -14], [16, -18], [52, 4], [54, 20], [-26, 20]]], '#3b2430', { seed: 19 }), heel: piece([[[-24, -14], [16, -18], [52, 4], [54, 20], [-26, 20]]], '#e8a02e', { seed: 20 }),
  // A box of mouths, swapped by hand
  mouth: [
    piece([[[-40, -5], [0, 3], [40, -5], [38, 6], [0, 13], [-38, 6]]], INK, { seed: 21, edge: 1 }),
    piece([ring(27, 15, 13)], INK, { seed: 22, edge: 1 }),
    piece([ring(37, 28, 15)], INK, { seed: 23, edge: 1, print: (g) => { g.fillStyle = '#e2574c'; g.beginPath(); g.ellipse(0, 24, 26, 16, 0, 0, 7); g.fill(); } }),
    piece([ring(48, 46, 17)], INK, { seed: 24, edge: 1, print: (g) => { g.fillStyle = '#fff6e6'; g.fillRect(-34, -48, 68, 16); g.fillStyle = '#e2574c'; g.beginPath(); g.ellipse(2, 40, 34, 24, 0, 0, 7); g.fill(); } }),
    piece([[[-104, -60], [-40, -74], [40, -74], [104, -60], [112, 0], [84, 66], [0, 86], [-84, 66], [-112, 0]]], INK, { seed: 25, edge: 1, print: (g) => { g.fillStyle = '#fff6e6'; g.fillRect(-90, -78, 180, 30); g.fillStyle = '#e2574c'; g.beginPath(); g.ellipse(0, 72, 74, 42, 0, 0, 7); g.fill(); } }),
  ],
  sad: piece([[[-34, 10], [0, -6], [34, 10], [31, 19], [0, 5], [-31, 19]]], INK, { seed: 26, edge: 1 }),
  smirk: piece([[[-34, 8], [6, 8], [36, -10], [38, 0], [8, 19], [-34, 18]]], INK, { seed: 27, edge: 1 }),
  caseBody: piece([[[-92, -62], [92, -62], [96, 62], [-96, 62]]], '#9a5a30', { seed: 28, print: (g) => { g.fillStyle = '#6f3d1e'; g.fillRect(-62, -70, 17, 140); g.fillRect(45, -70, 17, 140); g.fillStyle = '#f2c14e'; g.save(); g.rotate(-0.2); g.fillRect(-26, -26, 54, 34); g.restore(); } }),
  grip: piece([[[-34, 0], [-34, -30], [34, -30], [34, 0], [20, 0], [20, -16], [-20, -16], [-20, 0]]], '#6f3d1e', { seed: 29 }),
  heart: [piece([[[0, 60], [-62, -6], [-52, -48], [-18, -52], [0, -26], [8, 0], [-10, 20]]], '#d63a52', { seed: 30 }), piece([[[0, 60], [-10, 20], [8, 0], [0, -26], [18, -52], [52, -48], [62, -6]]], '#d63a52', { seed: 31 })],
  key: [...'QWERTY'].map((ch, i) => piece([[[-66, -66], [66, -66], [68, 66], [-68, 66]]], '#fdf3dc', { seed: 40 + i, edge: 4, print: (g) => { g.strokeStyle = 'rgba(80,60,60,.35)'; g.lineWidth = 5; g.strokeRect(-52, -56, 104, 98); g.fillStyle = i ? INK : CORAL; g.font = '92px Lilita'; g.textAlign = 'center'; g.fillText(ch, 0, 27); } })),
  sky: sheet(1700, 1500, NIGHT, { seed: 60 }), haze: piece([[[0, 90], [240, 20], [520, 80], [860, 0], [1220, 70], [1700, 30], [1700, 900], [0, 900]]], '#3d4794', { seed: 61, rough: 5 }),
  moon: piece([ring(150, 150, 24)], '#ffe08a', { seed: 62 }), halo: piece([ring(222, 218, 22)], '#46529f', { seed: 63, rough: 4 }),
  star: piece([[[0, -20], [6, -6], [20, 0], [6, 6], [0, 20], [-6, 6], [-20, 0], [-6, -6]]], '#ffeeb8', { seed: 64, edge: 1.5 }),
  ground: piece([[[0, 24], [400, 8], [900, 26], [1300, 4], [1800, 20], [1800, 900], [0, 900]]], '#e0a45e', { seed: 66, rough: 4 }), kerb: piece([[[0, 10], [700, 0], [1300, 14], [1800, 2], [1800, 800], [0, 800]]], '#b87740', { seed: 67, rough: 4 }),
  ray: Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.283, b = a + 0.225; return piece([[[Math.cos(a) * 120, Math.sin(a) * 120], [Math.cos(a) * 1500, Math.sin(a) * 1500], [Math.cos(b) * 1500, Math.sin(b) * 1500], [Math.cos(b) * 120, Math.sin(b) * 120]]], i % 2 ? '#ffb52e' : '#f04e36', { seed: 70 + i, rough: 6, edge: 5 }); }),
  gold: sheet(1500, 2300, GOLD, { seed: 90 }), plum: sheet(1700, 1900, '#7b2d55', { seed: 91 }), stage: piece([[[0, 14], [600, 0], [1200, 12], [1800, 0], [1800, 800], [0, 800]]], '#a8436c', { seed: 92, rough: 4 }),
};
const house = (w, h, colour, seed, lit) => piece([[[0, 0], [w * 0.5, -h * 0.26], [w, 0], [w, h], [0, h]]], colour, { seed, rough: 3, print: (g) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { g.fillStyle = (i + j + seed) % 3 < lit ? '#ffcf5a' : 'rgba(20,16,50,.45)'; g.fillRect(w * (0.18 + 0.38 * i), 40 + j * 130, w * 0.24, 78); } } });
const FAR = [house(230, 700, '#4c4f9b', 80, 1), house(260, 800, '#5a4b93', 81, 2), house(210, 660, '#46549e', 82, 1), house(270, 760, '#574a90', 83, 1), house(240, 700, '#4b5199', 84, 2)];
const HOME = piece([[[0, 0], [250, -170], [500, 0], [500, 900], [0, 900]]], '#8c3f6b', { seed: 85, rough: 3, print: (g) => { g.fillStyle = '#ffd367'; g.fillRect(170, 60, 160, 150); g.fillStyle = '#5b2347'; g.fillRect(244, 60, 12, 150); g.fillRect(170, 128, 160, 12); g.fillStyle = '#ffb347'; g.fillRect(150, 372, 200, 420); g.fillStyle = '#5b2347'; g.fillRect(170, 392, 160, 400); g.fillStyle = '#ffd367'; g.beginPath(); g.arc(306, 600, 11, 0, 7); g.fill(); } });
const words = new Map();
/** A word printed on a strip and torn off. */
function strip(text, loud) {
  const id = text + loud;
  if (!words.has(id)) {
    const size = loud ? 150 : 92;
    const m = document.createElement('canvas').getContext('2d');
    m.font = `${size}px Lilita`;
    const w = m.measureText(text).width / 2 + size * 0.26, h = size * 0.62;
    words.set(id, piece([[[-w, -h], [0, -h - 4], [w, -h + 3], [w - 5, h], [0, h + 4], [-w + 4, h - 2]]], loud ? CORAL : '#fffaf0', { seed: 200 + words.size, rough: 3, edge: 4, print: (g) => { g.font = `${size}px Lilita`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = loud ? '#fffaf0' : INK; g.fillText(text, 0, size * 0.05); } }));
  }
  return words.get(id);
}

// ── Puppets ──────────────────────────────────────────────────────────────────
function limb(g, p, end, x, y, a, len = 150, lift = 7) {
  lay(g, p, x, y, { r: a, lift, sy: len / 150 });
  const [dx, dy] = turn(0, len, a);
  lay(g, end, x + dx, y + dy, { r: a, lift });
  lay(g, P.pin, x, y + 6, { lift: 2 });
}
function eyes(g, list, big, lid, look, brow, shut, tint) {
  for (const [i, [x, y]] of list.entries()) {
    lay(g, big, x, y, { lift: 4 });
    if (!shut) { lay(g, P.pupil, x + look[0] * 20, y + look[1] * 22, { lift: 2 }); lay(g, P.dot, x + look[0] * 20 - 7, y + look[1] * 22 - 9, { lift: 0 }); }
    if (shut || lid > 0.05) lay(g, tint, x, y - 26 + (shut ? 34 : lid * 34), { lift: 2.5, sy: shut ? 1.15 : 1 });
    lay(g, P.brow, x, y - 74 - brow.up * 26, { r: (i ? -1 : 1) * brow.angry * 0.42 + (brow.one && i ? -0.22 : 0), lift: 4 });
  }
}
function talk(g, open, rest, x, y, s = 1) {
  const i = open < 0.12 ? -1 : open < 0.35 ? 1 : open < 0.62 ? 2 : 3;
  lay(g, i < 0 ? rest : P.mouth[i], x, y, { lift: 2, sx: s, sy: s });
}
function drawQ(g, t, x, y, o) {
  const j = jitter(t, 1), f = { r: 0, lid: 0.25, look: [0.6, 0], brow: { up: 0, angry: 0 }, rest: P.sad, al: 0.25, ar: -0.25, step: 0, shut: false, ...o };
  g.save(); g.translate(x + j.x, y + j.y);
  for (const s of [-1, 1]) { const a = s * f.step * 0.35; lay(g, P.leg, s * 62, 196, { r: a, lift: 6 }); const [dx, dy] = turn(0, 96, a); lay(g, P.shoe, s * 62 + dx, 196 + dy, { lift: 6 }); }
  g.rotate(f.r + j.r);
  lay(g, P.tail, 118, 150, { r: 0.10 * Math.sin(t * 6) * (f.wag || 0), lift: 6 });
  if (f.case) { const [dx, dy] = turn(0, 150, f.al); lay(g, P.grip, -188 + dx, 40 + dy + 32, { r: f.al * 0.4, lift: 5 }); lay(g, P.caseBody, -188 + dx, 40 + dy + 92, { r: f.al * 0.4, lift: 9 }); }
  lay(g, P.q, 0, 0, { lift: 14 }); lay(g, P.qface, 0, -4, { lift: 5 });
  eyes(g, [[-58, -42], [58, -42]], P.eye, f.lid, f.look, f.brow, f.shut, P.lidQ);
  talk(g, voice(t, 'q'), f.rest, 4 + f.look[0] * 8, 72);
  limb(g, P.arm, P.hand, -188, 40, f.al); limb(g, P.arm, P.hand, 188, 40, f.ar);
  g.restore();
}
function drawU(g, t, x, y, o) {
  const j = jitter(t, 2), f = { r: 0, lid: 0.2, look: [-0.6, 0], brow: { up: 0, angry: 0 }, rest: P.mouth[0], al: 0.2, ar: -0.2, shut: false, sx: 1, sy: 1, ...o };
  g.save(); g.translate(x + j.x, y + j.y);
  for (const s of [-1, 1]) { lay(g, P.leg, s * 62, 196, { lift: 6 }); lay(g, P.heel, s * 62, 292, { sx: -1, lift: 6 }); }
  g.rotate(f.r + j.r); g.scale(f.sx, f.sy);
  lay(g, P.u, 0, 0, { lift: 14 });
  eyes(g, [[-137, -138], [137, -138]], P.eyeU, f.lid, f.look, f.brow, f.shut, P.lidU);
  if (f.roar) lay(g, P.mouth[4], 0, 130, { lift: 2, sx: f.roar, sy: f.roar * (0.35 + 0.65 * voice(t, 'u')) }); else talk(g, voice(t, 'u'), f.rest, f.look[0] * 8, 140, 1.12);
  limb(g, P.armU, P.hand, -190, 30, f.al); limb(g, P.armU, P.hand, 190, 30, f.ar);
  g.restore();
}

// ── The street ───────────────────────────────────────────────────────────────
function street(g, t, pan) {
  lay(g, P.sky, -300 - pan * 0.05, -120, { lift: 0 });
  for (const [i, [x, y]] of [[150, 240], [330, 520], [930, 200], [520, 150], [1010, 560], [80, 640]].entries()) lay(g, P.star, x - pan * 0.08, y, { r: i + 0.25 * (Math.floor(t * 3 + i) % 2), sx: 0.8 + 0.25 * (i % 3), sy: 0.8 + 0.25 * (i % 3), lift: 3 });
  lay(g, P.halo, 745 - pan * 0.1, 400, { lift: 6 }); lay(g, P.moon, 745 - pan * 0.1, 400, { lift: 9 });
  lay(g, P.haze, -300 - pan * 0.2, 760, { lift: 12 });
  FAR.forEach((h, i) => lay(g, h, -170 + i * 262 - pan * 0.35, 830 + (i % 2) * 50, { lift: 13 }));
  lay(g, HOME, 640 - pan * 0.75, 660, { lift: 18 });
  lay(g, P.ground, -350 - pan, 1395, { lift: 16 });
}
const kerb = (g, pan) => lay(g, P.kerb, -350 - pan * 1.5, 1640, { lift: 22 });
function camera(g, x, y, zoom, r = 0) { g.translate(W / 2, H / 2); g.rotate(r); g.scale(zoom, zoom); g.translate(-x, -y); }

const [over, met, who, qw, board] = L;
const word = qw.words.at(-1).at; // "qwerty" itself
const CUT = { who: who.at - 0.12, qw: qw.at - 0.10, board: board.at - 0.10, end: board.at + board.dur + 0.10 };
window.END = window.TIMING.end;

window.seek = (time) => {
  const t = held(time, 12), g = window.G;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#1b2150'; g.fillRect(0, 0, W, H);
  g.save();
  if (t < CUT.who) { // On the doorstep, bag already packed
    const push = ease(t, 0, CUT.who), hurt = over.at + over.dur * 0.72;
    camera(g, 520, 985 - 20 * push, 0.985 + 0.10 * push);
    street(g, t, 20 * push);
    drawU(g, t, 805, 1160, { look: [-0.7, 0], r: 0.05 * settle(t, hurt), lid: t > hurt ? 0 : 0.35, shut: blink(t, 0.5, met.at + 0.45), brow: { up: track(t, [hurt, 0], [hurt + 0.12, 1.1, 'back']), angry: -0.7 }, rest: t > hurt ? P.sad : P.smirk, al: track(t, [hurt, -0.1], [hurt + 0.2, -1.2, 'back']), ar: track(t, [hurt, -0.15], [hurt + 0.2, 1.2, 'back']) });
    drawQ(g, t, 295, 1160, { case: true, al: 0.12, look: [track(t, [met.at - 0.2, 0.75], [met.at + 0.1, -0.8]), track(t, [met.at - 0.2, 0], [met.at + 0.1, -0.3])], lid: 0.42, shut: blink(t, met.at + 0.05), brow: { up: 0.4, angry: -0.8 }, r: track(t, [met.at - 0.2, 0.02], [met.at + 0.15, -0.07, 'back']), ar: track(t, [met.at - 0.1, 0.1], [met.at + 0.25, -2.75, 'back'], [met.at + 0.8, -2.6]) });
    kerb(g, 20 * push);
    const crack = met.at + met.dur * 0.55; // a paper heart, snipped down the middle
    const on = track(t, [hurt, 0], [hurt + 0.2, 1, 'back']);
    if (on > 0.02) for (const s of [0, 1]) lay(g, P.heart[s], 560 + (s ? 1 : -1) * 34 * ease(t, crack, crack + 0.16), 800 + 500 * Math.max(0, t - crack - 0.18) ** 2, { r: (s ? 1 : -1) * 0.34 * ease(t, crack, crack + 0.2), sx: on * 1.35, sy: on * 1.35, lift: 14 });
  } else if (t < CUT.qw) { // Who?!
    const k = t - CUT.who;
    camera(g, 560, 1010, 1.55 + 0.10 * back01(k, 0.22), -0.03);
    lay(g, P.plum, -300, -300, { lift: 0 }); lay(g, P.stage, -300, 1360, { lift: 14 });
    drawU(g, t, track(t, [CUT.who, 1120], [CUT.who + 0.25, 560, 'back']), 1060, { look: [-0.9, 0.1], lid: 0, brow: { up: 0.5, angry: 0.9 }, r: track(t, [CUT.who, 0.2], [CUT.who + 0.3, -0.08, 'back']), al: 1.0, ar: -2.4, rest: P.sad, sy: 1 + 0.05 * settle(t, CUT.who + 0.22) });
  } else if (t < CUT.board) { // The other word, dropped in on strings
    const push = ease(t, qw.at, word);
    camera(g, 540, lerp(960, 900, push), lerp(1.28, 1.0, push));
    lay(g, P.plum, -300, -300, { lift: 0 }); lay(g, P.stage, -300, 1400, { lift: 14 });
    g.save(); g.translate(540, 1130); g.scale(1.3, 1.3);
    drawQ(g, t, 0, 0, { look: [track(t, [word - 0.12, -0.8], [word, 0.1, 'cut']), track(t, [word, -0.2], [word + 0.1, -0.9])], lid: track(t, [word, 0.5], [word + 0.15, 0.25]), shut: blink(t, qw.at + 0.35), brow: { up: track(t, [word, 0.2], [word + 0.15, 1.2, 'back']), angry: -0.3 }, rest: P.smirk, al: track(t, [word, 0.3], [word + 0.2, 2.35, 'back']), ar: track(t, [word, -0.3], [word + 0.2, -2.35, 'back']), wag: 1 });
    g.restore();
    P.key.forEach((k, i) => {
      const at = word + i * 0.05, x = 122 + i * 167, y = track(t, [at, -260], [at + 0.25, 620 + 22 * Math.sin(i * 2.1), 'back']);
      g.strokeStyle = '#f2dcae'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, -400); g.lineTo(x, y - 60); g.stroke();
      lay(g, k, x, y, { r: 0.05 * Math.sin(t * 7 + i * 1.3) + 0.12 * settle(t, at + 0.2, 20, 5), lift: 18 });
    });
  } else { // That is a keyboard!
    const late = t > CUT.end, shake = late ? 0 : 1;
    camera(g, 540 + shake * 9 * Math.sin(t * 71), 960 + shake * 9 * Math.cos(t * 83), 1);
    lay(g, P.gold, -200, -180, { lift: 0 });
    g.save(); g.translate(540, 1120); g.rotate(Math.floor(t * 6) * 0.075); P.ray.forEach((r) => lay(g, r, 0, 0, { lift: 14 })); g.restore();
    const grow = track(t, [CUT.board, 0.8], [CUT.board + 0.22, 1.5, 'back'], [CUT.end, 1.62], [CUT.end + 0.2, 1.3, 'back']);
    g.save(); g.translate(540, 1210); g.scale(grow, grow);
    drawU(g, t, 0, -20, { look: [late ? -0.9 : 0, late ? 0.2 : 0.05], lid: late ? 0.45 : 0, brow: { up: late ? 0.2 : -0.35, angry: late ? 0.35 : 1.25, one: late }, roar: late ? 0 : 1, rest: P.sad, al: track(t, [CUT.board, 0.4], [CUT.board + 0.2, 2.25, 'back'], [CUT.end, 2.25], [CUT.end + 0.2, 0.7, 'back']) + shake * 0.12 * Math.sin(t * 40), ar: track(t, [CUT.board, -0.4], [CUT.board + 0.2, -2.25, 'back'], [CUT.end, -2.25], [CUT.end + 0.2, -0.7, 'back']) - shake * 0.12 * Math.sin(t * 37) });
    g.restore();
    // One key has had enough, and drops off its string
    if (late) lay(g, P.key[5], 830, track(t, [CUT.end, -200], [CUT.end + 0.32, 1610, 'in']) - 70 * Math.abs(settle(t, CUT.end + 0.32, 13, 6)), { r: track(t, [CUT.end, -0.7], [CUT.end + 0.32, 0.22]), lift: 20 });
  }
  g.restore();
  lights(g, t);
  const now = wordAt(t, 0.08);
  if (now) { // the line, one strip a word
    const loud = now.line === board && now.n >= now.line.words.length ? now.line.words.length - 1 : -1;
    const shown = now.line.words.slice(0, now.n), wide = shown.map((w, i) => strip(w.text, i === loud)), y = 1660;
    const rows = loud >= 0 ? [wide.slice(0, loud), [wide[loud]]] : [wide];
    rows.forEach((row, n) => {
      const all = row.reduce((s, p) => s + p.w - 6, 0), fit = Math.min(1, 960 / all);
      let x = W / 2 - (all * fit) / 2;
      row.forEach((p, i) => { const w = (p.w - 6) * fit, at = now.line.words[n ? loud : i].at, pop = track(t, [at - 0.05, 0.5], [at + 0.12, 1, 'back']); lay(g, p, x + w / 2, y + n * 165 - (rows.length - 1) * 60, { r: (i % 2 ? 1 : -1) * 0.025, sx: fit * pop, sy: fit * pop, lift: 14 }); x += w; });
    });
  }
};
function back01(k, d) { const x = Math.min(1, k / d) - 1; return 1 + 2.9 * x ** 3 + 1.9 * x * x; }
