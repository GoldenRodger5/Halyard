/** What every episode of Rant to a Plant shares, beside the rooms and people in thin_walls.js: wallpaper, signs, the notebook page, and the clock of a recording. */
import { THREE, vinyl, mesh, box, card, group, clamp, mix, shape } from './stage.js';

/** Wallpaper in metres, so every strip of wall between two doors matches the next. */
export const spots = (a, b, c) => (x, w, h) => { const m = 900; for (let i = 0; i * 0.11 * m < w; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * 0.11 * m, 0, 0.11 * m + 1, h); } x.fillStyle = c; for (let i = 0; i < w / (0.22 * m); i++) for (let j = 0; j < h / (0.22 * m); j++) { x.beginPath(); x.arc((i + 0.5) * 0.22 * m, (j + (i % 2 ? 0.75 : 0.25)) * 0.22 * m, 15, 0, 7); x.fill(); } };
/** Lettering on a plate. */
export const sign = (bg, ink, text, size = 0.8) => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.font = `${h * size}px Cap`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h * 0.54, w * 0.92); };

/**
 * A page of somebody's notebook. rows: [text, colour, size].
 * Returns { s, show(k) } where show(k) leaves only the first k rows on the page.
 */
export function page(S, rows, cover = '#6b3fa0', walls = ['#a34f73', '#9a496b', '#b9688a']) {
  const s = S.world({ back: '#5a2f48', key: '#ffe6c0', keyAt: [-1.5, 3, 3.5], keyPower: 3.1, fill: 0.4, rimPower: 0.8 }); card(4, 4, spots(...walls), 0, 1, -0.4, s); const b = group(0, 1, 0, s); b.rotation.set(-0.12, 0, -0.04); box(1.30, 1.62, 0.07, vinyl(cover, 0.6), 0, 0, -0.05, b);
  const sheet = (n) => card(1.2, 1.52, (x, w, h) => { x.fillStyle = '#fff8e8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b8d2e6'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, h * (0.165 + i * 0.103)); x.lineTo(w, h * (0.165 + i * 0.103)); x.stroke(); } rows.slice(0, n).forEach(([q, c, z], i) => { x.font = `${h * z}px Hand`; x.fillStyle = c; x.fillText(q, w * 0.08, h * (0.15 + i * 0.103), w * 0.84); }); }, 0, 0, 0, b, { px: 1100 });
  const sheets = rows.map((_, i) => sheet(i + 1)), blank = sheet(0);
  for (let i = 0; i < 11; i++) mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 24), vinyl('#d9d4df', 0.25, { metalness: 0.7 }), -0.5 + i * 0.1, 0.77, 0, b).rotation.y = Math.PI / 2;
  const show = (k) => { blank.visible = k <= 0; sheets.forEach((q, i) => { q.visible = i === k - 1; }); }; show(rows.length); return { s, show, b };
}

/** When things are said. `say(i, t, from)` is a mouth on the recording of line i from one word on, so she can tell it while he moves his lips. */
export function clock(L) {
  const at = (i, word = 0) => L.lines[i].words[word].at, end = (i) => L.lines[i].at + L.lines[i].dur;
  const lips = (i, t) => { const l = L.lines[i], k = (t - l.at) * 24; if (k < 0 || k >= l.mouth.length - 1) return 0; const j = Math.floor(k); return clamp(mix(l.mouth[j], l.mouth[j + 1], k - j) * 0.95); };
  const say = (i, t, from = 0) => (t < at(i, from) - 0.05 ? { open: 0 } : { open: lips(i, t + 0.03), wide: shape(L.lines[i], t + 0.03) }), idle = (t, n = 0) => ({ bob: Math.sin(t * 2.4 + n) * 0.006, roll: Math.sin(t * 1.1 + n) * 0.025 });
  /** Somebody in the middle of a rant that the storyteller talks over. */
  const rant = (t) => clamp(0.42 + 0.45 * Math.sin(t * 21) * Math.sin(t * 7.3 + 1));
  return { at, end, lips, say, idle, rant };
}
