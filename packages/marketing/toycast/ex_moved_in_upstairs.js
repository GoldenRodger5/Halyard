/** "My ex moved in upstairs": he has a plant of his own now, and she has a glass on the ceiling. Rant to a Plant, episode 6. Words in ex_moved_in_upstairs.lines.json. */
import { THREE, stage, vinyl, mesh, ball, box, rod, pill, lathe, card, group, clamp, mix, ease, go, rnd, tell } from './stage.js';
import { person } from './people.js';
import { KEV, plant, boards, flats, still } from './thin_walls.js';
import { spots, sign, house, clock } from './next_door.js';

const UP = 2.86;
/** Kevin's new flat, on top of hers: boxes, one bulb, one plant. */
export function upstairs(F) {
  const u = group(0, UP, 0, F.s); card(2.6, 2.6, spots('#8a6f9c', '#816793', '#a78bb8'), -1.37, 1.3, -0.96, u); card(2.6, 2.2, boards('#7a5a48', '#6f5041'), -1.37, 0.003, 0, u).rotation.x = -Math.PI / 2;
  box(0.14, 2.6, 2.2, vinyl('#cdbfae', 0.95), 0, 1.3, 0, u, 0.005); box(2.9, 0.26, 2.24, vinyl('#4a3550', 0.95), -1.37, 2.73, 0, u, 0.01);
  const side = card(2.6, 2.6, (x, w, h) => { x.fillStyle = '#3b3058'; x.fillRect(0, 0, w, h); x.fillStyle = '#4a3f6c'; for (let i = 0; i < 9; i++) x.fillRect(0, i * h / 9, w, 6); }, 1.37, 1.3, -0.96, u); side.receiveShadow = true;
  const carton = (x, y, z, w, h, text, r) => { const g = group(x, y, z, u); g.rotation.y = r; box(w, h, 0.4, vinyl('#c4925a', 0.9), 0, h / 2, 0, g, 0.01); box(0.09, 0.012, 0.402, vinyl('#e2c08a', 0.6), 0, h, 0, g, 0.004); card(w * 0.8, h * 0.4, (q, a, b) => { q.fillStyle = '#c4925a'; q.fillRect(0, 0, a, b); q.fillStyle = '#4a2a14'; q.font = `${b * 0.8}px Hand`; q.textAlign = 'center'; q.fillText(text, a / 2, b * 0.75, a * 0.95); }, 0, h * 0.5, 0.203, g); return g; };
  carton(-2.18, 0, -0.55, 0.70, 0.50, 'FISH PICS', 0.08); carton(-2.22, 0.50, -0.56, 0.56, 0.40, 'more fish', -0.12); carton(-0.38, 0, 0.12, 0.52, 0.66, 'SOCKS', 0.0);
  const bulb = group(-1.25, 2.6, 0.1, u); rod(0.007, 0.007, 0.42, '#2a2028', 0, -0.21, 0, bulb); ball(0.07, new THREE.MeshBasicMaterial({ color: '#fff0c4' }), 0, -0.46, 0, bulb).castShadow = false; const l = new THREE.PointLight('#ffcf8a', 1.7, 4.5, 1.6); l.position.set(-1.2, 1.95, 0.6); u.add(l);
  const pot = plant(); pot.scale.setScalar(0.74); pot.position.set(-0.40, 0.67, 0.12); u.add(pot); const kev = person(KEV); u.add(kev.root); kev.root.position.set(-1.12, 0, 0.12); return { u, kev, pot };
}

/** The front seat of a parked car, from the hood. */
function car(S) {
  const s = S.world({ back: '#0f1434', key: '#ffdca6', keyAt: [-2.4, 3.0, 3.4], keyPower: 2.3, sky: 0.6, skyColor: '#8fb2ff', fill: 0.3, rim: '#ff8a5a', rimAt: [2.6, 2.0, -1.6], rimPower: 2.2, room: 6 });
  card(7, 4, (x, w, h) => { x.fillStyle = '#141a40'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#1d2452' : '#222a5c'; x.fillRect(i * w / 16, h * (0.15 + rnd(i) * 0.25), w / 16 + 1, h); x.fillStyle = '#ffd27a'; for (let j = 0; j < 8; j++) if (rnd(i * 9 + j) > 0.5) x.fillRect(i * w / 16 + 14 + (j % 2) * 40, h * (0.45 + j * 0.05), 20, 14); } }, 0, 1.6, -2.6, s, { px: 200 });
  const paint = vinyl('#3f6f9a', 0.3), dark = vinyl('#2a2436', 0.7); for (const x of [-0.42, 0.62]) { box(0.66, 1.0, 0.18, vinyl('#6a4a3c', 0.8), x, 0.98, -0.72, s, 0.10); }
  box(2.9, 0.16, 1.0, paint, 0.1, 2.36, -0.4, s, 0.07); for (const k of [-1, 1]) { const p = box(0.13, 1.5, 0.16, paint, 0.1 + k * 1.30, 1.68, 0.12, s, 0.05); p.rotation.z = k * 0.06; } box(2.9, 0.24, 0.42, dark, 0.1, 0.70, 0.50, s, 0.08); box(3.1, 0.85, 0.6, paint, 0.1, 0.18, 0.75, s, 0.14);
  const wheel = group(-0.34, 0.76, 0.40, s); mesh(new THREE.TorusGeometry(0.23, 0.030, 14, 44), dark, 0, 0, 0, wheel); box(0.42, 0.05, 0.03, dark, 0, 0, 0, wheel); ball(0.07, dark, 0, 0, 0, wheel, 1, 1, 0.4); wheel.rotation.x = -0.30;
  const face = (q) => card(0.50, 0.15, (x, w, h) => { x.fillStyle = '#0d1a14'; x.fillRect(0, 0, w, h); x.fillStyle = '#7dffb0'; x.font = `bold ${h * 0.86}px monospace`; x.textAlign = 'center'; x.fillText(q, w / 2, h * 0.80, w * 0.94); }, 0.44, 0.70, 0.725, s, { glow: 1 }), clocks = ['7:00 PM', '7:51 PM', '8:58 PM'].map(face);
  const k = person(KEV); k.root.position.set(-0.34, -0.26, -0.28); s.add(k.root); const p = plant(); p.scale.setScalar(0.62); p.position.set(0.62, 0.86, 0.02); s.add(p); const front = new THREE.PointLight('#ffe0b0', 1.6, 3.4, 1.5); front.position.set(0, 1.5, 1.4); s.add(front);
  return { s, k, p, wheel, show: (i) => clocks.forEach((q, j) => { q.visible = i === j; }) };
}

export function build(canvas, scale, L) {
  const S = stage(canvas, scale), F = flats(S), U = upstairs(F), A = car(S), C = clock(L), { at, end, lips, say, idle, rant } = C, H = house(F, C), T = L.T;
  const clear = new THREE.MeshPhysicalMaterial({ color: '#d8f2f4', roughness: 0.08, transparent: true, opacity: 0.42, side: THREE.DoubleSide }), tumbler = group(0, 0.06, 0, F.her.hold.l); lathe([[0.062, 0], [0.066, 0.09], [0.078, 0.19]], clear, 0, 0, 0, tumbler).castShadow = false;
  const chair = group(-1.05, 0, 0.12, F.s), wood = vinyl('#b9784a', 0.6); box(0.66, 0.05, 0.52, wood, 0, 0.36, 0, chair); for (const x of [-0.27, 0.27]) for (const z of [-0.2, 0.2]) rod(0.022, 0.024, 0.36, wood, x, 0.18, z, chair); box(0.60, 0.10, 0.04, wood, 0, 0.62, -0.24, chair); for (const x of [-0.27, 0.27]) rod(0.02, 0.02, 0.36, wood, x, 0.52, -0.24, chair);
  const note = group(0, 0.06, 0.06, F.her.hold.l); box(0.28, 0.36, 0.04, vinyl('#3f8f68', 0.6), 0, 0.17, 0, note, 0.015); card(0.2, 0.09, sign('#fff6e6', '#1f3a2c', 'Kevin', 0.9), 0, 0.27, 0.022, note, { px: 1600 }); const pen = group(0, 0.09, 0.05, F.her.hold.r); pill(0.013, 0.20, vinyl('#e9a13b', 0.4), 0, 0, 0, pen);
  const home = (t, o = {}) => { H.home(t, o); U.pot.userData.sway(t); tumbler.visible = chair.visible = note.visible = pen.visible = false; };
  /** Her on the chair with the glass on the ceiling. */
  const climb = (t, more = {}) => { chair.visible = tumbler.visible = true; F.her.root.position.set(-1.05, 0.385, 0.16); F.her.pose({ calm: 0.3, turn: 0.10, yaw: 0.06, roll: 0.16, hl: [-0.50, 1.80, 0.12], fl: 0.2, hr: [0.40, 1.12, 0.30], fr: -0.6, smile: -0.05, brow: 0.6, shut: 0.22, lookX: 0.1, lookY: 0.75, ...more }); still(tumbler); };
  const tells = (t, more = {}) => U.kev.pose({ ...idle(t, 1), turn: 0.42, yaw: 0.10, lookX: 0.55, open: rant(t), smile: -0.1, brow: 0.7, frown: -0.6, shut: 0.24, hr: [0.36, 1.06 + 0.10 * Math.sin(t * 6), 0.36], hl: [-0.34, 0.80, 0.22], fr: 0.9, ...more });
  /** The house from the side of the street: him on top, her below. */
  const tower = (q, a = 15.6, b = 14.8) => S.shoot(F.s, [-0.95, 2.35, mix(a, b, ease(q, 0, 3))], [-1.02, 2.20, 0], 27);

  const shots = [
    // 0 on top of her
    [0, (q, t) => { home(t); tells(t, { open: rant(t) * 0.8, smile: 0.5, frown: 0 }); const k = go(t - 0.6); F.her.pose({ calm: 0.3, turn: 0.25, yaw: 0.05, pitch: -0.14 * k, lookX: 0.2, lookY: 0.85 * k, smile: -0.35, brow: mix(0.5, 1, k), frown: 0.3, shut: 0.10, hl: [-0.34, 0.80, 0.22], hr: [0.34, 0.80, 0.24] }); tower(q, 15.8, 15.0); }],
    [() => at(0, 8) - 0.05, (q, t) => { home(t); U.kev.pose({ ...idle(t), turn: 0.25, yaw: mix(0.25, -0.02, go(q - 0.8)), smile: 0.9, side: 0.3, brow: 0.7, shut: 0.24, lookX: mix(0.7, 0, go(q - 0.8)), hr: [0.52, 0.92, 0.36], fr: 0.3, hl: [-0.34, 0.80, 0.22] }); S.shoot(F.s, [-0.74, UP + 1.60, mix(4.9, 4.4, ease(q, 0, 2))], [-0.84, UP + 1.28, 0], 31); }],
    // 1 every night
    [() => at(1) - 0.05, (q, t) => { home(t); tells(t); S.shoot(F.s, [-0.72, UP + 1.62, mix(3.9, 3.5, ease(q, 0, 2.6))], [-0.86, UP + 1.36, 0], 31); }],
    [() => at(1, 8) - 0.05, (q, t) => { home(t); F.her.pose({ calm: 0.4, turn: 0.10, yaw: 0.04, pitch: -0.12, lookX: Math.sin(t * 1.6) * 0.4, lookY: 0.9, smile: 0.0, side: 0.4, cock: 1, brow: 0.5, shut: 0.10, hl: [-0.32, 0.78, 0.22], hr: [0.32, 0.78, 0.24] }); S.shoot(F.s, [-0.92, 1.60, mix(3.7, 3.3, ease(q, 0, 2))], [-0.98, 1.36, 0], 31); }],
    // 2 a chair, and a glass
    [() => at(2) - 0.05, (q, t) => { home(t); const k = go(t - at(2, 3)); F.her.pose({ calm: 0.3, turn: 0.05, yaw: mix(0, -0.10, k), roll: 0.08 * k, smile: mix(-0.1, 0.25, k), side: 0.5 * k, brow: 0.7, shut: 0.2, lookX: mix(0, -0.75, k), hl: [-0.34, mix(0.8, 1.06, k), 0.34], hr: [0.34, mix(0.8, 1.06, k), 0.34], fl: -0.9, fr: -0.9 }); S.shoot(F.s, [-0.94, 1.62, 3.6], [-1.0, 1.36, 0], 31); }],
    [() => at(2, 6) - 0.05, (q, t) => { home(t); climb(t); S.shoot(F.s, [-0.82, 1.64, mix(5.7, 5.1, ease(q, 0, 3))], [-0.94, 1.48, 0], 31); }],
    // 3 about her birthday
    [() => at(3) - 0.05, (q, t) => { home(t); const k = go(t - at(3, 7)); climb(t, { calm: 0.1, brow: mix(0.4, 1, k), shut: mix(0.32, 0.03, k), lookY: mix(0.8, 0.1, k), lookX: mix(0.1, 0.05, k), open: 0.12 * clamp(k), smile: -0.15 }); S.shoot(F.s, [-0.94, 1.94, mix(3.5, 2.9, ease(q, 0, 3))], [-1.02, 1.80, 0], 31); }],
    // 4 seven
    [() => at(4) - 0.25, (q, t) => { home(t); tells(t, { calm: 0.4, ...say(4, t, 2), smile: -0.45, frown: -0.9, brow: 0.8, shut: 0.36, lookY: -0.2, pitch: -0.06, hr: [0.34, 0.84, 0.30] }); S.shoot(F.s, [-0.76, UP + 1.62, mix(3.4, 2.9, ease(q, 0, 2.6))], [-0.92, UP + 1.38, 0], 31); }],
    // 5 the car
    [() => at(5) - 0.25, (q, t) => { const two = t > at(5, 6) - 0.05, late = t > at(5, 12) - 0.05; A.show(late ? 2 : two ? 1 : 0); A.p.userData.sway(t); const g = go(t - at(5, 6)); A.k.pose({ calm: 0.3, turn: 0.05, yaw: mix(-0.05, 0.22, g), pitch: late ? -0.14 : -0.02, lookX: mix(-0.1, 0.8, g), lookY: mix(0, -0.4, g), smile: mix(-0.1, -0.5, g), brow: 0.9, frown: mix(-0.3, -0.9, g), shut: late ? 0.44 : 0.22, hl: [-0.17, 1.10, 0.66], hr: [0.17, 1.10, 0.66], fl: 0.6, fr: 0.6, open: 0 }); S.shoot(A.s, [0.10, 1.62, mix(6.0, 5.0, ease(q, 0, 5))], [0.10, 1.26, 0], 31); }],
    // 6 she keeps that one
    [() => end(5) + 0.35, (q, t) => { home(t); const k = go(t - at(6, 3) + 0.1), d = ease(q, 0.7, 1.4); note.visible = pen.visible = true; F.her.root.position.set(-0.96, 0, 0.3); F.her.pose({ calm: 0.2, turn: 0.06, yaw: 0.02, pitch: mix(-0.10, 0, k), lookX: mix(-0.1, 0.1, k), lookY: mix(-0.7, 0.75, k), brow: 0.8, frown: -0.8, smile: -0.3, shut: 0.22, hl: [-0.17, mix(0.98, 0.84, k), 0.46], fl: 0.6, hr: [mix(0.10, 0.26, d), mix(1.04, 0.90, d), 0.47], fr: 0.8 }); still(note, -0.5, 0, 0); still(pen, 0.4, 0, -0.5); S.shoot(F.s, [-0.92, 1.62, mix(3.7, 3.1, ease(q, 0, 3))], [-0.96, 1.36, 0.2], 31); }],
    // 7 eight
    [() => at(7) - 0.05, (q, t) => { home(t); const s = t > at(7, 6) - 0.05, k = go(t - at(7, 6)); climb(t, { calm: 0.2, ...(s ? say(7, t, 6) : { open: 0 }), smile: mix(-0.35, -0.1, k), brow: 0.9, frown: -0.7, shut: mix(0.40, 0.16, k), lookY: mix(0, 0.9, k), hr: [mix(0.30, 0.24, k), mix(0.95, 1.30, k), 0.40] }); S.shoot(F.s, [-0.92, 1.96, mix(3.9, 3.3, ease(q, 0, 4))], [-1.0, 1.78, 0], 31); }],
    // 8 nobody moves
    [() => end(7) + 0.30, (q, t) => { home(t); const k = go(q - 0.25), h = go(q - 0.55); climb(t, { calm: 0, open: 0.10, brow: 1, shut: 0, smile: -0.3, lookY: 0.8, hr: [mix(0.4, 0.12, h), mix(1.1, 1.16, h), 0.46] }); U.kev.pose({ calm: 0, turn: 0.10, yaw: 0, pitch: -0.24 * k, lookX: 0, lookY: -1 * k, brow: 1, smile: -0.2, open: 0.16, shut: 0, hl: [-0.42, 0.98, 0.30], hr: [0.42, 0.98, 0.32], fl: -0.7, fr: -0.7 }); tower(q); }],
    // 9-10 the wall has the number
    [() => at(9) - 0.45, (q, t) => H.wall(S, q, t)],
    [() => at(10) - 0.12, (q, t) => { home(t, { dol: true }); const e = t - end(10), k = go(e - 0.1), z = ease(q, 0.9, 2.2); H.listen(10, t, { smile: 0.25, side: 0.6, cock: 1, shut: 0.5 }); climb(t, { calm: 0, yaw: 0.2 * k, turn: mix(0.10, 0.35, k), lookX: 0.8 * k, lookY: 0.2, brow: 1, open: 0.25 * clamp(k) * (1 - ease(e, 0.9, 1.3)), shut: 0.03, smile: mix(-0.2, 0.4, k) }); U.kev.pose({ calm: 0, turn: 0.10, yaw: 0.20 * k, pitch: -0.24, lookX: 0.7 * k, lookY: -0.9, brow: 1, smile: -0.35, open: 0.2, shut: 0, hl: [-0.42, 0.98, 0.30], hr: [0.42, 0.98, 0.32], fl: -0.7, fr: -0.7 });
      S.shoot(F.s, [mix(0.50, -0.05, z), mix(1.62, 2.75, z), mix(5.4, 18.4, z)], [mix(0.62, -0.05, z), mix(1.40, 2.62, z), 0], mix(29, 27, z)); }],
  ].map(([a, d]) => [typeof a === 'function' ? a() : a, d]);
  return tell({ S, canvas, scale, T, lines: L.lines, shots });
}
