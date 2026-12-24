/** He only wants the oven temperature. The recipe would like to start with the autumn her grandmother left Gerald. */
/* global W, H, G, L, lerp, ease, track, held, voice, blink, settle, rng, Pad, person, face, words, type, bubble, prop, INK */
const PAGE = '#fff6df', WALL = '#5fb3a1', TILE = '#53a392', TOP = '#f0dcb4', WOOD = '#c98a4b', SEPIA = '#e9b872';
const COOK = { skin: '#c98d63', shade: '#b27749', shirt: '#f4f1ea', hair: 'curls', hairColor: '#2a1a22', pants: '#4a5a8a' };

function cupboards(g, p, w, h, y) {
  g.fillStyle = WOOD; g.fillRect(0, y, w, h - y);
  for (const [a, b, knob] of [[50, w / 2 - 25, w / 2 - 85], [w / 2 + 25, w - 50, w / 2 + 85]]) { p.box(a, y + 105, b - a, h, '#bf7f40', 8, 26); p.oval(knob, y + 390, 21, 21, '#f0dcb4', 7); }
}
/** The kitchen, in any shape: the counter runs along `y`. */
function kitchen(g, p, w, h, y) {
  g.fillStyle = WALL; g.fillRect(0, 0, w, h);
  g.strokeStyle = TILE; g.lineWidth = 8;
  g.beginPath(); for (let x = 90; x < w; x += 180) { g.moveTo(x, 0); g.lineTo(x, y); } for (let v = y - 170; v > 0; v -= 170) { g.moveTo(0, v); g.lineTo(w, v); } g.stroke();
  cupboards(g, p, w, h, y);
  p.box(-40, y - 8, w + 80, 58, TOP, 12, 8);
}
function oven(g, p, x, y, s, { lit = 0, hat = false } = {}) {
  const q = (u) => u * s;
  p.box(x, y, q(460), q(520), '#f6f3ee', p.w, q(24));
  p.line([[x + q(6), y + q(110)], [x + q(454), y + q(110)]], p.w * 0.8);
  for (const k of [80, 180, 280, 380]) p.oval(x + q(k), y + q(56), q(25), q(25), '#d9d4ca', p.w * 0.7);
  g.save(); p.box(x + q(60), y + q(205), q(340), q(210), '#33202b', p.w, q(20)); g.globalAlpha = lit; p.box(x + q(60), y + q(205), q(340), q(210), '#ff9a3c', p.w, q(20)); g.restore();
  p.line([[x + q(90), y + q(160)], [x + q(370), y + q(160)]], p.w * 1.7);
  if (hat) { p.oval(x + q(230), y - q(12), q(150), q(24), '#4a2f3a', p.w * 0.9); p.shape([[x + q(135), y - q(18)], [x + q(140), y - q(130)], [x + q(230), y - q(168)], [x + q(320), y - q(130)], [x + q(325), y - q(18)]], '#4a2f3a', p.w * 0.9); p.line([[x + q(138), y - q(42)], [x + q(322), y - q(42)]], q(26), '#e2402f'); } // Gerald's
}
/** Printed on the page, so a post does not count it as something to read. */
const label = (draw) => (typeof prop === 'function' ? prop(draw) : draw());
/** The recipe: a loved page, stained, one corner folded, and in no hurry. (x, y) is the middle of its foot, s = 1 stands 760 tall. */
function recipe(g, p, x, y, s, { talk = 0, look = [-0.5, 0.2], lid = 0.45, mood = 0.1, brow = 0, lean = 0, hand = [0, 0] } = {}) {
  const q = (u) => u * s;
  g.save(); g.translate(x, y); g.rotate(lean); g.translate(-x, -y);
  const L0 = x - q(265), T = y - q(760);
  p.shape([[L0, T], [L0 + q(430), T], [L0 + q(530), T + q(100)], [L0 + q(530), y], [L0, y]], PAGE, p.w, true);
  p.shape([[L0 + q(430), T], [L0 + q(430), T + q(100)], [L0 + q(530), T + q(100)]], '#e8d6a8', p.w * 0.8, true);
  g.fillStyle = 'rgba(214,150,60,.35)'; g.beginPath(); g.ellipse(L0 + q(425), y - q(120), q(66), q(56), 0.4, 0, 7); g.fill(); // butter
  g.fillStyle = '#c2452d'; label(() => { g.font = `${q(56)}px Lilita`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('Banana Bread', L0 + q(52), T + q(94)); });
  for (const [v, a, b] of [[560, 60, 450], [610, 60, 380], [660, 60, 430], [708, 60, 300]]) p.line([[L0 + q(a), T + q(v)], [L0 + q((a + b) / 2), T + q(v + 6)], [L0 + q(b), T + q(v)]], p.w * 0.6, '#b9a988');
  face(p, x + q(6), T + q(268), q(74), { talk, look, lid, lids: '#ecdcae', mood, brow });
  for (const k of [-1, 1]) { const up = hand[k < 0 ? 0 : 1], a = [x + k * q(262), y - q(330)], c = [x + k * q(lerp(330, 360, up)), y - q(lerp(130, 560, up))]; p.line([a, [x + k * q(385), y - q(lerp(270, 380, up))], c], p.w * 1.3); p.oval(...c, q(27), q(25), PAGE, p.w * 0.9); }
  g.restore();
}
/** Her memories: everything goes the colour of tea, and leaves come down. */
function autumn(g, p, w, h, t) {
  g.fillStyle = SEPIA; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d99a52'; g.beginPath(); g.moveTo(0, h * 0.62); g.quadraticCurveTo(w * 0.35, h * 0.5, w, h * 0.66); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  const r = rng(5);
  for (let i = 0; i < 16; i++) {
    const [a, b, c, d] = [r(), r(), r(), r()], y = ((b + t * (0.14 + 0.10 * c)) % 1.1) * h - 60, x = a * w + 70 * Math.sin(t * 2.2 + i * 2), k = 26 + 22 * d;
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 2 + i) + i);
    p.shape([[0, -k * 1.3], [k * 0.8, -k * 0.2], [k * 0.3, k * 0.9], [-k * 0.3, k * 0.9], [-k * 0.8, -k * 0.2]], ['#c2452d', '#e2782f', '#a85a24'][i % 3], 8); p.line([[0, -k], [0, k * 1.5]], 6);
    g.restore();
  }
}
/** Gerald, in the only photograph she kept. */
function gerald(p, x, y, s) {
  const q = (u) => u * s;
  p.box(x - q(190), y - q(240), q(380), q(480), '#8a5a2e', p.w, q(12)); p.box(x - q(150), y - q(200), q(300), q(400), '#f3dfb5', p.w * 0.8, q(8));
  p.shape([[x - q(120), y + q(200)], [x - q(100), y + q(110)], [x, y + q(80)], [x + q(100), y + q(110)], [x + q(120), y + q(200)]], '#6b5a55', p.w * 0.9, true);
  p.oval(x, y - q(10), q(88), q(100), '#e9c08f');
  p.eyes(x, y - q(30), q(27), { look: [0, 0.1], lid: 0.45, skin: '#d5a872' });
  p.shape([[x - q(66), y + q(38)], [x - q(20), y + q(14)], [x, y + q(24)], [x + q(20), y + q(14)], [x + q(66), y + q(38)], [x, y + q(46)]], '#4a2f3a', p.w * 0.6);
  p.oval(x, y - q(96), q(122), q(18), '#4a2f3a', p.w * 0.8); p.shape([[x - q(76), y - q(98)], [x - q(70), y - q(172)], [x + q(70), y - q(172)], [x + q(76), y - q(98)]], '#4a2f3a', p.w * 0.8); p.line([[x - q(72), y - q(112)], [x + q(72), y - q(112)]], q(15), '#e2402f'); // the band we meet again
}

if (L.length) { // ── The film ──
  const [ask, fall, number, butter, bake, hush] = L;
  const CUT = [ask, fall, number, butter, bake, hush].map((l) => l.at - 0.09);
  const LEFT = fall.words.at(-1).at, LOUD = number.words.at(-1).at, OVER = hush.at + hush.dur;
  window.END = window.TIMING.end;
  const shots = [
    (g, p, t) => {
      kitchen(g, p, W, H, 1230);
      person(p, 245, 420, 1.12, { ...COOK, talk: voice(t, 'cook'), look: [0.8, 0.1], lid: 0.3, brow: 0.3 });
      cupboards(g, p, W, H, 1230); p.box(-40, 1222, W + 80, 58, TOP, 12, 8);
      recipe(g, p, 752, 1226, 0.82, { look: [-0.7, 0], lid: blink(t, 1.15) ? 1 : 0.5 });
    },
    (g, p, t) => {
      autumn(g, p, W, H, t);
      const far = ease(t, CUT[1], CUT[1] + 0.8);
      recipe(g, p, 540, 1330, lerp(1.28, 1.36, far), { talk: voice(t, 'recipe'), look: [lerp(-0.2, 0.7, far), -0.75], lid: 0.42, mood: 0.8, brow: -0.8, lean: 0.03 * Math.sin(t * 2), hand: [0, ease(t, LEFT - 0.5, LEFT - 0.1)] });
    },
    (g, p, t) => {
      const hit = ease(t, LOUD - 0.05, LOUD + 0.08);
      g.fillStyle = hit > 0 ? '#e2402f' : WALL; g.fillRect(0, 0, W, H);
      person(p, 470, 260 - 30 * hit, 2.5 + 0.25 * hit, { ...COOK, talk: voice(t, 'cook') * (1 + 0.4 * hit), look: [0.5, 0], lid: lerp(0.35, 0.05, hit), brow: 1.3, mood: -1 });
    },
    (g, p, t) => {
      autumn(g, p, W, H, t);
      gerald(p, 540, 430 + 26 * settle(t, CUT[3], 18, 5), 1.08);
      recipe(g, p, 540, 1570, 1.08, { talk: voice(t, 'recipe'), look: [0, -0.95], lid: 0.35, mood: -0.3, brow: -0.6 });
    },
    (g, p, t) => {
      g.fillStyle = WALL; g.fillRect(0, 0, W, H);
      const near = ease(t, CUT[4], bake.at + bake.dur);
      person(p, 450, 280, 2.45 + 0.2 * near, { ...COOK, talk: voice(t, 'cook'), look: [0.7, 0.05], lid: lerp(0.35, 0.58, near), brow: lerp(0.4, 1, near), mood: -0.3 });
    },
    (g, p, t) => {
      kitchen(g, p, W, H, 1230);
      oven(g, p, 34, 764, 0.9, { lit: 0.55 + 0.3 * Math.sin(t * 5), hat: t > OVER - 0.05 });
      if (t > OVER - 0.05 && t < OVER + 0.05) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
      recipe(g, p, 766, 1226, 0.8, { talk: voice(t, 'recipe'), look: [track(t, [CUT[5], 0], [hush.at - 0.1, 0], [hush.at + 0.1, 0.9, 'back'], [OVER + 0.2, 0.9], [OVER + 0.34, -0.9]), 0], lid: t < hush.at - 0.12 ? 0.02 : 0.3, mood: -0.6, brow: t < hush.at - 0.12 ? -1.2 : 0.2 });
    },
  ];
  window.seek = (time) => {
    const t = held(time, 15), g = G, i = Math.max(0, CUT.findLastIndex((c) => t >= c));
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.save();
    if (i === 2 && t > LOUD) g.translate(10 * Math.sin(t * 90) * Math.exp(-(t - LOUD) * 8), 0);
    shots[i](g, new Pad(g, Math.floor(t * 8 + 1e-6)), t);
    g.restore(); words(g, time);
  };
}

// ── The same joke as a comic, for places where people swipe ──
window.COUNT = 6;
window.slide = (i, g, s) => {
  const { W: w, H: h, box: b } = s, p = new Pad(g, 3 + i * 5, 13), mid = (b.x0 + b.x1) / 2, floor = s.tall ? 1420 : h - 170, wide = w > h, k = wide ? 0.62 : s.tall ? 1.06 : 0.92;
  const say = (text, y, to, right, size = s.tall ? 88 : 80) => bubble(g, text, { x: b.x0 + 8, y, w: b.x1 - b.x0 - 16, to, right, size });
  if (i === 0) {
    kitchen(g, p, w, h, floor);
    person(p, 245, floor - 610 * k, k, { ...COOK, look: [0.8, 0.1], lid: 0.42, brow: 0.6, mood: -0.8, talk: 0.45 });
    cupboards(g, p, w, h, floor); p.box(-40, floor - 8, w + 80, 58, TOP, 12, 8);
    recipe(g, p, 760, floor - 4, k * 0.76, { look: [-0.7, -0.1], lid: 0.5, mood: 0.5 });
    say('I just need the *oven* *temperature.*', b.y0 + 10, [290, floor - 610 * k - (s.tall ? 90 : 60)], false, s.tall ? 100 : 88);
  } else if (i === 1) {
    autumn(g, p, w, h, 1.3);
    recipe(g, p, mid, floor + 40, k * 1.12, { talk: 0.6, look: [0.4, -0.8], lid: 0.4, mood: 0.8, brow: -0.8, hand: [0, 1] });
    say('It was *autumn.*', b.y0 + 20, [mid - 40, floor + 40 - 780 * k * 1.12], false, s.tall ? 116 : 100);
  } else if (i === 2) {
    g.fillStyle = '#e2402f'; g.fillRect(0, 0, w, h);
    person(p, 440, s.tall ? 640 : 420, 2.2, { ...COOK, talk: 0.95, look: [0.5, 0], lid: 0.06, brow: 1.3, mood: -1 });
    say('Just a NUMBER!', b.y0 + 20, [560, s.tall ? 640 : 380], false, s.tall ? 128 : 112);
  } else if (i === 3) {
    autumn(g, p, w, h, 4.1);
    gerald(p, 300, s.tall ? 870 : 760, s.tall ? 1.3 : 1.12);
    recipe(g, p, 765, s.tall ? 1560 : h + 20, 0.78, { talk: 0.35, look: [-0.8, -0.3], lid: 0.35, mood: -0.2, brow: -0.6 });
    say('My grandmother had just left Gerald.', b.y0 + 10, [800, s.tall ? 960 : 770], true);
  } else if (i === 4) {
    g.fillStyle = WALL; g.fillRect(0, 0, w, h);
    person(p, 400, s.tall ? 700 : 480, 2.0, { ...COOK, talk: 0.4, look: [0.75, 0.05], lid: 0.56, brow: 1, mood: -0.3 });
    say('Did she bake him at *350?*', b.y0 + 20, [560, s.tall ? 690 : 450]);
  } else {
    kitchen(g, p, w, h, floor);
    oven(g, p, wide ? 210 : 50, floor - 515 * k * 0.86, k * 0.86, { lit: 0.8, hat: true });
    recipe(g, p, wide ? 840 : 770, floor - 4, k * 0.74, { look: [0.95, -0.1], lid: 0.12, mood: -0.7, brow: -1.1 });
    say('We don\u2019t talk about Gerald.', b.y0 + 10, [wide ? 860 : 800, floor - 790 * k * 0.74], true);
  }
};
