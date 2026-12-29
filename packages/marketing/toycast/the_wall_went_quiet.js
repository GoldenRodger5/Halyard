/** "The wall went quiet": Dolores stops answering, so somebody has to go and save her life. Rant to a Plant, episode 4. Words in the_wall_went_quiet.lines.json. */
import { THREE, stage, vinyl, ball, box, rod, pill, lathe, card, group, clamp, mix, ease, go, shake, tell } from './stage.js';
import { person } from './people.js';
import { DOL, flats, hall, still } from './thin_walls.js';
import { page, notebook, BOOK, clock } from './next_door.js';

/** White hair round the sides, nothing on top, and a moustache with opinions. */
const retired = (h) => {
  const m = vinyl('#efeae2', 0.75); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = s * (0.98 + i * 0.30), y = 0.10 - Math.abs(i - 2) * 0.012; ball(0.095, m, Math.sin(a) * 0.49, y + (i % 2) * 0.05, Math.cos(a) * 0.43, h, 1, 1.15, 0.9); }
  for (const s of [-1, 1]) { const q = pill(0.042, 0.115, m, s * 0.082, -0.150, 0.452, h); q.rotation.set(0.1, 0, s * 1.16); } return [];
};
/** Her robe, on somebody it was not made for: fur at the collar, a belt, sleeves that end too soon. */
const robe = (b) => { const fur = vinyl('#fbeef2', 0.95); for (let i = 0; i < 17; i++) { const k = i / 16 * 2 - 1, u = Math.abs(k); ball(0.052, fur, k * 0.17, 1.10 - (1 - u) * 0.36, 0.115 + (1 - u) * 0.135, b); } const t = lathe([[0.292, 0], [0.298, 0.03], [0.292, 0.06]], vinyl('#a83f70', 0.8), 0, 0.655, 0, b); t.scale.z = 0.84; for (const s of [-1, 1]) { const e = pill(0.022, 0.16, vinyl('#a83f70', 0.8), s * 0.05, 0.575, 0.252, b); e.rotation.z = s * 0.22; } };
const WALTER = { skin: '#e2ae8c', blush: '#d9705c', hair: retired, brow: '#e6e0d6', browThick: 0.026, top: DOL.top, trousers: '#e2ae8c', shoes: '#5a4a8a', iris: '#4e7a8f', lid: '#d09a78', age: '#b57a5a', wear: robe };

export function build(canvas, scale, L) {
  const S = stage(canvas, scale), F = flats(S), D = hall(S), P = page(S, [['Tuesday', '#a83232', 0.125], ['Walter.', '#2f2a55', 0.125], ['Again.', '#2f2a55', 0.125]], '#3f8f68', ['#5f7f7a', '#587772', '#7d9b92']), { at, end, lips, say, idle, rant } = clock(L), T = L.T;
  const walter = person(WALTER), guest = person(WALTER); D.s.add(walter.root); F.s.add(guest.root);
  const tumbler = F.her.take('r', group(), 'wall', { r: 0.066, up: 0.09 }); lathe([[0.062, 0], [0.066, 0.09], [0.078, 0.19]], new THREE.MeshPhysicalMaterial({ color: '#d8f2f4', roughness: 0.08, transparent: true, opacity: 0.42, side: THREE.DoubleSide }), 0, 0, 0, tumbler).castShadow = false;
  const muffin = (parent, side) => { const g = parent.take(side, group(), 'under'); lathe([[0.002, 0], [0.07, 0.002], [0.095, 0.11]], vinyl('#e7dcc6', 0.8), 0, 0, 0, g); ball(0.115, vinyl('#b9773a', 0.75), 0, 0.115, 0, g, 1, 0.72, 1); for (let i = 0; i < 9; i++) { const a = i * 2.4, e = 0.35 + (i / 9) * 0.9; ball(0.015, vinyl('#3d3a7a', 0.4), Math.cos(a) * Math.sin(e) * 0.113, 0.115 + Math.cos(e) * 0.083, Math.sin(a) * Math.sin(e) * 0.113, g); } return g; }, his = muffin(walter, 'l'), late = muffin(guest, 'r');
  const note = F.her.take('l', notebook('Next door', '#3f8f68', '#1f3a2c'), 'edge', BOOK);
  const pen = F.her.take('r', group(), 'side', { r: 0.014, up: 0 }); pill(0.013, 0.20, vinyl('#e9a13b', 0.4), 0, 0.03, 0, pen); rod(0.013, 0.002, 0.04, '#2a1c18', 0, -0.10, 0, pen);
  const home = (t) => { F.her.root.visible = true; F.dol.root.visible = guest.root.visible = tumbler.visible = note.visible = pen.visible = F.spoon.visible = false; F.glass.visible = true; F.pot.userData.sway(t); F.pic.rotation.z = 0; F.her.root.position.set(-1.02, 0, 0.12); F.her.root.position.y = 0; F.dol.root.position.set(0.80, 0, 0.18); };
  const toWall = (q, near) => [[mix(-2.5, -2.5 + near, ease(q, 0, 2.6)), 1.62, -0.05], [0, 1.60, -0.36], 36];
  const door = () => { D.dol.root.visible = false; D.hinge.rotation.y = -1.75; D.her.root.visible = walter.root.visible = true; D.muffin.visible = true; his.visible = false; walter.root.position.set(0.05, 0, -0.55); walter.root.position.y = 0; D.her.root.position.set(-0.62, 0, 1.15); };
  box(5, 0.34, 0.12, vinyl('#f1e6d4', 0.6), 0, 2.93, -0.47, D.s, 0.02); box(5, 0.9, 0.05, vinyl('#4a3550', 0.95), 0, 3.5, -0.5, D.s, 0.01); // a moulding, for the wide pictures
  const lamp = new THREE.PointLight('#ffdcae', 1.8, 3.2, 1.4); lamp.position.set(-0.5, 1.75, 0.85); D.s.add(lamp);

  const shots = [
    // 0 a day like any other
    [0, (q, t) => { home(t); F.spoon.visible = true; F.her.pose({ ...idle(t), fr: 0.95, fl: 0.2, turn: 0.42, yaw: 0.16 + Math.sin(t * 5) * 0.05, open: rant(t), smile: 0.1, brow: 0.5, frown: 0.3, shut: 0.15, lookX: 0.5, hr: [0.40, 1.18 + 0.15 * Math.abs(Math.sin(t * 7)), 0.36], hl: [-0.36, 0.84, 0.24] }); S.shoot(F.s, [mix(-0.42, -0.50, q / 2), 1.66, mix(4.5, 4.1, ease(q, 0, 2.4))], [-0.70, 1.34, 0], 31); }],
    [() => at(0, 8) - 0.05, (q, t) => { home(t); F.her.root.visible = false; S.shoot(F.s, ...toWall(q, 0.5)); }],
    // 1 weird
    [() => at(1) - 0.10, (q, t) => { home(t); F.spoon.visible = true; const k = go(q - 0.15); F.her.pose({ calm: 0.5, fr: 0.95, turn: 0.28, yaw: mix(0.12, 0.36, k), lookX: 0.85, smile: -0.1, side: 0.4, cock: k, brow: 0.3, shut: 0.24, hr: [0.40, 0.96, 0.34], hl: [-0.30, 0.78, 0.24] }); S.shoot(F.s, [-0.70, 1.66, mix(3.7, 3.2, ease(q, 0, 3))], [-0.88, 1.36, 0], 31); }],
    // 2 the bait
    [() => at(2) - 0.05, (q, t) => { home(t); const k = go(t - at(2, 5) + 0.15); F.her.root.position.x = -0.92; F.her.pose({ ...idle(t), turn: 0.42, yaw: mix(0.0, 0.18, k), ...say(2, t, 5), lean: 0.10 * k, smile: 0.35, brow: mix(0.3, 0.9, k), shut: 0.22, lookX: mix(0.1, 0.8, k), hl: [mix(-0.30, -0.16, k), mix(0.80, 1.20, k), 0.45], hr: [mix(0.32, 0.46, k), mix(0.80, 1.20, k), 0.24], fl: -0.1, fr: -0.1, sl: 0.9, sr: -0.9 }); S.shoot(F.s, [-0.46, 1.62, mix(4.4, 3.9, ease(q, 0, 3.6))], [-0.62, 1.36, 0], 31); }],
    // 3 nothing
    [() => end(2) + 0.30, (q, t) => { home(t); F.her.root.visible = false; S.shoot(F.s, ...toWall(q * 0.7, 0.9)); }],
    // 4 eighty-four
    [() => at(4) - 0.45, (q, t) => { home(t); const k = ease(q, 0.3, 1.3); F.her.pose({ calm: 0.2, turn: 0.18, yaw: 0.22, lookX: mix(0.8, 0.45, k), smile: mix(0.05, -0.3, k), brow: mix(0.4, 0.95, k), frown: -0.7 * k, shut: mix(0.2, 0.08, k), hl: [-0.24, 0.86, 0.38], hr: [0.24, 0.86, 0.38] }); S.shoot(F.s, [-0.78, 1.64, mix(3.2, 2.6, ease(q, 0, 2.6))], [-0.92, 1.42, 0], 31); }],
    // 5-6 her turn with the glass
    [() => end(4) + 0.35, (q, t) => { home(t); tumbler.visible = true; F.her.root.position.set(-0.68, 0, 0.55); const m = go(t - at(6, 4)), h = go(t - at(6, 7)); F.her.pose({ calm: 0.3, turn: 0.12, yaw: 0.10, roll: 0.20, hr: [0.56, 1.42, 0.10], fr: 0.75, hl: [-0.30, 0.68, 0.16], smile: mix(-0.1, 0.05, h), side: 0.5 * h, brow: mix(0.4, 1, m), cock: h, shut: mix(0.34, 0.03, m), lookX: mix(0.35, 0.05, m), open: 0.16 * clamp(m) }); still(tumbler, 0, 0, -Math.PI / 2); S.shoot(F.s, [-0.62, 1.62, mix(4.7, 3.3, ease(q, 0.6, 6))], [mix(-0.58, -0.64, ease(q, 0.6, 6)), 1.40, 0.4], 31); }],
    // 7 the rescue
    [() => at(7) - 0.05, (q, t) => { door(); walter.root.visible = false; D.hinge.rotation.y = 0; const w = t * 15, k = ease(q, 0, 1.7), run = 1 - ease(q, 1.6, 1.9); D.her.root.position.set(mix(-1.5, -0.12, k), Math.abs(Math.sin(w)) * 0.09 * run, 0.55); D.her.pose({ calm: 0.4, turn: mix(0.95, 0.12, ease(q, 1.3, 1.9)), yaw: mix(-0.35, 0, ease(q, 1.3, 1.9)), bow: 0.12 * run, open: 0.4 * run + 0.1, wide: 0.9, smile: -0.35, brow: 1, frown: -0.6, shut: 0.02, lookX: 0.1, hr: [0.26, 1.04 + 0.04 * Math.sin(w) * run, 0.45], fr: 0.55, hl: [-0.30, 1.0 + 0.2 * Math.sin(w) * run, 0.24], fl: 0.5 }); still(D.muffin); S.shoot(D.s, [0.02, 1.62, mix(5.8, 5.0, ease(q, 0, 3))], [0, 1.32, 0], 31); }],
    // 8 the robe
    [() => at(8) - 0.75, (q, t) => { door(); D.her.root.visible = false; D.hinge.rotation.y = -1.75 * ease(q, 0.30, 0.85); const e = ease(q, 0.7, 1.15); walter.root.position.set(mix(-1.05, 0.05, e), Math.abs(Math.sin(e * 9)) * 0.02, mix(-1.2, -0.55, e)); walter.pose({ calm: 0.3, turn: -0.03, smile: 0.05, shut: 0.46, brow: 0.2, lookX: -0.05, hl: [-0.33, 0.66, 0.16], hr: [0.33, 0.66, 0.16] }); S.shoot(D.s, [0.02, 1.56, mix(6.3, 5.3, ease(q, 1.2, 3.6))], [0.02, 1.22, -0.4], 31); }],
    // 9 Walter
    [() => at(9) - 0.30, (q, t) => { door(); D.her.root.visible = false; walter.pose({ calm: 0.5, turn: -0.05, yaw: -0.04, smile: 0.35, side: 0.3, shut: 0.40, brow: 0.3, lookX: -0.2, hl: [-0.33, 0.66, 0.16], hr: [0.33, 0.66, 0.16] }); S.shoot(D.s, [0.02, 1.62, mix(3.9, 3.2, ease(q, 0, 3.6))], [0.05, 1.38, -0.5], 32); }],
    [() => at(9, 6) - 0.10, (q, t) => { door(); const k = ease(t, at(9, 7) - 0.15, at(9, 7) + 0.30), b = ease(t, at(9, 7) + 0.35, end(9) + 0.25), got = t > at(9, 7) + 0.32; D.her.root.position.set(-0.62, 0, 0.55); walter.root.position.set(0.42, 0, -0.25); D.muffin.visible = !got; his.visible = got; walter.pose({ calm: 0.4, turn: -0.45, yaw: -0.10, smile: 0.4 + 0.3 * b, shut: 0.40, brow: 0.4, lookX: -0.6, lookY: -0.3 * (1 - b), hl: [mix(mix(-0.33, -0.18, k), -0.14, b), mix(mix(0.66, 1.04, k), 0.92, b), mix(mix(0.16, 0.48, k), 0.40, b)], fl: got ? 0.6 : -0.2, hr: [0.33, 0.66, 0.16] }); D.her.pose({ calm: 0, turn: 0.75, yaw: -0.10, open: 0.22, smile: -0.1, brow: 1, shut: 0.02, lookX: 0.7, hr: [0.16, 1.0, 0.47], fr: got ? -0.1 : 0.5, hl: [-0.32, 0.74, 0.18] }); still(D.muffin); still(his); S.shoot(D.s, [-0.05, 1.64, mix(6.8, 6.4, ease(q, 0, 2))], [-0.06, 1.34, 0.1], 31); }],
    // 10 she hears it, 11 he agrees
    [() => at(10) - 0.10, (q, t) => { door(); walter.root.visible = false; D.muffin.visible = false; D.her.root.position.set(-0.1, 0, 0.6); D.her.pose({ calm: 0, turn: 0.10, yaw: 0.02, open: 0.10, smile: -0.05, brow: 1, shut: q > 0.55 && q < 0.70 ? 1 : 0.02, lookX: 0.15, hr: [0.20, 1.0, 0.46], fr: -0.1, hl: [-0.32, 0.74, 0.18] }); D.hinge.rotation.y = 0; S.shoot(D.s, [-0.04, 1.62, mix(3.6, 3.2, ease(q, 0, 2))], [-0.08, 1.40, 0.5], 31); }],
    [() => at(11) - 0.08, (q, t) => { door(); D.her.root.visible = D.muffin.visible = false; his.visible = true; const k = go(q - 0.10), n = go(t - end(11) - 0.05); walter.pose({ calm: 0.3, turn: -0.03, yaw: mix(mix(-0.05, 0.40, k), -0.02, n), lookX: mix(mix(-0.1, 0.8, k), -0.05, n), smile: mix(0.2, 0.75, n), side: 0.3, brow: mix(0.9, 0.4, n), shut: mix(0.12, 0.45, n), pitch: -0.10 * shake(t - end(11) - 0.25, 1.6, 2), hl: [-0.14, 0.92, 0.42], fl: 0.6, hr: [0.33, 0.66, 0.16] }); still(his); S.shoot(D.s, [0.02, 1.62, mix(3.7, 3.3, ease(q, 0, 2.6))], [0.05, 1.36, -0.5], 32); }],
    // 12 her own notebook
    [() => at(12) - 0.45, (q, t) => { home(t); const k = go(t - at(12, 9) + 0.1); note.visible = true; F.her.root.position.set(-1.0, 0, 0.2); F.her.pose({ ...idle(t), calm: 0.4, turn: 0.10, yaw: 0.04, smile: mix(-0.1, 0.15, k), side: 0.4 * k, brow: 0.2, cock: k, shut: mix(0.38, 0.42, k), lookX: 0, hl: [mix(-0.32, -0.20, k), mix(0.62, 1.06, k), mix(0.14, 0.45, k)], fl: 0.6, hr: [0.32, 0.70, 0.18] }); still(note, -0.15, -0.05, 0.05); S.shoot(F.s, [-0.78, 1.62, mix(4.6, 3.8, ease(q, 0, 4))], [-0.88, 1.32, 0.1], 31); }],
    [() => at(13) - 0.05, (q, t) => { P.show(t < at(13, 3) ? 0 : t < at(13, 4) ? 1 : t < at(13, 5) ? 2 : 3); S.shoot(P.s, [0, 1.04, mix(4.2, 3.6, ease(q, 0, 2.6))], [0, 0.86, 0], 33); }],
    // 14 the wall is back
    [() => at(14) - 0.35, (q, t) => { home(t); F.her.root.visible = false; S.shoot(F.s, ...toWall(q, 0.8)); }],
    [() => at(15) - 0.12, (q, t) => { home(t); F.dol.root.visible = guest.root.visible = note.visible = pen.visible = true; F.dol.root.position.set(0.72, 0, 0.32); guest.root.position.set(1.50, 0, -0.02); const e = t - end(15), k = go(e - 0.1), z = ease(e, -0.3, 1.0);
      F.dol.pose({ turn: -0.10, yaw: -0.10, roll: -0.18, hl: [-0.52, 1.42, 0.06], sl: 0, hr: [0.30, 0.66, 0.16], fl: 0.75, ...say(15, t), smile: 0.55, side: 0.4, shut: 0.45, brow: 0.6, lookX: -0.4 }); still(F.glass, 0, 0, Math.PI / 2);
      guest.pose({ ...idle(t, 2), calm: 0.6, turn: -0.18, yaw: -0.05, smile: 0.4, shut: 0.42, brow: 0.4, lookX: -0.5, hr: [0.14, 1.02 + 0.02 * Math.sin(t * 9), 0.46], fr: 0.6, hl: [-0.30, 0.70, 0.2] }); still(late);
      F.her.root.position.set(-0.96, 0, 0.12); F.her.pose({ calm: 0, turn: 0.30, yaw: mix(-0.05, 0.28, k), lookX: mix(-0.1, 0.8, k), lookY: mix(-0.6, 0, k), brow: mix(0.1, 1, k), smile: mix(0.2, 0.05, k), shut: mix(0.4, 0.03, k), hl: [-0.14, 0.96, 0.45], fl: 0.6, hr: [0.16, 1.02, 0.46], fr: 0.8 }); still(note, -0.9, 0, 0); still(pen, 0.4, 0, -0.5); S.shoot(F.s, [mix(0.84, 0.28, z), 1.62, mix(6.7, 12.2, z)], [mix(0.92, 0.26, z), mix(1.38, 1.18, z), 0], 29); }],
  ].map(([a, d]) => [typeof a === 'function' ? a() : a, d]);
  return tell({ S, canvas, scale, T, lines: L.lines, shots });
}
