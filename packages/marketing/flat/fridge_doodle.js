/** Midnight. He was here five minutes ago, and the fridge has had enough. */
/* global W, H, G, L, lerp, ease, track, held, voice, blink, settle, clamp, Pad, words, person, INK */
const [here, change, mustard, cheese, older] = L;
const HOT = mustard.words.at(-1).at, BURN = older.words.at(-1).at, HIT = older.at + older.dur;
const CUT = { change: change.at - 0.10, mustard: mustard.at - 0.08, cheese: cheese.at - 0.12, older: older.at - 0.10, end: HIT + 0.10 };
window.END = window.TIMING.end;
const SKIN = '#f3b083', SHIRT = '#ff6a3a', MINT = '#7fd6c4', NIGHT = '#28305f', GLOW = '#ffe98f';

function kitchen(g, p, light) {
  g.fillStyle = NIGHT; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1d2349'; g.fillRect(0, 1300, W, H);
  p.box(-60, 150, 420, 300, '#39427c', 12); p.line([[150, 160], [150, 440]], 10); p.oval(120, 310, 9, 9, INK, 4); p.oval(182, 310, 9, 9, INK, 4);
  p.box(70, 560, 190, 150, '#39427c', 12, 14); // the clock on the cooker knows what time it is
  g.font = '64px Lilita'; g.textAlign = 'center'; g.fillStyle = '#ff5d6c'; g.fillText('2:07', 165, 658);
  p.line([[-20, 1300], [W + 20, 1300]], 12);
  if (light > 0) { g.save(); g.globalAlpha = 0.92 * light; g.fillStyle = GLOW; g.beginPath(); g.moveTo(530, 640); g.lineTo(530, 1300); g.lineTo(-40, 1800); g.lineTo(-40, 1380); g.closePath(); g.globalAlpha = 0.28 * light; g.fill(); g.restore(); }
}

function bottle(p, x, y, s) {
  p.shape([[x - 42 * s, y], [x - 46 * s, y - 120 * s], [x - 24 * s, y - 160 * s], [x + 24 * s, y - 160 * s], [x + 46 * s, y - 120 * s], [x + 42 * s, y]], '#ffc928', p.w, true);
  p.shape([[x - 20 * s, y - 160 * s], [x - 7 * s, y - 225 * s], [x + 7 * s, y - 225 * s], [x + 20 * s, y - 160 * s]], '#e2402f', p.w, true);
  p.box(x - 30 * s, y - 96 * s, 60 * s, 52 * s, '#fff', p.w * 0.7, 10);
}

/** It has been in there so long it has grown a beard and an opinion. */
function wedge(p, x, y, s, { bite = 0, lid = 0.35, look = [-0.6, -0.4] } = {}) {
  for (const k of [-70, -42, -14, 14, 42, 70]) p.line([[x + k * s, y - 10 * s], [x + (k * 1.12) * s, y + (32 + (k % 3) * 5) * s]], p.w * 0.8, '#5fae7c');
  const top = bite ? [[4, -116], [18, -92], [42, -98], [52, -74], [76, -80]] : [[30, -128]]; // a mouthful gone, and it noticed
  p.shape([[-95, 0], [-95, -72], ...top, [95, -70], [95, 0]].map(([u, v]) => [x + u * s, y + v * s]), '#ffd84d', p.w, true);
  p.oval(x + 62 * s, y - 34 * s, 15 * s, 13 * s, '#e8ab23', p.w * 0.6); p.oval(x - 66 * s, y - 22 * s, 11 * s, 10 * s, '#e8ab23', p.w * 0.6);
  p.eyes(x - 26 * s, y - 48 * s, (bite ? 26 : 21) * s, { look, lid, skin: '#ffd84d', dot: bite ? 0.2 : 0.38 });
}

function fridge(g, p, x, y, s, { open = 1, talk = 0, look = [0, 0], lid = 0.5, mood = -0.7, brow = 0, food = true } = {}) {
  const q = (u) => u * s;
  p.box(x, y, q(470), q(1010), MINT, p.w, q(40));
  g.fillStyle = 'rgba(20,60,80,.16)'; g.fillRect(x + q(415), y + q(30), q(46), q(950));
  p.line([[x + q(8), y + q(350)], [x + q(462), y + q(350)]]);
  p.box(x + q(34), y + q(225), q(24), q(100), '#e9f7f2', p.w * 0.8, q(10));
  // Its face is the freezer door
  p.eyes(x + q(246), y + q(130), q(56), { look, lid, skin: '#5fb9a8' });
  for (const k of [-1, 1]) p.line([[x + q(246 + k * 100), y + q(52 - brow * 4)], [x + q(246 + k * 28), y + q(58 + brow * 22)]], p.w * 1.15);
  p.mouth(x + q(246), y + q(268), q(62), talk, mood);
  if (open > 0.02) {
    p.box(x + q(26), y + q(378), q(418), q(590), GLOW, p.w, q(18));
    for (const h of [560, 750]) p.line([[x + q(30), y + q(h)], [x + q(440), y + q(h)]], p.w * 0.8);
    if (food) { bottle(p, x + q(120), y + q(552), q(0.72)); wedge(p, x + q(305), y + q(744), q(0.78)); }
    const d = q(250) * open; // the door, swung out towards the edge of the picture
    p.shape([[x + q(444), y + q(372)], [x + q(444) + d, y + q(420)], [x + q(444) + d, y + q(1060)], [x + q(444), y + q(976)]], '#66c2b0', p.w, true);
  } else p.box(x + q(34), y + q(400), q(24), q(160), '#e9f7f2', p.w * 0.8, q(10));
}

const guy = (g, p, x, y, s, o) => person(p, x, y, s, { skin: SKIN, shirt: SHIRT, stubble: true, hearts: true, look: [0.7, 0], ...o });

const shots = {
  here(g, p, t) {
    const o = track(t, [0, 0], [0.05, 0], [0.24, 1, 'back']);
    kitchen(g, p, o);
    fridge(g, p, 500, 190, 1.16, { open: clamp(o, 0, 1.15), talk: voice(t, 'fridge'), look: [-0.8, 0.45], lid: blink(t, here.at + 0.75) ? 1 : track(t, [0.1, 0.85], [here.at, 0.48, 'back']), brow: 0.6 });
    guy(g, p, 215, 440, 1.09, { look: [0.8, 0.35], lid: 0.42, hand: { r: [lerp(545, 470, o), lerp(790, 850, o)] }, mood: 0 });
  },
  change(g, p, t) {
    g.fillStyle = NIGHT; g.fillRect(0, 0, W, H); g.fillStyle = GLOW; g.beginPath(); g.moveTo(W, 250); g.lineTo(380, 700); g.lineTo(380, H); g.lineTo(W, H); g.fill();
    const up = ease(t, change.at + change.dur * 0.55, change.at + change.dur * 0.75);
    guy(g, p, 470, 270, 2.95, { talk: voice(t, 'guy'), look: [lerp(0.75, -0.7, up), 0.1], lid: blink(t, CUT.change + 0.28) ? 1 : 0.46, brow: -0.8 * up, mood: 0.35 * up });
  },
  mustard(g, p, t) {
    const hot = ease(t, HOT - 0.1, HOT + 0.12), z = lerp(1, 1.12, hot);
    g.fillStyle = GLOW; g.fillRect(0, 0, W, H);
    if (hot > 0) { g.save(); g.translate(500, 830); g.rotate(t * 0.5); g.fillStyle = '#fff6c9'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -1500 * hot); g.lineTo(90, -1500 * hot); g.fill(); } g.restore(); }
    p.line([[-30, 420], [W + 30, 420]], 15); p.line([[-30, 1130], [W + 30, 1130]], 15);
    p.box(-40, 1130, W + 80, 46, '#fff', 13, 6);
    g.save(); g.translate(500, 1122); g.scale(z, z); g.translate(-500, -1122); bottle(p, 500, 1122, 2.5 * (1 + 0.05 * settle(t, HOT, 24, 7))); g.restore();
    if (hot > 0.5) for (const [x, y, r] of [[270, 640, 34], [760, 560, 42], [800, 940, 28], [225, 960, 26]]) { const k = r * (1 + 0.25 * Math.sin(t * 14 + x)); p.shape([[x, y - k], [x + k * 0.22, y - k * 0.22], [x + k, y], [x + k * 0.22, y + k * 0.22], [x, y + k], [x - k * 0.22, y + k * 0.22], [x - k, y], [x - k * 0.22, y - k * 0.22]], '#fff', 8, true); }
  },
  cheese(g, p, t) {
    g.fillStyle = NIGHT; g.fillRect(0, 0, W, H);
    const near = ease(t, CUT.cheese, CUT.cheese + 0.5);
    guy(g, p, 430, lerp(330, 300, near), lerp(1.75, 1.9, near), { talk: voice(t, 'guy'), look: [0.65, 0.95], lid: 0.22, brow: 0.7, lean: 0.12, mood: -0.4 });
    g.fillStyle = GLOW; g.fillRect(0, 1130, W, H); p.box(-40, 1130, W + 80, 46, '#fff', 13, 6);
    wedge(p, 745, 1125, 2.0, { look: [-0.7, -0.8], lid: blink(t, cheese.at + cheese.dur * 0.8) ? 1 : 0.4 });
  },
  older(g, p, t) {
    const hit = ease(t, BURN - 0.05, BURN + 0.1);
    g.fillStyle = hit > 0 ? '#e23b4e' : '#39427c'; g.fillRect(0, 0, W, H);
    const s = lerp(1.95, 2.15, ease(t, CUT.older, BURN)) + 0.12 * hit;
    fridge(g, p, 500 - 246 * s, 470 - 40 * s, s, { open: 0, talk: voice(t, 'fridge'), look: [lerp(-0.6, 0, hit), 0.2], lid: track(t, [BURN - 0.1, 0.5], [BURN, 0.28, 'back']), brow: 0.7 + 0.5 * hit });
  },
  end(g, p, t) {
    const bite = HIT + 0.62, up = track(t, [HIT + 0.34, 0], [bite, 1, 'back'], [bite + 0.14, 1], [bite + 0.36, 0.38]);
    g.fillStyle = NIGHT; g.fillRect(0, 0, W, H); g.fillStyle = GLOW; g.beginPath(); g.moveTo(W, 250); g.lineTo(380, 700); g.lineTo(380, H); g.lineTo(W, H); g.fill();
    const at = [lerp(900, 640, up), lerp(1250, 830, up)];
    guy(g, p, 450, 290, 2.5, { look: [t > bite + 0.7 ? 0.8 : lerp(0.7, 0, clamp(up * 2)), 0], lid: blink(t, HIT + 0.3) ? 1 : 0.5, brow: 0, mood: -0.6, chew: t > bite + 0.1 ? t : 0, hand: { r: at } });
    wedge(p, at[0] + 20, at[1] - 10, 1.35, { bite: t > bite + 0.08 ? 1 : 0, lid: 0, look: [0, -0.9] });
  },
};

window.seek = (time) => {
  const t = held(time, 15), g = G; // the pose; the line itself is redrawn half as often
  const name = t < CUT.change ? 'here' : t < CUT.mustard ? 'change' : t < CUT.cheese ? 'mustard' : t < CUT.older ? 'cheese' : t < CUT.end ? 'older' : 'end';
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  g.save();
  if (name === 'older' && t > BURN) g.translate(9 * Math.sin(t * 90) * Math.exp(-(t - BURN) * 9), 0);
  shots[name](g, new Pad(g, Math.floor(t * 8 + 1e-6)), t);
  g.restore();
  words(g, time);
};
