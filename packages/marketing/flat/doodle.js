/**
 * A quick funny cartoon: one fat wobbly line, flat colour, hardly any movement.
 * The line is redrawn eight times a second, so a still picture is never dead.
 * The comedy is in the stare, so eyes and mouths are the only fine things here.
 */
/* global W, H, rng, lerp, clamp, wordAt, back */
/* exported Pad, person, face, words, INK */
const INK = '#17131f';

class Pad {
  constructor(g, pose, line = 13) { Object.assign(this, { g, pose, w: line, n: 0 }); }
  /** Points a hand did not quite hit. */
  shake(pts, much = 3.2) {
    const r = rng(this.pose * 131 + this.n++ * 17);
    return pts.map(([x, y]) => [x + (r() - 0.5) * 2 * much, y + (r() - 0.5) * 2 * much]);
  }
  trace(pts, closed, sharp) {
    const g = this.g, p = pts, n = p.length;
    g.beginPath();
    if (sharp) { p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (closed) g.closePath(); return; }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (closed) {
      g.moveTo(...mid(p[n - 1], p[0]));
      for (let i = 0; i < n; i++) g.quadraticCurveTo(...p[i], ...mid(p[i], p[(i + 1) % n]));
      g.closePath();
    } else {
      g.moveTo(...p[0]);
      for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(...p[i], ...(i === n - 2 ? p[n - 1] : mid(p[i], p[i + 1])));
      if (n === 2) g.lineTo(...p[1]);
    }
  }
  ink(w, color = INK) { const g = this.g; g.lineWidth = w ?? this.w; g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; if (g.lineWidth && w !== 0) g.stroke(); }
  shape(pts, fill, w, sharp) { this.trace(this.shake(pts), true, sharp); if (fill) { this.g.fillStyle = fill; this.g.fill(); } this.ink(w); }
  line(pts, w, color, sharp) { this.trace(this.shake(pts, 2.4), false, sharp); this.ink(w, color); }
  oval(x, y, rx, ry, fill, w, tilt = 0) {
    const pts = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, c = 1.05; const u = Math.cos(a) * rx * c, v = Math.sin(a) * ry * c; return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)]; });
    this.shape(pts, fill, w);
  }
  /** A box drawn by hand: straight enough, corners knocked off. */
  box(x, y, w, h, fill, line, r = 26) {
    r = Math.min(r, w / 2, h / 2);
    this.shape([[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]], fill, line, true);
  }
  /** Round white eyes that do not match, a dot in each, and a lid the colour of the face. */
  eyes(x, y, r, { gap = 1.05, look = [0, 0], lid = 0.3, skin = '#fff', dot = 0.3, odd = 0.9 } = {}) {
    const g = this.g;
    for (const [s, k] of [[-1, 1], [1, odd]]) {
      const cx = x + s * r * gap, q = r * k;
      this.oval(cx, y, q, q, '#fff', this.w);
      g.fillStyle = INK; g.beginPath(); g.arc(cx + look[0] * q * 0.55, y + look[1] * q * 0.55, q * dot, 0, 7); g.fill();
      if (lid > 0.02) {
        const cut = y - q + 2 * q * Math.min(1, lid);
        g.save(); g.beginPath(); g.arc(cx, y, q * 1.0, 0, 7); g.clip(); g.fillStyle = skin; g.fillRect(cx - q * 1.2, y - q * 1.3, q * 2.4, cut - y + q * 1.3); g.restore();
        const half = Math.sqrt(Math.max(0, q * q - (cut - y) ** 2));
        this.line([[cx - half, cut], [cx + half, cut]], this.w);
      }
    }
  }
  /** `mood` bends it: 1 smiles, -1 does not. */
  mouth(x, y, w, open, mood = 0) {
    if (open < 0.14) { this.line([[x - w, y - mood * w * 0.35], [x, y + mood * w * 0.35], [x + w, y - mood * w * 0.35]]); return; }
    const h = w * (0.25 + 0.85 * open), g = this.g;
    const pts = this.shake([[x - w, y - h * 0.25], [x, y - h * 0.55], [x + w, y - h * 0.25], [x + w * 0.75, y + h * 0.75], [x, y + h], [x - w * 0.75, y + h * 0.75]], 2);
    this.trace(pts, true); g.fillStyle = '#5b1026'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#ff6f7d'; g.beginPath(); g.ellipse(x, y + h * 0.85, w * 0.6, h * 0.45, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - w, y - h, w * 2, h * 0.72); g.restore();
    this.trace(pts, true); this.ink();
  }
}

/** Hair, drawn round the middle of the head. A new head of hair is a new person. */
const HAIR = {
  spikes: (p, x, y, q, c) => p.shape([[-150, -30], [-168, -120], [-100, -128], [-92, -200], [-20, -150], [24, -212], [62, -146], [138, -158], [136, -62], [40, -92], [-60, -80]].map(([u, v]) => [x + q(u), y + q(v)]), c, p.w, true),
  bun: (p, x, y, q, c) => { p.oval(x - q(20), y - q(196), q(62), q(56), c); p.shape([[-156, 40], [-166, -80], [-90, -160], [20, -168], [120, -130], [152, -50], [70, -84], [-40, -92], [-110, -40], [-122, 40]].map(([u, v]) => [x + q(u), y + q(v)]), c); },
  bob: (p, x, y, q, c) => p.shape([[-176, 130], [-186, -40], [-120, -162], [10, -184], [130, -150], [172, -40], [140, -62], [20, -96], [-90, -70], [-116, 20], [-112, 130]].map(([u, v]) => [x + q(u), y + q(v)]), c),
  curls: (p, x, y, q, c) => { for (const [u, v, r] of [[-150, -20, 52], [-140, -100, 60], [-70, -160, 66], [20, -178, 68], [104, -140, 60], [142, -70, 46]]) p.oval(x + q(u), y + q(v), q(r), q(r), c); },
  bald: (p, x, y, q) => p.line([[-30, -128], [6, -136], [44, -126]].map(([u, v]) => [x + q(u), y + q(v)]), p.w * 0.6),
};

/**
 * Somebody. (x, y) is above the head, s = 1 stands 830 tall. `hand` puts a hand
 * anywhere: { l: [x, y], r: [x, y] }. `chew` is a clock. `wear` draws over the shirt.
 */
function person(p, x, y, s, { skin = '#f3b083', shade = '#e39a6c', shirt = '#ff6a3a', hair = 'spikes', hairColor = '#3a2436', stubble = false, hearts = false, pants = '#fff', talk = 0, look = [0, 0], lid = 0.45, mood = -0.2, brow = 0, lean = 0, hand = null, chew = 0, wear = null } = {}) {
  const g = p.g, q = (u) => u * s, tilt = (u, v) => [x + q(u + lean * (520 - v) * 0.25), y + q(v)];
  for (const k of [-46, 46]) { p.line([[x + q(k), y + q(620)], [x + q(k), y + q(800)]], p.w * 2.6); p.line([[x + q(k), y + q(620)], [x + q(k), y + q(796)]], p.w * 1.1, skin); p.oval(x + q(k + 16), y + q(806), q(44), q(20), '#fff', p.w * 0.9); }
  p.shape([[x - q(100), y + q(520)], [x + q(100), y + q(520)], [x + q(112), y + q(660)], [x + q(14), y + q(664)], [x, y + q(600)], [x - q(14), y + q(664)], [x - q(112), y + q(660)]], pants, p.w, true);
  if (hearts) for (const [a, b] of [[-66, 590], [-34, 630], [58, 580], [78, 632]]) { const X = x + q(a), Y = y + q(b), h = q(17); g.fillStyle = '#ff4d6d'; g.beginPath(); g.moveTo(X, Y + h); g.bezierCurveTo(X - h * 1.7, Y - h * 0.2, X - h * 0.7, Y - h * 1.3, X, Y - h * 0.35); g.bezierCurveTo(X + h * 0.7, Y - h * 1.3, X + h * 1.7, Y - h * 0.2, X, Y + h); g.fill(); }
  p.shape([tilt(-78, 260), tilt(78, 260), tilt(112, 420), tilt(108, 535), tilt(-108, 535), tilt(-116, 420)], shirt);
  wear?.(tilt, q);
  const arm = (from, to) => { const m = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + q(30)]; p.line([from, m, to], q(50)); p.line([from, m, to], q(50) - p.w * 1.7, skin); p.oval(...to, q(33), q(31), skin); };
  arm(tilt(-88, 325), hand?.l || tilt(-150, 540));
  const [hx, hy] = tilt(0, 130);
  p.oval(hx, hy, q(150), q(142), skin);
  p.oval(hx - q(148), hy + q(18), q(24), q(32), skin);
  HAIR[hair](p, hx, hy, q, hairColor);
  p.eyes(hx + q(28), hy - q(8), q(46), { look, lid, skin: shade });
  for (const k of [-1, 1]) p.line([[hx + q(28 + k * 78), hy - q(70 - brow * 5)], [hx + q(28 + k * 20), hy - q(72 - brow * 16)]], p.w * 1.05);
  p.line([[hx + q(26), hy + q(28)], [hx + q(50), hy + q(48)], [hx + q(24), hy + q(54)]], p.w * 0.85);
  if (chew) { p.oval(hx + q(64), hy + q(84), q(48), q(34 + 7 * Math.sin(chew * 26)), skin, p.w * 0.8); p.line([[hx - q(12), hy + q(88)], [hx + q(24), hy + q(92)]]); } else p.mouth(hx + q(28), hy + q(88), q(46), talk, mood);
  if (stubble) for (const [a, b] of [[-60, 104], [-44, 118], [-76, 88], [-52, 92]]) { g.fillStyle = INK; g.beginPath(); g.arc(hx + q(a), hy + q(b), q(3.5), 0, 7); g.fill(); }
  arm(tilt(88, 325), hand?.r || tilt(150, 540));
}

/** A face for a thing: draw the thing, then this in the middle of it. `r` is one eye. `lids` is the thing's own colour, a little darker. */
function face(p, x, y, r, { talk = 0, look = [0, 0], lid = 0.4, lids = '#ccc', mood = -0.5, brow = 0 } = {}) {
  p.eyes(x, y, r, { look, lid, skin: lids });
  for (const k of [-1, 1]) p.line([[x + k * r * 1.8, y - r * (1.4 + brow * 0.07)], [x + k * r * 0.5, y - r * (1.3 - brow * 0.4)]], p.w * 1.15);
  p.mouth(x, y + r * 2.1, r * 1.05, talk, mood);
}

/** Fat white words, the loud one yellow, all of them where a thumb will not cover them. */
function words(g, t, y = 1420) {
  const now = wordAt(t);
  if (!now) return;
  const said = now.line.words.slice(0, now.n), all = now.line.words;
  g.save(); g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const loud = (w) => /[A-Z]{4,}/.test(w), size = (w) => (loud(w) ? 118 : 88);
  const wide = (w) => { g.font = `${size(w)}px Lilita`; return g.measureText(w).width; };
  const rows = [[]]; let x = 0;
  for (const w of all) { const d = wide(w.text) + 26; if (x + d > 860 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(w); x += d; }
  rows.forEach((row, r) => {
    let at = 500 - (row.reduce((s, w) => s + wide(w.text) + 26, 0) - 26) / 2;
    for (const w of row) {
      const d = wide(w.text);
      if (said.includes(w)) {
        const k = lerp(0.7, 1, back(t, w.at - 0.05, w.at + 0.12));
        g.save(); g.translate(at + d / 2, y + r * 122); g.scale(k, k); g.rotate(loud(w.text) ? -0.03 : 0); g.textAlign = 'center'; g.font = `${size(w.text)}px Lilita`;
        g.lineWidth = 26; g.strokeStyle = INK; g.strokeText(w.text, 0, 0); g.fillStyle = loud(w.text) ? '#ffd93b' : '#fff'; g.fillText(w.text, 0, 0); g.restore();
      }
      at += d + 26;
    }
  });
  g.restore();
}
