/**
 * What every still post shares: words that fit, pictures that fill, and a record
 * of every word drawn, so the checks can measure what a phone will really show.
 *
 * A post is a file that says how many slides it has and draws one:
 *
 *   window.COUNT = 6;
 *   window.slide = (i, g, s) => { ... };
 *
 * `s` is the place it is going: s.W and s.H, s.place ('tiktok', 'instagram', 'x'
 * ...), s.box (x0, y0, x1, y1: where words are safe) and s.tall. Draw
 * pictures to the edge and keep words in the box. Lay out from the box, not from
 * numbers that only suit one shape.
 */
/* global clamp */
/* exported type, fill, bubble, spell */
const DRAWN = [];
let quiet = 0;
/** Words that belong to a thing in the picture (a clock, a label). Not counted, not measured. */
const prop = (draw) => { quiet++; try { draw(); } finally { quiet--; } };

/** How much of a word's box is in its own colour. */
function shown(g, { box, colour }) {
  const [a, b] = [Math.max(0, Math.floor(box[0])), Math.max(0, Math.floor(box[1]))], w = Math.min(g.canvas.width, Math.ceil(box[2])) - a, h = Math.min(g.canvas.height, Math.ceil(box[3])) - b;
  if (w < 2 || h < 2) return 0;
  const px = g.getImageData(a, b, w, h).data; let n = 0;
  for (let k = 0; k < px.length; k += 4) if (Math.abs(px[k] - colour[0]) + Math.abs(px[k + 1] - colour[1]) + Math.abs(px[k + 2] - colour[2]) < 60) n++;
  return n / (w * h);
}

{
  const lum = (r, g, b) => { const [x, y, z] = [r, g, b].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * x + 0.7152 * y + 0.0722 * z; };
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  probe.canvas.width = probe.canvas.height = 1;
  const rgb = (style) => { if (typeof style !== 'string') return null; probe.clearRect(0, 0, 1, 1); probe.fillStyle = style; probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const real = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function fillText(text, x, y, ...rest) {
    let d = null;
    const colour = rgb(this.fillStyle), said = String(text).trim();
    if (this === window.G && said && colour) {
      const m = this.measureText(text), t = this.getTransform();
      const corners = [[-m.actualBoundingBoxLeft, -m.actualBoundingBoxAscent], [m.actualBoundingBoxRight, -m.actualBoundingBoxAscent], [m.actualBoundingBoxRight, m.actualBoundingBoxDescent], [-m.actualBoundingBoxLeft, m.actualBoundingBoxDescent]].map(([u, v]) => t.transformPoint({ x: x + u, y: y + v }));
      const xs = corners.map((c) => c.x), ys = corners.map((c) => c.y);
      const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      const c = this.canvas, a = Math.max(0, Math.floor(x0)), b = Math.max(0, Math.floor(y0)), w = Math.min(c.width, Math.ceil(x1)) - a, h = Math.min(c.height, Math.ceil(y1)) - b;
      let contrast = null;
      if (w > 2 && h > 2) { // what is behind the word at the moment it is drawn, outline included
        const px = this.getImageData(a, b, w, h).data, mine = lum(...colour), all = [];
        for (let k = 0; k < px.length; k += 4 * 13) { const o = lum(px[k], px[k + 1], px[k + 2]); all.push((Math.max(o, mine) + 0.05) / (Math.min(o, mine) + 0.05)); }
        contrast = all.sort((p, q) => p - q)[Math.floor(all.length * 0.1)];
      }
      d = { text: said, font: /px\s+"?([^",]+)/.exec(this.font)?.[1], size: Number(/([\d.]+)px/.exec(this.font)[1]) * Math.hypot(t.a, t.b), box: [x0, y0, x1, y1], contrast, colour, prop: quiet > 0 };
    }
    real.call(this, text, x, y, ...rest);
    if (d) { d.ink = shown(this, d); DRAWN.push(d); }
  };
}

/** A word made of separate letters (a sign, tiles, stamps): whatever `draw` writes is counted and measured as one word. */
function spell(word, draw) {
  const n = DRAWN.length; draw();
  const own = DRAWN.splice(n), b = own.map((d) => d.box);
  if (!own.length) return;
  const whole = { ...own[0], text: word, contrast: Math.min(...own.map((d) => d.contrast ?? 21)), box: [Math.min(...b.map((v) => v[0])), Math.min(...b.map((v) => v[1])), Math.max(...b.map((v) => v[2])), Math.max(...b.map((v) => v[3]))] };
  whole.ink = shown(window.G, whole); DRAWN.push(whole);
}

/** Draws slide i and says what is on it. */
window.show = (i, s) => {
  const g = window.G, c = g.canvas;
  if (c.width !== s.W || c.height !== s.H) { c.width = s.W; c.height = s.H; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s.W, s.H);
  DRAWN.length = 0;
  g.save(); window.slide(i, g, s); g.restore();
  // Drawn, but is it still there? Something may have been painted over it.
  for (const d of DRAWN) { d.seen = shown(g, d); d.left = d.ink ? d.seen / d.ink : 1; }
  return DRAWN.map(({ colour, ink, ...d }) => d);
};

/** Breaks words into even lines. `wrap(px)` gives the rows at a size, or null when a word is too wide. */
function setting(g, text, w, { font, weight, italic = false, track = 0 }) {
  let on = false;
  const words = text.split(/[ \n]+/).map((raw) => { const start = raw.startsWith('*'), end = /\*[.,!?…'"]*$/.test(raw); if (start) on = true; const word = { text: raw.replaceAll('*', ''), hot: on }; if (end) on = false; return word; });
  const face = (px) => { g.font = `${italic ? 'italic ' : ''}${weight} ${px}px ${font}`; g.letterSpacing = `${track * px}px`; };
  const wrap = (px) => {
    face(px);
    const gap = g.measureText(' ').width, wide = (r) => r.reduce((s, q) => s + q.w, 0) + gap * (r.length - 1);
    for (const q of words) q.w = g.measureText(q.text).width;
    if (words.some((q) => q.w > w)) return null;
    let rows = [[]];
    for (const q of words) { if (rows.at(-1).length && wide([...rows.at(-1), q]) > w) rows.push([]); rows.at(-1).push(q); }
    // Even lines: the narrowest column that needs no more rows
    for (let lo = w * 0.5, hi = w, k = 0; k < 9 && rows.length > 1; k++) {
      const mid = (lo + hi) / 2, tryRows = [[]];
      for (const q of words) { if (tryRows.at(-1).length && wide([...tryRows.at(-1), q]) > mid) tryRows.push([]); tryRows.at(-1).push(q); }
      if (tryRows.length > rows.length || words.some((q) => q.w > mid)) lo = mid; else { hi = mid; rows = tryRows; }
    }
    return { rows, gap, wide };
  };
  return { face, wrap };
}

/**
 * Words in a column, as big as they can be. Returns the y under the last line.
 *   type(g, 'Which goes *first*?', { x, y, w, size: 150, font: 'KitDisplay', weight: 700, color, hot })
 * *Stars* use the `hot` colour. `h` is the most height it may take: the type
 * shrinks to fit. `align` left, center or right. `base: 'bottom'` grows upwards from y.
 * A no-break space keeps two words on one line.
 * `rim` draws an outline first, for words on a busy picture.
 */
function type(g, text, { x, y, w, h = Infinity, size = 120, min = 34, font = 'Lilita', weight = 400, italic = false, color = '#111', hot = color, align = 'left', lead = 1.06, track = 0, base = 'top', rim = null, rimWidth = 0.22 }) {
  const { face, wrap } = setting(g, text, w, { font, weight, italic, track });
  let px = size, set = wrap(px);
  while ((!set || set.rows.length * px * lead > h) && px > min) { px -= 2; set = wrap(px); }
  if (!set) throw new Error(`"${text}" does not fit in ${Math.round(w)} px, even at ${min}`);
  g.save(); face(px); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const tall = set.rows.length * px * lead, top = base === 'bottom' ? y - tall : base === 'middle' ? y - tall / 2 : y;
  for (const stroke of rim ? [true, false] : [false]) set.rows.forEach((row, r) => {
    const long = set.wide(row);
    let at = align === 'center' ? x + (w - long) / 2 : align === 'right' ? x + w - long : x;
    const line = top + r * px * lead + px * (0.5 * lead + 0.34);
    for (const q of row) { if (stroke) { g.lineWidth = px * rimWidth; g.strokeStyle = rim; g.strokeText(q.text, at, line); } else { g.fillStyle = q.hot ? hot : color; g.fillText(q.text, at, line); } at += q.w + set.gap; }
  });
  g.restore();
  return top + tall;
}

/** A picture that fills a rectangle. `focus` is the part to keep in sight, 0 to 1 each way; `zoom` goes closer. */
function fill(g, pic, x, y, w, h, { focus = [0.5, 0.5], zoom = 1 } = {}) {
  const k = Math.max(w / pic.width, h / pic.height) * zoom, sw = w / k, sh = h / k;
  g.drawImage(pic, clamp(pic.width * focus[0] - sw / 2, 0, pic.width - sw), clamp(pic.height * focus[1] - sh / 2, 0, pic.height - sh), sw, sh, x, y, w, h);
}

/**
 * Somebody says something: a round-cornered bubble sized to its words, tail towards
 * `to`. (x, y) is its top left, `w` the widest it may be. Returns { x, y, w, h }.
 */
function bubble(g, text, { x, y, w, to, size = 76, pad = 40, paper = '#fff', ink = '#17131f', line = 11, font = 'Lilita', weight = 400, hot = '#e2402f', align = 'left', right = false }) {
  g.save();
  const set = setting(g, text, w - 2 * pad, { font, weight }).wrap(size);
  g.restore();
  if (!set) throw new Error(`"${text}" does not fit a bubble ${Math.round(w)} px wide`);
  const rows = set.rows.length, long = Math.max(...set.rows.map(set.wide));
  const inner = Math.ceil(long) + 4, W2 = inner + 2 * pad, H2 = rows * size * 1.06 + 2 * pad * 0.8, X = right ? x + w - W2 : x, r = Math.min(54, H2 / 2);
  const cx = clamp(to[0], X + r + 40, X + W2 - r - 40), below = to[1] > y + H2 / 2, edge = below ? y + H2 : y;
  const outline = () => { g.beginPath(); g.roundRect(X, y, W2, H2, r); };
  const tail = () => { g.beginPath(); g.moveTo(cx - 34, edge + (below ? -line : line)); g.quadraticCurveTo(cx, (edge + to[1]) / 2, to[0], to[1]); g.quadraticCurveTo(cx + 26, (edge + to[1]) / 2, cx + 34, edge + (below ? -line : line)); };
  g.save(); g.lineJoin = 'round'; g.lineWidth = line * 2; g.strokeStyle = ink; g.fillStyle = paper;
  outline(); g.stroke(); tail(); g.stroke(); outline(); g.fill(); tail(); g.fill(); g.restore();
  type(g, text, { x: X + pad, y: y + pad * 0.8, w: inner, size, font, weight, color: ink, hot, align });
  return { x: X, y, w: W2, h: H2 };
}
