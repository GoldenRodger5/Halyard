/**
 * The Onion, whole, in the bold cartoon. Every pose hangs off a spoken line (`L(n)`, plus seconds)
 * or a cut in the script (`S.name`), so new voices move the drawings with them.
 */
/* global PACE:writable, ZOOM:writable, LOOK, T, G, W, H, INK, LINE, KIND, SKIN, line, oval, poly, trace, actor, camera, clamp, ease, mix, mouthOf, rnd, snap, spring */
const L = (n) => T.lines[n].at, over = (n) => L(n) + T.lines[n].m.length / 24, S = T.shots;
const play = (t) => { const i = T.old.findIndex((o) => t < o); return i < 1 ? T.new.at(-1) + t - T.old.at(-1) : mix(T.new[i - 1], T.new[i], (t - T.old[i - 1]) / (T.old[i] - T.old[i - 1])); };
const POP = play(6.45), DOOR = over(17) + 0.28, CHILL = play(30.6);
window.END = T.end;
for (const [i, c] of T.caps.entries()) if (c[2].join(' ') === 'A dull') c[2].push(T.caps[i + 1][2].shift()); // "a dull one" stays together
ZOOM = 0.86; PACE = 0.62; // the owner, December 23: the opening and the scene changes moved too fast
const LEAD = 0.22; // a new picture is on screen this long before anybody in it speaks
const TURN = 0.50; // how far into that line "It's the knife!" is finished

// ── Things in the kitchen ─────────────────────────────────────────────────
/** Draw what is made for the middle of the frame somewhere else, at another size. */
const place = (x, y, k, draw, flip = 1) => { G.save(); G.translate(x, y); G.scale(k * flip, k); G.translate(-540, -1190); draw(); G.restore(); };
const box = (x, y, w, h, r, c, w2 = LINE) => { G.beginPath(); G.roundRect(x, y, w, h, r); if (c) { G.fillStyle = c; G.fill(); } if (w2) line(w2); };
const say = (text, x, y, size, c, font = 'Lilita', edge = 0) => { G.font = `${size}px ${font}`; G.textAlign = 'center'; G.lineJoin = 'round'; if (edge) { G.strokeStyle = INK; G.lineWidth = edge; G.strokeText(text, x, y + 6); G.strokeText(text, x, y); } G.fillStyle = c; G.fillText(text, x, y); };

/** The gas is a little green version of him: same eyelids, same opinion of itself. */
function gas(x, y, r, t, n = 0, mood = 'smug') {
  const wob = (i) => 1 + 0.10 * Math.sin(t * 7 + i * 2 + n), P = [[-0.75, 0.15, 0.55], [0.75, 0.12, 0.55], [-0.35, -0.42, 0.62], [0.38, -0.45, 0.60], [0, 0.18, 0.85]];
  G.save(); G.translate(x, y); G.rotate(0.12 * Math.sin(t * 5 + n));
  for (const [a, b, s] of P) { oval(a * r, b * r, s * r * wob(a * 3) + 9, s * r * wob(a * 3) + 9); G.fillStyle = INK; G.fill(); }
  for (const [a, b, s] of P) { oval(a * r, b * r, s * r * wob(a * 3) - 3, s * r * wob(a * 3) - 3); G.fillStyle = '#a9e34b'; G.fill(); }
  oval(-0.45 * r, -0.62 * r, 0.20 * r, 0.12 * r, -0.4); G.fillStyle = '#dcff9a'; G.fill();
  if (r > 26) for (const s of [-1, 1]) {
    const e = r * 0.24; oval(s * r * 0.30, -0.02 * r, e, e * 1.1); G.fillStyle = '#fff'; G.fill(); line(Math.max(4, r * 0.07));
    oval(s * r * 0.30 + e * 0.15, e * (mood === 'smug' ? 0.32 : 0), e * 0.42, e * 0.45); G.fillStyle = INK; G.fill();
    if (mood === 'smug') { G.save(); oval(s * r * 0.30, -0.02 * r, e, e * 1.1); G.clip(); G.fillStyle = '#6fa82a'; G.fillRect(-r, -r, 2 * r, r * 0.98); G.restore(); G.beginPath(); G.moveTo(s * r * 0.30 - e, -0.02 * r); G.lineTo(s * r * 0.30 + e, -0.02 * r); line(Math.max(4, r * 0.07)); }
  }
  if (r > 26) { G.beginPath(); if (mood === 'smug') { G.moveTo(-r * 0.22, r * 0.40); G.quadraticCurveTo(0, r * 0.56, r * 0.26, r * 0.34); line(Math.max(4, r * 0.08)); } else { oval(0, r * 0.48, r * 0.16, r * 0.20); G.fillStyle = INK; G.fill(); } }
  G.restore();
}
function magnifier(x, y, a, draw) {
  G.save(); G.translate(x, y); G.rotate(a);
  box(-26, 190, 52, 230, 22, '#e8403a', LINE + 2);
  oval(0, 0, 200, 200); G.fillStyle = '#d6f6ff'; G.fill();
  G.save(); oval(0, 0, 196, 196); G.clip(); draw(); G.restore();
  oval(0, 0, 200, 200); line(50); line(24, '#ffd84d');
  G.beginPath(); G.arc(0, 0, 150, 3.5, 4.3); line(16, '#fff'); G.restore();
}
/** Forks come in from every side, all pointing one way. */
function fork(x, y, a, k = 1) {
  G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k);
  G.beginPath(); G.moveTo(-26, 900); G.lineTo(-17, 230); G.quadraticCurveTo(-84, 190, -78, 90); G.lineTo(-74, -110); G.lineTo(-46, -110); G.lineTo(-42, 60); G.lineTo(-14, 60); G.lineTo(-14, -120); G.lineTo(14, -120); G.lineTo(14, 60); G.lineTo(42, 60); G.lineTo(46, -110); G.lineTo(74, -110); G.lineTo(78, 90); G.quadraticCurveTo(84, 190, 17, 230); G.lineTo(26, 900); G.closePath();
  G.fillStyle = '#dfe8f5'; G.fill(); line(LINE); G.restore();
}
function note(lines, t, a, b, x = 540, y = 300) {
  if (t < a || t > b) return;
  const k = snap(t - a); G.save(); G.translate(x, y); G.rotate(-0.045); G.scale(k, k);
  G.font = '88px Caveat'; const w = Math.max(...lines.map((l) => G.measureText(l).width)) + 90, h = 96 * lines.length + 50;
  box(-w / 2 + 12, -h / 2 + 14, w, h, 22, INK, 0); box(-w / 2, -h / 2, w, h, 22, '#fffaf0', LINE - 2);
  lines.forEach((l, i) => say(l, 0, -h / 2 + 96 + 96 * i, 88, INK, 'Caveat')); G.restore();
}
function bowl(x, y, t, k = 1) {
  G.save(); G.translate(x, y); G.scale(k, k);
  for (const s of [-60, 0, 60]) { G.beginPath(); for (let i = 0; i <= 10; i++) G.lineTo(s + 18 * Math.sin(i * 0.9 + t * 6 + s), -40 - i * 10); line(20); line(8, '#fff'); }
  oval(0, -8, 158, 44); G.fillStyle = '#ffb347'; G.fill(); line(LINE);
  for (const [a, b] of [[-70, -14], [10, 4], [70, -18]]) { oval(a, b, 32, 14); G.fillStyle = '#ffe3f0'; G.fill(); line(7, '#d9488b'); }
  G.beginPath(); G.moveTo(-160, -6); G.quadraticCurveTo(-140, 150, -50, 160); G.lineTo(50, 160); G.quadraticCurveTo(140, 150, 160, -6); G.quadraticCurveTo(0, 74, -160, -6); G.closePath(); G.fillStyle = '#3f8cff'; G.fill(); line(LINE + 1);
  G.beginPath(); G.moveTo(-128, 62); G.quadraticCurveTo(0, 122, 128, 62); line(14, '#fff'); G.restore();
}
/** He was only in there for twelve hours. `open` 0 to 1. */
function fridge(x, y, open, t, shake = 0) {
  G.save(); G.translate(x + 0.4 * shake * Math.sin(t * 40), y); G.rotate(0.0016 * shake * Math.sin(t * 30));
  box(-260, -960, 520, 960, 46, '#eaf6ff', LINE + 4);
  if (open > 0.01) {
    box(-222, -920, 444, 880, 26, '#5cc4ff', LINE); for (const h of [-640, -360]) { box(-222, h, 444, 16, 0, '#d6f6ff', 6); }
    for (const [a, b, w, c] of [[-150, -640, 74, '#ffd84d'], [-50, -640, 60, '#ff5d73'], [70, -640, 110, '#fff']]) box(a, b - 130, w, 130, 14, c, 9);
  }
  const w = 520 * (1 - 1.25 * open), skew = 70 * Math.sin(Math.PI * Math.min(1, open)); // the door swings out to the left
  G.beginPath(); G.moveTo(-260, -960); G.lineTo(-260 + w, -960 - skew); G.lineTo(-260 + w, skew * 0.6); G.lineTo(-260, 0); G.closePath(); G.fillStyle = open > 0.8 ? '#cfe6f5' : '#f7fcff'; G.fill(); line(LINE + 4);
  if (open < 0.6) { const h = -260 + w * 0.86; box(h - 18, -640, 36, 260, 18, '#9fb7c9', LINE); poly([[-225, -900], [-225 + w * 0.12, -905], [-225 + w * 0.12, -120], [-225, -120]], '#fff'); }
  G.restore();
}
function mist(y, t, k) {
  if (k <= 0) return; G.save(); G.globalAlpha = clamp(k);
  for (let i = 0; i < 9; i++) { oval(i * 145 - 40 + 40 * Math.sin(t * 1.4 + i), y + 26 * Math.sin(i * 2.2 + t), 150, 80); G.fillStyle = '#eafaff'; G.fill(); } G.restore();
}
/** Icicles on the lids, snow on the hair. */
function frost(b, t) {
  const p = [[-0.44, 0.60], [-0.20, 0.64], [0.10, 0.65], [0.40, 0.61], [0.66, 0.50], [-0.68, 0.50]];
  for (const [i, [u, v]] of p.entries()) { const [x, y] = b.at(u, v), l = 50 + 30 * rnd(i); G.beginPath(); G.moveTo(x - 26, y - 6); G.lineTo(x + 26, y - 6); G.lineTo(x + 3, y + l); G.closePath(); G.fillStyle = '#eafaff'; G.fill(); line(9); }
  const cap = []; for (let i = 0; i <= 8; i++) cap.push(b.at(-0.72 + i * 0.18, 0.635 + 0.018 * (i % 2) - 0.10 * Math.abs(i / 4 - 1) ** 2)); trace(cap, false); line(44); trace(cap, false); line(24, '#fff');
}
/** A knife at any angle: the pivot is the bolster and the blade runs left. */
function held(x, y, a, dull, k = 1) {
  G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k);
  box(-4, -42, 270, 84, 28, '#e8403a', LINE + 2); for (const q of [60, 130, 200]) { oval(q, 0, 12, 12); G.fillStyle = '#ffd84d'; G.fill(); line(6); }
  G.beginPath(); G.moveTo(0, -52); G.lineTo(-420, -52); if (dull) { G.quadraticCurveTo(-520, -44, -508, 6); for (let i = 0; i < 9; i++) G.lineTo(-480 + i * 53, i % 2 ? 58 : 38); } else { G.quadraticCurveTo(-560, -30, -590, 30); G.quadraticCurveTo(-480, 62, -300, 60); } G.lineTo(0, 60); G.closePath(); G.fillStyle = dull ? '#a9a4a0' : '#dfe8f5'; G.fill(); line(LINE + 2);
  if (dull) for (const [q, w] of [[-120, 26], [-300, 34], [-420, 20]]) { oval(q, -6, w, w * 0.6); G.fillStyle = '#c0713c'; G.fill(); } else poly([[-10, -42], [-430, -42], [-470, -14], [-10, -14]], '#fff');
  G.restore();
}
const sparkle = (x, y, r, a = 0) => { G.save(); G.translate(x, y); G.rotate(a); G.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.26 : r, n = i * Math.PI / 4; G.lineTo(q * Math.cos(n), q * Math.sin(n)); } G.closePath(); G.fillStyle = '#fff'; G.fill(); line(8); G.restore(); };

// ── The scene ─────────────────────────────────────────────────────────────
const HIP = { lh: [-1.0, 0.12], lg: 'hip', rh: [1.0, 0.12], rg: 'hip' };
const PIP = { y: 1120, floor: 1240 };

/** Everything inside an onion is a room full of small, round, worried water balloons. */
function cells(t, q, s) {
  LOOK.set('love', t, q); poly([[-400, -400], [1500, -400], [1500, 2400], [-400, 2400]], '#8d1a63');
  const hitAt = L(7) - 0.10, edge = mix(330, 760, ease(t, s + 0.02, hitAt)) + 620 * ease(t, hitAt, hitAt + 0.9), R = 14;
  for (let r = 0; r < R; r++) for (let c = -1; c < 6; c++) {
    const x0 = c * 224 + (r % 2 ? 112 : 0) - 10, y0 = r * 168 + 20, near = Math.abs(x0 - 540) < 215, side = x0 < 540 ? -1 : 1, gone = near && edge > y0 - 40;
    const when = near ? hitAt + (y0 - 720) / 620 * 0.55 : 0, after = near ? t - Math.max(s, when) : -1;
    if (gone) { if (after > 0 && after < 0.30) for (let i = 0; i < 9; i++) { const a = i * 0.7 + r; oval(x0 + Math.cos(a) * 520 * after, y0 + Math.sin(a) * 420 * after, 15 * (1 - after * 2.4), 15 * (1 - after * 2.4)); G.fillStyle = '#ffd3ea'; G.fill(); line(7); } continue; }
    const push = side * 60 * ease(edge, y0 - 260, y0) * (Math.abs(x0 - 540) < 420), fear = clamp((edge + 420 - y0) / 420), sq = near ? 0.24 * ease(edge, y0 - 230, y0 - 50) : 0, x = x0 + push, y = y0 + 5 * Math.sin(t * 6 + c + r * 2);
    G.save(); G.translate(x, y); G.scale(1 + sq, 1 - sq); box(-101, -73, 202, 146, 60, '#f27bb5', LINE - 2); oval(-52, -40, 30, 12, -0.3); G.fillStyle = '#ffd3ea'; G.fill();
    const e = 21 + 7 * fear, look = clamp((540 - x) / 300, -1, 1); for (const k of [-1, 1]) { oval(k * 31, -8, e, e * 1.1); G.fillStyle = '#fff'; G.fill(); line(7); oval(k * 31 + look * 9, -8 - 11 * fear * (y0 > edge), 9 - 2 * fear, 10 - 2 * fear); G.fillStyle = INK; G.fill(); }
    if (fear > 0.3) { oval(0, 38, 13, 6 + 11 * fear); G.fillStyle = '#5a0b2c'; G.fill(); line(6); } else { G.beginPath(); G.moveTo(-13, 34); G.quadraticCurveTo(0, 42, 13, 34); line(7); } G.restore();
  }
  // The blade, the size of a building
  G.beginPath(); G.moveTo(330, -300); G.lineTo(750, -300); G.lineTo(720, edge - 120); G.quadraticCurveTo(560, edge + 60, 372, edge - 120); G.closePath(); G.fillStyle = '#dfe8f5'; G.fill(); line(LINE + 6); poly([[362, -290], [440, -290], [452, edge - 150], [392, edge - 150]], '#fff');
  for (let i = 0; i < 6; i++) { const q0 = t - hitAt - 0.22 - i * 0.13; if (q0 > 0) gas(540 + (i % 2 ? 1 : -1) * (150 + 130 * rnd(i)) * ease(q0, 0, 0.8), edge - 40 - 760 * q0 * (0.7 + 0.5 * rnd(i + 9)), 96 * snap(q0) * (0.75 + 0.5 * rnd(i + 4)), t, i); }
}
/** One eye, as big as the screen. */
function bigEye(t, q, s) {
  const land = L(9) + 0.62, ow = L(9) + 1.35, burn = ease(t, land, land + 0.35), shut = t > ow ? 0.62 * snap(t - ow) : 0;
  camera(1.02 + 0.10 * q, 540, 880, () => {
    poly([[-400, -400], [1500, -400], [1500, 2400], [-400, 2400]], '#f0a765'); poly([[900, -400], [1500, -400], [1500, 2400], [760, 2400]], '#d97f45');
    G.save(); G.translate(540, 860);
    const eye = () => { oval(0, 0, 420, 450); };
    eye(); G.fillStyle = '#fff'; G.fill(); G.save(); eye(); G.clip();
    if (burn > 0) for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + 0.2; G.beginPath(); G.moveTo(430 * Math.cos(a), 460 * Math.sin(a)); G.lineTo(mix(430, 290, burn) * Math.cos(a + 0.05), mix(460, 310, burn) * Math.sin(a + 0.05)); G.lineTo(mix(430, 210, burn) * Math.cos(a - 0.03), mix(460, 230, burn) * Math.sin(a - 0.03)); line(13, '#ff5d73'); }
    const lx = mix(-150, -30, ease(t, land - 0.3, land + 0.4)), ly = mix(-40, 70, ease(t, land - 0.2, land + 0.1)), r = mix(150, 92, burn); oval(lx, ly, r, r * 1.08); G.fillStyle = INK; G.fill(); oval(lx + r * 0.36, ly - r * 0.42, r * 0.28, r * 0.28); G.fillStyle = '#fff'; G.fill();
    // The wet on it: blue, until he gets in
    const top = 230 - 46 * burn, pool = () => { G.beginPath(); G.moveTo(-500, top); for (let i = 0; i <= 20; i++) G.lineTo(-500 + i * 50, top + 12 * Math.sin(i * 1.1 + t * (9 + 20 * burn))); G.lineTo(500, 600); G.lineTo(-500, 600); G.closePath(); };
    pool(); G.fillStyle = burn > 0.5 ? '#d4f04a' : '#7fdcff'; G.fill(); line(LINE);
    if (burn > 0) for (let i = 0; i < 16; i++) { const u = (t * 1.9 + rnd(i)) % 1; oval(-330 + 660 * rnd(i + 20) , 420 - 260 * u, 10 + 20 * rnd(i + 5), 10 + 20 * rnd(i + 5)); G.fillStyle = '#f4ffb8'; G.fill(); line(7); }
    if (shut) { for (const [a, b] of [[-1, -450 + 520 * shut * 1.1], [1, 450 - 250 * shut]]) { G.fillStyle = '#d97f45'; G.fillRect(-600, a < 0 ? -900 : b, 1200, a < 0 ? b + 900 : 900); G.beginPath(); G.moveTo(-600, b); G.lineTo(600, b); line(LINE + 4); } }
    G.restore(); eye(); line(LINE + 12);
    G.beginPath(); G.moveTo(-330, -560 + 90 * shut); G.quadraticCurveTo(-20, -700 + 130 * burn, 330, -540 + 60 * shut); line(74);
    G.restore();
    if (t < land + 0.12) { const u = ease(t, s - 0.1, land); gas(mix(-160, 470, u) + 30 * Math.sin(t * 6), mix(420, 1050, u ** 1.7) - 210 * Math.sin(u * 3.14), 120 * (1 - ease(t, land - 0.1, land + 0.12)), t, 1); }
  }, t > ow ? 14 * Math.exp(-5 * (t - ow)) : 0, t);
  if (t > land) say('ACID!', 540, 560 - 60 * snap(t - land), 190 * snap(t - land), '#d4f04a', 'Lilita', 50);
  note(['just a tiny bit'], t, land + 0.42, ow + 9, 700, 660);
}

const LIST = [
  // One picture for the whole first exchange: him, then who he is talking to, then both of them
  ['door', S.door, function dontCry(t) {
    const l = L(0), a = L(1), b = L(2), e = over(2), back = ease(t, over(0) - 0.10, a + 0.22), near = ease(t, b - 0.15, e);
    camera(mix(mix(1.42, 1.0, back), 0.98, near), mix(mix(258, 540, back), 565, near), mix(960, 880, back), () => {
      LOOK.set('onion', t);
      place(255, 1190, 0.80, () => actor('onion', t, [
        [0, { x: 540, y: 1190, lid: 0.80, smile: 0.5, rot: 0.06, lh: [-0.98, 0.05], rh: [0.95, 0.08] }],
        [l - 0.10, { lid: 0.42, lidB: -0.05, br: 1.0, rot: -0.08, bend: -0.08, lx: 0.2, smile: 0.9, rh: [1.12, 0.55], rg: 'open', ra: -0.2, lh: [-1.0, 0.12], lg: 'hip' }],
        [over(0) + 0.05, { rot: 0.05, bend: 0.05, lid: 0.45, lx: 0.8, rh: [1.0, 0.12], rg: 'hip', ra: 0, br: 0.4, smile: 1.1 }],
        [b - 0.04, { rot: -0.07, bend: -0.05, lx: 0.75, br: 1.0, rh: [1.18, 0.48], rg: 'open', ra: 0.3 }],
        [mix(b, e, 0.55), { rot: 0.07, bend: 0.08, lx: 0, lid: 0.55, lidB: 0.4, smile: 1.2, rh: [1.02, 0.30] }],
        [e + 0.12, { rot: 0, bend: 0, ly: -0.9, lid: 0.1, lidB: 0, br: 0, bh: 0.4, smile: 0.1 }], // something is coming down
      ]));
      place(785 + 420 * (1 - back), 1190, 0.90, () => actor('pip', t, [
        [0, { x: 540, ...PIP, lid: 0.15, ba: -0.45, bh: 0.4, smile: -0.7, sq: -0.06, lx: -0.8, lh: [-0.80, 0.14], rh: [0.80, 0.14], lg: 'fist', rg: 'fist' }],
        [a - 0.02, { sq: 0.10, rot: -0.06, ba: 0.42, bh: 0, lid: 0, smile: -0.4, mw: 1.3, loud: 1.3, lh: [-1.20, 0.45], rh: [1.35, 0.45], lg: 'open', rg: 'open', tear: 0.4 }],
        [over(1) + 0.02, { sq: -0.04, rot: 0.03, lid: 0.15, lh: [-0.85, 0.12], rh: [0.85, 0.12], lg: 'fist', rg: 'fist', lx: 0.5, ba: 0.2, smile: -0.8, tear: 1 }],
        [mix(b, e, 0.5), { lx: -0.8, ba: -0.5, lid: 0.45 }],
        [e + 0.12, { lx: -0.6, ly: -0.8, lid: 0, bh: 0.6, ba: 0.1, smile: -0.2 }],
      ]));
    });
  }],
  ['burst', S.burst, function chop(t, q, s) {
    const after = t - POP, cut = after > 0;
    camera(1.02 + (cut ? 0.10 * Math.exp(-9 * after) : 0), 575, 830, () => {
      LOOK.set('chop', t);
      const b = actor('onion', t, [
        [s - 0.1, { x: 500, y: 1190, ly: 1, lid: 0, bh: 0.5, smile: 0.1, lh: [-1.0, 0.1], rh: [0.98, 0.1], armsBack: true }],
        [s + 0.46, { sq: -0.07, rot: -0.03, smile: -0.1 }],
        [POP, { sq: 0, rot: -0.07, ly: 0, lx: 0.8, lid: 0.45, smile: 0.6 }],
        [POP + 0.25, { lx: 0, lid: 0.45, br: 1, smile: 1.1 }],
      ], { cut: cut ? 0.8 : 0 });
      const y = cut ? 1200 : mix(-150, 560, ease(t, s + 0.12, s + 0.46)) + 12 * Math.sin(t * 40) * (t > s + 0.46);
      if (cut) LOOK.slice(b, t, after);
      LOOK.knife(790, y, t, cut ? spring(after, 0.10, 40, 7) : 0, after > -0.09 && after < 0.02);
      if (cut) LOOK.burst(770, 760, after, t);
    }, cut ? 26 * Math.exp(-8 * after) : 0, t);
    if (after > -0.001 && after < 0.05) LOOK.flash(after);
  }],
  ['whyThis', S.group, function whyThis(t, q, s) {
    const l = L(3), e = over(3), m = (k) => mix(l, e, k);
    camera(1.0 + 0.04 * q, 575, 880, () => {
      LOOK.set('pip', t);
      place(195, 1012, 0.62, () => actor('sack', t, [[0, { x: 540, y: 1190, ba: 0.5, bh: 0.5, smile: -0.8, tear: 0.8, lid: 0.25, lx: 0.4, lh: [-0.9, 0.2], rh: [0.6, 0.55], shake: 5 }]]));
      actor('pip', t, [
        [s - 0.1, { x: 600, ...PIP, lid: 0.55, ba: -0.55, bh: 0.5, smile: -0.9, tear: 1, sq: -0.10, lh: [-0.85, 0.30], rh: [0.85, 0.30] }],
        [l + 0.01, { sq: 0.12, bend: -0.15, lid: 0.05, mw: 1.3, loud: 1.25, lh: [-1.35, 1.0], rh: [1.35, 1.0], ly: 0.6 }],
        [m(0.32), { sq: -0.03, rot: 0.10, bend: 0.12, lx: -0.8, ly: 0, ba: 0.35, lh: [-1.75, 0.55], lg: 'point', rh: [0.95, 0.10], rg: 'fist' }],
        [m(0.62), { sq: 0.12, rot: -0.05, bend: -0.05, lx: 0, ba: -0.6, lid: 0, lh: [-1.5, 0.85], rh: [1.5, 0.85], lg: 'open', rg: 'open' }],
        [m(0.87), { sq: -0.16, lid: 0.9, lh: [-0.98, 0.26], rh: [0.98, 0.26], smile: -1 }],
      ]);
    }, 4 * (mouthOf(t, 'pip') > 0.5), t);
  }],
  ['lying', () => L(4) - LEAD, function lyingHere(t) {
    const l = L(4), e = over(4), m = (k) => mix(l, e, k), lie = snap(t - m(0.39));
    camera(1.05 + 0.04 * ease(t, m(0.4), e), 580, 860, () => {
      LOOK.set('onion', t); LOOK.knife(955, 1200, t, 0.02, false);
      actor('onion', t, [
        [l - 0.1, { x: 440, y: 1190, lid: 0.45, smile: 0.4, lx: 0.4, lh: [-1.0, 0.1], rh: [0.9, 0.1] }],
        [l + 0.02, { lid: 0, bh: 0.8, smile: 0.1, sq: 0.06, lx: 0.1, lh: [-1.25, 0.42], rh: [0.98, 0.42] }],
        [m(0.18), { lid: 0.98 }], [m(0.23), { lid: 0 }],
        [m(0.39), { x: 760, sx: -190, rot: -0.98, sq: 0, lid: 0.48, lidB: 0.05, br: 1, bh: 0, smile: 1.1, lx: -0.1, lh: [-0.62, 0.62], lg: 'open', la: -0.4, rh: [0.75, -0.02], rg: 'hip' }],
        [m(0.68), { rot: -1.10, br: 1.4, lidB: 0.5, smile: 1.3, rh: [1.02, 0.30], rg: 'open' }],
      ], { cut: 0.8, y: mix(1190, 1030, lie) });
    });
  }],
  ['allergies', () => L(5) - LEAD, function allergies(t, q) {
    const l = L(5), e = over(5), m = (k) => mix(l, e, k);
    camera(1.16 + 0.04 * q, 540, 880, () => {
      LOOK.set('sack', t);
      actor('sack', t, [
        [l - 0.1, { x: 540, y: 1200, smile: -0.7, ba: 0.5, bh: 0.4, lid: 0.3, tear: 0.9, sq: -0.08, lh: [-0.7, 0.35], rh: [0.7, 0.35] }],
        [l + 0.03, { sq: 0.10, ba: -0.3, lid: 0, smile: 0.5, mw: 1.4, loud: 1.3, lh: [-1.35, 0.55], rh: [1.35, 0.55], tear: 1, lx: 0.2 }],
        [m(0.42), { sq: 0.02, rot: 0.09, ba: 0.4, lx: -0.7, smile: -0.2, rh: [0.25, 0.42], rg: 'fist', lh: [-1.30, 0.30], tear: 1.2 }],
        [m(0.72), { rot: -0.08, sq: 0.08, lx: 0.6, lh: [-1.4, 0.8], rh: [1.3, 0.2] }],
      ], { shake: 5 });
    });
  }],
  ['detect', () => L(6) - LEAD, function holdOn(t) {
    const l = L(6), e = over(6), m = (k) => mix(l, e, k), up = snap(t - m(0.30));
    camera(1.10 + 0.22 * ease(t, m(0.3), e), 560, 860, () => {
      LOOK.set('pip', t);
      actor('pip', t, [
        [l - 0.2, { x: 460, ...PIP, lid: 0.3, ba: 0.4, smile: -0.7, tear: 0.8, lh: [-0.8, 0.2], rh: [0.9, 0.2] }],
        [l, { sq: 0.08, lid: 0, ba: -0.3, bh: 0.5, lh: [-1.35, 0.75], lg: 'point', la: -0.5, tear: 0, smile: 0.1, lx: 0.4 }],
        [m(0.30), { sq: -0.05, rot: 0.12, bend: 0.10, lid: 0.35, ba: -0.55, bh: 0, lx: 0.9, ly: -0.3, lh: [-1.2, 0.15], lg: 'hip', rh: [1.45, 0.06], rg: 'fist', la: 0 }],
        [m(0.62), { rot: 0.05, sq: 0.06, lid: 0, bh: 0.6, ba: 0 }],
      ]);
      const x = mix(1560, 800, up);
      magnifier(x, 830, -0.10, () => { LOOK.set('onion', t); const k = 1 + 0.10 * Math.sin(t * 3); poly([[-300, -300], [300, -300], [300, 300], [-300, 300]], '#8d1a63'); for (let i = 0; i < 12; i++) { const a = (i % 4) * 104 - 150 + (i > 3 && i < 8 ? 52 : 0), b = Math.floor(i / 4) * 96 - 96; box(a - 46 * k, b - 40, 92 * k, 80, 34, '#f27bb5', 8); for (const e2 of [-1, 1]) { oval(a + e2 * 14, b - 2, 9, 10); G.fillStyle = '#fff'; G.fill(); line(4); oval(a + e2 * 14, b - 1, 4, 4); G.fillStyle = INK; G.fill(); } } });
    });
  }],
  ['cells', () => mix(L(6), over(6), 0.52), cells],
  ['cologne', S.cologne, function cologne(t, q) {
    const l = L(8), e = over(8), m = (k) => mix(l, e, k);
    camera(1.06 + 0.04 * q, 560, 850, () => {
      LOOK.set('love', t);
      for (let i = 0; i < 4; i++) { const u = (t * 0.35 + i * 0.27) % 1; gas(150 + 250 * i + 50 * Math.sin(t * 2 + i), 1000 - 900 * u, 62 + 14 * (i % 2), t, i); }
      actor('onion', t, [
        [l - 0.4, { x: 540, y: 1190, lid: 0.98, smile: 0.9, rot: 0.08, ...HIP }],
        [l - 0.02, { lid: 0.45, br: 1.0, rot: -0.05, lx: 0.3, rh: [0.95, 0.45], rg: 'open', ra: -0.6 }],
        [m(0.46), { rot: 0.14, bend: 0.14, lid: 0.98, smile: 1.4, lh: [-0.55, 0.62], lg: 'open', la: 0.9, rh: [1.15, 0.65], ra: 0.4 }],
        [m(0.82), { rot: -0.08, bend: -0.05, lid: 0.45, lidB: 0.5, br: 1.4, lx: 0 }],
      ], { cut: 0.8 });
      gas(910, 760 - 40 * q, 105, t, 7);
    });
  }],
  ['sting', S.sting, bigEye],
  ['chem', () => L(10) - LEAD, function chem(t, q) {
    const l = L(10), e = over(10), m = (k) => mix(l, e, k);
    camera(1.16 + 0.06 * q, 565, 860, () => {
      LOOK.set('love', t);
      for (let i = 0; i < 9; i++) { const u = (t * 0.5 + rnd(i)) % 1, x = 60 + 120 * i, y = 1100 - 1000 * u, k = 34 + 22 * rnd(i + 7); G.save(); G.translate(x, y); G.rotate(0.3 * Math.sin(t * 3 + i)); G.beginPath(); G.moveTo(0, k * 0.9); G.bezierCurveTo(-k * 1.6, -k * 0.2, -k * 0.7, -k * 1.2, 0, -k * 0.4); G.bezierCurveTo(k * 0.7, -k * 1.2, k * 1.6, -k * 0.2, 0, k * 0.9); G.fillStyle = '#e8403a'; G.fill(); line(10); G.restore(); }
      actor('onion', t, [
        [l - 0.2, { x: 540, y: 1190, lid: 0.45, br: 0.6, smile: 0.9, lx: 0.2, rot: 0.10, lh: [-0.9, 0.1], rh: [0.7, 0.08] }],
        [m(0.05), { rot: -0.08, lh: [-0.62, 0.02], rh: [0.62, 0.02], sq: -0.06, bh: 0.2 }],
        [m(0.50), { rot: 0.08, sq: 0.05, br: 1.5, smile: 1.3 }],
        [m(0.92), { lidB: 0.55, rot: 0.12 }],
      ], { cut: 0.8 });
    });
  }],
  ['wash', () => L(11) - 0.30, function wash(t, q, s) {
    const l = L(11), e = over(11), m = (k) => mix(l, e, k);
    camera(1.24 + 0.08 * q, 540, 850, () => {
      LOOK.set('pip', t);
      const b = actor('pip', t, [
        [s - 0.2, { x: 540, ...PIP, lid: 0.7, ba: 0.5, bh: 0.5, smile: -0.9, sq: -0.12, lh: [-0.95, 0.26], rh: [0.95, 0.26], lg: 'fist', rg: 'fist' }],
        [l, { sq: 0.10, lid: 0.05, bh: 0.7, ba: 0.1, smile: 0.3, lh: [-1.35, 0.35], rh: [1.35, 0.35], lg: 'open', rg: 'open', tear: 1.0, loud: 1.2 }],
        [m(0.45), { rot: 0.06, sq: 0.03, tear: 1.35, lid: 0, lh: [-1.5, 0.85], rh: [1.5, 0.85], mw: 1.2 }],
        [m(0.75), { rot: -0.05, sq: 0.10, tear: 1.5, smile: 0.9, lh: [-1.6, 0.70], rh: [1.6, 0.70] }],
      ]);
      // Out they go, down the slide
      for (let i = 0; i < 6; i++) { const u = (t - l - 0.05 - i * 0.24) * 1.9; if (u < 0 || u > 2.2) continue; const d = i % 2 ? 1 : -1, [x, y] = b.at(d * (b.k.gap + b.k.er * 0.55) / b.w, b.k.eye), k = 1.4; gas(x + d * 175 * u, y - 210 * u * k + 330 * u * u - 34, 54, t * 2, i, 'scared'); }
    });
  }],
  ['sad', S.sad, function sad(t, q) {
    const l = L(12), e = over(12), m = (k) => mix(l, e, k), n = L(13), n2 = over(13), lean = snap(t - (n - 0.25));
    camera(mix(1.18, 0.94, lean) + 0.03 * q, mix(540, 470, lean), 880, () => {
      LOOK.set('sack', t);
      actor('sack', t, [
        [l - 0.4, { x: 540, y: 1200, ba: 0.5, bh: 0.4, lid: 0.25, smile: -0.5, tear: 0.4, lx: 0.3, ly: 0.2, lh: [-0.8, 0.2], rh: [0.8, 0.2] }],
        [l, { tear: 0, lid: 0, sq: 0.03, bh: 0.7, rh: [0.62, 0.24], rg: 'fist', smile: 0.1 }],
        [m(0.55), { sq: 0.09, bh: 1.0, ba: 0.2, smile: 1.0, lx: 0, lh: [-0.32, 0.17], rh: [0.32, 0.17], lg: 'fist', rot: 0.05 }],
        [n - 0.2, { x: 735, lx: -0.9, smile: 1.0, rot: 0.03 }],
        [mix(n, n2, 0.45), { smile: 0.1, ba: 0.4 }],
        [n2 - 0.10, { sq: -0.10, smile: -1.0, ba: 0.6, lid: 0.25, tear: 1.2, lx: 0 }],
      ]);
      if (t > n - 0.3) actor('onion', t, [
        [n - 0.3, { x: -260, y: 1230, rot: 0.2, lid: 0.45, smile: 0.4, lx: 0.8, lh: [-1.0, 0.12], lg: 'hip', rh: [1.0, 0.45] }],
        [n - 0.25, { x: 205, rot: 0.12, bend: 0.10, br: 0.5 }],
        [mix(n, n2, 0.35), { rh: [1.20, 0.30], rg: 'open', ra: 0.2, lid: 0.55, ba: 0.25, rot: 0.17 }],
        [mix(n, n2, 0.75), { rh: [1.20, 0.24], lid: 0.98, smile: 0.7 }],
      ], { cut: 0.8 });
    });
  }],
  ['why', S.why, function whyAreYou(t) {
    const l = L(14), e = over(14), m = (k) => mix(l, e, k);
    camera(0.94, 530, 880, () => {
      LOOK.set('chop', t);
      place(250, 1190, 0.80, () => actor('onion', t, [
        [l - 0.2, { x: 540, y: 1190, lid: 0.45, br: 0.8, smile: 0.7, lx: 0.8, ...HIP }],
        [m(0.40), { lid: 0.1, bh: 0.5, smile: 0, rot: -0.12, sq: -0.05 }],
        [e, { lid: 0.40, bh: 0, ba: 0.3, lx: 0, ly: -0.6, smile: -0.2, rot: -0.03 }],
      ], { cut: 0.8 }));
      place(770, 1190, 0.92, () => actor('pip', t, [
        [l - 0.2, { x: 600, ...PIP, sq: -0.10, lx: -0.8, ba: -0.4, lid: 0.1, tear: 0.6 }],
        [l + 0.01, { x: 540, sq: 0.12, rot: -0.14, bend: -0.10, ba: -0.5, mw: 1.35, loud: 1.3, lh: [-1.5, 0.75], rh: [1.4, 0.85], tear: 0.9 }],
        [m(0.45), { rot: -0.05, sq: 0.02, lh: [-1.45, 0.30], rh: [1.45, 0.30], ba: -0.2 }],
        [m(0.72), { rot: -0.16, sq: 0.13, lh: [-1.35, 1.0], rh: [1.35, 1.0], ba: 0.2 }],
      ]));
    }, 5 * (mouthOf(t, 'pip') > 0.5), t);
  }],
  ['defense', () => L(15) - 0.08, function defense(t, q) {
    const l = L(15), e = over(15), m = (k) => mix(l, e, k);
    camera(1.16 + 0.10 * q, 540, 860, () => {
      LOOK.set('dark', t); poly([[330, -400], [750, -400], [1060, 1250], [20, 1250]], '#4a2a80'); oval(540, 1215, 520, 90); G.fillStyle = '#7a4bc4'; G.fill();
      actor('onion', t, [
        [l - 0.1, { x: 540, y: 1190, lid: 0.45, ba: 0.4, smile: -0.2, lx: -0.5, ly: -0.5, lh: [-0.8, 0.06], rh: [0.75, 0.06] }],
        [m(0.06), { lid: 0.30, lx: 0, ly: 0, ba: 0.55, bh: 0.4, smile: -0.4, rh: [0.35, 0.10], rot: 0.05 }],
        [m(0.42), { lid: 0.12, ly: 0.2, rot: -0.05, bh: 0.7, lh: [-1.1, 0.35], rh: [0.95, 0.35] }],
        [m(0.72), { lid: 0.05, sq: -0.07, ba: 0.7, smile: -0.8, lh: [-0.55, 0.10], rh: [0.5, 0.10], tear: 0.02 }],
      ], { cut: 0.8 });
      [[95, 985, 1.35], [985, 960, -1.35], [235, 480, 2.5], [850, 470, -2.5]].forEach(([x, y, a], i) => { const k = snap(t - m(0.44 + 0.10 * i)), d = 520 * (1 - k); fork(x - Math.sin(a) * d, y + Math.cos(a) * d + 8 * Math.sin(t * 9 + i), a, 0.95); });
    });
  }],
  ['metoo', () => L(16) - LEAD, function meToo(t, q, s) {
    const l = L(16), e = over(16), m = (k) => mix(l, e, k);
    camera(1.16 + 0.06 * q, 540, 860, () => {
      LOOK.set('dark', t); poly([[330, -400], [750, -400], [1060, 1250], [20, 1250]], '#1f6f78'); oval(540, 1235, 520, 90); G.fillStyle = '#2f9b98'; G.fill();
      actor('pip', t, [
        [s - 0.2, { x: 540, ...PIP, lid: 0.35, ba: 0.4, smile: -0.2, lx: -0.7, lh: [-0.78, 0.12], rh: [0.78, 0.12] }],
        [l, { lid: 0.42, lx: 0, sq: -0.06, ba: 0.45 }],
        [m(0.42), { lid: 0.30, sq: 0.03, bh: 0.4, rh: [0.30, 0.10], smile: -0.35 }],
        [e + 0.02, { ly: 0.9, lid: 0, sq: -0.05 }],
      ]);
      const k = snap(t - m(0.55)); fork(235, 470 - 500 * (1 - k), 2.65, 0.95); G.save(); G.translate(860, 470 - 500 * (1 - k)); G.rotate(-2.75); oval(0, 0, 92, 130); G.fillStyle = '#dfe8f5'; G.fill(); line(LINE); box(-22, 120, 44, 800, 10, '#dfe8f5'); oval(-20, -20, 26, 60, 0.2); G.fillStyle = '#fff'; G.fill(); G.restore();
    });
  }],
  ['idea', S.cold, function idea(t, q, s) {
    const l = L(17), e = over(17), m = (k) => mix(l, e, k);
    camera(1.12, 540, 870, () => {
      LOOK.set('pip', t);
      const b = actor('pip', t, [
        [s - 0.3, { x: 480, ...PIP, lid: 0.3, smile: -0.2, sq: -0.1 }],
        [l - 0.01, { sq: 0.12, bh: 0.8, smile: 0.9, mw: 1.2, loud: 1.2, lh: [-1.3, 0.85], lg: 'fist', rh: [1.2, 0.3] }],
        [m(0.28), { rot: 0.07, sq: 0, lx: 0.9, bh: 0.2, rh: [1.32, 0.52], rg: 'fist', lh: [-1.1, 0.15], lg: 'hip' }],
        [m(0.62), { rot: -0.08, sq: 0.07, lx: -0.5, bh: 0.7, lh: [-1.55, 0.62], lg: 'point' }],
      ]);
      if (t > m(0.26)) { const [x, y] = b.at(1.42, 0.62); G.save(); G.translate(x, y - 60); G.rotate(0.10 + b.p.rot); G.scale(snap(t - m(0.26)), snap(t - m(0.26))); box(-105, -190, 210, 380, 34, '#2b2140', LINE + 2); box(-84, -160, 168, 320, 16, '#d6f6ff', 0); say('CHILL', 0, -62, 60, '#3c93cf'); say('HIM', 0, 6, 72, '#3c93cf'); oval(0, 88, 40, 40); G.fillStyle = '#ffd84d'; G.fill(); say('?', 0, 112, 66, INK); G.restore(); }
    });
  }],
  ['shut', () => over(17) + 0.05, function shut(t, q, s) { // in he goes, and twelve hours later
    const slam = DOOR, open = t < slam ? 1 - ease(t, slam - 0.12, slam) : 0, after = t - slam;
    camera(0.95 + 0.03 * q, 490, 870, () => {
      LOOK.set('cold', t);
      fridge(610, 1240, open, t, after > 0 ? 16 * Math.exp(-7 * after) : 0);
      place(150, 1215, 0.62, () => actor('pip', t, [[s - 0.2, { x: 620, ...PIP, rh: [1.4, 0.6], lx: 0.9, ba: -0.3, rot: 0.15 }], [slam, { x: 480, rot: 0, sq: -0.05, ba: 0, lid: 0.1, ...HIP }], [slam + 0.45, { lid: 0.97 }]]));
    });
    if (after > 0.30) { const k = snap(after - 0.30); G.save(); G.translate(540, 800); G.rotate(-0.05); G.scale(k, k); say('12 HOURS LATER', 0, 0, 138, '#ffd84d', 'Lilita', 56); G.restore(); }
  }],
  ['changed', () => CHILL, function changed(t, q, s) {
    const l = L(18), e = over(18), out = ease(t, s, s + 0.35);
    camera(1.06 + 0.10 * q, 540, 860, () => {
      LOOK.set('cold', t); fridge(540, 1200, out, t);
      place(540, 1190, mix(0.62, 0.92, ease(t, s + 0.10, l + 0.15)), () => {
        const b = actor('onion', t, [
          [s - 0.2, { x: 540, y: 1190, lid: 0.98, smile: 0.2, rot: 0, lh: [-0.7, 0.30], rh: [0.62, 0.30] }],
          [l - 0.04, { lid: 0.45, ba: 0.3, bh: 0.3, smile: 0.3, rot: -0.06 }],
          [mix(l, e, 0.5), { lid: 0.30, ba: 0.45, rot: 0.06, lh: [-0.30, 0.10], rh: [0.95, 0.42], smile: 0.6 }],
        ], { cut: 0.8, shake: 2 }); frost(b, t);
      });
      mist(1190, t, 1 - 0.3 * q);
    });
  }],
  ['bruno', () => L(19) - LEAD, function hesChanged(t) {
    const l = L(19), e = over(19), m = (k) => mix(l, e, k);
    camera(1.04, 540, 860, () => {
      LOOK.set('love', t);
      actor('bruno', t, [
        [l - 0.2, { x: 540, ...PIP, sq: -0.12, ba: 0.4, lid: 0.2, tear: 0.6, lh: [-0.98, 0.26], rh: [0.98, 0.26] }],
        [l + 0.01, { sq: 0.13, lid: 0, bh: 0.8, ba: 0.5, mw: 1.4, loud: 1.3, smile: 0.8, tear: 1.1, lh: [-1.0, 0.62], rh: [1.0, 0.62], lg: 'open', rg: 'open' }],
        [m(0.50), { sq: 0.10, rot: 0.10, bend: 0.10, lh: [-1.45, 1.0], rh: [1.45, 1.0], tear: 1.4 }],
        [m(0.78), { rot: -0.10, bend: -0.10, sq: 0.02 }],
      ], { shake: 4 });
    });
  }],
  ['worse', () => over(19) + 0.03, function worse(t, q, s) {
    const l = L(20), e = over(20), k = snap(t - s - 0.06);
    camera(0.88, 520, 880, () => {
      LOOK.set('chop', t);
      place(110, 1190, 0.84, () => { const b = actor('onion', t, [[s - 0.2, { x: 540, y: 1190, lid: 0.98, sq: -0.15, smile: 0.6 }], [s + 0.05, { sq: 0.08, lid: 0.45, br: 1, smile: 1.2, lx: 0.7, rot: -0.10, lh: [-1.0, 0.12], lg: 'hip' }]], { cut: 0.8, shake: 4 }); frost(b, t); });
      const back = 60 * q;
      place(790 + back, 1190, 0.80, () => actor('pip', t, [
        [s - 0.2, { x: 500, ...PIP, lid: 0.1 }],
        [s + 0.10, { x: 540, rot: 0.22, lid: 0.72, ba: 0.4, smile: -0.9, mw: 1.35, loud: 1.4, lh: [-1.05, 0.75], rh: [-0.55, 0.42] }],
        [mix(l, e, 0.45), { rot: 0.30, lh: [-1.15, 0.45], rh: [1.3, 0.95], lid: 0.5 }],
      ], { shake: 7 }));
      // The fire hose
      const jet = (w, c) => { G.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, x = mix(395, 640 + back, u) , y = 850 - 60 * Math.sin(u * 2.6) + 10 * Math.sin(i * 1.7 - t * 40); G[i ? 'lineTo' : 'moveTo'](x, y); } G.lineWidth = w; G.strokeStyle = c; G.lineCap = 'round'; G.lineJoin = 'round'; G.stroke(); };
      if (k > 0) { jet(150 * k, INK); jet(124 * k, '#7fdcff'); jet(40 * k, '#d6f6ff'); }
      for (let i = 0; i < 26; i++) { const u = (t * 2.6 + rnd(i)) % 1, a = -2.2 + 2.9 * rnd(i + 30), v = 420 + 520 * rnd(i + 60), x = 660 + back - Math.cos(a) * v * u * 0.8, y = 830 + Math.sin(a) * v * u + 900 * u * u, r = (12 + 20 * rnd(i + 5)) * k; oval(x, y, r * 0.8, r); G.fillStyle = i % 3 ? '#7fdcff' : '#d6f6ff'; G.fill(); line(8); }
    }, 9, t);
    note(['In one lab test,', 'cold onions sprayed more'], t, s + 0.12, 99, 540, 330);
  }],
  ['turn', S.hone, function turn(t, q, s) { // it was never only him
    const l = L(21), m = (k) => mix(l, over(21), k);
    camera(1.10 + 0.12 * ease(t, s, m(TURN)), 540, 850, () => {
      LOOK.set('pip', t);
      const b = actor('pip', t, [
        [s - 0.2, { x: 470, ...PIP, lid: 0.55, ba: 0.4, smile: -0.8, tear: 0.5, sq: -0.08, lh: [-0.8, 0.2], rh: [0.95, 0.30], rg: 'fist' }],
        [l, { tear: 0, lid: 0.05, bh: 0.7, sq: 0.04, ba: 0, lx: 0.7, ly: -0.2, smile: -0.1 }],
        [m(0.20), { rh: [1.30, 0.62], lx: 0.95, ly: 0.2, bh: 1.0, sq: 0.10, mw: 1.2, loud: 1.2, lh: [-1.3, 0.6] }],
      ]);
      const [x, y] = b.at(...b.p.rh); held(x + 20, y, 1.32 + 0.03 * Math.sin(t * 9), true, 0.82); G.save(); G.translate(x + 10, y - 30); LOOK.hand('fist', t); G.restore();
    });
  }],
  ['dull', () => mix(L(21), over(21), TURN), function dull(t, q, s) {
    const l = s, e = over(21) + 0.25, m = (k) => mix(l, e, k), press = ease(t, m(0.10), m(0.50)), gasOn = m(0.62);
    camera(0.95 + 0.02 * q, 570, 870, () => {
      LOOK.set('onion', t);
      const sq = -0.30 * press + (t > gasOn ? 0.04 * Math.sin(t * 40) * Math.exp(-4 * (t - gasOn)) : 0);
      for (const [i, d] of [-1, 1, -1, 1, 1].entries()) { const u = t - gasOn - i * 0.08; if (u > 0) gas(360 + d * (270 + 520 * u * (0.7 + 0.2 * i)) + 0, 1020 - 330 * u * (1 + 0.5 * (i % 3)) - 60 * i * 0.6, 88 * snap(u), t, i); }
      actor('onion', t, [[s - 0.2, { x: 360, y: 1190, lid: 0.3, ly: 0.9, smile: 0, lh: [-1.0, 0.1], rh: [0.9, 0.1] }], [m(0.18), { lid: 0.1, ba: 0.4, smile: -0.7 }], [m(0.40), { lid: 0, lh: [-1.35, 0.05], rh: [1.1, 0.05], bh: 0.6 }], [gasOn, { lid: 0.9, smile: -1 }]], { sq, cut: 0.8, armsBack: true });
      const top = 1190 - 640 * (1 + sq) * 0.73;
      held(640, top - 34 - 330 * (1 - ease(t, s, m(0.18))), 0.04 * Math.sin(t * 30) * press, true, 1.0);
      place(960, 1235, 0.50, () => actor('pip', t, [[s - 0.2, { x: 540, ...PIP, lx: -0.9, lid: 0.2, lh: [-1.1, 0.75], rh: [0.9, 0.2] }], [l + 0.02, { ba: -0.4, sq: 0.06, mw: 1.2, loud: 1.2, lh: [-1.0, 0.85], lg: 'fist' }], [m(0.62), { bh: 0.6, ba: 0.2, sq: 0.1, rh: [1.3, 0.8] }]]));
    });
  }],
  ['sharp', () => L(22) - 0.25, function sharp(t, q, s) {
    const l = L(22), e = over(22), m = (k) => mix(l, e, k);
    camera(1.0 + 0.08 * q, 590, 850, () => {
      LOOK.set('dark', t); poly([[-300, 520], [1400, 420], [1400, 940], [-300, 1040]], '#e8403a'); poly([[-300, 1130], [1500, 1096], [1500, 2400], [-300, 2400]], '#4a1f72');
      actor('pip', t, [
        [s - 0.2, { x: 540, ...PIP, lid: 0.98, ba: -0.4, smile: -0.1, lh: [-0.7, 0.3], rh: [0.9, 0.35], rg: 'fist', lg: 'fist' }],
        [l, { lid: 0.42, ba: -0.55 }], [m(0.35), { lh: [-0.85, 0.36], sq: 0.04 }], [m(0.72), { lid: 0.52, lx: -0.4, rot: -0.04 }],
      ]);
      held(810, 960, 0.10 - 0.06 * ease(t, l, e), false, 1.0);
      const g = clamp((t - m(0.35)) / 0.45); if (g > 0 && g < 1) sparkle(mix(760, 260, g), 895, 110 * Math.sin(g * 3.14), g * 2);
    });
  }],
  ['clean', S.clean, function clean(t, q, s) {
    const beat = 0.80, n = Math.min(2, Math.floor((t - s) / beat)), u = t - s - n * beat, down = ease(u, 0.08, 0.55), up = n < 2 ? ease(u, 0.62, 0.78) : 0, done = n + (u > 0.55), at = [0.8, 0.70, 0.60, 0.50];
    camera(1.02 + 0.03 * q, 590, 870, () => {
      LOOK.set('dawn', t);
      const b = actor('onion', t, [[s - 0.2, { x: 420, y: 1190, lid: 0.1, ly: 0.5, lx: 0.6, smile: -0.1, bh: 0.4, lh: [-1.0, 0.1], rh: [0.2, 0.1] }], [s + 0.5, { lid: 0.35, lx: 0.3, ly: 0, bh: 0.1 }], [s + 1.4, { lid: 0.55, smile: 0.4, rot: -0.03 }], [s + 2.1, { lid: 0.98, smile: 0.7 }]], { cut: at[done], armsBack: true });
      for (let i = 0; i < done; i++) { const k = clamp((t - s - i * beat - 0.55) / 0.30), x = mix(b.at(at[i], 0)[0], 800 + i * 95, k); G.save(); G.translate(x, 1010 + 130 * k - 40 * Math.sin(k * 3.14)); G.rotate(1.35 * k); oval(0, 0, 50, 168); G.fillStyle = '#ffe3f0'; G.fill(); line(LINE + 1); for (const q2 of [0.72, 0.44, 0.18]) { oval(0, 0, 50 * q2, 168 * q2); line(7, '#d9488b'); } G.restore(); }
      LOOK.knife(b.at(at[Math.min(3, n + 1)], 0)[0] + 38 + 40 * up, mix(720, 1200, down) - 480 * up, t, 0, false);
      const p = t - s - 1.75; if (p > 0) gas(330, 560 - 40 * p, 46 * snap(p) * (1 - ease(p, 0.5, 0.85)), t, 2, 'scared'); // one tries
    });
    note(['Sharp knife'], t, s + 0.20, s + 1.0, 540, 215); note(['Sharp knife + slow cuts', '= less crying'], t, s + 1.0, 99, 540, 235);
  }],
  ['dry', S.dry, function dry(t, q, s) {
    camera(1.20, 540, 860, () => {
      LOOK.set('dawn', t);
      actor('pip', t, [
        [s - 0.2, { x: 540, ...PIP, lid: 0.99, ba: -0.3, smile: -0.8, sq: -0.12, lh: [-0.95, 0.24], rh: [0.95, 0.24], lg: 'fist', rg: 'fist' }],
        [s + 0.30, { lid: 0.99, lidB: -0.99, sq: -0.05, smile: -0.2, lx: 0.4, ba: 0 }],
        [s + 0.62, { lid: 0, lidB: 0, sq: 0.10, bh: 0.9, smile: 1.1, lx: 0, lh: [-0.80, 0.36], rh: [0.80, 0.36], lg: 'open', rg: 'open' }],
      ]);
      const k = t - s - 0.66; if (k > 0) for (const [x, y, r] of [[230, 620, 80], [860, 540, 100], [800, 960, 56]]) sparkle(x, y, r * snap(k), k);
    });
  }],
  ['nothing', S.nothing, function nothing(t, q, s) {
    const l = L(23), e = over(23), m = (k) => mix(l, e, k);
    camera(1.0 + 0.05 * q, 590, 870, () => {
      LOOK.set('dawn', t);
      for (let i = 0; i < 3; i++) { G.save(); G.translate(850 + i * 34, 1215 - i * 26); G.rotate(1.35 + 0.1 * i); oval(0, 0, 46, 150); G.fillStyle = '#ffe3f0'; G.fill(); line(LINE); for (const q2 of [0.7, 0.4]) { oval(0, 0, 46 * q2, 150 * q2); line(7, '#d9488b'); } G.restore(); }
      actor('onion', t, [
        [s - 0.2, { x: 440, y: 1190, lid: 0.98, smile: 0.7, lh: [-1.0, 0.1], rh: [0.5, 0.05] }],
        [l - 0.05, { lid: 0.35, lx: 0.9, smile: 0, ba: -0.1, rot: 0.05 }],
        [m(0.45), { lid: 0.05, bh: 0.7, ba: 0.4, smile: -0.4, rh: [0.80, 0.14], rot: 0.10 }],
        [m(0.80), { sq: -0.08, ba: 0.75, smile: -1, rot: -0.03, rh: [0.25, 0.10], lh: [-0.5, 0.10], tear: 0.02 }],
        [e + 0.12, { lid: 0.98 }], [e + 0.22, { lid: 0.05 }],
      ], { cut: 0.5 });
    });
  }],
  ['thanks', S.leave, function thanks(t, q, s) {
    const l = L(24), e = over(24), m = (k) => mix(l, e, k);
    camera(1.10, 540, 870, () => {
      LOOK.set('dawn', t);
      const x = mix(280, 560, ease(t, s, e)), hop = Math.abs(Math.sin((t - s) * 9)) * 34;
      actor('pip', t, [[s - 0.2, { x, y: 1120, lid: 0.35, lx: 0.5, smile: 0.6, lh: [-0.62, 0.20], rh: [0.95, 0.20], rot: 0.05 }], [m(0.30), { lx: -0.7, lid: 0.45, br: 0.8 }], [m(0.80), { smile: 1.2, lidB: 0.5 }]], { x, y: 1120 - hop, floor: 1240 - hop * 0.6, armsBack: true });
      bowl(x + 40, 985 - hop, t, 1.0);
      for (const d of [-150, 230]) { oval(x + d, 1030 - hop, 40, 38); G.fillStyle = '#fff'; G.fill(); line(LINE); }
    });
  }],
  ['layers', () => L(25) - LEAD, function layers(t, q) {
    const l = L(25), e = over(25), m = (k) => mix(l, e, k);
    camera(0.97 + 0.05 * q, 560, 850, () => {
      LOOK.set('chop', t);
      actor('onion', t, [
        [l - 0.2, { x: 560, y: 1190, sq: -0.14, lid: 0.3, ba: 0.4, smile: -0.6, lh: [-0.4, 0.3], rh: [0.4, 0.3] }],
        [l + 0.01, { sq: 0.12, lid: 0, ba: 0.7, bh: 0.6, mw: 1.3, loud: 1.3, lh: [-1.3, 0.62], rh: [1.05, 0.62], rot: -0.08 }],
        [m(0.45), { rot: 0.08, bend: 0.10, sq: 0.16, lh: [-1.45, 0.90], rh: [1.35, 0.90], tear: 0.9 }],
      ], { cut: 0.5, shake: 4 });
    }, 8 * (mouthOf(t, 'onion') > 0.4), t);
  }],
  ['problem', () => L(26) - 0.10, function problem(t, q, s) {
    const l = L(26), e = over(26), m = (k) => mix(l, e, k), go = ease(t, e + 0.05, e + 0.75), hop = Math.abs(Math.sin((t - e) * 10)) * 34 * (go > 0);
    camera(1.0, 490, 870, () => {
      LOOK.set('dawn', t);
      place(140, 1105, 0.46, () => actor('onion', t, [[0, { x: 540, y: 1190, ba: 0.6, smile: -1, lid: 0.1, lx: 0.9, tear: 0.7, lh: [-0.7, 0.1], rh: [0.95, 0.5] }]], { cut: 0.5 }));
      const x = 620 + 700 * go;
      actor('pip', t, [[s - 0.2, { lid: 0.4, lx: 0.6, smile: 0.2, lh: [-0.62, 0.20], rh: [0.95, 0.20] }], [l - 0.02, { lx: 0, lid: 0.50, smile: -0.05 }], [m(0.55), { br: 1.2 }], [e + 0.02, { lx: 0.8, smile: 0.9 }]], { x, y: 1120 - hop, floor: 1240 - hop * 0.6, armsBack: true });
      bowl(x + 40, 985 - hop, t, 1.0); for (const d of [-150, 230]) { oval(x + d, 1030 - hop, 40, 38); G.fillStyle = '#fff'; G.fill(); line(LINE); }
    });
  }],
  ['text', S.text, function text(t, q, s) {
    const on = play(57.85), pop = play(58.02), buzz = (t > on && t < on + 0.4) || (t > on + 0.6 && t < on + 0.95);
    camera(1.0 + 0.05 * q, 540, 880, () => {
      LOOK.set('night', t);
      G.save(); G.translate(540 + (buzz ? 9 * Math.sin(t * 120) : 0), 860); G.rotate(-0.05);
      if (t > on) { G.globalAlpha = 0.25; oval(0, 0, 560, 720); G.fillStyle = '#9fc8ff'; G.fill(); G.globalAlpha = 1; }
      box(-255, -500, 510, 1000, 74, '#120c22', LINE + 6); box(-215, -440, 430, 880, 38, t > on ? '#4b6bff' : '#1c1636', 0);
      if (t > on) say('2:00', 0, -230, 170, '#fff');
      if (t > pop) { const k = snap(t - pop); G.save(); G.scale(k, k); box(-196, -120, 392, 260, 38, '#fff', LINE - 3); oval(-128, -48, 42, 46); G.fillStyle = '#fff3d6'; G.fill(); line(8); G.beginPath(); G.moveTo(-128, -92); G.lineTo(-122, -118); line(12); for (const e of [-1, 1]) { G.beginPath(); G.arc(-128 + e * 15, -48, 6, 0, 7); G.fillStyle = INK; G.fill(); } G.beginPath(); G.arc(-128, -40, 13, 0.3, 2.6); line(6); say('Garlic', 40, -30, 74, INK); say('u up?', 0, 98, 108, '#e8325a'); G.restore(); }
      G.restore();
    });
  }],
  ['bed', () => play(59.25), function bed(t, q, s) {
    const l = L(27), e = over(27), again = play(63.25), lit = t < e + 0.45 || t > again, flick = t > again && t < again + 0.45;
    camera(0.93 + 0.04 * q, 410, 860, () => {
      LOOK.set('night', t);
      if (lit) { G.save(); G.globalAlpha = 0.30; poly([[540, 1500], [-500, -300], [1580, -300]], '#9fc8ff'); G.restore(); }
      place(120, 1150, 0.84, () => actor('bruno', t, [[0, { x: 540, ...PIP, lid: 0.99, smile: 0.2, rot: -0.12, seated: 1 }]], { sq: 0.04 * Math.sin(t * 2.4), armsBack: true }));
      say('z', 250 + 20 * Math.sin(t * 2), 430 - 60 * ((t * 0.6) % 1), 90, '#fff', 'Lilita', 24); say('z', 330 + 20 * Math.sin(t * 2 + 1), 330 - 60 * ((t * 0.6 + 0.5) % 1), 64, '#fff', 'Lilita', 20);
      actor('pip', t, [
        [s - 0.2, { x: 590, ...PIP, lid: 0.99, smile: 0.2, seated: 1, lh: [-0.4, 0], rh: [0.4, 0] }],
        [s + 0.22, { lid: 0.99, lidB: -0.80, ly: -0.7 }],
        [s + 0.60, { lid: 0.10, lidB: 0, ly: -0.8, bh: 0.7, smile: -0.2, sq: 0.04 }],
        [l - 0.05, { ly: 0, lid: 0.42, ba: -0.1, bh: 0, smile: -0.3, sq: -0.02 }],
        [e + 0.35, { lid: 0.99, smile: 0.1, sq: -0.06 }],
        [again + 0.55, { lidB: -0.92, ly: -0.8, br: 1.0 }],
        [again + 1.15, { ly: 0, lx: 0 }],
      ], { armsBack: true });
      // The carton: a low wall with two dips in it
      G.beginPath(); G.moveTo(-300, 1010); for (const x of [-140, 320, 780, 1240]) { G.quadraticCurveTo(x - 60, 1000, x - 30, 1060); G.quadraticCurveTo(x + 100, 1190, x + 250, 1060); G.quadraticCurveTo(x + 290, 1000, x + 340, 1010); } G.lineTo(1700, 2300); G.lineTo(-300, 2300); G.closePath(); G.fillStyle = '#8f9bb8'; G.fill(); line(LINE + 3);
      poly([[-300, 1330], [1500, 1330], [1500, 2400], [-300, 2400]], '#74809e'); G.beginPath(); G.moveTo(-300, 1330); G.lineTo(1500, 1330); line(10);
      if (flick && t < L(28) - 0.08) { G.save(); G.translate(860 + 8 * Math.sin(t * 120), 1010); for (const a of [-0.5, 0, 0.5]) { G.save(); G.rotate(a); G.beginPath(); G.moveTo(0, -60); G.lineTo(0, -130); line(24); line(9, '#ffd84d'); G.restore(); } G.restore(); }
    });
  }],
  ['dontAnswer', () => L(28) - LEAD, function dontAnswer(t, q, s) { // someone else is awake, and somebody's hand is moving
    const l = L(28), e = over(28), creep = ease(t, e + 0.35, e + 1.25);
    camera(0.95 + 0.05 * ease(t, s, e + 1.2), 540, 880, () => {
      LOOK.set('night', t); G.save(); G.globalAlpha = 0.30; poly([[980, 1500], [100, -400], [1700, -400]], '#9fc8ff'); G.restore();
      place(270, 1185, 0.90, () => actor('bruno', t, [[s - 0.2, { x: 540, ...PIP, seated: 1, lid: 0.98, smile: -0.1, rot: -0.08 }], [s + 0.03, { lid: 0.12, lx: 0.85, ba: -0.2, smile: -0.3, rot: 0.04 }], [l + 0.3, { rot: 0.09, br: 0.7 }], [e + 0.75, { lx: 1, ly: -0.5, lid: 0.35 }]], { armsBack: true }));
      const b = place(760, 1185, 0.90, () => actor('pip', t, [[s - 0.2, { x: 540, ...PIP, seated: 1, lid: 0.99, lidB: -0.9, lh: [-0.4, 0], rh: [0.5, 0.04] }], [l + 0.15, { lid: 0.10, lidB: 0, lx: -0.8, bh: 0.6, smile: -0.2 }], [e + 0.30, { lx: 0.8, ly: -0.7, bh: 0.3, smile: 0.1 }], [e + 1.30, { lx: -0.8, ly: 0, bh: 0.8, smile: 0.5, sq: -0.04 }]], { armsBack: true })); void b;
      G.beginPath(); G.moveTo(-300, 1010); for (const x of [-140, 320, 780, 1240]) { G.quadraticCurveTo(x - 60, 1000, x - 30, 1060); G.quadraticCurveTo(x + 100, 1190, x + 250, 1060); G.quadraticCurveTo(x + 290, 1000, x + 340, 1010); } G.lineTo(1700, 2300); G.lineTo(-300, 2300); G.closePath(); G.fillStyle = '#8f9bb8'; G.fill(); line(LINE + 3);
      poly([[-300, 1330], [1500, 1330], [1500, 2400], [-300, 2400]], '#74809e'); G.beginPath(); G.moveTo(-300, 1330); G.lineTo(1500, 1330); line(10);
      G.save(); G.translate(905, 1175); G.rotate(-0.16); box(-95, -150, 190, 300, 34, '#120c22', LINE); box(-73, -124, 146, 240, 18, '#4b6bff', 0); box(-60, -70, 120, 84, 16, '#fff', 7); say('u up?', 0, -14, 44, '#e8325a'); G.restore();
      if (creep > 0) { const x = mix(690, 815, creep), y = mix(1130, 1200, creep); LOOK.limb([[655, 1035], [mix(620, 600, creep), 1190], [x - 20, y + 6]], t, 1); G.save(); G.translate(x, y); G.rotate(mix(0.5, -0.05, creep)); LOOK.hand('point', t); G.restore(); }
    });
  }],
];
LIST.forEach((s) => { if (typeof s[1] === 'function') s[1] = s[1](); });
window.CUT = LIST.map((s) => Math.round(s[1] * 24) / 24);
window.SHOTS = LIST.map(([, , draw], i) => (t, q) => draw(t, q, window.CUT[i]));
