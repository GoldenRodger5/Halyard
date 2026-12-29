/**
 * The short way to write a toy-cast film: rooms, furniture, moods, a camera that knows where people stand, and shots
 * written as a list. CARD.md explains it on one page. Everything here only fills in what stage.js, people.js and act.js do,
 * so a shot that needs more is still a plain function.
 */
import { THREE, stage, vinyl, mesh, ball, box, rod, pill, lathe, card, group, mix, ease, shake, rnd, tell } from './stage.js';
import { person, bob, shortHair } from './people.js';
import { plant, boards, flats, still } from './thin_walls.js';
import { spots, sign, clock } from './next_door.js';

export * from './stage.js';
export { person, messyBun, rollers, shortHair, bob } from './people.js';
export { HER, DOL, KEV, plant, still } from './thin_walls.js';
export { page, sign, spots } from './next_door.js';

/** More people to start from. Change skin, hair, lids, age and how they stand, never only the wig. */
export const MAN = { skin: '#c98a62', blush: '#c9604a', hair: shortHair('#2b2026', 0.09), brow: '#241a20', top: '#c9573f', iris: '#3a2418', lid: '#b87850', browThick: 0.024 };
export const OLDER = { skin: '#d9a184', blush: '#cf6552', hair: shortHair('#8c8892', 0.02), brow: '#6a6670', top: '#5a6478', iris: '#3d4a55', lid: '#c98f70', browThick: 0.026, age: '#b07a5c' };
export const FRIEND = { skin: '#7d4a2f', blush: '#a8412f', hair: bob('#241a22'), brow: '#1e1418', top: '#e0a13a', lashes: 1, lid: '#c06a4a', lip: '#a8323f', iris: '#3a2418', earring: '#f0d9a0' };
/** A cloud of dark curls. */
export const curls = (color) => (h) => { shortHair(color, 0.05)(h); const m = vinyl(color, 0.6); for (let i = 0; i < 150; i++) { const y = 0.66 - 0.98 * ((i + 0.5) / 150), a = i * 2.39996, k = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (y < (k < 0.75 ? 0.40 : k < 1.15 ? 0.16 : -0.3)) continue; const q = 0.545 * Math.sqrt(Math.max(0.03, 1 - ((y - 0.02) / 0.68) ** 2)), r = 0.098 + 0.022 * Math.sin(i * 5.1); ball(r, m, Math.sin(a) * q * 1.02, y, Math.cos(a) * q * 0.95 - 0.03, h); } };
export const FAIR = { skin: '#efc3a4', blush: '#e57a6c', hair: bob('#d9a24a'), brow: '#a8752e', top: '#7f8fd6', lashes: 1, lid: '#e0a58c', lip: '#c8505a', iris: '#4e7a5f', earring: '#e9b949' };

// ── Rooms ─────────────────────────────────────────────────────────────────
/** Light by the hour. Each has its own key, rim and a lamp that could be in the picture. */
const HOUR = {
  night: { back: '#17132b', key: '#ffd9a6', keyAt: [-3, 3.5, 4.4], keyPower: 3.3, sky: 0.7, fill: 0.30, rim: '#6d8cff', rimPower: 1.6, lamp2: ['#ffc27a', 1.4] },
  evening: { back: '#3a2a3a', key: '#ffe6c0', keyAt: [-1.6, 3.6, 4.2], keyPower: 3.2, sky: 0.95, fill: 0.40, rim: '#ff9d7a', rimPower: 1.5, lamp2: ['#ffdcae', 0.9] },
  day: { back: '#e9c9a0', key: '#fff0d0', keyAt: [-2, 4, 4], keyPower: 3.4, sky: 0.9, fill: 0.5, rim: '#ffb36b', rimPower: 1.6, lamp2: ['#fff0d0', 0] },
  grey: { back: '#6d7a80', key: '#eef6ff', keyAt: [-2, 4, 4], keyPower: 2.7, sky: 0.85, fill: 0.42, rim: '#b9d2e0', rimPower: 1.6, lamp2: ['#eef6ff', 0] },
  neon: { back: '#10142e', key: '#dff2ff', keyAt: [-1.2, 4.4, 3.2], keyPower: 2.8, sky: 0.55, fill: 0.26, rim: '#ff5f8a', rimPower: 2.4, lamp2: ['#ffe9b8', 2] },
};
const plain = (a) => (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); };
const stripes = (a, b) => (x, w, h) => { const m = 900 * 0.13; for (let i = 0; i * m < w; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * m, 0, m + 1, h); } };
const tiles = (a, b) => (x, w, h) => { const m = 900 * 0.24; x.fillStyle = b; x.fillRect(0, 0, w, h); x.fillStyle = a; for (let i = 0; i * m < w; i++) for (let j = 0; j * m < h; j++) x.fillRect(i * m + 3, j * m + 3, m - 6, m - 6); };
const checks = (a, b) => (x, w, h) => { const m = 900 * 0.3; for (let i = 0; i * m < w; i++) for (let j = 0; j * m < h; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * m, j * m, m + 1, m + 1); } };
const PATTERN = { spots, stripes, tiles, checks, plain, boards };

/**
 * A room open at the front. wall and floor: [pattern, colours...] with spots, stripes, tiles, checks, plain or boards.
 * wide and tall in metres, back where the far wall stands, sides true for a narrow place (an elevator, a car, a closet).
 * cast: { her: HER, kev: KEV }. Everybody not named in a shot is hidden.
 */
export function room(S, { hour = 'evening', wall = ['spots', '#c9b27c', '#c2aa73', '#dcc897'], floor = ['boards', '#7a4a3c', '#6d4035'], wide = 6, tall = 4.4, back = -1.1, sides = false, cast = {}, light = {} }) {
  const h = HOUR[hour], s = S.world({ rimAt: [2.6, 2.8, -1.4], room: Math.max(6, wide + 2), ...h, ...light }), made = ([p, ...c]) => PATTERN[p](...c);
  card(wide, tall, made(wall), 0, tall / 2, back, s); box(wide, 0.14, 0.05, vinyl('#f1e6d4', 0.5), 0, 0.07, back + 0.02, s, 0.01); card(wide, 4.6 - back, made(floor), 0, 0, (4.6 + back) / 2, s).rotation.x = -Math.PI / 2;
  if (sides) for (const k of [-1, 1]) { const c = card(back * -1 + 0.5, tall, made(wall), k * wide / 2, tall / 2, (back + 0.5) / 2, s); c.rotation.y = -k * Math.PI / 2; }
  const bulb = new THREE.PointLight(h.lamp2[0], h.lamp2[1], 4.5, 1.6); bulb.position.set(-0.3, 2.0, 1.2); s.add(bulb);
  const R = { s, bulb, who: {}, reset: [] }; for (const n in cast) { R[n] = R.who[n] = person(cast[n]); s.add(R[n].root); } return R;
}

/** Rant to a Plant's two flats and the wall between them. her stands around x -1, dol around x 0.8 listening at the wall. R.pot is the plant, R.pic the picture that shakes on a knock. */
export function home(S) { const f = flats(S), R = { ...f, who: { her: f.her, dol: f.dol }, reset: [(t) => { f.pot.userData.sway(t); f.pot.position.set(-0.34, 0.95, 0.1); f.pic.rotation.z = 0; f.spoon.visible = false; f.glass.visible = true; }] }; return R; }
/** Dolores with a glass at the wall: add { x: 0.8, z: 0.18 } and call glassed(R) in the shot's extra. */
export const AT_WALL = { x: 0.8, z: 0.18, turn: -0.10, yaw: -0.10, roll: -0.20, hl: [-0.56, 1.42, 0.12], sl: 0, hr: [0.30, 0.66, 0.16], fl: 0.75, shut: 0.55, smile: 0.35, side: 0.5, lookX: -0.3, brow: 0.4 };
export const glassed = (R) => still(R.glass, 0, 0, Math.PI / 2);
/** The camera on the wall while it speaks. knocked: the film time of a knock. */
export const onWall = (knocked) => (S, R, q, t) => { if (knocked) R.pic.rotation.z = shake(t - knocked, 6, 5) * 0.16; S.shoot(R.s, [mix(-2.5, -1.8, ease(q, 0, 2.2)), 1.62, -0.05], [0, 1.60, -0.36], 36); };
/** Both flats cut open, her on the left, Dolores on the right. */
export const bothFlats = (S, R, q) => S.shoot(R.s, [mix(-0.35, 0.02, ease(q, 0, 2.2)), 1.62, mix(9.2, 9.8, ease(q, 0, 2.2))], [-0.12, 1.22, 0], 29);

// ── Things. Each stands on the floor of its parent at x, z unless y is given, and comes back as a group to move or turn. ──
const at = (p, x, z, y = 0) => group(x, y, z, p.s ?? p);
export const table = (p, x, z, { w = 1.3, d = 0.6, h = 0.78, color = '#d9a06a' } = {}) => { const g = at(p, x, z); box(w, 0.06, d, vinyl(color, 0.5), 0, h, 0, g); for (const i of [-1, 1]) for (const j of [-1, 1]) rod(0.03, 0.024, h, vinyl(color, 0.6), i * (w / 2 - 0.08), h / 2, j * (d / 2 - 0.08), g); return g; };
export const counter = (p, x, z, { w = 1.5, h = 0.86, color = '#d9a441', top = '#f1e6d4' } = {}) => { const g = at(p, x, z); box(w, h - 0.05, 0.5, vinyl(color, 0.6), 0, (h - 0.05) / 2, 0, g); box(w + 0.06, 0.06, 0.56, vinyl(top, 0.4), 0, h, 0, g); const n = Math.max(1, Math.round(w / 0.5)); for (let i = 0; i < n; i++) { const q = box(w / n - 0.06, h - 0.26, 0.03, vinyl(color, 0.45), (i + 0.5) * w / n - w / 2, h / 2 - 0.02, 0.25, g); ball(0.024, vinyl('#6b4a2a', 0.4), w / n * 0.3, 0.18, 0.03, q); } return g; };
export const sofa = (p, x, z, { w = 1.7, color = '#4f9a94' } = {}) => { const g = at(p, x, z), c = vinyl(color, 0.9); box(w, 0.42, 0.72, c, 0, 0.30, 0, g, 0.12); box(w, 0.95, 0.24, c, 0, 0.72, -0.32, g, 0.12); for (const k of [-1, 1]) box(0.2, 0.62, 0.74, c, k * w / 2, 0.38, 0, g, 0.09); return g; };
export const chair = (p, x, z, { color = '#b9784a', seat = 0.5 } = {}) => { const g = at(p, x, z), c = vinyl(color, 0.6); box(0.46, 0.05, 0.44, c, 0, seat, 0, g); for (const i of [-1, 1]) { rod(0.022, 0.02, seat, c, i * 0.19, seat / 2, 0.18, g); rod(0.022, 0.02, seat + 0.62, c, i * 0.19, (seat + 0.62) / 2, -0.19, g); } for (const y of [0.24, 0.44]) box(0.4, 0.09, 0.025, c, 0, seat + y, -0.19, g); return g; };
export const bed = (p, x, z, { w = 1.7, color = '#7a8fc9', wood = '#8a5a34' } = {}) => { const g = at(p, x, z); box(w + 0.1, 0.9, 0.08, vinyl(wood, 0.5), 0, 0.55, -1.0, g, 0.04); box(w, 0.36, 2.0, vinyl('#fff6e6', 0.9), 0, 0.30, 0, g, 0.1); box(w + 0.06, 0.2, 1.35, vinyl(color, 0.95), 0, 0.46, 0.36, g, 0.09); for (const k of [-1, 1]) box(w * 0.4, 0.16, 0.36, vinyl('#fffaf2', 0.9), k * w * 0.24, 0.55, -0.72, g, 0.08); return g; };
/** A door in the far wall. The group turns on its hinge: rotation.y -1.8 is open. */
export const door = (p, x, z, { color = '#a8483f', panel = '#b9574c', name = '' } = {}) => { const f = at(p, x, z), t = vinyl('#f1e6d4', 0.5); for (const k of [-1, 1]) box(0.09, 2.32, 0.14, t, k * 0.62, 1.14, 0, f); box(1.33, 0.09, 0.14, t, 0, 2.32, 0, f); const g = group(0.57, 0, 0.03, f), d = box(1.13, 2.26, 0.06, vinyl(color, 0.5), -0.565, 1.14, 0, g); for (const y of [0.55, -0.5]) box(0.78, 0.75, 0.02, vinyl(panel, 0.5), 0, y, 0.035, d); ball(0.05, vinyl('#e0b34a', 0.25), -0.45, -0.05, 0.08, d); if (name) card(0.24, 0.16, sign('#e0b34a', '#4a3010', name), 0, 0.72, 0.05, d); return g; };
/** view: 'night', 'day', or your own (ctx, w, h) => {}. */
export const pane = (p, x, y, z, { w = 0.8, h = 0.9, view = 'night' } = {}) => {
  const g = at(p, x, z, y), t = vinyl('#f1e6d4', 0.6), night = view === 'night';
  card(w, h, typeof view === 'function' ? view : (c, a, b) => { const q = c.createLinearGradient(0, 0, 0, b); q.addColorStop(0, night ? '#1b2350' : '#8fd0ea'); q.addColorStop(1, night ? '#3c4a86' : '#e6f4ee'); c.fillStyle = q; c.fillRect(0, 0, a, b); c.fillStyle = night ? '#fff3cf' : '#fff'; c.beginPath(); c.arc(a * 0.68, b * 0.27, a * (night ? 0.1 : 0.14), 0, 7); c.fill(); for (let i = 0; i < 6; i++) { const y0 = b * (0.6 + rnd(i) * 0.2); c.fillStyle = night ? '#141a38' : '#c98f70'; c.fillRect(i * a / 6, y0, a / 6 - 4, b); c.fillStyle = night ? '#f6c65b' : '#fff0d0'; for (let j = 0; j < 3; j++) c.fillRect(i * a / 6 + 14 + rnd(i + j) * 50, y0 + 20 + j * 40, 12, 16); } }, 0, 0, 0, g);
  for (const [a, b, i, j] of [[w + 0.1, 0.06, 0, h / 2], [w + 0.14, 0.07, 0, -h / 2], [0.05, h, -w / 2, 0], [0.05, h, w / 2, 0], [0.03, h, 0, 0]]) box(a, b, 0.05, t, i, j, 0.01, g, 0.01); return g;
};
/** Something flat on a wall: words, or art as (ctx, w, h) => {}. */
export const frame = (p, x, y, z, { w = 0.42, h = 0.52, art = 'HOME', color = '#e9c27a', ink = '#b8463f', paper = '#f7ecd8' } = {}) => { const g = at(p, x, z, y); box(w + 0.07, h + 0.07, 0.035, vinyl(color, 0.5), 0, 0, 0, g, 0.015); card(w, h, typeof art === 'function' ? art : (c, a, b) => { c.fillStyle = paper; c.fillRect(0, 0, a, b); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = art.split('\n'); c.font = `${b * 0.62 / n.length}px Cap`; n.forEach((q, i) => c.fillText(q, a / 2, b * (i + 0.5 + (n.length > 1 ? 0 : 0.03)) / n.length, a * 0.88)); }, 0, 0, 0.02, g); return g; };
export const lampOn = (p, x, z, { h = 1.35, color = '#ffe0b0', glow = '#ffb45e', power = 1.5 } = {}) => { const g = at(p, x, z), m = vinyl('#c99a3a', 0.35); rod(0.016, 0.016, h, m, 0, h / 2, 0, g); rod(0.13, 0.15, 0.03, m, 0, 0.02, 0, g); lathe([[0.12, 0.3], [0.17, 0.12], [0.24, 0]], new THREE.MeshStandardMaterial({ color, emissive: glow, emissiveIntensity: 0.75, side: THREE.DoubleSide }), 0, h - 0.05, 0, g); const l = new THREE.PointLight(glow, power, 4, 1.6); l.position.set(0, h + 0.1, 0.3); g.add(l); g.userData.light = l; return g; };

/**
 * Things to hold. hold(R, 'her', 'r', phone()) shuts her right hand round it for as long as it is visible. A thing of your own says how it is held:
 * hold(R, 'her', 'l', thing, { way: 'side', r: 0.05, up: 0 }), ways in people.js: edge phone side under wall. turn tilts hand and thing, [x, y, z].
 */
export function hold(R, who, side, thing, o = {}) { const { way = 'side', turn, ...size } = { ...thing.userData.way, ...o }, g = group(), k = group(0, 0, 0, g); k.add(thing); if (thing.userData.ear && side === 'r') k.rotation.y = Math.PI; return R[who].take(side, g, way, turn ? { ...size, tip: turn } : size); }
/** Both arms round a pot: carry(R, 'her') and { at: [0, 0.50, 0.42] } in the pose for where its foot is. size 0.68 keeps the leaves off the mouth; 1 is the pot as it stands on a table. */
export const carry = (R, who, pot = plant({ saucer: false }), size = 0.68) => { const g = group(); pot.scale.setScalar(size); g.add(pot); R.reset.push((t) => pot.userData.sway?.(t)); return R[who].carry(g, { r: (pot.userData.r ?? 0.158) * size, up: (pot.userData.up ?? 0.15) * size }); };
/** Her plant since "The plant is half mine": in the good soup pot, red. carry(R, 'her', soupPot()). */
export function soupPot() { const g = group(), m = vinyl('#d8443a', 0.3); lathe([[0.002, 0], [0.19, 0.004], [0.205, 0.05], [0.205, 0.20], [0.212, 0.215]], m, 0, 0, 0, g); rod(0.195, 0.195, 0.02, vinyl('#3a241c', 1), 0, 0.195, 0, g); for (const k of [-1, 1]) mesh(new THREE.TorusGeometry(0.050, 0.016, 10, 24), vinyl('#2a2028', 0.4), k * 0.225, 0.15, 0, g); const p = plant({ saucer: false, bare: true }); p.position.set(0, -0.045, 0); for (const q of [...p.children]) if (q.geometry?.parameters?.radius === 0.007) p.remove(q); g.add(p); g.userData = { sway: p.userData.sway, r: 0.205, up: 0.09 }; return g; }
const held = (g, way, more) => { g.userData.way = { way, ...more }; return g; };
export const phone = (color = '#2b2430', draw = plain('#bfe6f2')) => { const g = group(); box(0.15, 0.29, 0.025, vinyl(color, 0.35), 0, 0, 0, g, 0.02); card(0.125, 0.255, draw, 0, 0, -0.0135, g, { glow: 1, px: 1600 }).rotation.y = Math.PI; return held(g, 'phone', { h: 0.29, t: 0.025 }); };
export const mug = (color = '#e2574c') => { const g = group(); lathe([[0.002, 0], [0.066, 0.004], [0.074, 0.06], [0.074, 0.15]], vinyl(color, 0.35, { side: THREE.DoubleSide }), 0, 0, 0, g); rod(0.068, 0.068, 0.01, vinyl('#4a2a1c', 0.3), 0, 0.125, 0, g); mesh(new THREE.TorusGeometry(0.042, 0.012, 10, 24), vinyl(color, 0.35), 0.092, 0.075, 0, g); g.userData.ear = true; return held(g, 'side', { r: 0.074, up: 0.075 }); };
export const book = (color = '#6b3fa0', title = '') => { const g = group(); box(0.30, 0.38, 0.045, vinyl(color, 0.6), 0, 0, 0, g, 0.015); if (title) card(0.22, 0.11, sign('#fff6e6', '#3a2350', title, 0.6), 0, 0.08, 0.025, g, { px: 1600 }); return held(g, 'edge', { h: 0.38, t: 0.045 }); };
export const bag = (color = '#e9a13b') => { const g = group(); box(0.34, 0.27, 0.12, vinyl(color, 0.6), 0, -0.22, 0, g, 0.05); mesh(new THREE.TorusGeometry(0.1, 0.014, 10, 30, Math.PI), vinyl(color, 0.6), 0, -0.09, 0, g); return held(g, 'side', { r: 0.014, up: 0 }); };

// From "Stuck in the elevator". When a film makes a thing another film could use, it goes here.
/** A clock face for a frame or a card. */
export const dial = (h, m) => (c, a, b) => { c.fillStyle = '#fff6e4'; c.fillRect(0, 0, a, b); c.strokeStyle = '#3a2430'; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const k = i * Math.PI / 6; c.lineWidth = a * 0.02; c.beginPath(); c.moveTo(a / 2 + Math.sin(k) * a * 0.40, b / 2 - Math.cos(k) * a * 0.40); c.lineTo(a / 2 + Math.sin(k) * a * 0.45, b / 2 - Math.cos(k) * a * 0.45); c.stroke(); } for (const [k, l, w] of [[(h + m / 60) * Math.PI / 6, 0.22, 0.05], [m * Math.PI / 30, 0.36, 0.035]]) { c.lineWidth = a * w; c.beginPath(); c.moveTo(a / 2, b / 2); c.lineTo(a / 2 + Math.sin(k) * a * l, b / 2 - Math.cos(k) * a * l); c.stroke(); } };
/** Paper flags on a string, along a wall. */
export const banner = (R, y, z, L = 'HAPPY BIRTHDAY') => { const p = R.s ?? R, col = ['#e2574c', '#f0b53f', '#4aa3a0', '#d977a0']; [...L].forEach((q, i) => { if (q === ' ') return; const u = i - (L.length - 1) / 2; card(0.17, 0.23, (c, a, b) => { c.fillStyle = col[i % 4]; c.fillRect(0, 0, a, b); c.fillStyle = '#fff6e4'; c.font = `${b * 0.75}px Cap`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q, a / 2, b * 0.54); }, u * 0.185, y + 0.0045 * u * u, z, p).rotation.z = u * 0.012; }); };
export function handset(color = '#d8332f') { const g = group(); g.scale.setScalar(1.5); const m = vinyl(color, 0.25); rod(0.032, 0.032, 0.24, m, 0, 0.0, 0, g); for (const k of [-1, 1]) ball(0.058, m, 0.03, k * 0.13, 0, g, 1, 0.8, 1); return held(g, 'side', { r: 0.048, up: 0 }); }
/** The dog, as in "The plant is half mine": g.userData.act(t, { wag, yaw, pitch, trot }), g.userData.mouth to hang something in. */
export function dogOf(parent) {
  const g = group(0, 0, 0, parent), fur = vinyl('#d9a15c', 0.8), pale = vinyl('#f3dcb4', 0.8), ear = vinyl('#a8683a', 0.8); const b = pill(0.15, 0.26, fur, 0, 0.33, 0, g); b.rotation.x = Math.PI / 2; ball(0.13, pale, 0, 0.30, 0.10, g, 0.95, 0.9, 1.1); for (const x of [-0.085, 0.085]) for (const z of [-0.15, 0.17]) { pill(0.045, 0.14, fur, x, 0.13, z, g); ball(0.055, pale, x, 0.045, z + 0.02, g, 1, 0.7, 1.25); }
  const h = group(0, 0.55, 0.24, g); ball(0.20, fur, 0, 0, 0, h, 1.05, 0.98, 0.95); ball(0.105, pale, 0, -0.065, 0.15, h, 1.1, 0.8, 1); ball(0.040, vinyl('#2a1a18', 0.25), 0, -0.02, 0.25, h, 1.2, 0.9, 0.8); const ears = [-1, 1].map((s) => { const e = group(s * 0.17, 0.10, 0, h); const q = ball(0.075, ear, s * 0.02, -0.10, 0.02, e, 0.6, 1.6, 0.9); q.rotation.z = s * 0.15; return e; });
  for (const s of [-1, 1]) { ball(0.050, '#fffaf2', s * 0.078, 0.055, 0.145, h); ball(0.032, vinyl('#1a1014', 0.15), s * 0.080, 0.055, 0.170, h); ball(0.009, new THREE.MeshBasicMaterial({ color: '#fff' }), s * 0.080 - 0.01, 0.072, 0.198, h).castShadow = false; const w = pill(0.011, 0.045, ear, s * 0.08, 0.135, 0.165, h); w.rotation.z = Math.PI / 2 - s * 0.35; }
  const tail = group(0, 0.42, -0.26, g); const q = pill(0.030, 0.16, fur, 0, 0.09, -0.04, tail); q.rotation.x = -0.5; const c = mesh2(g); void c;
  /** wag 0..1, look: where the head turns [yaw, pitch], sad drops the ears. */
  g.userData.act = (t, { wag = 0, yaw = 0, pitch = 0, trot = 0 } = {}) => { tail.rotation.z = Math.sin(t * 16) * 0.6 * wag; h.rotation.set(-pitch, yaw, Math.sin(t * 1.3) * 0.04, 'YXZ'); ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.05 + 0.12 * trot * Math.abs(Math.sin(t * 9))); }); g.position.y = Math.abs(Math.sin(t * 9)) * 0.05 * trot; }; g.userData.head = undefined; g.userData.mouth = group(0, -0.13, 0.24, h); return g;
}
const mesh2 = (g) => { const c = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.020, 10, 36), vinyl('#c23a32', 0.5)); c.position.set(0, 0.42, 0.17); c.rotation.x = Math.PI / 2 - 0.55; g.add(c); const t = ball(0.028, vinyl('#e9b949', 0.25, { metalness: 0.6 }), 0, 0.36, 0.30, g); t.castShadow = false; return c; };
/** The ring he never took out of his pocket, as in "Ex moved in upstairs". */
export function ring(parent, k = 1) { const g = group(0, 0, 0, parent); g.scale.setScalar(k); mesh(new THREE.TorusGeometry(0.052, 0.013, 14, 44), vinyl('#f0bf4a', 0.2, { metalness: 0.55 }), 0, 0.055, 0, g); const s = mesh(new THREE.OctahedronGeometry(0.036), new THREE.MeshStandardMaterial({ color: '#d6f4ff', emissive: '#8fdcff', emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.1 }), 0, 0.142, 0, g); s.rotation.y = 0.5; return g; }
/** On a table at y 0.81. lit: burning candles, g.userData.fire to flicker or blow out. stub: burnt down. */
export function cake(p, x, y, z, lit = true, stub = false) { const g = group(x, y, z, p); lathe([[0.002, 0], [0.24, 0], [0.24, 0.02]], vinyl('#f7efe0', 0.4), 0, 0, 0, g); rod(0.19, 0.19, 0.15, vinyl('#f4b8c4', 0.55), 0, 0.09, 0, g); rod(0.195, 0.195, 0.035, vinyl('#fff6ea', 0.5), 0, 0.17, 0, g); for (let i = 0; i < 9; i++) ball(0.026, vinyl('#d8332f', 0.3), Math.sin(i * 0.698) * 0.155, 0.20, Math.cos(i * 0.698) * 0.155, g); g.userData.fire = []; for (const k of [-0.07, 0, 0.07]) { const h = stub ? 0.035 + (k + 0.07) * 0.12 : 0.13; rod(0.011, 0.011, h, vinyl(k ? '#4aa3a0' : '#f0b53f', 0.4), k, 0.19 + h / 2, 0, g); if (lit) g.userData.fire.push(ball(0.017, new THREE.MeshBasicMaterial({ color: '#ffdc7a' }), k, 0.21 + h, 0, g, 0.8, 1.6, 0.8)); } if (lit) { const l = new THREE.PointLight('#ffb35a', 1.3, 2.2, 1.6); l.position.set(0, 0.42, 0.18); g.add(l); } return g; }
/** A party hat. */
export const cone = (p, x, y, z, s = 1, c = '#e2574c') => { const g = group(x, y, z, p); rod(0.004, 0.11 * s, 0.24 * s, vinyl(c, 0.5), 0, 0.12 * s, 0, g); ball(0.035 * s, vinyl('#fff1c9', 0.8), 0, 0.25 * s, 0, g); return g; };

/** A close picture of a screen: rows of [text, 'me' or 'you'], shown one after the other. show(k) leaves the first k. */
export function chat(S, title, rows, { back = '#3f7d8a' } = {}) {
  const s = S.world({ back, keyPower: 3, fill: 0.4, rimPower: 0.8 }); card(4, 4, spots('#3f7d8a', '#3a7682', '#5a97a3'), 0, 1, -0.4, s); const b = group(0, 1, 0, s); b.rotation.set(-0.08, 0, 0.035); box(1.06, 1.96, 0.09, vinyl('#2b2430', 0.35), 0, -0.05, -0.06, b, 0.08);
  const sheet = (n) => card(0.96, 1.82, (x, w, h) => { x.fillStyle = '#f6f1ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#e6dccd'; x.fillRect(0, 0, w, h * 0.10); x.fillStyle = '#2b2430'; x.textAlign = 'center'; x.font = `${h * 0.045}px Cap`; x.fillText(title, w / 2, h * 0.068); let y = h * 0.14; x.font = `${h * 0.040}px Cap`; for (const [q, who] of rows.slice(0, n)) { const words = q.split(' '), lines = ['']; for (const k of words) { if (x.measureText(lines.at(-1) + ' ' + k).width > w * 0.62) lines.push(k); else lines[lines.length - 1] = (lines.at(-1) + ' ' + k).trim(); } const wide = Math.max(...lines.map((k) => x.measureText(k).width)) + w * 0.09, tall = h * (0.03 + lines.length * 0.046), left = who === 'me' ? w * 0.96 - wide : w * 0.04; x.fillStyle = who === 'me' ? '#4f8fe0' : '#ffffff'; x.beginPath(); x.roundRect(left, y, wide, tall, h * 0.022); x.fill(); x.fillStyle = who === 'me' ? '#fff' : '#2b2430'; x.textAlign = 'left'; lines.forEach((k, i) => x.fillText(k, left + w * 0.045, y + h * (0.048 + i * 0.046))); y += tall + h * 0.018; } }, 0, -0.05, 0.0, b, { px: 1000 });
  const all = Array.from({ length: rows.length + 1 }, (_, i) => sheet(i)), show = (k) => all.forEach((q, i) => { q.visible = i === Math.min(k, rows.length); }); show(rows.length); return { s, show, who: {}, reset: [] };
}

// ── Moods: where a pose starts. Change what the story needs; the same face twice in a film is a waste. ──────────────
export const MOOD = {
  tells: { smile: 0.2, brow: 0.25, shut: 0.22, turn: 0.3, yaw: 0.1, lookX: 0.4, hr: [0.42, 1.16, 0.34], fr: -0.3, hl: [-0.36, 0.78, 0.22] },
  listens: { smile: 0.05, shut: 0.36, brow: 0.1, roll: -0.08, hl: [-0.33, 0.68, 0.16], hr: [0.33, 0.68, 0.16] },
  smug: { smile: 0.55, side: 0.6, shut: 0.44, cock: 1, brow: 0.2, roll: 0.06, hr: [0.40, 0.92, 0.32], fr: 0.4, hl: [-0.38, 0.66, 0.14] },
  shock: { calm: 0, open: 0.55, wide: 0.75, smile: -0.35, brow: 1, frown: -0.3, shut: 0, fl: -0.8, fr: -0.8, hl: [-0.40, 1.06, 0.26], hr: [0.40, 1.06, 0.26] },
  stare: { calm: 0, smile: -0.05, shut: 0.40, brow: -0.1, hl: [-0.35, 0.62, 0.12], hr: [0.35, 0.62, 0.12] },
  angry: { frown: 0.95, brow: -0.1, smile: -0.5, shut: 0.16, lean: 0.05, fl: 0.95, fr: 0.95, hl: [-0.36, 0.86, 0.26], hr: [0.40, 1.10, 0.34] },
  sad: { smile: -0.5, brow: 0.7, frown: -0.75, shut: 0.46, pitch: -0.12, roll: 0.09, lookY: -0.6, hl: [-0.28, 0.58, 0.16], hr: [0.28, 0.58, 0.16] },
  sweet: { smile: 0.6, brow: 0.4, frown: -0.6, shut: 0.32, roll: 0.10, hl: [-0.10, 0.96, 0.42], hr: [0.10, 0.96, 0.42], fl: 0.5, fr: 0.5 },
  laugh: { open: 0.5, smile: 1, brow: 0.6, shut: 0.62, squint: 0.7, pitch: 0.10, hl: [-0.24, 0.92, 0.36], hr: [0.42, 1.0, 0.28], fr: -0.3 },
  doubt: { cock: 1, smile: -0.15, side: -0.5, shut: 0.42, frown: 0.25, roll: -0.10, hl: [0.10, 0.88, 0.40], hr: [-0.06, 0.96, 0.44], fl: 0.6, fr: 0.6 },
  plead: { smile: -0.2, brow: 0.9, frown: -0.8, shut: 0.12, lookY: 0.2, hl: [-0.07, 1.06, 0.46], hr: [0.07, 1.06, 0.46], fl: 0.1, fr: 0.1 },
  shrug: { smile: 0.1, brow: 0.8, shut: 0.34, roll: 0.10, bob: 0.02, hl: [-0.52, 1.02, 0.30], hr: [0.52, 1.02, 0.30], sl: -1.2, sr: 1.2, fl: -0.2, fr: -0.2 },
  points: { brow: 0.4, shut: 0.2, hr: [0.30, 1.22, 0.50], fr: 0.6, hl: [-0.36, 0.72, 0.18] },
  whispers: { smile: 0.1, brow: 0.5, shut: 0.3, lean: 0.06, hr: [0.34, 1.34, 0.36], fr: 0, sr: 0.9, hl: [-0.34, 0.74, 0.2] },
  guilty: { smile: -0.15, side: 0.3, brow: 0.6, frown: -0.5, shut: 0.12, lookX: 0.8, lookY: -0.2, pitch: -0.06, hl: [-0.14, 0.80, 0.40], hr: [0.14, 0.80, 0.40], fl: 0.6, fr: 0.6 },
  hugs: { smile: 0.3, shut: 0.3, hl: [0.02, 0.76, 0.42], hr: [0.34, 0.78, 0.36], fl: 0.4, fr: 0.4 },
};
/** Seconds of a mood: ['smug', { yaw: 0.2 }, 12.4, 'shock'] is smug until film time 12.4, then shocked. Objects are added to what came before. */
function pose(list, t, q) { let p = {}, on = true; for (const x of [list].flat()) { if (typeof x === 'number') { if (t < x) on = false; continue; } if (!on) continue; if (typeof x === 'string') { if (!MOOD[x]) throw new Error('no such mood: ' + x); p = { x: p.x, z: p.z, y: p.y, turn: p.turn, yaw: p.yaw, lookX: p.lookX, ...MOOD[x], ...(p.turn !== undefined && { turn: p.turn }), ...(p.yaw !== undefined && { yaw: p.yaw }) }; } else p = { ...p, ...(typeof x === 'function' ? x(q, t) : x) }; } for (const k in p) if (p[k] === undefined) delete p[k]; return p; }

// ── Camera ────────────────────────────────────────────────────────────────
/** size: tight, face, half, body. Several people, 'her kev', are all in the picture. o: side, up, push (0.08 nearer, -0.08 away), lens, over (seconds), dx, dy. */
function aim(S, R, [size, who, o = {}], q) {
  const roots = who.split(' ').map((n) => { if (!R.who[n]) throw new Error('nobody called ' + n); return R.who[n].root.position; }), xs = roots.map((p) => p.x), z = roots.reduce((a, p) => a + p.z, 0) / roots.length, y = roots.reduce((a, p) => a + p.y, 0) / roots.length, x = (Math.min(...xs) + Math.max(...xs)) / 2 + (o.dx ?? 0), span = Math.max(...xs) - Math.min(...xs), lens = o.lens ?? 30;
  const far = { tight: 3.9, face: 4.3, half: 5.0, body: 6.6 }[size]; if (!far) throw new Error('no such size: ' + size); const need = roots.length > 1 ? Math.max(far, (span + 1.12) / 0.3014) : far, over = o.over ?? 3, d = need * (1 - (o.push ?? 0.08) * ease(q, 0, over)), aimY = y + { tight: 1.42, face: 1.36, half: 1.31, body: 1.10 }[size] - (roots.length > 1 ? Math.max(0, d - 5) * 0.03 : 0) + (o.dy ?? 0);
  S.shoot(R.s, [x + (o.side ?? 0) * d * 0.25, aimY + 0.24 + (o.up ?? 0), z + d], [x, aimY, z], lens);
}

/**
 * The film. rooms are functions of S, or things made by page and chat. A shot is
 *   [start, room, camera, { name: mood list, talks: 'kev' }, extra(q, t, room)]
 * start is film seconds, from at(line, word). camera is ['face', 'her', {...}] or a function (S, R, q, t).
 * talks: whose mouth follows the recording while this shot lasts (a name, or [name, line, first word]).
 * voices: { dolores: 'dol' } moves the right mouth by itself whenever that voice speaks and the person is in the picture.
 */
export function film(canvas, scale, L, { rooms, shots, voices = {}, over, look }) {
  const S = stage(canvas, scale), R = {}, C = clock(L); for (const n in rooms) R[n] = rooms[n](S);
  const rows = shots({ ...C, L, R, T: L.T }).map(([a, ...r]) => [Math.max(0, a), ...r]); rows.forEach(([a], i) => { if (i && a <= rows[i - 1][0]) throw new Error(`shot ${i} starts at ${a.toFixed(2)}, not after shot ${i - 1}`); });
  const line = (t) => L.lines.findLastIndex((l) => l.at <= t + 0.03);
  return tell({ S, canvas, scale, T: L.T, lines: L.lines, over, look, shots: rows.map(([a, name, cam, people = {}, extra]) => [a, (q, t) => {
    const room = R[name]; if (!room) throw new Error('no such room: ' + name); room.reset.forEach((f) => f(t)); const n = line(t), said = n >= 0 && L.lines[n], talks = people.talks && [people.talks].flat();
    for (const w in room.who) room.who[w].root.visible = false;
    for (const w in people) { if (w === 'talks') continue; const p = room.who[w]; if (!p) throw new Error(`nobody called ${w} in ${name}`); const { x = 0, z = 0, y = 0, ...m } = pose(people[w], t, q); p.root.visible = true; p.root.position.set(x, y, z);
      const mine = talks?.[0] === w ? C.say(talks[1] ?? n, t, talks[2] ?? 0) : said && (voices[said.who] ?? voices[said.who.split('_')[0]]) === w ? C.say(n, t) : null; p.pose({ ...m, bob: (m.bob ?? 0) + Math.sin(t * 2.4 + w.length) * 0.006, ...mine }); }
    if (extra) extra(q, t, room);
    if (typeof cam === 'function') cam(S, room, q, t); else aim(S, room, cam, q);
  }]) });
}
