/** "Sent it to my boss": eleven minutes about her boss, to her boss. Rant to a Plant, episode 5. Words in sent_it_to_my_boss.lines.json. */
import { stage, clamp, mix, ease, go, tell } from './stage.js';
import { flats, office, still } from './thin_walls.js';
import { house, chat, phone, clock } from './next_door.js';

export function build(canvas, scale, L) {
  const S = stage(canvas, scale), F = flats(S), N = office(S, 'new'), C = clock(L), { at, end, lips, say, idle, rant } = C, H = house(F, C), T = L.T;
  const P = chat(S, 'MY BOSS', [{ me: 1, note: '11:02' }, { note: '14:06' }], [[1, 'sent just now'], [1, '!listening...', 0.2], [1, '!listening...', 0.62], [2, 'just now', 1]]);
  const mine = phone(F.her.hold.r), hers = phone(N.boss.hold.r, '#cfe6ff', '#b3203a');
  const face = (t, tilt = 0) => still(mine, 0.25, tilt, 0), home = (t, o) => { H.home(t, o); mine.visible = true; };
  /** The office with only her boss in it. */
  const boss = () => { N.her.root.visible = false; N.boss.root.position.set(0.10, 0, 0.42); };
  /** Phone at the chin, like somebody recording a voice note. */
  const TALK = { hr: [0.20, 1.02, 0.48], fr: 0.5 };

  const shots = [
    // 0 the best eleven minutes of her life, and where they went
    [0, (q, t) => { home(t); F.her.root.position.set(-0.95, 0, 0.3); F.her.pose({ ...idle(t), ...TALK, turn: 0.10, yaw: 0.10 + Math.sin(t * 4) * 0.12, pitch: Math.sin(t * 9) * 0.04, open: rant(t), smile: 0.1, frown: 0.7, brow: 0.3, shut: 0.12, lookX: Math.sin(t * 2.2) * 0.5, hl: [-0.42, 1.16 + 0.20 * Math.sin(t * 7), 0.30], fl: -0.8 }); face(t); S.shoot(F.s, [-0.80, 1.64, mix(4.4, 3.7, ease(q, 0, 2.6))], [-0.86, 1.36, 0.2], 31); }],
    [() => at(0, 10) - 0.05, (q) => { P.show(0); S.shoot(P.s, [0, 1.34, mix(5.4, 4.7, ease(q, 0, 2.2))], [0, 1.06, 0], 33); }],
    // 1 for her sister
    [() => at(1) - 0.05, (q, t) => { home(t); F.her.root.position.set(-0.95, 0, 0.3); const k = go(t - at(1, 5)); F.her.pose({ calm: 0, turn: 0.08, yaw: 0.02, open: 0.10, smile: mix(-0.15, -0.5, k), brow: 1, frown: -0.7, shut: q > 0.9 && q < 1.05 ? 1 : 0.0, lookX: mix(0.15, 0, k), lookY: mix(-0.55, 0, k), hr: [0.20, 0.90, 0.48], fr: 0.5, hl: [-0.14, 0.90, 0.47], fl: 0.5 }); face(t); S.shoot(F.s, [-0.90, 1.62, mix(3.5, 2.8, ease(q, 0, 3.4))], [-0.94, 1.40, 0.2], 31); }],
    // 2 listening
    [() => at(2) - 0.05, (q, t) => { P.show(t < end(2) ? 1 : 2); S.shoot(P.s, [0, 1.36, mix(4.5, 3.9, ease(q, 0, 2.2))], [0, 1.16, 0], 33); }],
    // 3-4 how bad
    [() => at(3) - 0.10, (q, t) => { home(t); const k = go(q - 0.15); F.her.pose({ calm: 0.2, turn: 0.35, yaw: mix(0.0, 0.34, k), lookX: 0.85, ...say(3, t, 2), smile: -0.45, brow: 1, frown: -0.6, shut: 0.04, hr: [0.24, 0.92, 0.46], fr: 0.5, hl: [-0.24, 1.0, 0.42], fl: 0.4 }); face(t); S.shoot(F.s, [-0.70, 1.66, mix(3.6, 3.2, ease(q, 0, 1.6))], [-0.88, 1.38, 0], 31); }],
    [() => at(3, 4) - 0.05, (q, t) => H.wall(S, q, t)],
    [() => at(4) - 0.12, (q, t) => { home(t, { dol: true }); F.her.root.visible = false; H.listen(4, t, { smile: 0.05, side: 0, brow: 0.75, shut: 0.30 }); S.shoot(F.s, [0.72, 1.62, mix(4.1, 3.7, ease(q, 0, 1.6))], [0.80, 1.40, 0.1], 31); }],
    // 5 the laugh, twice
    [() => at(5) - 0.05, (q, t) => { home(t); const a = clamp((t - at(5, 1)) / 0.2) * (1 - ease(t, at(5, 4), at(5, 4) + 0.2)), b = ease(t, at(5, 7), at(5, 7) + 0.15) * (1 - ease(t, end(5) + 0.1, end(5) + 0.5)), k = Math.max(a * 0.4, b), j = Math.abs(Math.sin(t * 13)); F.her.pose({ calm: 0.3, turn: 0.28, yaw: mix(0.26, 0.0, k), pitch: -0.16 * k, open: k > 0.5 ? 0.45 + 0.4 * j : say(5, t).open, wide: 1.1, smile: mix(-0.45, 0.95, k), brow: mix(0.9, 0.5, k), frown: mix(-0.6, 0, k), shut: mix(0.08, 0.72, k), lookX: mix(0.8, 0, k), bob: k * 0.02 * j, hr: [0.26, 0.90, 0.44], fr: 0.5, hl: [-0.24, mix(0.92, 1.02, k), 0.42], fl: 0.3 }); face(t); S.shoot(F.s, [-0.72, 1.64, mix(3.7, 3.1, ease(q, 0, 3))], [-0.88, 1.38, 0], 31); }],
    // 6 eleven minutes, three of them waiting
    [() => at(6) - 0.35, (q, t) => { home(t, { dol: true }); H.listen(null, t, { smile: -0.1, side: 0, brow: 0.7, shut: 0.25, calm: 0.2 }); F.her.pose({ calm: 0.2, turn: 0.18, yaw: 0.05, pitch: -0.08, smile: -0.4, brow: 0.9, frown: -0.6, shut: 0.30, lookX: 0.1, lookY: -0.7, hr: [0.18, 0.92, 0.46], fr: 0.5, hl: [-0.16, 0.92, 0.46], fl: 0.5 }); face(t); S.shoot(F.s, [-0.06, 1.62, mix(10.4, 9.2, ease(q, 0, 4))], [-0.10, 1.24, 0], 29); }],
    // 7 fourteen minutes
    [() => at(7) - 0.45, (q, t) => { P.show(t < at(7) - 0.2 ? 2 : 3); P.b.position.x = q < 0.5 ? 0.012 * Math.sin(q * 120) : 0; S.shoot(P.s, [0, 1.36, mix(4.9, 4.3, ease(q, 0, 3))], [0, 1.12, 0], 33); }],
    // 8-9 what her boss has been carrying
    [() => at(8) - 0.10, (q, t) => { boss(); N.boss.pose({ ...idle(t), hr: [0.20, 1.02, 0.48], fr: 0.5, turn: -0.06, yaw: Math.sin(t * 4) * 0.14, open: rant(t), smile: -0.2, frown: 0.95, brow: 0.2, shut: 0.12, lookX: Math.sin(t * 2.4) * 0.5, hl: [-0.42, 1.16 + 0.22 * Math.sin(t * 8), 0.30], fl: -0.8 }); still(hers, 0.25, 0, 0); S.shoot(N.s, [0.05, 1.62, mix(4.7, 4.1, ease(q, 0, 2.2))], [0.08, 1.34, 0.3], 31); }],
    [() => at(9) - 0.05, (q, t) => { boss(); const k = ease(t, at(9, 2), at(9, 2) + 0.2), j = Math.abs(Math.sin(t * 13)); N.boss.pose({ calm: 0.3, turn: -0.05, yaw: 0, pitch: -0.18 * k, open: k * (0.45 + 0.45 * j), wide: 1.15, smile: 0.95, brow: 0.5, shut: mix(0.2, 0.74, k), bob: k * 0.025 * j, hr: [0.24, 0.94, 0.46], fr: 0.5, hl: [-0.22, 0.98, 0.42], fl: 0.3 }); still(hers, 0.25, 0, 0); S.shoot(N.s, [0.08, 1.62, mix(3.4, 2.9, ease(q, 0, 2))], [0.10, 1.33, 0.3], 31); }],
    // 10 goodnight
    [() => at(10) - 0.45, (q, t) => { const d = t > at(10, 12) + 0.22 ? 1 : 0; home(t, { dark: d }); const r = ease(t, at(10, 10) - 0.2, at(10, 12) + 0.15); F.her.pose({ ...idle(t), calm: 0.5, turn: 0.25, yaw: mix(0.12, 0.0, r), smile: 0.65, side: 0.3, brow: 0.4, frown: -0.3, shut: mix(0.30, 0.46, r), lookX: mix(0.4, 0.1, r), lookY: 0.4 * r, hr: [0.26, 0.88, 0.44], fr: 0.5, hl: [mix(-0.30, -0.24, r), mix(0.78, 1.72, r), mix(0.26, 0.20, r)], fl: 0.4 }); face(t); S.shoot(F.s, [-0.62, 1.64, mix(4.6, 4.2, ease(q, 0, 4.5))], [-0.78, 1.38, 0], 31); }],
    [() => at(10, 15) - 0.05, (q, t) => H.wall(S, q, t, { dark: 1 })],
    // 11 again
    [() => at(11) - 0.12, (q, t) => { home(t, { dol: true, dark: 1 }); const e = t - end(11), k = go(e - 0.15); H.listen(11, t, { smile: 0.75 }); F.her.pose({ calm: 0.2, turn: 0.35, yaw: mix(0.0, 0.26, k), smile: mix(0.3, 1, k), open: 0.35 * clamp(k) * (1 - ease(e, 1.0, 1.4)), brow: mix(0.4, 0.9, k), shut: 0.3, lookX: 0.8, hr: [0.24, mix(0.88, 1.12, k), 0.46], fr: 0.5, hl: [-0.3, 0.8, 0.26] }); face(t); H.both(S, ease(q, 0.8, 2.0)); }],
  ].map(([a, d]) => [typeof a === 'function' ? a() : a, d]);
  return tell({ S, canvas, scale, T, lines: L.lines, shots });
}
