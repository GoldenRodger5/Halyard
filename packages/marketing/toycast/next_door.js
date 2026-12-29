/** What every episode of Rant to a Plant shares, beside the rooms and people in thin_walls.js: wallpaper, signs, the notebook page, and the clock of a recording. */
import { THREE, vinyl, mesh, box, card, group, clamp, mix, ease, shape, shake } from './stage.js';
import { still } from './thin_walls.js';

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

/** Her flat and the wall, the way most scenes find them. F is flats(S), c is clock(L). */
export function house(F, c) {
  const [lampL, lampR] = F.s.children.filter((q) => q.isPointLight), sun = F.s.userData.k, sky = F.s.userData.d, was = [lampL.intensity, lampR.intensity, sun.intensity, sky.intensity];
  /** Everything back in its place, both of them home. dark 0..1 puts her light out. */
  const home = (t, { dark = 0, dol = false, spoon = false } = {}) => { F.her.root.visible = true; F.dol.root.visible = dol; F.spoon.visible = spoon; F.glass.visible = true; F.pot.visible = true; F.pot.position.y = 0.95; F.pot.userData.sway(t); F.pic.rotation.z = 0; F.her.root.position.set(-1.02, 0, 0.12); F.dol.root.position.set(0.80, 0, 0.18); lampL.intensity = was[0] * (1 - dark); sun.intensity = was[2] * mix(1, 0.10, dark); sky.intensity = was[3] * mix(1, 0.55, dark); lampR.intensity = was[1] * mix(1, 1.5, dark); };
  /** The picture on the wall, closer and closer. `knock` is when somebody bangs on it. */
  const wall = (S, q, t, { near = 0.8, dark = 0, knock = 1e9 } = {}) => { home(t, { dark }); F.her.root.visible = false; F.pic.rotation.z = shake(t - knock, 6, 5) * 0.16; S.shoot(F.s, [mix(-2.5, -2.5 + near, ease(q, 0, 2.2)), 1.62, -0.05], [0, 1.60, -0.36], 36); };
  /** Dolores with a tumbler against the plaster, saying line i. */
  const listen = (i, t, more = {}) => { F.dol.root.visible = true; F.dol.pose({ turn: -0.10, yaw: -0.10, roll: -0.20, hl: [-0.56, 1.42, 0.12], sl: 0, hr: [0.30, 0.66, 0.16], fl: 0.75, ...(i == null ? {} : c.say(i, t)), smile: 0.35, side: 0.4, shut: 0.45, brow: 0.5, lookX: -0.4, ...more }); still(F.glass, 0, 0, Math.PI / 2); };
  /** From her neighbour out to both rooms. z 0 close on Dolores, 1 the whole house. */
  const both = (S, z, far = 9.8) => S.shoot(F.s, [mix(0.45, 0.0, z), 1.62, mix(5.4, far, z)], [mix(0.56, -0.12, z), mix(1.40, 1.22, z), 0], 29);
  return { home, wall, listen, both };
}

/** A telephone in a hand, its screen toward whoever holds it. `lit` is the screen's colour. */
export function phone(parent, lit = '#cfe6ff', color = '#2b2740') { const g = group(0, 0.10, 0.05, parent); box(0.17, 0.32, 0.022, vinyl(color, 0.35), 0, 0, 0, g, 0.02); const p = card(0.15, 0.29, (x, w, h) => { x.fillStyle = lit; x.fillRect(0, 0, w, h); }, 0, 0, -0.0125, g, { glow: 1 }); p.rotation.y = Math.PI; box(0.05, 0.05, 0.008, vinyl('#4a4566', 0.4), -0.045, 0.115, 0.012, g, 0.01); return g; }

/** Somebody's notebook, shut or open toward whoever holds it: the label looks at us, the page at them. For `take(side, notebook(...), 'edge', BOOK)`. */
export const BOOK = { h: 0.38, t: 0.045 };
export function notebook(label = 'Next door', color = '#6b3fa0', ink = '#3a2350') { const g = group(); box(0.30, 0.38, 0.045, vinyl(color, 0.6), 0, 0, 0, g, 0.015); card(0.22, 0.10, (x, w, h) => { x.fillStyle = '#fff6e6'; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.font = `${h * 0.8}px Hand`; x.textAlign = 'center'; x.fillText(label, w / 2, h * 0.74, w * 0.9); }, 0, 0.08, 0.024, g, { px: 1600 }); card(0.27, 0.35, (x, w, h) => { x.fillStyle = '#fff8e8'; x.fillRect(0, 0, w, h); x.fillStyle = '#9a93b5'; for (let i = 0; i < 8; i++) x.fillRect(w * 0.12, h * (0.12 + i * 0.1), w * (0.5 + 0.25 * Math.abs(Math.sin(i * 2))), 5); }, 0, 0, -0.024, g).rotation.y = Math.PI; return g; }

/** One big phone with a conversation on it. rows: { me, note: '11:02', text, small } from the top down; states lists how many rows each picture has and the line under the name. */
export function chat(S, name, rows, states, back = ['#5f7f7a', '#587772', '#7d9b92']) {
  const s = S.world({ back: '#2a2140', key: '#ffe6c0', keyAt: [-1.5, 3, 3.5], keyPower: 2.2, fill: 0.4, rimPower: 0.8 }); card(4, 5, spots(...back), 0, 1, -0.5, s); const b = group(0, 1, 0, s); b.rotation.set(-0.08, 0, 0.03); box(1.30, 2.44, 0.09, vinyl('#2b2740', 0.35), 0, 0, -0.06, b, 0.10);
  const draw = (n, under, part) => (x, w, h) => {
    x.fillStyle = '#f6efe2'; x.fillRect(0, 0, w, h); x.fillStyle = '#3f8f68'; x.fillRect(0, 0, w, h * 0.155); x.fillStyle = '#fff6e6'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `${h * 0.050}px Cap`; x.fillText(name, w * 0.07, h * 0.078, w * 0.86); x.font = `${h * 0.032}px Cap`; x.fillStyle = under.startsWith('!') ? '#ffe27a' : '#d3ead9'; x.fillText(under.replace('!', ''), w * 0.07, h * 0.127, w * 0.86);
    rows.slice(0, n).forEach((r, i) => { const W = w * 0.80, H = h * 0.135, X = r.me ? w * 0.16 : w * 0.04, Y = h * (0.19 + i * 0.165); x.fillStyle = r.me ? '#bfe6c9' : '#ffffff'; x.beginPath(); x.roundRect(X, Y, W, H, 34); x.fill(); x.fillStyle = '#2f2a55';
      if (r.note) { x.beginPath(); x.moveTo(X + W * 0.06, Y + H * 0.28); x.lineTo(X + W * 0.06, Y + H * 0.72); x.lineTo(X + W * 0.14, Y + H * 0.5); x.fill(); for (let j = 0; j < 22; j++) { const q = H * (0.14 + 0.42 * Math.abs(Math.sin(j * 1.9 + i * 2) * Math.sin(j * 0.6 + 1))); x.fillStyle = j / 22 < part && i === 0 ? '#d8443a' : '#8d88ab'; x.fillRect(X + W * (0.18 + j * 0.0225), Y + H * 0.5 - q / 2, W * 0.013, q); } x.fillStyle = '#2f2a55'; x.font = `${H * 0.29}px Cap`; x.textAlign = 'right'; x.fillText(r.note, X + W * 0.96, Y + H * 0.61); x.textAlign = 'left'; }
      else { x.font = `${H * (r.size ?? 0.36)}px Cap`; x.fillText(r.text, X + W * 0.06, Y + H * 0.62, W * 0.88); } });
  };
  const looks = states.map(([n, under, part = 0]) => card(1.16, 2.28, draw(n, under, part), 0, 0, 0, b, { px: 900, glow: 0.35 })); const show = (k) => looks.forEach((q, i) => { q.visible = i === k; }); show(0); return { s, b, show };
}
