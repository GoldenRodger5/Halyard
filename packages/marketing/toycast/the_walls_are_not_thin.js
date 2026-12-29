/** "The walls are not thin": the landlord proves it, and the wall says hello. Rant to a Plant, episode 8. Words in the_walls_are_not_thin.lines.json. */
import { stage, vinyl, ball, box, pill, card, group, clamp, mix, ease, go, shake, tell } from './stage.js';
import { person } from './people.js';
import { flats, still } from './thin_walls.js';
import { house, page, clock } from './next_door.js';

/** Brown hair combed across what is left, and a moustache that takes itself seriously. */
const combed = (h) => {
  const m = vinyl('#5a3a26', 0.7); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = s * (1.05 + i * 0.32); ball(0.10, m, Math.sin(a) * 0.48, 0.08 + (i % 2) * 0.05, Math.cos(a) * 0.42, h, 1, 1.2, 0.9); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 15; j++) { const a = (j / 14 - 0.5) * 2.1, f = 0.34 - i * 0.13; ball(0.030, m, Math.sin(a) * 0.505, Math.cos(a) * 0.485 * Math.cos(f), Math.sin(f) * 0.47 * Math.cos(a * 0.4) + 0.02, h, 1.5, 0.75, 1); }
  for (const s of [-1, 1]) { const q = pill(0.040, 0.10, m, s * 0.075, -0.150, 0.455, h); q.rotation.set(0.1, 0, s * 1.25); } return [];
};
const tie = (b) => { const c = box(0.17, 0.40, 0.03, '#f2efe8', 0, 0.87, 0.215, b, 0.01); c.rotation.x = -0.14; const t = box(0.06, 0.34, 0.03, '#c98a2a', 0, 0.85, 0.235, b, 0.01); t.rotation.x = -0.14; };
export const GARY = { skin: '#dba07e', blush: '#cf5f4c', hair: combed, brow: '#4a2e1c', browThick: 0.028, top: '#a5673a', trousers: '#5a5148', shoes: '#3a2a22', iris: '#4a5a3a', lid: '#c78a68', wear: tie };

export function build(canvas, scale, L) {
  const S = stage(canvas, scale), F = flats(S), C = clock(L), { at, end, say, idle, rant } = C, H = house(F, C), T = L.T, ink = '#2f2a55', red = '#c23a32';
  const teal = ['#5f7f7a', '#587772', '#7d9b92'], rent = page(S, [['RENT', ink, 0.13], ['+ $200 a month', red, 0.105], ['reason: quiet', ink, 0.092]], '#b08a5a', teal), same = page(S, [['RENT', ink, 0.13], ['+ $0', '#2f8a5a', 0.13], ['reason: the wall', ink, 0.092]], '#b08a5a', teal), diary = page(S, [['FEB 3', '#a83232', 0.12], ['Gary. On the stairs.', ink, 0.090], ['Cried 40 minutes.', ink, 0.090], ['LINDA.', ink, 0.12]]);
  const gary = person(GARY); F.s.add(gary.root);
  const clip = (parent) => { const g = group(0, 0, 0, parent); box(0.30, 0.40, 0.025, vinyl('#b08a5a', 0.7), 0, 0, 0, g, 0.012); card(0.25, 0.33, (x, w, h) => { x.fillStyle = '#fff8e8'; x.fillRect(0, 0, w, h); x.fillStyle = '#9a93b5'; for (let i = 0; i < 6; i++) x.fillRect(w * 0.1, h * (0.14 + i * 0.13), w * (i % 2 ? 0.55 : 0.78), 7); }, 0, -0.015, 0.014, g); box(0.12, 0.04, 0.03, vinyl('#c9c2b4', 0.3, { metalness: 0.6 }), 0, 0.19, 0.012, g, 0.008); return g; };
  const held = clip(gary.hold.l), loose = clip(F.s); held.position.set(0, 0.12, 0.06);
  const lap = group(0, 0, 0, F.s); for (const k of [-1, 1]) { const q = pill(0.075, 0.24, vinyl('#5a5148', 0.85), k * 0.12, 0.09, 0.24, lap); q.rotation.x = Math.PI / 2; ball(0.085, vinyl('#3a2a22', 0.5), k * 0.12, 0.11, 0.46, lap, 0.9, 1.25, 0.75); }
  const book = group(0, 0.06, 0.06, F.dol.hold.r); box(0.28, 0.36, 0.04, vinyl('#6b3fa0', 0.6), 0, 0.12, 0, book, 0.015); card(0.24, 0.30, (x, w, h) => { x.fillStyle = '#fff8e8'; x.fillRect(0, 0, w, h); }, 0, 0.12, -0.022, book).rotation.y = Math.PI;
  const mug = group(0, 0.04, 0.05, F.her.hold.r); pill(0.07, 0.06, vinyl('#e2574c', 0.4), 0, 0.03, 0, mug);
  const home = (t, o = {}) => { H.home(t, o); gary.root.visible = held.visible = true; loose.visible = lap.visible = book.visible = mug.visible = false; F.her.root.position.set(-1.72, 0, 0.10); gary.root.position.set(-0.80, 0, 0.42); };
  const face = () => still(held, -0.25, 0.1, 0);
  /** Down on her kitchen floor, legs out in front. */
  const sit = (x, z, k = 1) => { gary.root.position.set(x, -0.40 * k, z); lap.position.set(x, 0, z); lap.visible = k > 0.6; };

  const shots = [
    // 0 he has a clipboard
    [0, (q, t) => { home(t); gary.pose({ ...idle(t), turn: -0.35, yaw: -0.12, open: rant(t) * 0.8, smile: 0.2, brow: 0.3, frown: 0.3, shut: 0.36, lookX: -0.6, hl: [-0.24, 0.92, 0.42], fl: 0.6, hr: [0.42, 1.20 + 0.10 * Math.sin(t * 7), 0.34], fr: 0.8 }); face(); F.her.pose({ calm: 0.3, turn: 0.35, yaw: 0.10, lookX: 0.8, shut: 0.46, brow: -0.1, smile: -0.35, hl: [-0.12, 0.92, 0.42], hr: [0.12, 0.88, 0.44], fl: 0.5, fr: 0.5 }); S.shoot(F.s, [-1.22, 1.62, mix(6.6, 6.0, ease(q, 0, 3))], [-1.24, 1.32, 0.2], 31); }],
    // 1 solid
    [() => at(1) - 0.05, (q, t) => { home(t); F.her.root.visible = false; gary.root.position.set(-0.66, 0, 0.62); const tap = Math.max(0, Math.sin((t - at(1)) * 13)), s = t > at(1, 6) - 0.05; gary.pose({ calm: 0.4, turn: 0.30, yaw: mix(0.25, -0.15, go(t - at(1, 6))), ...say(1, t, 6), smile: 0.5, side: 0.4, brow: 0.7, shut: 0.40, cock: 1, lookX: s ? -0.3 : 0.7, hr: [0.50, 1.36, mix(0.30, 0.22, tap)], fr: 0.2, hl: [-0.26, 0.90, 0.40], fl: 0.6 }); face(); S.shoot(F.s, [-0.58, 1.64, mix(4.5, 3.9, ease(q, 0, 4))], [-0.52, 1.36, 0.3], 31); }],
    // 2 the wall
    [() => at(2) - 0.05, (q, t) => { home(t); gary.root.visible = false; H.wall(S, q, t); }],
    [() => at(3) - 0.10, (q, t) => { home(t, { dol: true }); F.her.root.visible = gary.root.visible = false; H.listen(3, t, { smile: 0.7, side: 0.4, shut: 0.44 }); S.shoot(F.s, [0.72, 1.62, mix(4.1, 3.7, ease(q, 0, 1.4))], [0.80, 1.40, 0.1], 31); }],
    // 4 the clipboard
    [() => at(4) - 0.25, (q, t) => { home(t); const f = (L.fx.chop?.[0] ?? at(4, 4)) - 0.36, k = t - f, d = clamp(k / 0.36), b = k > 0.36 ? Math.abs(shake(k - 0.36, 2.4, 6)) * 0.16 : 0; held.visible = k < 0; loose.visible = k >= 0; loose.position.set(-1.0 - 0.06 * d, mix(1.02, 0.05, d * d) + b, 0.95); loose.rotation.set(-1.45 * d, 0, 0.5 * d); gary.pose({ calm: 0, turn: 0.05, yaw: 0.35, lookX: 0.9, open: 0.35, wide: 0.7, smile: -0.35, brow: 1, frown: -0.5, shut: 0, hl: [-0.26, 0.98, 0.42], hr: [0.24, 1.0, 0.42], fl: k < 0 ? 0.6 : -0.6, fr: -0.6 }); face(); F.her.pose({ calm: 0.2, turn: 0.35, yaw: 0.05, lookX: 0.7, shut: 0.40, smile: 0.35, side: 0.5, cock: 1, hl: [-0.12, 0.92, 0.42], hr: [0.12, 0.88, 0.44], fl: 0.5, fr: 0.5 }); S.shoot(F.s, [-1.18, 1.60, 6.3], [-1.20, 1.22, 0.2], 31); }],
    // 5 for the quiet
    [() => at(5) - 0.10, (q, t) => { home(t); F.her.root.visible = false; gary.pose({ calm: 0.6, turn: -0.10, yaw: -0.05, pitch: 0.05, open: rant(t) * 0.7, smile: 0.1, brow: 0.8, shut: 0.12, lookX: Math.sin(t * 6) * 0.6, hl: [-0.22, 1.0, 0.44], hr: [0.16, 0.98, 0.46], fl: 0.6, fr: 0.5 }); face(); S.shoot(F.s, [-0.78, 1.62, mix(3.7, 3.3, ease(q, 0, 2))], [-0.80, 1.36, 0.3], 31); }],
    [() => at(5, 5) - 0.05, (q, t) => { rent.show(t < at(5, 6) ? 1 : t < at(5, 9) ? 2 : 3); S.shoot(rent.s, [0, 1.04, mix(4.2, 3.6, ease(q, 0, 2.6))], [0, 0.86, 0], 33); }],
    // 6 a page turns
    [() => at(6) - 0.45, (q, t) => { home(t); const k = go(q - 0.30); gary.pose({ calm: 0, turn: 0.05, yaw: mix(-0.1, 0.36, k), lookX: mix(-0.2, 0.9, k), brow: 0.9, smile: -0.25, shut: 0.06, hl: [-0.24, 0.92, 0.42], hr: [0.22, 0.96, 0.44], fl: 0.6, fr: 0.4 }); face(); F.her.pose({ calm: 0.2, turn: 0.30, yaw: mix(0, 0.22, k), lookX: 0.85, smile: 0.2 * k, side: 0.4, shut: 0.30, brow: 0.5, hl: [-0.12, 0.92, 0.42], hr: [0.12, 0.88, 0.44], fl: 0.5, fr: 0.5 }); S.shoot(F.s, [-1.18, 1.62, mix(6.2, 5.6, ease(q, 0, 3))], [-1.20, 1.32, 0.2], 31); }],
    // 7 February third
    [() => at(7) - 0.15, (q, t) => { home(t, { dol: true }); F.her.root.visible = gary.root.visible = false; book.visible = true; F.dol.root.position.set(0.95, 0, 0.35); F.dol.pose({ calm: 0.4, turn: -0.08, yaw: -0.05, pitch: -0.12, ...say(7, t), smile: -0.1, brow: 0.2, shut: 0.52, lookX: 0.1, lookY: -0.6, hr: [0.16, 0.96, 0.48], fr: 0.6, hl: [-0.36, 0.70, 0.18] }); F.glass.visible = false; still(book, -0.35, 0, 0); S.shoot(F.s, [0.90, 1.62, mix(3.5, 3.1, ease(q, 0, 2))], [0.95, 1.36, 0.2], 31); }],
    [() => at(7, 2) - 0.05, (q, t) => { diary.show(t < at(7, 3) ? 1 : t < at(7, 7) ? 2 : t < at(7, 10) ? 3 : 4); S.shoot(diary.s, [0, 1.04, mix(4.2, 3.5, ease(q, 0, 3.4))], [0, 0.86, 0], 33); }],
    // 8 he sits
    [() => end(7) + 0.25, (q, t) => { home(t); held.visible = false; const d = ease(t, at(8, 7) - 0.15, at(8, 9) + 0.25), w = go(q - 0.4) * (1 - d); F.her.root.position.set(-1.80, 0, 0.0); sit(-0.86, 0.42, d); gary.pose({ calm: 0.2, turn: 0.05, yaw: 0.34 * w, pitch: -0.10 * d, lookX: 0.85 * w, lookY: -0.5 * d, open: 0.06, smile: -0.55, brow: 0.9, frown: -0.95, shut: mix(0.08, 0.40, d), hl: [-0.24, mix(0.72, 0.62, d), mix(0.16, 0.40, d)], hr: [0.24, mix(0.72, 0.62, d), mix(0.16, 0.40, d)] }); F.her.pose({ calm: 0.2, turn: 0.35, yaw: 0.08, pitch: -0.08 * d, lookX: 0.7, lookY: -0.6 * d, shut: 0.18, smile: -0.15, brow: 0.8, frown: -0.6, hl: [-0.20, 0.92, 0.42], hr: [0.20, 0.92, 0.42], fl: 0.4, fr: 0.4 }); S.shoot(F.s, [-1.20, 1.55, mix(6.4, 5.7, ease(q, 0, 4))], [-1.22, 1.16, 0.2], 31); }],
    // 9 no change
    [() => at(9) - 0.25, (q, t) => { same.show(t < at(9, 3) ? 1 : t < end(9) - 0.1 ? 2 : 3); S.shoot(same.s, [0, 1.04, mix(4.1, 3.7, ease(q, 0, 2.4))], [0, 0.86, 0], 33); }],
    // 10 Thursdays
    [() => at(10) - 0.30, (q, t) => { home(t); held.visible = false; mug.visible = true; const w = clamp((q - 0.2) / 1.5), x = mix(-3.1, -0.86, w), go1 = w > 0 && w < 1; gary.root.position.set(x, go1 ? Math.abs(Math.sin(q * 10)) * 0.035 : 0, 0.62); gary.pose({ ...idle(t), turn: go1 ? 0.9 : 0.4, yaw: 0.10, smile: 0.25, brow: 0.4, shut: 0.36, lookX: 0.6, hl: [-0.30, 0.74, 0.22], hr: [0.30, 0.74, 0.22] }); const k = go(t - at(10, 6)); F.her.root.position.set(-1.55, 0, -0.15); F.her.pose({ calm: 0.4, turn: 0.10, yaw: clamp(mix(-0.35, 0.30, w), -0.35, 0.30), lookX: mix(-0.8, 0.8, w), smile: mix(0.4, 0.05, k), side: 0.4, brow: mix(0.3, 0.8, k), shut: 0.34, hr: [0.18, 0.96, 0.44], fr: 0.6, hl: [-0.30, 0.74, 0.20] }); still(mug); S.shoot(F.s, [-1.18, 1.62, 6.0], [-1.22, 1.30, 0.2], 31); }],
    // 11 he talks to the plant
    [() => at(11) - 0.35, (q, t) => { home(t, { dol: true }); held.visible = false; mug.visible = true; const z = ease(t, end(11) - 0.1, end(11) + 1.1); gary.root.position.set(-0.98, 0, 0.42); gary.pose({ ...idle(t), turn: 0.62, yaw: 0.05, lean: 0.05, open: rant(t) * 0.75, smile: -0.35, frown: -0.8, brow: 0.8, shut: 0.24, lookX: 0.5, hr: [0.34, 1.08 + 0.10 * Math.sin(t * 6), 0.38], fr: 0.9, hl: [-0.12, 0.96, 0.44], fl: 0.7 }); F.her.root.position.set(-1.92, 0, -0.10); F.her.pose({ calm: 0.4, turn: 0.35, yaw: 0.10, lookX: 0.7, smile: 0.35, side: 0.4, shut: 0.42, brow: 0.3, hr: [0.18, 0.96, 0.44], fr: 0.6, hl: [-0.30, 0.74, 0.20] }); still(mug); H.listen(null, t, { smile: 0.5, shut: 0.42, hr: [0.16, 0.96, 0.47], fr: 0.6 }); book.visible = true; still(book, -0.9, 0, 0); S.shoot(F.s, [mix(-0.62, -0.42, z), 1.62, mix(4.6, 12.6, z)], [mix(-0.74, -0.45, z), mix(1.36, 1.20, z), 0], mix(31, 29, z)); }],
  ].map(([a, d]) => [typeof a === 'function' ? a() : a, d]);
  return tell({ S, canvas, scale, T, lines: L.lines, shots });
}
