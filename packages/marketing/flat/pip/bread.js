/**
 * The Bread, in the bold cartoon. He is vain, he has slept in the fridge, and it shows.
 * Needs props.js, and xmas.js for the lights and the ladle. Words and silences are in scene3d/toon_bread.lines.json, facts in facts/pip-st3-bread.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, END, spring, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, trace, actor, camera, clamp, ease, mix, mouthOf, rnd, snap, spring, L, over, part, box, say, place, pin, wrap, rays, note, confetti, PIP, HIP, fridge, snow, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion
globalThis.LIGHTS = true; LIT.push('mint', 'spa'); globalThis.DAY = () => true; // the Christmas lights come down after January 6
const slice = (v) => (v < 0.03 ? mix(0.90, 0.97, v / 0.03) : v < 0.56 ? 0.97 : v < 0.64 ? mix(0.97, 1.16, ease(v, 0.56, 0.64)) : 1.16 * Math.sqrt(Math.max(0, 1 - ((v - 0.64) / 0.36) ** 2.6)));
Object.assign(KIND, { bread: { w: 232, h: 640, prof: slice, eye: 0.60, er: 74, gap: 78, mouth: 0.335 }, oldloaf: { w: 226, h: 600, prof: slice, eye: 0.60, er: 72, gap: 76, mouth: 0.335 } });
const LOAF = { fresh: ['#ffe6b0', '#f0c67c', '#fffbe8'], old: ['#dccfb4', '#b9a88a', '#efe7d2'], toast: ['#f5b75a', '#d98a2c', '#ffe09c'], ice: ['#cdeaff', '#93c3ea', '#ffffff'] };
const CRUST = { fresh: '#c97b34', old: '#9a7a58', toast: '#a3561d', ice: '#5f8fc4' };
Object.assign(SKIN, { bread: LOAF.old, oldloaf: ['#9fae8c', '#75866a', '#c8d3b4'] });
Object.assign(WALL, { spa: ['#c9a6ff', '#b98ff5', '#8458cc'] });
let state = 'old', lost = 1; // how he is keeping, and how many eyebrows he still has
const now = (s) => { state = s; SKIN.bread = LOAF[s]; };
const brow = LOOK.brow; LOOK.brow = (x, y, a, w, s, who) => { if (who === 'bread' && s > 0 && lost < 1) return; if (who === 'bread' && state === 'ice') { y -= 22; a = 0; } brow(x, y, a, w, s, who); };

const crumb = (b, c) => { trace(b.edge); line(88, INK); trace(b.edge); line(66, c); };
LOOK.inside.bread = (b) => {
  crumb(b, CRUST[state]); for (let i = 0; i < 13; i++) { const [x, y] = b.at(-0.7 + 1.4 * rnd(i + 2), 0.08 + 0.80 * rnd(i + 31)); oval(x, y, 9 + 7 * rnd(i), 7 + 4 * rnd(i + 5), rnd(i)); G.fillStyle = LOAF[state][1]; G.fill(); }
  if (state === 'old') for (const [u, v, w] of [[-0.62, 0.76, 0.5], [0.10, 0.80, 0.5], [-0.80, 0.46, 0.26], [0.52, 0.46, 0.26], [-0.5, 0.20, 0.7], [-0.3, 0.13, 0.8]]) { trace([b.at(u, v), b.at(u + w * 0.35, v + 0.016), b.at(u + w * 0.7, v - 0.006), b.at(u + w, v + 0.01)], false); line(8, '#8f7c5e'); }
};
LOOK.inside.oldloaf = (b) => { crumb(b, '#6b5a44'); for (let i = 0; i < 12; i++) { const [x, y] = b.at(-0.8 + 1.6 * rnd(i + 7), 0.06 + 0.86 * rnd(i + 51)); oval(x, y, 20 + 22 * rnd(i), 16 + 16 * rnd(i + 3)); G.fillStyle = i % 3 ? '#5f8a6a' : '#dfe9d4'; G.fill(); } };
const turban = (t) => { G.beginPath(); G.moveTo(-210, 20); G.quadraticCurveTo(-230, -120, -60, -140); G.quadraticCurveTo(-20, -250, 70, -200); G.quadraticCurveTo(110, -150, 60, -128); G.quadraticCurveTo(230, -110, 212, 26); G.quadraticCurveTo(0, -36, -210, 20); G.closePath(); G.fillStyle = '#ff8fd0'; G.fill(); line(LINE); G.beginPath(); G.moveTo(-190, -20); G.quadraticCurveTo(-40, -120, 60, -128); G.moveTo(-60, -46); G.quadraticCurveTo(80, -110, 200, -24); line(LINE - 4); void t; };
LOOK.over.bread = (b, t) => {
  if (b.p.turban) pin(b, 0, 0.90, () => turban(t));
  if (b.p.mask) for (const s of [-1, 1]) pin(b, s * 0.34, 0.60, () => { oval(0, 0, 84, 86); G.fillStyle = '#7fc24a'; G.fill(); line(LINE); oval(0, 0, 62, 64); G.fillStyle = '#d9f5b0'; G.fill(); for (let i = 0; i < 6; i++) { const a = i * 1.05; oval(34 * Math.cos(a), 34 * Math.sin(a), 7, 12, a + 1.57); G.fillStyle = '#a7d46c'; G.fill(); } });
  if (state === 'ice') { for (const [u, l] of [[-0.8, 70], [-0.45, 110], [-0.1, 60], [0.3, 95], [0.7, 64]]) { const [x, y] = b.at(u, 0.03); poly([[x - 24, y - 14], [x + 24, y - 14], [x, y + l]], '#fff'); G.beginPath(); G.moveTo(x - 24, y - 14); G.lineTo(x, y + l); G.lineTo(x + 24, y - 14); line(8); } }
};
LOOK.over.oldloaf = (b, t) => { // a beard of frost, and a web
  pin(b, 0, 0.27, () => { G.beginPath(); G.moveTo(-150, -46); G.quadraticCurveTo(-120, 210, 0, 230 + 8 * Math.sin(t * 3)); G.quadraticCurveTo(120, 210, 150, -46); G.quadraticCurveTo(80, 30, 0, 26); G.quadraticCurveTo(-80, 30, -150, -46); G.closePath(); G.fillStyle = '#fff'; G.fill(); line(LINE); });
  const [x, y] = b.at(0.85, 0.88); for (let i = 0; i < 4; i++) { G.beginPath(); G.moveTo(x, y); G.lineTo(x - 150 + i * 60, y - 120 + (i === 3 ? 60 : 0)); line(5, '#fff'); }
};
const crumbs = (x, y, t, n = 6) => { for (let i = 0; i < n; i++) { const u = (t * 0.9 + rnd(i)) % 1; G.save(); G.translate(x + 380 * (rnd(i + 11) - 0.5) + 30 * u, y + 620 * u * u); G.rotate(t * 5 + i); box(-14, -10, 28, 20, 7, LOAF.old[0], 6); G.restore(); } };
const mirror = (x, y, a) => { G.save(); G.translate(x, y); G.rotate(a); box(-20, 60, 40, 170, 20, '#ff8fd0', LINE - 1); oval(0, -40, 122, 142); G.fillStyle = '#ff8fd0'; G.fill(); line(LINE); oval(0, -40, 92, 110); G.fillStyle = '#d6f6ff'; G.fill(); line(8); G.beginPath(); G.moveTo(-40, -90); G.lineTo(-10, -120); G.moveTo(-44, -40); G.lineTo(30, -114); line(12, '#fff'); G.restore(); };
/** The toaster. `back` is behind him and `front` is not. */
const toasterBack = () => { box(190, 720, 700, 130, 50, '#8a93a8', LINE + 3); box(250, 750, 580, 62, 30, '#2b1c33', LINE - 2); };
const toasterFront = (t, hot) => { G.beginPath(); G.moveTo(170, 800); G.lineTo(910, 800); G.quadraticCurveTo(960, 810, 960, 880); G.lineTo(975, 1330); G.quadraticCurveTo(970, 1390, 910, 1390); G.lineTo(170, 1390); G.quadraticCurveTo(110, 1390, 105, 1330); G.lineTo(120, 880); G.quadraticCurveTo(120, 810, 170, 800); G.closePath(); G.fillStyle = '#e8403a'; G.fill(); line(LINE + 4); poly([[185, 880], [240, 880], [230, 1290], [172, 1290]], '#ff9a8f'); for (let i = 0; i < 4; i++) { box(330 + i * 115, 930, 62, 250, 31, hot ? (Math.sin(t * 20 + i) > 0 ? '#ffd84d' : '#ff8a3d') : '#931a30', LINE - 2); } box(955, mix(900, 1130, hot), 90, 60, 22, '#2b1c33', LINE - 2); box(230, 1385, 90, 40, 14, '#2b1c33', 0); box(760, 1385, 90, 40, 14, '#2b1c33', 0); };
const PARTY = (x, y, a, k = 1) => { G.save(); G.translate(x, y); G.rotate(a); G.scale(k, k); box(-230, -160, 460, 320, 12, '#fffaf0', LINE - 1); box(-34, -190, 68, 60, 12, '#e8325a', LINE - 3); say('DINNER PARTY', 0, -64, 72, INK, 'Caveat'); say('Thursday', 0, 20, 78, '#e8325a', 'Caveat'); say("I'M COOKING", 0, 106, 80, INK, 'Caveat'); G.restore(); };
const BREAD = { x: 540, y: 1190, lid: 0.30, smile: 0.5, lh: [-1.35, 0.3], rh: [1.35, 0.3] };

/** What he is made of. k: 0 loose and dancing, 1 lined up and stiff. */
function strands(t, k, a) {
  for (let i = 0; i < 7; i++) {
    const cx = 150 + i * 130, p = snap(t - a - i * 0.03); if (p <= 0) continue; const loose = 1 - k, pts = [];
    for (let j = 0; j <= 16; j++) { const v = j / 16; pts.push([cx + loose * (70 * Math.sin(v * 7 + t * 7 + i * 1.7) + 60 * (rnd(i) - 0.5)), 1170 - 560 * v * p + loose * 60 * Math.sin(t * 6 + i)]); }
    const c = k > 0.5 ? '#bcd8f0' : ['#ffd84d', '#ffb35c', '#fff3b0'][i % 3]; trace(pts, false); line(98); trace(pts, false); line(72, c);
    const [x, y] = pts[13]; for (const d of [-1, 1]) { oval(x + d * 17, y, 15, 17); G.fillStyle = '#fff'; G.fill(); line(6); oval(x + d * 17 + 2, y, 6, 7); G.fillStyle = INK; G.fill(); } G.beginPath(); if (k > 0.5) { G.moveTo(x - 16, y + 40); G.lineTo(x + 16, y + 40); } else G.arc(x, y + 28, 18, 0.1, 3.04); line(8);
    if (k > 0.5) { G.beginPath(); G.moveTo(x + 40, pts[9][1]); G.lineTo(x + 70, pts[9][1] - 60); G.lineTo(x + 26, y - 20); line(14); }
  }
}

const LIST = [
  ['look', 0, function look(t) { // one picture: her and the mirror, then who she is asking
    const l = L(0), m = part(0), n = L(1), e = over(1), back = ease(t, over(0) - 0.10, n + 0.10);
    camera(mix(1.16, 0.96, back), mix(300, 560, back), 890, () => {
      now('old'); LOOK.set('spa', t);
      place(300, 1190, 0.88, () => {
        actor('bread', t, [[0, { ...BREAD, turban: 1, lid: 0.55, lx: -0.7, smile: 0.7, rot: 0.05, lh: [-1.30, 0.62], lg: 'fist', rh: [1.0, 0.92] }], [l, { lx: 0.1, lid: 0.35, br: 0.8, rot: -0.05, bend: -0.05 }], [m(0.6), { smile: 1.0, lid: 0.5 }], [over(0) + 0.05, { lx: 0.9, lid: 0.35, rot: 0.04, bend: 0.03 }], [e + 0.05, { smile: -0.2, lid: 0.1, bh: 0.5 }]], { held: (_b, [x, y]) => mirror(x - 14, y - 130, -0.12) }); crumbs(540, 760, t, 5);
      });
      place(mix(1500, 850, back), 1200, 0.88, () => actor('pip', t, [[0, { ...PIP, lid: 0.30, lx: -0.8, smile: 0, lh: [-0.95, 0.1], rh: [0.95, 0.1] }], [n, { lid: 0.48, smile: -0.2 }], [e, { lid: 0.42 }]]));
    });
  }],
  ['night', () => L(2) - 0.05, function night(t) {
    const l = L(2), m = part(2);
    camera(1.14, 540, 870, () => { now('old'); LOOK.set('spa', t); actor('bread', t, [[l - 0.2, { ...BREAD, turban: 1 }], [l, { sq: 0.12, bh: 0.8, lid: 0, ba: 0.35, mw: 1.3, loud: 1.25, smile: -0.6, lh: [-1.5, 0.7], rh: [1.5, 0.7] }], [m(0.55), { rot: 0.08, lh: [-0.45, 0.16], rh: [1.25, 0.50] }]]); crumbs(540, 700, t, 9); }, 5, t);
  }],
  ['slept', () => L(3) - 0.05, function slept(t, q) {
    const l = L(3), m = part(3);
    camera(1.18, 540, 860, () => { LOOK.set('sack', t); actor('pip', t, [[l - 0.2, { ...PIP, sq: -0.1 }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.7, smile: -0.4, lh: [-1.45, 0.75], rh: [1.45, 0.75] }], [m(0.60), { rot: 0.09, lx: 0.8, rh: [1.5, 0.52], rg: 'point' }]]); void q; }, 6, t);
  }],
  ['spa', () => L(4) - 0.05, function spa(t, q) {
    const l = L(4), m = part(4);
    camera(1.04 + 0.06 * q, 540, 880, () => { now('old'); fridge(t); actor('bread', t, [[l - 0.2, { ...BREAD, turban: 1, mask: 1, lid: 0.9, smile: 0.8 }], [l, { rot: -0.08, lh: [-1.35, 0.85], rh: [1.35, 0.35], smile: 0.9 }], [m(0.45), { rot: 0.07, lh: [-1.3, 0.35], rh: [1.0, 0.88] }], [m(0.8), { sq: 0.06, rh: [1.4, 0.95] }]]); for (let i = 0; i < 4; i++) { const u = (t * 0.35 + i / 4) % 1; G.save(); G.globalAlpha = 0.65 * (1 - u); oval(200 + i * 230, 1120 - 260 * u, 90, 46); G.fillStyle = '#fff'; G.fill(); G.restore(); } });
  }],
  ['milk', () => L(5) - 0.05, function milk(t, q) {
    const l = L(5), m = part(5);
    camera(1.10 + 0.05 * q, 540, 870, () => {
      LOOK.set('pip', t);
      if (t < m(0.36)) place(860, 1190, 0.78, () => actor('milk', t, [[l - 0.2, { x: 540, y: 1190, lid: 0.45, smile: 0.7, lx: -0.6, ...HIP }], [l + 0.1, { rh: [1.3, 0.8], rg: 'open' }]]));
      place(t < m(0.36) ? 370 : mix(370, 540, snap(t - m(0.36))), 1190, 0.98, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.10, lx: 0.8, mw: 1.3, loud: 1.25, rh: [1.3, 0.55], rg: 'point' }], [m(0.36), { lx: 0, rh: [1.4, 0.7], rg: 'open', lh: [-1.4, 0.7], ba: 0.3, rot: -0.05 }], [m(0.72), { sq: 0.12, rot: 0.06, lh: [-1.5, 0.95], rh: [1.5, 0.95] }]]));
    }, 4, t);
    if (t > m(0.5)) note(['fridge = stale faster'], t, m(0.5), 540, 270);
  }],
  ['whoareyou', () => L(6) - 0.12, function whoAreYou(t, q) { // he has never seen the staff
    const l = L(6);
    camera(1.18 + 0.05 * q, 540, 860, () => { now('old'); LOOK.set('spa', t); actor('bread', t, [[l - 0.3, { ...BREAD, turban: 1, lid: 0.45, lx: -0.6 }], [l, { rot: -0.06, bend: -0.05, lid: 0.5, br: 1.0, smile: -0.2, rh: [1.35, 0.45], rg: 'open' }]]); });
  }],
  ['imthechef', () => L(7) - 0.06, function imthechef(t, q) { // and there is a dinner to cook
    const l = L(7), m = part(7);
    camera(1.12 + 0.05 * q, 540, 860, () => { LOOK.set('mint', t); PARTY(230, 330, -0.05, 0.9); actor('pip', t, [[l - 0.2, { ...PIP, rg: 'fist', rh: [1.3, 0.42] }], [l, { sq: 0.12, mw: 1.3, loud: 1.3, bh: 0.6, smile: 0.7, rh: [1.4, 0.62] }], [m(0.5), { rot: -0.05, lx: -0.7, ly: 0.5, lh: [-1.15, 0.72], lg: 'point' }]], { held: (_b, _l, [x, y]) => ladle(x, y, 0.16 + 0.08 * Math.sin(t * 7), 0.95) }); });
  }],
  ['ridiculous', () => L(8) - 0.10, function ridiculous(t, q, s) { // and there it goes
    const l = L(8), e = over(8), fall = t - e - 0.10; lost = fall > 0 ? 0 : 1;
    camera(1.20 + 0.06 * q, 540, 860, () => {
      now('old'); LOOK.set('spa', t);
      const b = actor('bread', t, [[s - 0.2, { ...BREAD, turban: 1, lid: 0.45 }], [l, { lid: 0.5, br: 1.1, lx: 0.3, smile: -0.2, rot: -0.05 }], [e + 0.10, { br: 0, lid: 0.2, lx: 0.7, ly: 0.2 }], [e + 0.34, { ly: -1, lx: 0.5, bh: 0.2 }]]);
      if (fall > 0) { const [x, y] = b.at(0.36, 0.77), Y = Math.min(1180, y - 90 * Math.sin(Math.min(1, fall * 6) * 3.1) * 0.4 + 1500 * fall * fall); G.save(); G.translate(x + 60 * fall, Y); G.rotate(Y < 1180 ? fall * 9 : 0.1); G.beginPath(); G.moveTo(-44, 5); G.quadraticCurveTo(0, -20, 44, 5); line(26); G.restore(); }
    });
  }],
  ['eyebrow', () => L(9) - 0.05, function eyebrow(t, q) {
    const l = L(9); lost = 0;
    camera(1.24 + 0.08 * q, 540, 860, () => { now('old'); LOOK.set('spa', t); actor('bread', t, [[l - 0.2, { ...BREAD, turban: 1, lid: 0.1, lx: 0.5, ly: -0.9 }], [l, { rh: [0.72, 0.72], rg: 'open', ba: 0.4, bh: 0.5, smile: -0.4, lid: 0 }], [over(9), { lx: 0, ly: 0, sq: -0.05 }]]); }); lost = 1;
  }],
  ['bendy', () => L(10) - 0.05, function bendy(t, q) {
    const m = part(10);
    camera(1.0 + 0.05 * q, 540, 880, () => { LOOK.set('onion', t); rays(540, 860, t, '#ffc53d', '#ffb01f'); strands(t, 0, m(0.0)); }); say('FRESH', 540, 330, 180 * snap(t - m(0.05)), '#fff', 'Lilita', 56);
  }],
  ['was', () => L(11) - 0.10, function was(t, q) {
    const l = L(11), m = part(11);
    camera(1.16 + 0.05 * q, 540, 870, () => { now('old'); LOOK.set('love', t); lost = 0; const b = actor('bread', t, [[l - 0.3, { ...BREAD, turban: 1, lid: 0.5, lx: -0.8, ly: 0.6 }], [l, { rot: -0.10, bend: -0.16, lh: [-1.4, 0.7], rh: [1.3, 0.3] }], [m(0.55), { rot: 0.10, bend: 0.20, smile: 0.9 }], [over(11), { bend: 0.24, sq: -0.04, lid: 0, bh: 0.7, smile: -0.8 }]]); lost = 1; if (t > over(11)) { const [x, y] = b.at(-1, 0.4); say('CRACK', x + 90, y - 190, 120 * snap(t - over(11)), '#fff', 'Lilita', 42); } });
  }],
  ['stiff', () => L(12) - 0.05, function stiff(t, q) {
    const m = part(12), k = clamp(snap(t - m(0.42)), 0, 1.1);
    camera(1.0 + 0.05 * q, 540, 880, () => { if (t < m(0.42)) { LOOK.set('onion', t); rays(540, 860, t, '#ffc53d', '#ffb01f'); } else { LOOK.set('cold', t); } strands(t, k, m(0) - 1); if (t > m(0.42)) snow(t); }, 12 * Math.exp(-8 * Math.max(0, t - m(0.42))) * (t > m(0.42)), t);
    if (t > m(0.42)) say('COLD', 540, 356, 200 * snap(t - m(0.42)), '#3aa8f0', 'Lilita', 56);
  }],
  ['posture', () => L(13) - 0.12, function posture(t, q) {
    const l = L(13), m = part(13); lost = 0;
    camera(1.14 + 0.05 * q, 540, 870, () => { now('old'); LOOK.set('spa', t); actor('bread', t, [[l - 0.3, { ...BREAD, turban: 1, sq: 0.10, lid: 0.35, lh: [-1.1, 0.08], rh: [1.1, 0.08] }], [m(0.6), { lx: 0.6, lid: 0.45, smile: 0.1 }]]); }); lost = 1;
  }],
  ['toaster', () => L(14) - 0.05, function toaster(t, q) {
    const l = L(14), m = part(14);
    camera(0.98, 620, 870, () => { LOOK.set('chop', t); place(420, 1190, 1.0, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, bh: 0.6, mw: 1.35, loud: 1.35, lh: [-1.4, 0.9], rh: [1.2, 0.4] }], [m(0.4), { rot: 0.14, bend: 0.10, lx: 0.9, rh: [1.55, 0.45], rg: 'point' }]])); place(980, 1240, 0.42, () => { toasterBack(); toasterFront(t, 0); }); }, 6, t);
  }],
  ['what', () => L(15) - 0.04, function what(t, q) {
    const l = L(15); lost = 0;
    camera(1.22 + 0.10 * q, 540, 860, () => { now('old'); LOOK.set('spa', t); actor('bread', t, [[l - 0.2, { ...BREAD, turban: 1 }], [l, { sq: 0.14, lid: 0, bh: 0.9, ba: 0.5, mw: 1.4, loud: 1.35, smile: -0.8, lh: [-1.4, 0.85], rh: [1.4, 0.85] }]]); }, 6, t); lost = 1;
  }],
  ['twenty', () => over(15) + 0.10, function twenty(t, q, s) { // down he goes, and up he comes
    const l = L(16), m = part(16), up = l - 0.10, hot = t < up ? 1 : 0, y = t < up ? mix(1500, 1560, clamp((t - s) / (up - s))) : mix(1560, 1010, snap(t - up)) - 40 * Math.abs(Math.sin((t - up) * 9)) * (t > up + 0.2);
    camera(1.0 + 0.05 * q, 540, 880, () => {
      LOOK.set(hot ? 'chop' : 'love', t); if (!hot) { rays(540, 700, t, '#ffd84d', '#ff8a3d'); confetti(t + 2, up, 24); } now(hot ? 'old' : 'toast');
      place(540, 1170, 0.86, () => { toasterBack(); });
      G.save(); if (hot) { G.beginPath(); G.rect(-200, -400, 1500, 1260); G.clip(); } actor('bread', t, [[s - 0.2, { ...BREAD, y, lid: 0, bh: 0.9, smile: -0.9, lh: [-1.1, 0.95], rh: [1.1, 0.95] }], [up, { sq: 0.18, smile: 1.2, mw: 1.35, loud: 1.3, bh: 0.7, lh: [-1.5, 1.1], rh: [1.5, 1.1] }], [m(0.45), { rot: -0.10, lh: [-1.3, 0.5], rh: [1.5, 1.15] }], [m(0.75), { rot: 0.10, lh: [-1.5, 1.15], rh: [1.3, 0.5] }]], { y, shake: hot ? 6 : 0 }); G.restore();
      place(540, 1170, 0.86, () => { toasterFront(t, hot); }); if (hot) for (let i = 0; i < 4; i++) { G.beginPath(); for (let j = 0; j <= 8; j++) G.lineTo(270 + i * 180 + 22 * Math.sin(j + t * 9 + i), 740 - j * 46); G.save(); G.globalAlpha = 0.6; line(24, '#fff'); G.restore(); }
    }, hot ? 6 : 12 * Math.exp(-7 * (t - up)), t);
  }],
  ['until', () => L(17) - 0.08, function until(t, q) {
    const l = L(17);
    camera(1.18 + 0.05 * q, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, lid: 0.45, smile: 0.1, ...HIP }], [l, { lid: 0.5, br: 0.8, rot: -0.05 }]]); });
  }],
  ['ohno', () => over(17) + 0.10, function ohNo(t, q, s) {
    const l = L(18), g = s + 0.36;
    camera(1.12 + 0.10 * q, 540, 870, () => { now(t < g ? 'toast' : 'old'); LOOK.set(t < g ? 'love' : 'spa', t); actor('bread', t, [[s - 0.2, { ...BREAD, lid: 0.1, smile: 1.2, bh: 0.5, lh: [-1.4, 0.95], rh: [1.4, 0.95] }], [g, { smile: -0.4, lid: 0.35, ba: 0.5, sq: -0.08, bh: 0.1, lh: [-1.1, 0.2], rh: [1.1, 0.2] }], [l, { ly: -0.8 }]]); if (t > g) crumbs(540, 720, t, 8); });
  }],
  ['backin', () => L(19) - 0.05, function backIn(t, q) {
    const l = L(19), m = part(19);
    camera(0.96 + 0.08 * q, 560, 880, () => { now('old'); LOOK.set('chop', t); place(850, 1290, 0.60, () => { toasterBack(); toasterFront(t, 0); }); place(400, 1210, 0.98, () => actor('bread', t, [[l - 0.2, { ...BREAD }], [l, { rot: 0.16, bend: 0.12, sq: 0.10, lid: 0, bh: 0.7, ba: 0.5, mw: 1.4, loud: 1.35, smile: -0.9, lx: 0.9, lh: [-1.2, 0.9], rh: [1.55, 0.42] }], [m(0.5), { rot: 0.24, sq: 0.14, rh: [1.6, 0.55] }]])); crumbs(430, 700, t, 9); }, 8, t);
  }],
  ['listen', () => L(20) - 0.05, function listen(t, q) {
    const l = L(20), m = part(20), two = t > m(0.58);
    camera(0.98 + 0.04 * q, 560, 880, () => { LOOK.set('pip', t); place(two ? 330 : 330, 1210, 0.92, () => actor('pip', t, [[l - 0.2, { ...PIP }], [l, { sq: 0.12, mw: 1.3, loud: 1.25, lh: [-1.4, 0.85], rh: [1.4, 0.85] }], [m(0.18), { lx: 0.7, rh: [1.42, 0.60], rg: 'point', lh: [-1.0, 0.2] }], [m(0.58), { rh: [1.45, 0.42] }]])); });
    const card = (y, a, c, big, small) => { if (t < a) return; const k = snap(t - a); G.save(); G.translate(765, y); G.rotate(-0.03); G.scale(k, k); box(-265, -140, 530, 280, 36, INK, 0); box(-275, -152, 530, 280, 36, c, LINE); say(big, -10, -30, 104, '#fff', 'Lilita', 30); say(small, -10, 78, 92, '#fff', 'Caveat'); G.restore(); };
    card(480, m(0.22), '#ff8a3d', 'COUNTER', 'a few days'); card(830, m(0.60), '#3f8cff', 'FREEZER', 'longer');
  }],
  ['stops', () => L(21) - 0.08, function stops(t, q) {
    const l = L(21), m = part(21);
    camera(1.12 + 0.05 * q, 540, 870, () => { now('old'); LOOK.set('spa', t); actor('bread', t, [[l - 0.2, { ...BREAD, lid: 0.35, ba: 0.3, smile: -0.1 }], [l, { rot: 0.06, bend: 0.05, lid: 0.2, br: 0.8, lx: -0.5, rh: [1.1, 0.16], rg: 'fist' }], [m(0.75), { bh: 0.6, smile: 0.3 }]]); });
  }],
  ['pretty', () => L(22) - 0.06, function pretty(t, q) {
    const l = L(22); camera(1.18 + 0.03 * q, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.2, { ...PIP, lid: 0.2 }], [l, { rot: 0.06, smile: 0.7, lid: 0.3, rh: [1.35, 0.5], lh: [-1.35, 0.5] }]]); });
  }],
  ['botox', () => L(23) - 0.28, function botox(t, q, s) {
    const l = L(23);
    camera(1.16 + 0.12 * q, 540, 860, () => { now('old'); LOOK.set('spa', t); actor('bread', t, [[s - 0.2, { ...BREAD, lid: 0.45, lx: 0.8, ly: 0.7, smile: 0 }], [l, { lx: 0, ly: 0, lid: 0.35, br: 1.0, smile: 0.8 }], [over(23), { lid: 0.45, smile: 1.1 }]]); });
  }],
  ['door', () => over(23) + 0.16, function door(t, q, s) { // a freezer door, a wait
    const l = L(24), shut = snap(t - s - 0.04);
    camera(1.0 + 0.04 * q, 540, 880, () => {
      LOOK.set('mint', t); box(300, 90, 760, 1330, 60, '#f6f9ff', LINE + 5); box(mix(980, 350, clamp(shut)), 600, 44, 420, 22, '#c5d3ee', LINE); say('FREEZER', 690, 330, 130, '#3f8cff'); G.save(); G.translate(690, 470); for (let i = 0; i < 3; i++) { G.rotate(1.047); G.beginPath(); G.moveTo(-60, 0); G.lineTo(60, 0); line(18, '#3f8cff'); } G.restore();
      if (t > s + 0.42) note(['one night', 'later'], t, s + 0.42, 690, 640);
      place(210, 1250, 0.74, () => actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.35, lx: 0.8, lh: [-1.0, 0.1], rh: [1.0, 0.1] }], [l, { rh: [1.32, 0.62], rg: 'fist', rot: 0.06, bh: 0.4 }]]));
    }, 14 * Math.exp(-8 * Math.max(0, t - s - 0.08)) * (t > s + 0.08), t);
  }],
  ['furious', () => over(24) + 0.08, function furious(t, q) { // nothing moves but the mouth
    const l = L(25); now('ice'); const rest = G.save; void rest;
    camera(1.10 + 0.10 * q, 540, 880, () => { fridge(t, 1); snow(t); actor('bread', t, [[0, { ...BREAD, lid: 0.02, smile: 0.9, bh: 0.7, lh: [-1.2, 0.2], rh: [1.2, 0.2] }]], { sq: 0, rot: 0 }); void l; }); now('old');
  }],
  ['oldloaf', () => over(25) + 0.16, function theOldLoaf(t, q, s) {
    const l = L(26), e = over(26), k = ease(t, s + 0.10, s + 0.55);
    camera(mix(0.90, 1.02, q), 560, 880, () => { fridge(t, 1); snow(t); now('ice'); place(200, 1190, 0.80, () => actor('bread', t, [[0, { ...BREAD, lid: 0.02, smile: 0.9, bh: 0.7, lx: 0.9, lh: [-1.2, 0.2], rh: [1.2, 0.2] }]], { sq: 0, rot: 0 })); now('old'); place(mix(1500, 730, k), 1190, 0.94, () => actor('oldloaf', t, [[s - 0.2, { x: 540, y: 1190, lid: 0.45, ba: 0.3, smile: -0.2, lx: -0.6, rot: -0.08, lh: [-1.2, 0.3], rh: [1.3, 0.2] }], [l, { lid: 0.25, bh: 0.5, lx: 0, lh: [-1.35, 0.55], rot: 0.04 }], [e, { lid: 0.1, smile: 0.4 }]])); });
  }],
  ['no', () => L(27) - 0.32, function no(t, q, s) { // the door stays shut. Somebody in there would like to discuss it
    const l = L(27), e = over(27), knock = [e + 0.55, e + 0.80].reduce((k, a) => k + spring(t - a, 1, 40, 14), 0);
    camera(1.10 + 0.06 * ease(t, s, END), 540, 850, () => {
      LOOK.set('mint', t); G.save(); G.translate(9 * knock, 0); box(180, 40, 720, 1380, 60, '#f6f9ff', LINE + 5); box(806, 560, 44, 420, 22, '#c5d3ee', LINE); say('FREEZER', 520, 300, 140, '#3f8cff'); G.restore();
      for (let i = 0; i < 6; i++) { const u = (t * 0.6 + i / 6) % 1, side = i % 2 ? 1 : -1; G.save(); G.globalAlpha = 0.75 * (1 - u); oval(540 + side * (370 + 120 * u), 1180 - 160 * (i % 3) - 60 * u, 34 + 46 * u, 26 + 34 * u); G.fillStyle = '#fff'; G.fill(); G.restore(); }
      actor('pip', t, [[s - 0.2, { ...PIP, lid: 0.02, bh: 0.7, smile: -0.3, lh: [-1.55, 0.62], rh: [1.55, 0.62] }], [l - 0.05, { lid: 0.46, bh: 0, ba: -0.12, smile: -0.35 }], [e + 0.58, { ly: -0.9, lx: 0.5, lid: 0.15, sq: 0.05 }], [e + 1.15, { ly: 0, lx: 0, lid: 0.6, sq: 0 }]]);
    });
  }],
];
roll(LIST);
