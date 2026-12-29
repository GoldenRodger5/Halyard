/** What every "Fridge Court" film shares: the judge, Dana and Marcus, their kitchen, what is in it, and the signs. Pantrylark's story series. */
import { THREE, stage, box, ball, rod, card, group, vinyl, mix, ease, pop, shake, clamp, tell, lips } from './stage.js';
import { blockPerson } from './blocks.js';
import { acted } from './act.js';
import { CARD, AT } from './pantrylark_card.js';

export const GREEN = '#1f3f31', HONEY = '#f4c552', RUST = '#b5472b', CREAM = '#fbf1db', SHELL = '#e6ece2', INK = '#17131a';

// ── Things ────────────────────────────────────────────────────────────────
export function milk(tag) {
  const g = group(), white = vinyl('#fffdf4', 0.42), blue = vinyl('#2f6fb0', 0.45);
  box(0.24, 0.32, 0.24, white, 0, 0.16, 0, g, 0.012); box(0.246, 0.07, 0.246, blue, 0, 0.055, 0, g, 0.012); box(0.17, 0.17, 0.232, white, 0, 0.32, 0, g, 0.01).rotation.z = Math.PI / 4; box(0.03, 0.09, 0.236, blue, 0, 0.465, 0, g, 0.008);
  card(0.21, 0.13, (x, w, h) => { x.fillStyle = '#fffdf4'; x.fillRect(0, 0, w, h); x.fillStyle = '#2f6fb0'; x.font = `${h * 0.86}px Cap`; x.textAlign = 'center'; x.fillText('MILK', w / 2, h * 0.8, w * 0.96); }, 0, 0.19, 0.1225, g, { px: 1600, grain: 0 });
  card(0.19, 0.15, (x, w, h) => { x.fillStyle = '#fffdf4'; x.fillRect(0, 0, w, h); x.fillStyle = '#2f6fb0'; x.textAlign = 'center'; x.font = `${h * 0.56}px Cap`; x.fillText('MILK', w / 2, h * 0.68, w * 0.94); }, 0, -0.003, 0, g, { px: 1600, grain: 0 }).rotation.x = Math.PI / 2;
  if (tag) { const t = group(0.13, 0.20, 0.135, g); t.rotation.z = -0.12; card(0.17, 0.12, (x, w, h) => { x.fillStyle = HONEY; x.fillRect(0, 0, w, h); x.fillStyle = INK; x.textAlign = 'center'; x.font = `${h * 0.32}px Cap`; x.fillText('EXHIBIT', w / 2, h * 0.4); x.font = `${h * 0.5}px Cap`; x.fillText('A', w / 2, h * 0.88); }, 0, -0.03, 0, t, { px: 1600, grain: 0 }); }
  return g;
}
export const eggs = () => { const g = group(); box(0.62, 0.10, 0.26, vinyl('#9a8f86', 0.95), 0, 0.05, 0, g, 0.03); for (let i = 0; i < 5; i++) for (const z of [-0.06, 0.06]) ball(0.052, vinyl(i % 2 ? '#e9c7a0' : '#f3dcc0', 0.55), -0.24 + i * 0.12, 0.125, z, g, 1, 1.25, 1); return g; };
export const bottle = (c, h = 0.3, cap = '#f6efe0') => { const g = group(); box(0.13, h, 0.13, vinyl(c, 0.4), 0, h / 2, 0, g, 0.03); box(0.06, 0.08, 0.06, cap, 0, h + 0.035, 0, g, 0.012); box(0.134, h * 0.4, 0.134, '#fff6e2', 0, h * 0.45, 0, g, 0.03); return g; };
export function fish() {
  const g = group(), m = vinyl('#ee8f6b', 0.35), pale = vinyl('#f7c3a6', 0.4), fin = vinyl('#c9603f', 0.45); box(0.80, 0.03, 0.32, vinyl('#fbf6ea', 0.3), 0, 0.015, 0, g, 0.014);
  box(0.36, 0.22, 0.12, m, -0.02, 0.15, 0, g, 0.06); box(0.18, 0.16, 0.115, pale, -0.24, 0.145, 0, g, 0.05); box(0.12, 0.10, 0.09, m, 0.19, 0.15, 0, g, 0.03); for (const k of [-1, 1]) box(0.16, 0.07, 0.05, fin, 0.29, 0.15 + k * 0.055, 0, g, 0.02).rotation.z = k * 0.7;
  box(0.16, 0.06, 0.04, fin, 0, 0.275, 0, g, 0.02); box(0.10, 0.05, 0.03, fin, -0.02, 0.11, 0.07, g, 0.015).rotation.z = 0.5; box(0.06, 0.06, 0.02, '#fffaf2', -0.25, 0.17, 0.058, g, 0.006); box(0.028, 0.028, 0.02, INK, -0.25, 0.17, 0.065, g, 0.004); box(0.06, 0.012, 0.02, INK, -0.30, 0.115, 0.055, g, 0.003); return g;
}

/** The judge: a two-door fridge with its face on the freezer, a powdered wig, and a meat mallet for a gavel. */
export function judge() {
  const root = group(), tall = group(0, 0, 0, root), shell = vinyl(SHELL, 0.33), trim = vinyl('#c9d2c6', 0.4), inside = new THREE.MeshStandardMaterial({ color: '#f4fbff', emissive: '#bfe4ff', emissiveIntensity: 0.42, roughness: 0.5 });
  for (const x of [-0.6, 0.6]) box(0.16, 0.10, 0.6, '#3a4a44', x, 0.05, 0, root, 0.02);
  box(1.38, 1.62, 0.05, inside, 0, 0.92, -0.40, tall); for (const k of [-1, 1]) box(0.07, 1.66, 0.86, shell, k * 0.715, 0.92, 0, tall); box(1.50, 0.07, 0.86, shell, 0, 0.12, 0, tall);
  const glass = new THREE.MeshStandardMaterial({ color: '#d5ecf6', roughness: 0.15, transparent: true, opacity: 0.8 }), usual = group(0, 0, 0, tall), full = group(0, 0, 0, tall);
  for (const y of [0.62, 1.16]) box(1.34, 0.03, 0.74, glass, 0, y, 0, usual, 0.01); const f = fish(); f.position.set(-0.02, 1.18, 0.18); f.scale.setScalar(1.35); usual.add(f);
  [['#d9533f', -0.45, 0.34], ['#e8b53a', -0.2, 0.28], ['#6f9e4b', 0.1, 0.24], ['#8a5ab0', 0.4, 0.36]].forEach(([c, x, h]) => { const b = bottle(c, h); b.position.set(x, 0.64, 0.05); usual.add(b); }); box(0.5, 0.26, 0.4, '#6f9e4b', -0.28, 0.30, 0, usual, 0.06); box(0.4, 0.2, 0.4, '#e2773a', 0.3, 0.27, 0, usual, 0.04);
  box(1.34, 0.03, 0.74, glass, 0, 0.62, 0, full, 0.01); const three = [-0.41, 0, 0.41].map((x, i) => { const m = milk(); m.position.set(x, 0.635, 0.12); m.scale.setScalar(1.62); m.rotation.y = [0.12, -0.05, -0.14][i]; full.add(m); return m; }), box12 = eggs(); box12.position.set(0.06, 1.42, 0.16); box12.scale.setScalar(1.25); full.add(box12);
  [['#d9533f', -0.5], ['#e8b53a', -0.25], ['#8a5ab0', 0.05], ['#6f9e4b', 0.45]].forEach(([c, x]) => { const b = bottle(c, 0.3); b.position.set(x, 0.17, 0.05); full.add(b); });
  const doors = [-1, 1].map((k) => { const h = group(k * 0.745, 0.92, 0.44, tall); box(0.735, 1.62, 0.10, shell, -k * 0.3725, 0, 0.0, h, 0.03); box(0.05, 0.62, 0.07, vinyl('#b98a3a', 0.3), -k * 0.655, 0.25, 0.085, h, 0.02); for (const y of [-0.45, 0.2]) box(0.6, 0.16, 0.14, inside, -k * 0.36, y, -0.11, h, 0.02); return h; });
  // Notes and magnets, as on any fridge
  card(0.34, 0.26, (x, w, h) => { x.fillStyle = '#fff3b8'; x.fillRect(0, 0, w, h); x.fillStyle = '#2f3a58'; x.font = `${h * 0.3}px Hand`; x.textAlign = 'center'; x.fillText('all rise', w / 2, h * 0.46); x.fillText('(please)', w / 2, h * 0.8); }, 0.33, -0.1, 0.056, doors[0], { px: 1100 }).rotation.z = 0.06; box(0.05, 0.05, 0.03, RUST, 0.33, 0.02, 0.065, doors[0], 0.012); [[HONEY, -0.24, 0.5], ['#4f9a94', -0.36, 0.42], [RUST, -0.2, 0.36]].forEach(([c, x, y]) => { box(0.08, 0.08, 0.03, c, x, y, 0.06, doors[1], 0.02).rotation.z = x * 2; });
  // Two bands of a collar where head and body meet, then the head
  const head = group(0, 1.76, 0, tall); box(1.52, 1.06, 0.90, shell, 0, 0.54, 0, head, 0.05); for (const k of [-1, 1]) { const b = box(0.15, 0.25, 0.03, '#ffffff', k * 0.09, -0.06, 0.53, head, 0.012); b.rotation.z = k * 0.16; }
  const eyes = [-1, 1].map((k) => { const g = group(k * 0.28, 0.63, 0.455, head); box(0.27, 0.25, 0.02, '#fffaf2', 0, 0, 0, g, 0.01); const p = box(0.12, 0.14, 0.02, INK, 0, 0, 0.012, g, 0.01); box(0.036, 0.036, 0.02, '#fff', -0.03, 0.035, 0.008, p, 0.004); const l = box(0.30, 0.27, 0.05, trim, 0, 0.27, 0.014, g, 0.012), bag = box(0.27, 0.035, 0.03, trim, 0, -0.155, 0.01, g, 0.012); void bag; return { p, l }; });
  const brows = [-1, 1].map((k) => box(0.36, 0.085, 0.09, vinyl('#f7f2e8', 0.9), k * 0.28, 0.86, 0.49, head, 0.03));
  // The mouth is the ice dispenser
  box(0.62, 0.36, 0.03, trim, 0, 0.22, 0.450, head, 0.03); const hole = box(0.50, 1, 0.02, '#1c2430', 0, 0.22, 0.462, head, 0.004), top = box(0.50, 0.045, 0.05, '#ffffff', 0, 0.3, 0.475, head, 0.01), low = box(0.54, 0.05, 0.10, trim, 0, 0.1, 0.49, head, 0.015), corners = [-1, 1].map((k) => box(0.09, 0.045, 0.05, trim, k * 0.30, 0.2, 0.475, head, 0.012));
  // A barrister's wig: long rolls across the top, short ones hanging down both sides
  const curl = vinyl('#f7f2e8', 0.85), roll = (w, r, x, y, z, tilt = 0) => { const g = group(x, y, z, head); g.rotation.z = tilt; for (let i = 0; i < 9; i++) { const k = i / 8 * 2 - 1; box(w / 9 * 1.25, r * 2 * (1 - 0.18 * k ** 4), r * 2 * (1 - 0.18 * k ** 4), curl, k * (w / 2 - w / 18), 0, 0, g, r * 0.62).rotation.x = 0.18 * (i % 2 ? 1 : -1); } };
  [[1.62, 0.13, 1.06, 0.22], [1.50, 0.13, 1.24, 0.12], [1.18, 0.12, 1.40, 0.02]].forEach(([w, q, y, z]) => { for (const k of [-1, 1]) roll(w / 2, q, k * w / 4, y, z, -k * 0.13); }); for (const k of [-1, 1]) for (let i = 0; i < 6; i++) roll(0.36, 0.09, k * 0.80, 0.86 - i * 0.185, 0.36, k * 0.10);
  const arm = group(0.80, 1.48, 0.36, tall); box(0.13, 0.42, 0.13, shell, 0, -0.17, 0, arm, 0.03); const mallet = group(0, -0.40, 0, arm); rod(0.026, 0.03, 0.42, vinyl('#a8683c', 0.6), 0, -0.14, 0, mallet); box(0.30, 0.17, 0.17, vinyl('#a9b2b8', 0.3, { metalness: 0.7 }), 0, -0.36, 0, mallet, 0.02);
  const lamp = new THREE.PointLight('#bfe6ff', 0, 6, 1.5); lamp.position.set(0, 0.95, 1.1); root.add(lamp);
  const self = { root, box12, three, shows: null, on: { usual, full }, shelf(name) { return (this.on[name] = group(0, 0, 0, tall)); } }; acted(self, { lookX: 0, lookY: 0, shut: 0.38, brow: 0, frown: 0.5, open: 0, smile: -0.5, yaw: 0, pitch: 0, roll: 0, lean: 0, turn: 0, bow: 0, bob: 0, armR: [0.9, 0, 0], doorL: 0, doorR: 0, stuffed: 0 }, (e) => {
    root.rotation.set(e.bow - e.pitch * 0.25, e.turn + e.yaw * 0.7, -e.lean - e.roll * 0.4); root.position.y = Math.abs(e.lean) * 0.5; head.rotation.set(-e.pitch * 0.4, 0, -e.roll * 0.3); arm.rotation.x = -e.armR[0];
    eyes.forEach(({ p, l }) => { p.position.set(clamp(e.lookX, -1, 1) * 0.066, clamp(e.lookY, -1, 1) * 0.05, 0.012); l.position.y = 0.27 - 0.25 * clamp(e.shut); }); brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = 0.86 + e.brow * 0.07; b.rotation.z = s * (e.frown * 0.30 - e.brow * 0.05); });
    const o = clamp(e.open), h = mix(0.03, 0.24, o); hole.scale.y = h; hole.position.y = 0.30 - h / 2; low.position.y = 0.30 - h - 0.02; corners.forEach((q) => { q.position.y = 0.27 - h * 0.5 + e.smile * 0.05; });
    doors[0].rotation.y = -e.doorL * 1.95; doors[1].rotation.y = e.doorR * 1.95; const wide = Math.max(e.doorL, e.doorR); lamp.intensity = 1.1 * Math.min(1, wide * 2.2); for (const k in self.on) self.on[k].visible = k === (self.shows ?? (e.stuffed ? 'full' : 'usual'));
  }); void top; return self.pose({});
}

export const HAIR_D = (h) => { const m = vinyl('#2b1a1c', 0.5), b = (x, y, z, w, g, d, r = 0) => { box(w, g, d, m, x, y, z, h, 0.03).rotation.z = r; }; b(0, 0.34, -0.01, 0.70, 0.15, 0.60); b(0, 0.0, -0.27, 0.70, 0.72, 0.10); b(-0.345, -0.03, -0.06, 0.07, 0.66, 0.44); b(0.345, -0.03, -0.06, 0.07, 0.66, 0.44); b(-0.23, 0.26, 0.275, 0.22, 0.12, 0.07, 0.12); b(0.12, 0.27, 0.275, 0.42, 0.10, 0.07, -0.05); b(0.05, 0.50, -0.10, 0.30, 0.24, 0.28, 0.12); box(0.33, 0.06, 0.31, HONEY, 0.045, 0.42, -0.10, h, 0.02).rotation.z = 0.12;
  for (const k of [-1, 1]) for (const [a, q] of [[0.075, 0.5], [0.04, 0.2]]) box(0.045, 0.014, 0.02, INK, k * (0.145 + a + 0.012), 0.125 + (a > 0.05 ? -0.01 : 0.012), 0.285, h, 0.003).rotation.z = k * q; box(0.055, 0.055, 0.05, HONEY, -0.375, -0.16, 0.06, h, 0.02); box(0.055, 0.055, 0.05, HONEY, 0.375, -0.16, 0.06, h, 0.02); };
export const HAIR_M = (h) => { const m = vinyl('#1d1517', 0.7), b = (x, y, z, w, g, d) => box(w, g, d, m, x, y, z, h, 0.03); b(0, 0.33, -0.02, 0.66, 0.13, 0.56); b(0, 0.12, -0.26, 0.66, 0.40, 0.08); b(0, 0.42, 0.02, 0.56, 0.10, 0.44); for (const k of [-1, 1]) { b(k * 0.318, 0.12, -0.08, 0.05, 0.36, 0.34); b(k * 0.282, -0.15, 0.17, 0.07, 0.26, 0.19); } b(0, -0.29, 0.19, 0.64, 0.09, 0.19); b(0, -0.112, 0.272, 0.20, 0.032, 0.04); };
export const pyjama = (p, a) => { for (const k of [-1, 1]) box(0.17, 0.07, 0.04, a, k * 0.085, 1.0, 0.150, p.body, 0.015).rotation.z = k * 0.5; for (const y of [0.88, 0.76, 0.64]) box(0.035, 0.035, 0.02, a, 0, y, 0.150, p.body, 0.01); box(0.12, 0.10, 0.02, a, 0.14, 0.84, 0.148, p.body, 0.01); };
/** Dana and Marcus, in pajamas or, with `day`, in the clothes they go out in. */
export const cast = (s, day) => { const dana = blockPerson({ skin: '#c98a62', hair: '#2b1a1c', top: '#c9563a', trousers: day ? '#2f3a58' : '#c9563a', shoes: '#f7e6c8', wear: HAIR_D }), marcus = blockPerson({ skin: '#8a5838', hair: '#1d1517', top: '#3f7fa0', trousers: day ? '#b58a5a' : '#3f7fa0', shoes: '#5a3b2a', wear: HAIR_M }); if (!day) { pyjama(dana, CREAM); pyjama(marcus, CREAM); } s.add(dana.root, marcus.root); return { dana, marcus }; };

export function room(s, night, wall) {
  const tile = [vinyl(night ? '#4d5a6b' : '#efe3c8', 0.4), vinyl(night ? '#27333f' : '#5e8a6c', 0.4)];
  for (let i = -6; i < 6; i++) for (let j = -2; j < 7; j++) box(0.60, 0.08, 0.60, tile[(i + j) & 1], i * 0.61 + 0.3, -0.04, 1.9 - j * 0.61 + 0.6, s, 0.01);
  box(9, 6, 0.1, vinyl(wall ?? (night ? '#22323c' : '#2f5c48'), 0.9), 0, 3, -1.75, s); box(9, 0.14, 0.06, CREAM, 0, 0.07, -1.68, s, 0.01); for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) box(0.38, 0.2, 0.04, vinyl(['#f0dfb8', '#ead6a8', '#f5e7c6'][(i * 5 + j * 3) % 3], 0.3), -2.8 + i * 0.4, 1.10 + j * 0.22, -1.69, s, 0.012);
  for (const k of [-1, 1]) { box(1.7, 0.86, 0.7, vinyl(RUST, 0.55), k * 1.80, 0.43, -1.35, s, 0.03); box(1.8, 0.07, 0.78, CREAM, k * 1.80, 0.9, -1.33, s, 0.015); for (const x of [1.3, 1.95]) { box(0.56, 0.62, 0.03, vinyl('#c4553a', 0.55), k * x, 0.44, -0.99, s, 0.02); box(0.18, 0.03, 0.04, vinyl('#b98a3a', 0.3), k * x, 0.68, -0.96, s, 0.01); } box(1.3, 0.06, 0.32, '#a8683c', k * 1.75, 2.30, -1.55, s); }
  [['#d9533f', -2.2, 0.3], ['#e8c25a', -1.9, 0.24], ['#7fae5c', -1.6, 0.34], ['#efe6d4', -1.32, 0.26], ['#e8c25a', 1.35, 0.32], ['#d9533f', 1.65, 0.24], ['#efe6d4', 1.95, 0.3]].forEach(([c, x, h]) => { box(0.21, h, 0.21, c, x, 2.33 + h / 2, -1.55, s, 0.03); box(0.17, 0.05, 0.17, '#4a3a34', x, 2.35 + h, -1.55, s, 0.01); });
}

/** Fridge Court's court, night kitchen, hands and signs. A film is fridge_court_N.js: its own things and its shots. */
export function court(canvas, scale, L) {
  const { lines, T } = L, at = (i, w = 0) => lines[i].words[w].at - 0.05, end = (i) => lines[i].at + lines[i].dur, S = stage(canvas, scale), mark = new Image(); mark.src = CARD;
  const s = S.world({ back: '#16281f', key: '#ffdfae', keyAt: [-2.4, 4.0, 4.4], keyPower: 3.0, lamp: 0.6, sky: 0.6, skyColor: '#a9c6ff', rim: '#ffb066', rimAt: [2.8, 2.8, -1.2], rimPower: 2.0, fill: 0.30, room: 6.5 }); room(s);
  const J = judge(), { dana, marcus } = cast(s), JR = group(0, 0, -0.95, s); JR.add(J.root);
  const said = (who, t) => lips(lines, who, t + 0.03), gavels = L.fx['wood-knock'] ?? [], jump = (t) => gavels.some((g) => t > g && t < g + 0.13) ? 0.14 : 0;
  /** The mallet comes down exactly when it is heard. */
  const gavel = (t) => { for (const g of gavels) { const q = t - g; if (q > -0.5 && q < 0) return mix(1.0, 2.9, ease(q, -0.5, -0.16)) - (q > -0.10 ? 1.9 * ((q + 0.10) / 0.10) ** 2 : 0); if (q >= 0 && q < 0.4) return 1.0 + 0.16 * Math.abs(shake(q, 5, 9)); } return 1.0; };
  /** Poses to start from. Anything given wins, and posing somebody again in the same shot is fine: the last one counts. */
  const D = (t, o = {}) => dana.pose({ turn: 0.45, yaw: 0.2, lookX: 0.4, open: said('dana', t), smile: -0.5, frown: 0.6, shut: 0.2, armL: [0.5, 0.3, 1.5], armR: [0.7, -0.1, 1.5], hop: jump(t), ...o }), M = (t, o = {}) => marcus.pose({ turn: -0.45, yaw: -0.2, lookX: -0.4, open: said('marcus', t), smile: -0.1, brow: 0.3, shut: 0.2, armL: [0.1, 0.1, 0.2], armR: [0.1, 0.1, 0.2], hop: jump(t), ...o }), U = (t, o = {}) => J.pose({ open: said('judge', t), armR: [gavel(t), 0, 0], ...o });
  const things = [];
  /** Every shot begins with it: everybody home, every loose thing put away, the usual food on the shelves. */
  const HOME = (t, { d = -0.62, m = 0.62, without = '' } = {}) => { dana.root.position.set(d, 0, 0.62); marcus.root.position.set(m, 0, 0.62); dana.root.visible = !without.includes('d'); marcus.root.visible = !without.includes('m'); J.root.visible = !without.includes('j'); J.shows = 'usual'; for (const g of things) g.visible = false; D(t); M(t); U(t, { lookY: -0.5 }); };
  /** A thing somebody holds. `by` is where the middle of the hand sits on the thing, `wrap` the blocks of finger that close over it; `way` its own turn. Hand 0 is on the left of the picture. */
  const inHand = (who, i, thing, by, wrap = [], way = [0, 0, 0], world = s) => { const g = group(0, 0, 0, world), f = who.fingers(thing, wrap); g.add(thing); things.push(g); void f; const put = (x, y, z, r = way) => { g.visible = true; who.root.updateWorldMatrix(true, true); thing.rotation.set(...r); g.position.copy(world.worldToLocal(who.root.localToWorld(new THREE.Vector3(x, y, z)))); g.quaternion.copy(who.root.quaternion); for (const [h, b] of Array.isArray(i) ? i.map((h, k) => [h, by[k]]) : [[i, by]]) short(thing.name || 'a thing', who.grip(h, thing, ...b)); return g; }; put.g = g; return put; };
  const short = (what, by) => { if (by > 0.1) console.error('short', what, by.toFixed(3)); };
  const loose = (g, world = s) => { world.add(g); things.push(g); return g; };
  const wide = (q, far = 9.6, near = 9.2, d = 3) => S.shoot(s, [0, 1.75, mix(far, near, ease(q, 0, d))], [0, 1.44, 0], 28), both = (q, far = 7.9, near = 7.5, x = 0) => S.shoot(s, [x, 1.55, mix(far, near, ease(q, 0, 2))], [x, 1.40, 0.3], 28);
  const onD = (q, a = 3.9, b = 3.6, x = -0.62) => S.shoot(s, [x + 0.42, 1.42, mix(a, b, ease(q, 0, 2)) + 1.6], [x + 0.05, 1.16, 0.6], 30), onM = (q, a = 3.9, b = 3.6, x = 0.62) => S.shoot(s, [x - 0.42, 1.42, mix(a, b, ease(q, 0, 2)) + 1.6], [x - 0.05, 1.16, 0.6], 30), onJ = (q, a = 5.4, b = 5.0, x = 0.25) => { dana.root.visible = marcus.root.visible = false; for (const g of things) g.visible = false; S.shoot(s, [x, 1.75, mix(a, b, ease(q, 0, 2.4)) + 0.2], [0, 1.88, -0.5], 30); };
  const plate = (x, w, h, fill, r = 26) => { x.shadowColor = 'rgba(5,12,8,.5)'; x.shadowBlur = 22; x.shadowOffsetY = 9; x.fillStyle = fill; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, r); x.fill(); x.shadowColor = 'transparent'; }, word = (x, text, px, color, dx = 0, dy = 0, a = 'center') => { x.fillStyle = color; x.font = `${px}px Cap`; x.textAlign = a; x.textBaseline = 'middle'; x.fillText(text, dx, dy); };
  /** The film: title until `title[1]`, the two votes [[when, big word, small word, colour] left, right], the shared card from `card`. */
  const film = (shots, { title: [name, until], votes, card: from }) => tell({ S, canvas, scale, T, lines, shots, look: { y: 1400, said: '#fff', until: from }, over(x, t) {
    if (t < until) { x.save(); x.translate(490, 316); plate(x, 560, 108, HONEY); word(x, 'FRIDGE COURT', 72, GREEN, 0, 4); x.restore(); x.save(); x.translate(490, 410); x.font = '38px Cap'; plate(x, x.measureText(name).width + 56, 62, '#fffdf4', 18); word(x, name, 38, INK, 0, 3); x.restore(); }
    votes.forEach(([a, big, small, c], i) => { const k = pop(t - a, 3.2, 0.6); if (k <= 0) return; x.save(); x.translate(i ? 690 : 290, 330); x.scale(0.75 + 0.25 * k, 0.75 + 0.25 * k); plate(x, 372, 150, c); x.font = '78px Cap'; const w = x.measureText(big).width; word(x, big, Math.min(78, 78 * 330 / w), CREAM, 0, small ? -26 : 4); if (small) { x.font = '41px Cap'; word(x, small, Math.min(41, 41 * 330 / x.measureText(small).width), '#fff', 0, 42); } x.restore(); });
    const z = ease(t, from, from + 0.38); if (z > 0 && mark.complete && mark.naturalWidth) x.drawImage(mark, AT[0], AT[1] + 760 * (1 - z), AT[2], AT[3]); // the ending every Pantrylark film shares
  } });
  return { L, lines, T, S, s, J, dana, marcus, at, end, said, gavels, D, M, U, HOME, inHand, loose, short, wide, both, onD, onM, onJ, film };
}

/** The same kitchen at night, lit by the open fridge: the camera stands among the food, `y` high. `n` is the world, `N` its own Dana and Marcus, `frame` the shelves in front. */
export function byNight(S, { shelf = true } = {}) {
  const n = S.world({ back: '#0b1420', key: '#cfeaff', keyAt: [0.7, 2.3, 4.6], keyPower: 2.5, lamp: 0.5, sky: 0.16, skyColor: '#5f7fd0', rim: '#5f86ff', rimAt: [-2.6, 3.0, -1.6], rimPower: 1.6, fill: 0.08, room: 6 }); room(n, 1); const N = cast(n), frame = group(0, 0, 0, n);
  card(0.9, 1.0, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b2f63'); g.addColorStop(1, '#4a69a8'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(w * 0.62, h * 0.32, w * 0.13, 0, 7); x.fill(); }, -0.62, 2.12, -1.68, n, { glow: 1 }); for (const [w, h, x, y] of [[1.0, 0.06, -0.62, 2.64], [1.0, 0.06, -0.62, 1.60], [0.06, 1.0, -1.09, 2.12], [0.06, 1.0, -0.15, 2.12], [0.04, 1.0, -0.62, 2.12]]) box(w, h, 0.06, CREAM, x, y, -1.66, n, 0.01);
  if (shelf) { const ice = new THREE.MeshStandardMaterial({ color: '#e8f6ff', emissive: '#9fd0f0', emissiveIntensity: 0.28, roughness: 0.3 }); box(2.2, 0.05, 0.5, ice, 0, 0.70, 1.75, frame, 0.01); box(2.2, 0.05, 0.5, ice, 0, 2.10, 1.75, frame, 0.01); for (const [x, c, h] of [[-0.60, '#d9533f', 0.30], [0.60, '#e8b53a', 0.34], [0.45, '#6f9e4b', 0.20]]) { const b = bottle(c, h); b.position.set(x, 0.725, 1.72); frame.add(b); } }
  return { n, N, frame };
}

/** Inside the freezer, in a world of its own: look at [0, 0.05, 0] from [0, 0.2, 2.7]. */
export function freezer(S) {
  const n = S.world({ back: '#0b1420', key: '#dff1ff', keyAt: [-0.6, 1.6, 3.2], keyPower: 2.6, lamp: 0.5, sky: 0.45, skyColor: '#a9d4ff', rim: '#8fc0ff', rimAt: [2, 2, -0.5], rimPower: 1.2, fill: 0.35, room: 3 }), frost = vinyl('#cfe6f2', 0.5), fz = group(0, 0, 0, n);
  box(2.6, 2.4, 0.1, frost, 0, 0.2, -0.5, fz); box(2.6, 0.06, 1.1, frost, 0, -0.38, 0, fz, 0.01); box(2.6, 0.06, 1.1, frost, 0, 0.74, 0, fz, 0.01); for (const x of [-1.05, 1.05]) box(0.1, 2.4, 1.1, frost, x, 0.2, 0, fz, 0.02); for (const [x, c, h] of [[-0.62, '#e2773a', 0.34], [-0.2, '#fffdf4', 0.26], [0.35, '#8a5ab0', 0.30]]) box(0.36, h, 0.3, c, x, 0.77 + h / 2, -0.1, fz, 0.03);
  return { n, fz };
}
export const peas = () => { const g = group(); box(0.80, 0.62, 0.22, vinyl('#4f9a4a', 0.35), 0, 0.31, 0, g, 0.07); card(0.66, 0.30, (x, w, h) => { x.fillStyle = '#fffdf4'; x.beginPath(); x.roundRect(0, 0, w, h, h * 0.25); x.fill(); x.fillStyle = '#2f6b34'; x.textAlign = 'center'; x.font = `${h * 0.8}px Cap`; x.fillText('PEAS', w / 2, h * 0.79, w * 0.9); }, 0, 0.34, 0.115, g, { px: 1600, grain: 0 }); for (let i = 0; i < 6; i++) ball(0.035, vinyl('#8fd07a', 0.4), -0.27 + i * 0.108, 0.10 + 0.02 * (i % 2), 0.105, g); return g; };
/** Lorraine's good dish, white with a blue band and two ears. `food` colours what is in it. */
export const dish = (food = '#c9803c', top) => { const g = group(), w = vinyl('#fffaf0', 0.25), b = vinyl('#2f6fb0', 0.35); box(0.60, 0.15, 0.38, w, 0, 0.075, 0, g, 0.04); box(0.606, 0.045, 0.386, b, 0, 0.09, 0, g, 0.02); for (const k of [-1, 1]) box(0.10, 0.04, 0.18, w, k * 0.335, 0.125, 0, g, 0.018); box(0.53, 0.05, 0.31, vinyl(food, 0.6), 0, 0.140, 0, g, 0.02); top?.(g); return g; };
/** Words printed on a flat thing: rows of [text, size as part of the height, y as part of the height, colour, font]. */
export const print = (w, h, paper, rows, o = {}) => card(w, h, (x, W, H) => { x.fillStyle = paper; x.fillRect(0, 0, W, H); x.textAlign = 'center'; for (const [text, size, y, c = INK, f = 'Cap'] of rows) { x.fillStyle = c; x.font = `${H * size}px ${f}`; x.fillText(text, W / 2, H * y, W * 0.92); } }, 0, 0, 0, null, { px: 1600, grain: 0, ...o });
/** Smoke that climbs from a place and thins out. Call it with the time. */
export const smoke = (p, x, y, z, n = 14, color = '#5a5a60', big = 0.13) => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), g = q.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); const map = new THREE.CanvasTexture(c), puffs = [...Array(n)].map(() => { const b = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false })); p.add(b); return b; }); return (t, much = 1) => puffs.forEach((b, i) => { const k = (t * 0.45 + i / n) % 1; b.visible = much > 0; b.position.set(x + 0.13 * Math.sin(i * 2.4 + t * 1.3) * (0.3 + k), y + k * 0.75, z + 0.05 * Math.sin(i * 5)); b.scale.setScalar(big * 2.6 * (0.45 + 1.1 * k)); b.material.opacity = 0.62 * much * Math.sin(Math.PI * Math.min(1, k * 1.05)) ** 0.7; }); };
