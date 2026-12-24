/** Broken letters in brush and ink: Q leaves U on a station platform, in about 1930. */
/* global W, H, L, lerp, ease, track, held, voice, wordAt, blink, settle, Pen, paperPage, wash, projector, oval, hose, BLACK, PAGE, RED */
const [over, met, who, qw, board] = L;
const word = qw.words.at(-1).at, shout = board.words.at(-1).at;
const CUT = { who: who.at - 0.12, qw: qw.at - 0.10, board: board.at - 0.08, end: board.at + board.dur + 0.10 };
window.END = window.TIMING.end;
const BEAT = window.TIMING.beat || 0.5;
/** Everybody in 1930 bounced on the beat, whatever their news was. */
const bob = (t, off = 0) => Math.abs(Math.sin(((t + off) / BEAT) * Math.PI));

function glove(pen, x, y, side, point) {
  if (point) { pen.shape([[x - 20, y - 16], [x + 10, y - 24], [x + 22, y], [x + 8, y + 22], [x - 18, y + 18]], pen.page, 9); pen.shape([[x + side * 12, y - 14], [x + side * 56, y - 17], [x + side * 60, y - 4], [x + side * 14, y + 2]], pen.page, 8); } else {
    pen.shape(oval(x, y, 29, 26), pen.page, 9);
    for (const k of [-9, 4]) pen.line([[x + k, y - 4], [x + k + 2, y + 15]], 6);
  }
}
/** Two tall eyes with a slice out of each. */
function eye(pen, x, y, rx, ry, look, lid, lash) {
  const g = pen.g;
  pen.shape(oval(x, y, rx, ry), pen.page === PAGE ? '#fffaf0' : '#fffaf0', 9);
  if (lid < 0.93) {
    const px = x + look[0] * rx * 0.42, py = y + look[1] * ry * 0.38 + ry * 0.12;
    g.save(); g.beginPath(); g.ellipse(x, y, rx - 4, ry - 4, 0, 0, 7); g.clip();
    g.fillStyle = BLACK; g.beginPath(); g.ellipse(px, py, rx * 0.52, ry * 0.56, 0, 0, 7); g.fill();
    g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(px, py); g.arc(px, py, ry, -1.25, -0.65); g.fill();
    g.restore();
  }
  if (lid > 0.04) {
    g.save(); g.beginPath(); g.ellipse(x, y, rx + 1, ry + 1, 0, 0, 7); g.clip();
    g.fillStyle = lash ? pen.page : '#d9c9a8'; g.fillRect(x - rx - 4, y - ry - 4, rx * 2 + 8, (ry * 2 + 4) * lid); g.restore();
    pen.line([[x - rx, y - ry + ry * 2 * lid - 5], [x, y - ry + ry * 2 * lid + 3], [x + rx, y - ry + ry * 2 * lid - 5]], 9, { taper: 0.3 });
  }
  if (lash) for (const k of [-1, 0, 1]) { const a = -Math.PI / 2 + lash * 0.35 + k * 0.42; pen.line([[x + rx * 0.95 * Math.cos(a), y + ry * 0.98 * Math.sin(a)], [x + rx * 1.35 * Math.cos(a + 0.08 * lash), y + ry * 1.38 * Math.sin(a)]], 9, { taper: 0.6 }); }
}
function mouth(pen, x, y, open, smile, s = 1) {
  const g = pen.g, w = 46 * s, h = 58 * s * open;
  if (open < 0.12) { pen.line([[x - w, y - smile * 16], [x, y + smile * 14], [x + w, y - smile * 16]], 11 * s, { taper: 0.5 }); for (const k of [-1, 1]) pen.line([[x + k * w - 6, y - smile * 16 - 8], [x + k * w + 6, y - smile * 16 + 6]], 7); return; }
  const at = [[x - w, y - 6 * s], [x - w * 0.4, y - 13 * s], [x + w * 0.4, y - 13 * s], [x + w, y - 6 * s], [x + w * 0.72, y + h * 0.75], [x, y + h + 10], [x - w * 0.72, y + h * 0.75]];
  pen.shape(at, BLACK, 7);
  g.save(); g.beginPath(); g.ellipse(x, y + h * 0.4, w * 0.8, h * 0.65 + 4, 0, 0, 7); g.clip(); g.fillStyle = RED; g.beginPath(); g.ellipse(x, y + h * 0.95, w * 0.62, h * 0.45, 0, 0, 7); g.fill(); g.restore();
}
const foot = (pen, x, y, side, heel) => { pen.shape([[x - side * 16, y - 20], [x + side * 14, y - 22], [x + side * 58, y - 2], [x + side * 56, y + 16], [x - side * 16, y + 16]], heel ? RED : BLACK, 8); if (heel) pen.line([[x - side * 12, y + 6], [x - side * 15, y + 34]], 12, { taper: 0 }); };

/** Q is one fat brush stroke with a hat on. */
function drawQ(pen, t, x, y, o) {
  const f = { look: [0.6, 0], lid: 0.3, smile: -0.4, hl: [-250, 130], hr: [250, 130], tilt: 0, hat: 0, brow: 0, ...o }, b = bob(t), g = pen.g;
  const sq = 1 - 0.05 * (1 - b), dy = -16 * b;
  for (const s of [-1, 1]) { hose(pen, [x + s * 64, y + 150], [x + s * 74, y + 318], s * (34 - 30 * b)); foot(pen, x + s * 74, y + 318, s === -1 ? -1 : 1); }
  g.save(); g.translate(x, y + dy); g.rotate(f.tilt); g.scale(2 - sq, sq);
  pen.line([[70, 110], [128, 186], [190, 214], [238, 196 + 14 * Math.sin(t * 9)], [236, 160]], 52, { taper: 0.8 });
  pen.shape(oval(0, 0, 208, 212, 0, 11), pen.ink, 4, 2.4); pen.shape(oval(2, 14, 138, 142, 0, 10), pen.page, 6);
  eye(pen, -46, -26, 42, 62, f.look, f.lid); eye(pen, 48, -26, 42, 62, f.look, f.lid);
  for (const s of [-1, 1]) pen.line([[s * 86, -112 + f.brow * 18], [s * 48, -122 - f.brow * 6], [s * 14, -112 - f.brow * 26]], 13);
  mouth(pen, 4 + f.look[0] * 8, 82, voice(t, 'q'), f.smile, 0.92);
  pen.shape([[-128, -168 - f.hat], [0, -196 - f.hat], [128, -168 - f.hat], [142, -190 - f.hat], [96, -206 - f.hat], [84, -300 - f.hat], [0, -326 - f.hat], [-84, -300 - f.hat], [-96, -206 - f.hat], [-142, -190 - f.hat]], pen.ink, 5);
  pen.line([[-90, -222 - f.hat], [0, -240 - f.hat], [90, -222 - f.hat]], 22, { taper: 0, colour: RED });
  g.restore();
  hose(pen, [x - 196, y + 46 + dy], [x + f.hl[0], y + f.hl[1] + dy], 30); hose(pen, [x + 196, y + 46 + dy], [x + f.hr[0], y + f.hr[1] + dy], -30);
  if (f.bag) { const [bx, by] = [x + f.hl[0], y + f.hl[1] + dy + 88]; pen.line([[bx - 30, by - 44], [bx, by - 82], [bx + 30, by - 44]], 11, { taper: 0 }); pen.shape([[bx - 84, by - 44], [bx, by - 48], [bx + 84, by - 44], [bx + 90, by + 52], [bx, by + 58], [bx - 90, by + 52]], '#cdbb98', 10); pen.line([[bx - 46, by - 42], [bx - 46, by + 50]], 9, { taper: 0 }); pen.line([[bx + 46, by - 42], [bx + 46, by + 50]], 9, { taper: 0 }); }
  glove(pen, x + f.hl[0], y + f.hl[1] + dy, -1); glove(pen, x + f.hr[0], y + f.hr[1] + dy, 1, f.point);
}
/** U is an outline, with an eye at the end of each arm of the letter. */
function drawU(pen, t, x, y, o) {
  const f = { look: [-0.6, 0], lid: 0.2, smile: 0.3, hl: [-262, 150], hr: [262, 150], tilt: 0, spread: 0, stretch: 1, brow: 0, ...o }, b = bob(t, f.off || 0), g = pen.g;
  const sq = (1 - 0.05 * (1 - b)) * f.stretch, dy = -16 * b, w = 206 + f.spread, i = 78 + f.spread * 0.5;
  for (const s of [-1, 1]) { hose(pen, [x + s * 60, y + 140], [x + s * 70, y + 318], s * (28 - 24 * b)); foot(pen, x + s * 70, y + 312, s, true); }
  g.save(); g.translate(x, y + dy); g.rotate(f.tilt); g.scale(2 - sq, sq);
  pen.shape([[-w, -200], [-(w + i) / 2, -226], [-i, -200], [-i, -30], [-i * 0.72, 28], [0, 52], [i * 0.72, 28], [i, -30], [i, -200], [(w + i) / 2, -226], [w, -200], [w + 4, 20], [w * 0.8, 160], [0, 226], [-w * 0.8, 160], [-w - 4, 20]], pen.page, 19, 1.8);
  const ex = (w + i) / 2;
  eye(pen, -ex, -120, 48, 66, f.look, f.lid, -1); eye(pen, ex, -120, 48, 66, f.look, f.lid, 1);
  for (const s of [-1, 1]) pen.line([[s * (ex + 44), -232 + f.brow * 26], [s * ex, -248], [s * (ex - 44), -232 - f.brow * 26]], 11);
  if (f.roar) { const m = voice(t, 'u'); mouth(pen, 0, 96, 0.45 + 0.75 * m, 0, 1.75); } else mouth(pen, f.look[0] * 8, 128, voice(t, 'u'), f.smile, 1.05);
  g.restore();
  hose(pen, [x - w + 4, y + 40 + dy], [x + f.hl[0], y + f.hl[1] + dy], 34); hose(pen, [x + w - 4, y + 40 + dy], [x + f.hr[0], y + f.hr[1] + dy], -34);
  glove(pen, x + f.hl[0], y + f.hl[1] + dy, -1); glove(pen, x + f.hr[0], y + f.hr[1] + dy, 1, f.point);
}
/** The other word. She has legs. */
function drawQwerty(pen, t, x, y, kick, wink) {
  const b = bob(t, BEAT / 2), dy = -18 * b, g = pen.g;
  g.save(); g.translate(x, y + 312); g.scale(0.76, 0.76); g.translate(-x, -y - 312);
  hose(pen, [x - 90, y + 96], [x - 96, y + 300], 26 - 20 * b); foot(pen, x - 96, y + 296, -1, true);
  const kx = lerp(96, 330, kick), ky = lerp(300, -60, kick);
  hose(pen, [x + 90, y + 96], [x + kx, y + ky], -26); g.save(); g.translate(x + kx, y + ky); g.rotate(-1.2 * kick); foot(pen, 0, 0, 1, true); g.restore();
  g.save(); g.translate(x, y + dy); g.rotate(0.05 * Math.sin((t / BEAT) * Math.PI));
  pen.shape([[-300, -96], [-150, -112], [0, -106], [150, -112], [300, -96], [330, 100], [160, 124], [0, 118], [-160, 124], [-330, 100]], pen.page, 18, 2);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '66px Caveat';
  [...'QWERTY'].forEach((c, i) => { const kx2 = -230 + i * 92, up = 9 * Math.max(0, Math.sin(t * 14 - i * 1.1)); pen.shape(oval(kx2, -42 - up, 37, 35), '#fffaf0', 9); g.fillStyle = i ? BLACK : RED; g.fillText(c, kx2, -40 - up); });
  for (let i = 0; i < 5; i++) pen.shape(oval(-186 + i * 93, 48, 34, 27), '#fffaf0', 8);
  // Eyes and lips above the keys, where a carriage would be
  pen.shape([[-150, -108], [-128, -236], [0, -268], [128, -236], [150, -108], [0, -118]], pen.ink, 6);
  eye(pen, -48, -186, 38, 48, [-0.7, 0], 0.25, -1); eye(pen, 48, -186, 38, 48, [-0.7, 0], wink ? 0.96 : 0.25, 1);
  g.fillStyle = RED; g.beginPath(); g.moveTo(-34, -126); g.quadraticCurveTo(-14, -148, 0, -134); g.quadraticCurveTo(14, -148, 34, -126); g.quadraticCurveTo(0, -98, -34, -126); g.fill();
  g.restore(); g.restore();
}
function platform(pen, t) {
  const g = pen.g;
  wash(pen, oval(800, 380, 190, 186), 0.13); wash(pen, [[-60, 900], [200, 760], [420, 820], [640, 700], [900, 790], [1160, 720], [1160, 1420], [-60, 1420]], 0.15, 3);
  // A train that is leaving with or without him, far enough off to be only a wash
  for (let i = 0; i < 6; i++) { const k = (t * 0.55 + i / 6) % 1; pen.shape(oval(455 + k * 420 + 30 * Math.sin(i * 2), 800 - k * 520 + 20 * Math.sin(i * 5), 30 + k * 100, 26 + k * 78, 0, 7), '#fbf3df', 8 * (1 - k * 0.7), 5); }
  for (const shape of [[[-80, 1010], [120, 1004], [330, 1010], [334, 1180], [-80, 1180]], [[330, 930], [400, 930], [404, 1180], [330, 1180]], [[400, 1040], [540, 1036], [566, 1080], [560, 1180], [400, 1180]], [[436, 860], [500, 860], [482, 910], [484, 1040], [452, 1040], [454, 910]]]) wash(pen, shape, 0.42);
  pen.line([[960, 1500], [952, 1100], [956, 600]], 22, { taper: 0.1 }); pen.line([[956, 610], [905, 560], [850, 600]], 14, { taper: 0.2 }); pen.shape([[812, 610], [850, 590], [888, 610], [878, 670], [822, 670]], '#fff6d8', 10);
  g.fillStyle = PAGE; g.fillRect(-200, 1470, W + 400, 700); pen.line([[-60, 1472], [300, 1466], [700, 1476], [1140, 1468]], 15, { taper: 0.1 });
  for (let i = 0; i < 5; i++) pen.line([[60 + i * 230, 1500 + (i % 3) * 60], [150 + i * 230, 1496 + (i % 3) * 60]], 6);
}
function say(pen, t) {
  const now = wordAt(t, 0.08);
  if (!now) return;
  const g = pen.g, big = now.line === board && now.n >= board.words.length;
  g.textAlign = 'left'; g.textBaseline = 'middle';
  const row = (list, size, y, colour) => {
    g.font = `${size}px Caveat`;
    const gap = size * 0.24, all = list.reduce((s, w) => s + g.measureText(w.text).width + gap, -gap);
    let x = W / 2 - all / 2;
    for (const [i, w] of list.entries()) {
      const pop = track(t, [w.at - 0.05, 0.6], [w.at + 0.10, 1, 'back']), wd = g.measureText(w.text).width, r = ((pen.redraw + i) % 3 - 1) * 0.008;
      g.save(); g.translate(x + wd / 2, y); g.rotate(r); g.scale(pop, pop); g.lineJoin = 'round'; g.strokeStyle = pen.page; g.lineWidth = size * 0.22; g.strokeText(w.text, -wd / 2, 0); g.fillStyle = colour; g.fillText(w.text, -wd / 2, 0); g.restore();
      x += wd + gap;
    }
  };
  const shown = now.line.words.slice(0, now.n);
  if (big) { row(shown.slice(0, -1), 104, 1560, pen.ink); row(shown.slice(-1), 226, 1712, '#e8382c'); } else row(shown, 142, 1665, pen.ink);
}

window.seek = (time) => {
  const t = held(time, 12), g = window.G, pen = new Pen(g, Math.floor(t * 8 + 1e-6) % 4), dark = t >= shout - 0.04 && t < CUT.end;
  if (dark) { pen.ink = PAGE; pen.page = BLACK; }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.save(); g.save();
  const weave = Math.round(t * 12); g.translate(1.6 * Math.sin(weave * 2.1), 2.2 * Math.sin(weave * 1.3));
  paperPage(g, dark);
  if (t < CUT.who) {
    const push = ease(t, 0, CUT.who), hurt = over.at + over.dur * 0.72, away = met.at;
    g.translate(W / 2, 1100); g.scale(1 + 0.07 * push, 1 + 0.07 * push); g.translate(-W / 2, -1100);
    platform(pen, t);
    drawU(pen, t, 800, 1190, { off: BEAT / 2, look: [-0.7, 0], lid: t > hurt ? 0 : 0.42, smile: track(t, [hurt, 0.6], [hurt + 0.12, -1, 'back']), brow: t > hurt ? 0.7 : 0, stretch: 1 + 0.14 * settle(t, hurt, 20, 6), hl: track2(t, [hurt, [-226, 176]], [hurt + 0.22, [-130, 60]]), hr: track2(t, [hurt, [232, 176]], [hurt + 0.22, [130, 60]]) });
    drawQ(pen, t, 282, 1180, { bag: true, hl: [-172, 190], look: [track(t, [away - 0.1, 0.7], [away + 0.1, -0.8]), 0], lid: blink(t, away) ? 0.95 : 0.4, brow: 0.8, hr: track2(t, [away - 0.1, [206, 196]], [away + 0.25, [196, -150]]), hat: 40 * Math.max(0, settle(t, 0.1, 9, 3)), tilt: track(t, [away - 0.1, 0], [away + 0.2, -0.06, 'back']) });
  } else if (t < CUT.qw) {
    const k = track(t, [CUT.who, 0], [CUT.who + 0.2, 1, 'back']);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283 + 0.1 * (pen.redraw % 2); pen.line([[540 + 560 * Math.cos(a), 960 + 760 * Math.sin(a)], [540 + 980 * Math.cos(a), 960 + 1300 * Math.sin(a)]], 26, { taper: 0.9 }); }
    g.translate(540, 1010); g.scale(1.42, 1.42);
    drawU(pen, t, 0, 0, { look: [-0.8, 0], lid: 0, brow: -1, spread: 24 * k, stretch: lerp(0.8, 1.10, k), smile: -1, hl: [-285, lerp(150, -70, k)], hr: [285, lerp(150, -70, k)] });
  } else if (t < CUT.board) {
    const on = track(t, [word - 0.05, 0], [word + 0.3, 1, 'back']);
    wash(pen, oval(560, 800, 520, 470, 0, 8), 0.10, 5);
    g.fillStyle = PAGE; g.fillRect(-200, 1500, W + 400, 600); pen.line([[-60, 1502], [540, 1494], [1140, 1504]], 15, { taper: 0.1 });
    if (on > 0.01) for (let i = 0; i < 7; i++) { const k = (t * 0.8 + i * 0.29) % 1, x = 300 + i * 105 + 26 * Math.sin(t * 5 + i), y = 760 - k * 420, s = 34 * Math.sin(Math.PI * k) * on; g.fillStyle = RED; g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - 1.7 * s, y - 0.3 * s, x - 0.8 * s, y - 1.4 * s, x, y - 0.45 * s); g.bezierCurveTo(x + 0.8 * s, y - 1.4 * s, x + 1.7 * s, y - 0.3 * s, x, y + s); g.fill(); }
    const slide = lerp(1500, 772, on);
    drawQ(pen, t, lerp(500, 238, ease(t, word - 0.25, word + 0.05)), 1200, { look: [track(t, [word - 0.2, -0.7], [word, 0.9]), 0], lid: t > word ? 0.1 : 0.45, smile: 1, brow: -0.6, hat: 95 * Math.max(0, Math.sin(Math.PI * ease(t, word, word + 0.45))), hr: track2(t, [word - 0.2, [232, 150]], [word + 0.1, [222, -190]]), hl: [-215, 160], point: t > word });
    drawQwerty(pen, t, slide, 1200, track(t, [word + 0.45, 0], [word + 0.62, 1, 'back'], [word + 0.9, 1], [word + 1.05, 0]), blink(t, word + 0.6, word + 0.7));
  } else if (t < CUT.end) {
    const loud = t >= shout - 0.04, k = track(t, [shout - 0.06, 0], [shout + 0.12, 1, 'back']);
    if (loud) for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + 0.06 * pen.redraw; pen.line([[540 + 520 * Math.cos(a), 900 + 640 * Math.sin(a)], [540 + 1100 * Math.cos(a), 900 + 1400 * Math.sin(a)]], 34, { taper: 0.95 }); }
    g.translate(540 + (loud ? 10 * Math.sin(t * 75) : 0), 1000); g.scale(1.25 + 0.4 * k, 1.25 + 0.4 * k);
    drawU(pen, t, 0, lerp(40, -60, k), { look: [0, 0.1], lid: loud ? 0 : 0.3, brow: 1.1, spread: 26 * k, stretch: 1 + 0.10 * k + 0.03 * Math.sin(t * 60) * k, smile: -1, roar: loud, hl: [lerp(-150, -278, k), lerp(130, -130, k)], hr: [lerp(150, 278, k), lerp(130, -130, k)] });
  } else { // She shouted herself flat. The other word is still dancing.
    const k = t - CUT.end;
    pen.line([[-60, 1502], [540, 1494], [1140, 1504]], 15, { taper: 0.1 });
    drawU(pen, t, 270, 1180, { look: [0.9, -0.2], lid: 0.5, smile: -0.9, brow: -0.5, stretch: 0.80 + 0.10 * settle(t, CUT.end, 18, 5), hl: [-250, 205], hr: [250, 205] });
    drawQwerty(pen, t, lerp(1520, 815, back01(k, 0.28)), 1180, 0, blink(t, CUT.end + 0.42, CUT.end + 0.5));
  }
  g.restore();
  say(pen, t);
  g.restore();
  projector(g, t, dark);
};
function track2(t, ...keys) { return [0, 1].map((i) => track(t, ...keys.map(([a, v]) => [a, v[i], 'back']))); }
function back01(k, d) { const x = Math.min(1, k / d) - 1; return 1 + 2.9 * x ** 3 + 1.9 * x * x; }
