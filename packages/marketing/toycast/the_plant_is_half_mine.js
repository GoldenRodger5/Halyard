/** "The plant is half mine": her ex wants the plant back, and the wall has notes. Rant to a Plant, episode 2. Words in the_plant_is_half_mine.lines.json. */
import { THREE, stage, vinyl, ball, box, rod, pill, card, group, clamp, mix, ease, go, shape, shake, rnd, tell } from './stage.js';
import { person } from './people.js';
import { HER, DOL, KEV, plant, boards, flats, still } from './thin_walls.js';
import { spots, sign, page, clock } from './next_door.js';


/** The landing: her door 4A, Dolores's 4B, and the elevator nobody takes. */
export function landing(S) {
  const s = S.world({ back: '#3a2a3a', key: '#ffe6c0', keyAt: [-1.6, 3.6, 4.2], keyPower: 3.2, sky: 1.0, fill: 0.42, rim: '#ff9d7a', rimAt: [2.5, 2.6, -1.4], rimPower: 1.4, room: 10 });
  const wall = spots('#c9b27c', '#c2aa73', '#dcc897'), trim = vinyl('#f1e6d4', 0.5);
  for (const [a, b] of [[-3.4, -1.7], [-0.5, 0.5], [1.7, 2.7], [3.9, 6.4]]) { card(b - a, 2.9, wall, (a + b) / 2, 1.45, -0.5, s); box(b - a, 0.16, 0.05, trim, (a + b) / 2, 0.08, -0.48, s, 0.01); }
  for (const x of [-1.1, 1.1, 3.3]) { card(1.2, 0.62, wall, x, 2.59, -0.5, s); for (const k of [-1, 1]) box(0.09, 2.32, 0.14, trim, x + k * 0.62, 1.14, -0.5, s); box(1.33, 0.09, 0.14, trim, x, 2.32, -0.5, s); }
  card(10, 4, boards('#7a4a3c', '#6d4035'), 1.4, 0, 0.6, s).rotation.x = -Math.PI / 2; box(10, 0.3, 4, vinyl('#4a3550', 0.95), 1.4, 3.05, 0.6, s, 0.01).castShadow = false;
  card(2.2, 2.8, spots('#5f7f7a', '#587772', '#7d9b92'), -1.1, 1.4, -2.1, s); card(2.2, 2.8, spots('#d58a94', '#cd7f8b', '#eab3b3'), 1.1, 1.4, -2.1, s);
  for (const [x, c] of [[-1.1, '#ffc27a'], [1.1, '#ffb070']]) { const l = new THREE.PointLight(c, 1.5, 3.4, 1.6); l.position.set(x, 1.95, -1.2); s.add(l); }
  const front = new THREE.PointLight('#ffdcae', 1.9, 3.2, 1.4); front.position.set(0.45, 1.75, 0.75); s.add(front); // a lamp on the landing, or the door frame puts her neighbour in the dark
  const door = (x, color, panel, name) => { const hinge = group(x + 0.57, 0, -0.52, s), d = box(1.13, 2.26, 0.06, vinyl(color, 0.5), -0.565, 1.14, 0, hinge); for (const y of [0.55, -0.5]) box(0.78, 0.75, 0.02, vinyl(panel, 0.5), 0, y, 0.035, d); ball(0.05, vinyl('#e0b34a', 0.25), -0.45, -0.05, 0.08, d); card(0.24, 0.16, sign('#e0b34a', '#4a3010', name), 0, 0.72, 0.05, d); return hinge; };
  const mine = door(-1.1, '#a8483f', '#b9574c', '4A'), hers = door(1.1, '#3f7f9a', '#4a8dab', '4B');
  // The elevator: two leaves over a bright empty box
  const lift = group(3.3, 0, 0, s); box(1.2, 2.3, 0.04, vinyl('#e8d9b8', 0.6), 0, 1.15, -1.5, lift, 0.005); for (const k of [-1, 1]) box(0.04, 2.3, 1, vinyl('#d9c79f', 0.6), k * 0.6, 1.15, -1.02, lift, 0.005); box(1.2, 0.04, 1, vinyl('#6b4a3a', 0.7), 0, 0.01, -1.02, lift, 0.005); rod(0.025, 0.025, 1.0, vinyl('#c99a3a', 0.3), 0, 0.95, -1.44, lift).rotation.z = Math.PI / 2;
  const glow = new THREE.PointLight('#fff0cc', 0, 3, 1.5); glow.position.set(0, 1.9, -1.0); lift.add(glow);
  const leaves = [-1, 1].map((k) => { const d = box(0.57, 2.26, 0.05, vinyl('#b9b2a6', 0.32, { metalness: 0.35 }), k * 0.285, 1.14, -0.56, lift, 0.01); box(0.40, 1.9, 0.012, vinyl('#c9c2b4', 0.35, { metalness: 0.3 }), 0, 0, 0.028, d, 0.01); return [d, k]; });
  const lamp = ball(0.055, new THREE.MeshStandardMaterial({ color: '#8a7a5a', emissive: '#ffcf5a', emissiveIntensity: 0 }), 0, 2.48, -0.47, lift); card(0.17, 0.17, sign('#e0b34a', '#4a3010', '▼', 0.6), 0.80, 1.18, -0.47, lift);
  card(0.66, 0.20, sign('#3f7d5d', '#fff6e6', 'STAIRS  →', 0.62), 1.04, 1.92, -0.47, lift);
  /** k from 0 shut to 1 open. */
  const slide = (k) => { leaves.forEach(([d, q]) => { d.position.x = q * (0.285 + 0.50 * k); d.visible = k < 0.98; }); glow.intensity = 2.6 * k; lamp.material.emissiveIntensity = k > 0.001 ? 3 : 0; };
  slide(0);
  const her = person(HER), dol = person(DOL), kev = person(KEV); s.add(her.root, dol.root, kev.root); const pot = plant(); pot.scale.setScalar(0.74); s.add(pot);
  const book = group(0, 0.10, 0.06, dol.hold.l); box(0.30, 0.38, 0.045, vinyl('#6b3fa0', 0.6), 0, 0.12, 0, book, 0.015); card(0.2, 0.1, (x, w, h) => { x.fillStyle = '#fff6e6'; x.fillRect(0, 0, w, h); x.fillStyle = '#3a2350'; x.font = `${h * 0.8}px Hand`; x.textAlign = 'center'; x.fillText('Next door', w / 2, h * 0.74, w * 0.9); }, 0, 0.16, 0.025, book, { px: 1600 });
  return { s, her, dol, kev, pot, book, mine, hers, slide, front };
}

/** Nine at night at a gas station, and the last present in town. */
function gas(S) {
  const s = S.world({ back: '#10142e', key: '#dff2ff', keyAt: [-1.2, 4.4, 3.2], keyPower: 2.8, sky: 0.55, skyColor: '#8fb2ff', fill: 0.26, rim: '#ff5f8a', rimAt: [2.8, 2.4, -1.6], rimPower: 2.4, room: 7 });
  card(7, 5, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d1230'); g.addColorStop(1, '#2c3568'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff3cf'; for (let i = 0; i < 60; i++) x.fillRect(rnd(i) * w, rnd(i + 70) * h * 0.7, 5, 5); }, 0, 2.2, -3, s, { px: 300 }); card(7, 5, (x, w, h) => { x.fillStyle = '#3a3f55'; x.fillRect(0, 0, w, h); }, 0, 0, 0, s, { px: 100 }).rotation.x = -Math.PI / 2;
  box(3.0, 2.7, 0.1, vinyl('#e9e3d6', 0.8), 0.1, 1.35, -1.2, s); box(3.3, 0.42, 0.5, vinyl('#d8443a', 0.45), 0.1, 2.72, -1.0, s); card(1.7, 0.32, sign('#d8443a', '#fff6e0', 'GAS & GIFTS', 0.8), 0.0, 2.72, -0.742, s, { glow: 1 });
  card(1.5, 1.3, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ffeeb8'); g.addColorStop(1, '#ffd078'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let j = 0; j < 3; j++) { x.fillStyle = '#b98a4a'; x.fillRect(0, h * (0.31 + j * 0.32), w, 14); for (let i = 0; i < 9; i++) { x.fillStyle = ['#d8443a', '#3f8fb0', '#4f8a4c', '#e9a13b'][(i * 3 + j) % 4]; x.fillRect(w * (0.03 + i * 0.108), h * (0.13 + j * 0.32), w * 0.075, h * 0.18); } } }, -0.62, 1.45, -1.14, s, { glow: 1 }); box(1.62, 0.07, 0.08, vinyl('#c9c2b4', 0.5), -0.62, 0.78, -1.12, s);
  card(0.44, 0.24, (x, w, h) => { x.fillStyle = '#160d14'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff6a4d'; x.font = `bold ${h * 0.7}px monospace`; x.textAlign = 'center'; x.fillText('9:02 PM', w / 2, h * 0.73, w * 0.9); }, -0.45, 2.30, -1.13, s, { glow: 1, px: 1400 });
  // A rack of sad plants with a price
  const rack = group(-0.42, 0.24, 0.0, s); box(0.92, 0.06, 0.42, vinyl('#c9c2b4', 0.5), 0, 0.62, 0, rack); for (const [x, z] of [[-0.42, -0.17], [0.42, -0.17], [-0.42, 0.17], [0.42, 0.17]]) rod(0.02, 0.02, 0.86, vinyl('#8a8f9a', 0.4), x, 0.19, z, rack); for (const [x, k] of [[-0.25, 0.5], [0.24, 0.55]]) { const p = plant(); p.scale.setScalar(k); p.position.set(x, 0.65, 0); p.rotation.y = x * 5; rack.add(p); }
  card(0.80, 0.34, (x, w, h) => { x.fillStyle = '#ffd94a'; x.fillRect(0, 0, w, h); x.fillStyle = '#b3261e'; x.textAlign = 'center'; x.font = `${h * 0.42}px Cap`; x.fillText('PLANT $6.99', w / 2, h * 0.42, w * 0.9); x.fillStyle = '#2b2430'; x.font = `${h * 0.32}px Cap`; x.fillText('free with 2 hot dogs', w / 2, h * 0.84, w * 0.9); }, 0, 0.21, 0.235, rack);
  const shop = new THREE.PointLight('#ffe9b8', 2.6, 4, 1.4); shop.position.set(-0.3, 1.9, 1.7); s.add(shop);
  const k = person(KEV); s.add(k.root); const p = plant(); p.scale.setScalar(0.72); s.add(p);
  const dog = group(0, 0.07, 0.03, k.hold.l); pill(0.045, 0.17, vinyl('#e2ab62', 0.7), 0, 0.10, 0, dog); pill(0.032, 0.23, vinyl('#b5452f', 0.4), 0, 0.10, 0.032, dog); return { s, k, p, dog };
}


export function build(canvas, scale, L) {
  const S = stage(canvas, scale), A = landing(S), G = gas(S), P = page(S, [['MARCH 9', '#a83232', 0.12], ['her birthday', '#2f2a55', 0.10], ['Kevin came at 9 PM', '#2f2a55', 0.084], ['gift: gas station plant', '#2f2a55', 0.084], ['stayed: 11 minutes', '#2f2a55', 0.084]]).s, F = flats(S), T = L.T;
  const { at, end, lips, say, idle } = clock(L);
  const clear = (t) => { for (const r of [A.her, A.dol, A.kev]) r.root.visible = false; A.pot.visible = true; A.pot.userData.sway(t); A.book.visible = true; A.mine.rotation.y = -1.9; A.hers.rotation.y = 0; A.slide(0); A.front.intensity = 0; };
  const stand = (who, x, z) => { who.root.visible = true; who.root.position.set(x, 0, z); };
  /** She holds the pot in front of her, a little to one side so her face is clear. */
  const HUG = { hl: [0.02, 0.70, 0.42], hr: [0.36, 0.72, 0.34], fl: 0.4, fr: 0.4 };
  const hug = (x, z, turn, y = 0.54, side = 0.20, out = 0.40) => { const c = Math.cos(turn), n = Math.sin(turn); A.pot.position.set(x + side * c + out * n, y, z - side * n + out * c); };
  const notes = () => still(A.book, -0.15, -0.1, 0.06);

  const shots = [
    // 0 both of them have hold of it
    [0, (q, t) => { clear(t); const pull = Math.sin(t * 5.2), x = 0.05 * pull; stand(A.her, -0.67 + x * 0.5, 0.45); stand(A.kev, 0.67 + x * 0.5, 0.45); A.pot.position.set(x, 0.76, 0.62); A.pot.rotation.z = 0.06 * pull;
      A.her.pose({ turn: 1.0, yaw: -0.35, lookX: 0.8, frown: 0.95, brow: 0.1, smile: -0.5, open: 0.12, shut: 0.12, lean: -0.10 - 0.05 * pull, hl: [-0.10, 0.96, 0.47], hr: [0.17, 0.96, 0.47], fl: 0.7, fr: 0.7, calm: 0.5 });
      A.kev.pose({ turn: -1.0, yaw: 0.35, lookX: -0.7, brow: 0.7, smile: 0.7, side: 0.5, open: 0.1, shut: 0.32, lean: 0.10 - 0.05 * pull, hl: [-0.17, 0.96, 0.47], hr: [0.10, 0.96, 0.47], fl: 0.7, fr: 0.7, calm: 0 }); S.shoot(A.s, [0, 1.62, mix(7.1, 6.5, ease(q, 0, 3))], [0, 1.34, 0.3], 31); }],
    // 1 technically
    [() => at(1) - 0.05, (q, t) => { clear(t); stand(A.kev, 0.2, 0.5); A.pot.visible = false; const k = go(t - at(1, 3) + 0.1); A.kev.pose({ ...idle(t), turn: -0.22, yaw: -0.05, smile: 0.55, side: 0.6, cock: 1, brow: 0.35, ...say(1, t, 3), shut: 0.42, lookX: -0.35, hr: [0.44, mix(0.7, 1.28, k), 0.36], fr: mix(0.3, 0.75, k), hl: [-0.36, 0.72, 0.18] }); S.shoot(A.s, [0.08, 1.60, mix(4.4, 3.9, ease(q, 0, 2.6))], [0.18, 1.36, 0.4], 31); }],
    // 2 Kevin. Then the gas station
    [() => at(2) - 0.05, (q, t) => { clear(t); stand(A.her, -1.0, 0.5); hug(-1.0, 0.5, 0.2); A.her.pose({ ...HUG, calm: 0, turn: 0.2, yaw: 0.12, lookX: 0.35, shut: 0.46, brow: -0.2, smile: -0.35, open: 0 }); S.shoot(A.s, [-0.92, 1.62, 3.7], [-0.96, 1.36, 0.4], 30); }],
    [() => at(2, 1) - 0.06, (q, t) => { G.p.position.set(0.86, 0.58, 0.84); G.p.userData.sway(t); G.k.root.position.set(0.52, 0, 0.45); const k = go(q - 0.7); G.k.pose({ ...idle(t), turn: -0.10, yaw: mix(-0.5, 0.0, k), lookX: mix(-0.7, -0.05, k), smile: mix(0.1, 0.85, k), side: 0.4, brow: mix(0.1, 0.8, k), shut: 0.25, hr: [0.36, 0.74, 0.38], fr: 0.5, hl: [-0.42, mix(0.9, 1.14, k), 0.30], fl: 0.8 }); still(G.dog, 0.1, 0, -0.5); S.shoot(G.s, [mix(-0.10, 0.06, ease(q, 0, 4)), 1.62, mix(7.4, 6.7, ease(q, 0, 4.5))], [0.13, 1.42, 0], 31); }],
    // 3 half
    [() => at(3) - 0.05, (q, t) => { clear(t); stand(A.her, -0.62, 0.45); stand(A.kev, 0.70, 0.45); hug(-0.62, 0.45, 0.45); const c = go(t - at(3, 4)), up = go(q - 0.2) * (1 - c); A.kev.pose({ ...idle(t), turn: -0.65, yaw: 0.1, ...say(3, t, 3), smile: 0.6, brow: 0.6, shut: 0.35, lookX: -0.6, lookY: -0.3, hl: [-0.20, 0.98 + 0.42 * up, 0.44], fl: -0.05, sl: 1.5, hr: [0.38, 0.72, 0.16] }); A.her.pose({ ...HUG, turn: 0.45, yaw: 0.12, lookX: mix(0.8, 0.1, c), lookY: mix(0, -0.7, c), frown: 0.6, brow: 0.2, smile: -0.4, shut: 0.12, lean: -0.05 }); S.shoot(A.s, [0.05, 1.64, mix(6.7, 6.3, ease(q, 0, 2))], [0.03, 1.36, 0.3], 31); }],
    // 4 what the plant knows
    [() => at(4) - 0.05, (q, t) => { clear(t); stand(A.her, -1.0, 0.3); A.pot.position.set(-0.96, 0.62, 0.92); A.her.pose({ calm: 0.4, hl: [-0.12, 0.76, 0.46], hr: [0.16, 0.76, 0.46], fl: 0.4, fr: 0.4, shut: 0.2, lookY: -0.6, smile: -0.1 }); S.shoot(A.s, [-0.94, 1.30, mix(3.5, 2.9, ease(q, 0, 2.6))], [-0.96, 1.02, 0.92], 33); }],
    [() => at(4, 5) - 0.05, (q, t) => { clear(t); stand(A.her, -1.0, 0.5); hug(-1.0, 0.5, 0.15); const k = go(t - at(4, 10)); A.her.pose({ ...HUG, calm: 0.3, turn: 0.15, yaw: mix(0.12, -0.10, k), lookX: mix(0.5, -0.85, k), brow: mix(0.4, 1, k), smile: mix(0, -0.15, k), side: 0.4 * k, wide: mix(1, 1.2, k), shut: mix(0.2, 0.05, k), open: 0 }); S.shoot(A.s, [-0.94, 1.64, mix(3.5, 3.0, ease(q, 0, 2.6))], [-0.97, 1.40, 0.4], 31); }],
    // 5 because that is what she does
    [() => at(5) - 0.05, (q, t) => { clear(t); stand(A.her, -1.0, 0.5); const k = ease(q, 0.4, 2.2), g = ease(t, at(5, 9), end(5)); hug(-1.0, 0.5, 0.15, mix(0.54, 0.62, g), 0.20, mix(0.40, 0.46, g)); A.her.pose({ ...HUG, hl: [0.02, mix(0.70, 0.78, g), 0.45], hr: [0.36, mix(0.72, 0.80, g), 0.38], calm: 0.5, turn: 0.15, yaw: 0.05, pitch: -0.13 * k, roll: 0.09 * k, lookX: 0.1, lookY: -0.75 * k, brow: 0.75, frown: -0.75 * k, smile: -0.5 * k, open: 0, shut: mix(0.2, 0.46, k) }); S.shoot(A.s, [-0.94, 1.60, mix(3.5, 2.8, ease(q, 0, 5))], [-0.97, 1.36, 0.4], 30); }],
    // 6-7 the next door
    [() => at(6) - 0.55, (q, t) => { clear(t); const k = ease(q, 0.10, 0.55); A.hers.rotation.y = -1.85 * k; const e = ease(q, 0.50, 1.10); stand(A.dol, mix(-0.05, 1.05, e), mix(-1.05, -0.60, e)); A.dol.root.position.y = Math.abs(Math.sin(e * 9.4)) * 0.03; A.front.intensity = 1.9; A.dol.pose({ calm: 0.3, smile: 0.0, shut: 0.45, lookX: -0.5, brow: 0.1, hl: [-0.24, 1.0, 0.44], hr: [0.36, 0.7, 0.2] }); notes(); A.pot.visible = false; S.shoot(A.s, [0.95, 1.62, mix(5.6, 4.9, ease(q, 0, 2.4))], [1.05, 1.28, -0.5], 31); }],
    [() => at(7) - 0.05, (q, t) => { clear(t); A.pot.visible = false; A.hers.rotation.y = -1.85; stand(A.dol, 1.05, -0.45); A.front.intensity = 1.9; const k = go(t - at(7, 9)); A.dol.pose({ ...idle(t), turn: -0.08, yaw: -0.12, smile: mix(0.25, 0.75, k), side: 0.4, shut: 0.42, cock: k, lookX: mix(-0.45, 0, k), hl: [-0.24, mix(0.78, 1.10, k), 0.44], hr: [0.36, 0.7, 0.2] }); notes(); S.shoot(A.s, [1.0, 1.62, mix(3.7, 2.9, ease(q, 0, 4.5))], [1.03, 1.35, -0.6], 33); }],
    // 8 the page
    [() => at(8) - 0.05, (q) => { S.shoot(P, [0, 0.98, mix(4.3, 3.7, ease(q, 0, 2.2))], [0, 0.72, 0], 33); }],
    // 9 the reading
    [() => at(9) - 0.30, (q, t) => { clear(t); A.pot.visible = false; A.hers.rotation.y = -1.85; stand(A.dol, 1.05, -0.45); A.front.intensity = 1.9; const up = go(t - at(9, 2)); A.dol.pose({ calm: 0.4, turn: -0.10, pitch: mix(-0.16, 0.02, up), yaw: mix(0, -0.14, up), ...say(9, t), smile: -0.2, brow: mix(0.1, 0.55, up), shut: mix(0.55, 0.38, up), lookX: mix(-0.1, -0.5, up), lookY: mix(-0.5, 0, up), hl: [-0.22, 0.98, 0.45], hr: [0.36, 0.7, 0.2] }); notes(); S.shoot(A.s, [0.98, 1.62, mix(2.5, 2.1, ease(q, 0, 4.5))], [1.02, 1.34, -0.6], 33); }],
    [() => at(9, 9) - 0.05, (q, t) => { clear(t); stand(A.her, -1.0, 0.5); hug(-1.0, 0.5, 0.15); A.her.pose({ ...HUG, calm: 0.4, turn: 0.15, yaw: 0.15, lookX: 0.8, brow: 1, frown: -0.6, smile: -0.1, open: 0.14, shut: 0.08 }); S.shoot(A.s, [-0.90, 1.40, mix(3.9, 3.5, ease(q, 0, 1.6))], [-0.94, 1.22, 0.4], 31); }],
    [() => at(9, 13) - 0.08, (q, t) => { clear(t); A.pot.visible = false; A.hers.rotation.y = -1.85; stand(A.dol, 1.05, -0.45); A.front.intensity = 1.9; A.dol.pose({ calm: 0, turn: -0.10, yaw: -0.16, pitch: -0.05, ...say(9, t), smile: -0.3, frown: 0.45, cock: 1, shut: 0.40, lookX: -0.55, hl: [-0.22, 0.88, 0.45], hr: [0.36, 0.7, 0.2] }); notes(); S.shoot(A.s, [0.98, 1.60, mix(1.75, 1.55, ease(q, 0, 1.4))], [1.02, 1.32, -0.6], 33); }],
    // 10 nobody breathes, then he tries
    [() => end(9) + 0.22, (q, t) => { clear(t); A.pot.visible = false; stand(A.kev, 0.2, 0.5); const g = go(t - at(10, 3) + 0.15); A.kev.pose({ calm: g, turn: 0.10, yaw: 0.10, lookX: mix(0.75, 0.55, g), brow: mix(0.9, 0.7, g), frown: -0.4, smile: mix(-0.25, 0.25, g), ...say(10, t, 3), shut: q > 0.72 && q < 0.86 ? 1 : 0.02, pitch: q > 1.0 && q < 1.25 ? -0.06 : 0, hr: [mix(0.36, 0.16, g), mix(0.66, 1.08, g), mix(0.14, 0.38, g)], fr: 0.2, hl: [-0.36, 0.66, 0.14] }); S.shoot(A.s, [0.20, 1.62, mix(3.6, 3.0, ease(q, 0, 4))], [0.21, 1.42, 0.4], 31); }],
    // 11 the wall
    [() => at(11) - 0.35, (q, t) => { clear(t); A.pot.visible = false; A.hers.rotation.y = -1.85; stand(A.dol, 1.05, -0.45); A.front.intensity = 1.9; const k = ease(t, end(11) + 0.25, end(11) + 0.8); A.dol.pose({ calm: 0, turn: -0.10, yaw: -0.10, ...say(11, t), smile: mix(0.05, 0.55, k), side: 0.4 * k, cock: 1, brow: 0.1, shut: 0.46, lookX: -0.45, hl: [-0.22, 0.86, 0.45], hr: [0.36, 0.7, 0.2] }); notes(); S.shoot(A.s, [0.99, 1.60, mix(1.80, 1.50, ease(q, 0, 2.4))], [1.02, 1.34, -0.6], 33); }],
    // 12 the stairs
    [() => at(12) - 0.10, (q, t) => { clear(t); A.pot.visible = false; const w = q * 15; stand(A.kev, 1.75 + q * 2.4, 0.35); A.kev.root.visible = q < 1.9; A.kev.root.position.y = Math.abs(Math.sin(w)) * 0.09; A.kev.pose({ turn: 1.05, yaw: -0.25, bow: 0.16, wide: 0.9, open: 0.35, smile: -0.4, brow: 1, frown: -0.5, shut: 0, lookX: q < 0.9 ? -0.7 : 0.6, hl: [-0.30, 1.0 + 0.24 * Math.sin(w), 0.10 + 0.36 * Math.cos(w)], hr: [0.30, 1.0 - 0.24 * Math.sin(w), 0.10 - 0.36 * Math.cos(w)], fl: 0.9, fr: 0.9 }); const d = (L.fx.ding?.[0] ?? end(12)) + 0.12; A.slide(ease(t, d, d + 0.65)); S.shoot(A.s, [3.66, 1.55, mix(7.1, 6.6, ease(q, 1, 5))], [3.66, 1.36, 0], 31); }],
    // 13 thank you
    [() => at(13) - 0.35, (q, t) => { F.dol.root.visible = false; F.her.root.visible = true; F.spoon.visible = false; F.pot.userData.sway(t); F.her.root.position.set(-0.98, 0, 0.12); F.pic.rotation.z = 0; const d = ease(q, 0, 0.7), w = go(t - at(13, 8)); F.pot.position.y = mix(1.12, 0.95, d) + 0.02 * Math.max(0, shake(q - 0.7, 5, 9)); F.her.pose({ ...idle(t), turn: 0.48, yaw: 0.08, lean: 0.05 + 0.05 * w, pitch: -0.05 * w, open: t > at(13, 11) - 0.05 ? lips(13, t + 0.03) * 0.8 : 0, smile: 0.5, brow: 0.5, frown: -0.35, shut: 0.32, lookX: 0.5, lookY: -0.1, hr: [mix(0.30, 0.34, w), mix(1.10, 0.92, d), mix(0.47, 0.32, w)], hl: [mix(0.12, -0.30, ease(q, 0.7, 1.2)), mix(1.10, 0.82, d), 0.40], fl: 0.4, fr: 0.4 }); S.shoot(F.s, [-0.46, 1.60, mix(4.4, 3.6, ease(q, 0, 4))], [-0.68, 1.34, 0.05], 32); }],
    // 14-15 the wall, and who is in it
    [() => at(14) - 0.05, (q, t) => { F.her.root.visible = F.dol.root.visible = false; F.pot.position.y = 0.95; F.pot.userData.sway(t); F.pic.rotation.z = 0; S.shoot(F.s, [mix(-2.5, -1.8, ease(q, 0, 2.2)), 1.62, -0.05], [0, 1.60, -0.36], 36); }],
    [() => at(15) - 0.12, (q, t) => { F.her.root.visible = F.dol.root.visible = true; F.spoon.visible = false; F.glass.visible = true; F.pot.position.y = 0.95; F.pot.userData.sway(t); F.dol.root.position.set(0.80, 0, 0.18); F.her.root.position.set(-0.98, 0, 0.12); const e = t - end(15);
      F.dol.pose({ turn: -0.10, yaw: -0.10, roll: -0.20, hl: [-0.56, 1.42, 0.12], sl: 0, hr: [0.30, 0.66, 0.16], fl: 0.75, open: lips(15, t + 0.03), wide: shape(L.lines[15], t + 0.03), smile: 0.6, side: 0.3, shut: 0.5, brow: 0.6, lookX: -0.4 }); still(F.glass, 0, 0, Math.PI / 2);
      const k = go(e - 0.05); F.her.pose({ turn: 0.45, yaw: mix(0.10, 0.22, k), smile: mix(0.3, 1, k), open: 0.3 * clamp(k) * (1 - ease(e, 1.0, 1.4)), brow: mix(0.4, 0.9, k), shut: mix(0.2, 0.36, k), lookX: 0.75, hr: [0.34, 0.82, 0.32], hl: [-0.3, 0.8, 0.26] }); const z = ease(q, 0.7, 2.0); S.shoot(F.s, [mix(0.45, 0.0, z), 1.62, mix(5.4, 9.8, z)], [mix(0.56, -0.12, z), mix(1.40, 1.22, z), 0], 29); }],
  ].map(([a, d]) => [typeof a === 'function' ? a() : a, d]);
  return tell({ S, canvas, scale, T, lines: L.lines, shots });
}
