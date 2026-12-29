/** "Sent it to my boss": eleven minutes about her boss, to her boss, and a review at nine. Rant to a Plant, episode 5. Words in sent_it_to_my_boss.lines.json. */
import { THREE, stage, vinyl, ball, box, rod, lathe, card, group, clamp, mix, ease, go, tell } from './stage.js';
import { person, shortHair } from './people.js';
import { HER, NICE, plant, boards, flats } from './thin_walls.js';
import { spots, sign, house, chat, phone, clock } from './next_door.js';

const PHONE = { h: 0.32, t: 0.022 };
/** Her boss's boss, who was only going to ask about the printer. */
export const RICHARD = { skin: '#e0ab92', blush: '#cf6552', hair: shortHair('#d6d1c8', 0.05), brow: '#a39c92', browThick: 0.032, top: '#33406b', trousers: '#2a3352', shoes: '#2a2028', iris: '#4a5f6a', lid: '#cf9680', glasses: '#2a2430', age: '#a8705a', wear: (b) => { const c = box(0.17, 0.42, 0.03, '#f2efe8', 0, 0.86, 0.215, b, 0.01); c.rotation.x = -0.14; const t = box(0.065, 0.36, 0.03, '#e0a13a', 0, 0.84, 0.235, b, 0.01); t.rotation.x = -0.14; } };

/** The boss's office on the morning of a review: a desk between two people and one door behind them. */
export function review(S) {
  const s = S.world({ back: '#e9c9a0', key: '#fff0d0', keyAt: [-2, 4, 4], keyPower: 3.3, fill: 0.48, rim: '#ffb36b', rimPower: 1.6, room: 9 }), wall = spots('#f0cf9c', '#eac78f', '#f6ddb4'), trim = vinyl('#fff4e0', 0.5);
  for (const k of [-1, 1]) { card(3.4, 2.9, wall, k * 2.34, 1.45, -0.75, s); box(3.4, 0.16, 0.05, trim, k * 2.34, 0.08, -0.73, s, 0.01); box(0.10, 2.34, 0.14, trim, k * 0.66, 1.16, -0.75, s); } card(1.3, 0.60, wall, 0, 2.62, -0.75, s); box(1.42, 0.10, 0.14, trim, 0, 2.34, -0.75, s);
  card(8, 9, boards('#b9784a', '#ad6e42'), 0, 0, 2.6, s).rotation.x = -Math.PI / 2; box(8, 0.3, 5, vinyl('#c9a676', 0.95), 0, 3.06, 1.2, s, 0.01).castShadow = false; card(3, 3, spots('#8fb0a8', '#86a79f', '#a8c6bd'), 0, 1.5, -2.6, s); const l = new THREE.PointLight('#ffe9c4', 2.2, 4, 1.4); l.position.set(0.3, 2.0, -0.2); s.add(l);
  const door = group(0.60, 0, -0.78, s), d = box(1.20, 2.28, 0.06, vinyl('#4f8a86', 0.5), -0.60, 1.15, 0, door); for (const y of [0.55, -0.5]) box(0.84, 0.76, 0.02, vinyl('#5b9a95', 0.5), 0, y, 0.035, d); ball(0.05, vinyl('#e0b34a', 0.25), -0.48, -0.05, 0.08, d);
  card(0.74, 0.60, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#3f8f68'; x.fillRect(0, 0, w, h * 0.26); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `${h * 0.18}px Cap`; x.fillText('REVIEW', w / 2, h * 0.20); x.fillStyle = '#2b2430'; x.font = `${h * 0.42}px Cap`; x.fillText('9:00', w / 2, h * 0.76); }, -1.26, 2.02, -0.73, s); const pl = plant(); pl.scale.setScalar(0.8); pl.position.set(1.62, 0.62, -0.42); s.add(pl); box(0.5, 0.60, 0.4, vinyl('#c08a58', 0.6), 1.62, 0.31, -0.42, s);
  const desk = group(0, 0, 0.42, s); box(0.84, 0.06, 0.66, vinyl('#c98a54', 0.5), 0, 0.64, 0, desk); box(0.70, 0.60, 0.5, vinyl('#b0743f', 0.6), 0, 0.31, 0, desk);
  const flat = phone(desk, '#ffe27a', '#b3203a'); flat.position.set(0.16, 0.695, 0.16); flat.rotation.set(Math.PI / 2, 0, 0.25); const mug = group(-0.30, 0.67, 0.02, desk); lathe([[0.002, 0], [0.065, 0.002], [0.068, 0.14], [0.060, 0.143]], vinyl('#e2574c', 0.4), 0, 0, 0, mug);
  const her = person({ ...HER, top: '#e2705a' }), boss = person(NICE), rich = person(RICHARD); s.add(her.root, boss.root, rich.root); her.root.position.set(-0.74, 0, 0.32); boss.root.position.set(0.74, 0, 0.32); rich.root.position.set(0, 0, -0.72); rich.root.scale.setScalar(1.13);
  const wet = vinyl('#9fdcf2', 0.12), tears = [her, boss].flatMap((p) => [-1, 1].map((k) => ball(0.026, wet, k * 0.235, -0.04, 0.445, p.head, 0.9, 1.5, 0.6)));
  const held = boss.take('l', phone(group(), '#cfe6ff', '#b3203a'), 'phone', PHONE); return { s, her, boss, rich, door, flat, held, tears, pl };
}

export function build(canvas, scale, L) {
  const S = stage(canvas, scale), F = flats(S, { soup: true }), N = review(S), C = clock(L), { at, end, say, idle, rant } = C, H = house(F, C), T = L.T;
  const P = chat(S, 'MY BOSS', [{ me: 1, note: '11:02' }], [[1, 'sent just now'], [1, '!listening...', 0.2], [1, '!listening...', 0.55], [1, '!playing out loud', 0.90]]);
  const mine = F.her.take('r', phone(group(), '#cfe6ff', '#ff8a5c'), 'phone', PHONE), home = (t, o) => { H.home(t, o); mine.visible = true; };
  const apart = (k) => { N.her.root.position.x = mix(-0.74, -0.98, k); N.boss.root.position.x = mix(0.74, 0.98, k); };
  /** The office as it stands: the phone in her hand or on the desk, the door shut, nobody crying. */
  const room = (t, { down = true, open = 0, cry = false } = {}) => { N.held.visible = !down; N.flat.visible = down; N.door.rotation.y = -1.75 * open; N.rich.root.visible = open > 0; N.tears.forEach((q, i) => { q.visible = cry; q.position.y = -0.04 - 0.10 * ((t * 0.9 + i * 0.37) % 1); }); N.pl.userData.sway(t); apart(0); };
  const wide = (q, a = 9.2, b = 8.6, y = 1.30) => S.shoot(N.s, [0, 1.66, mix(a, b, ease(q, 0, 4))], [0, y, 0], 31);
  /** Somebody laughing with everything they have. n puts the two of them out of step. */
  const laugh = (t, n = 0, k = 1) => { const j = Math.abs(Math.sin(t * 12.5 + n)); return { calm: 0.2, open: k * (0.45 + 0.45 * j), wide: 1.12, smile: 0.95, brow: 0.6, shut: mix(0.2, 0.78, k), bob: k * 0.028 * j, pitch: 0.12 * k + 0.05 * Math.sin(t * 6 + n) }; };
  /** Richard, by somebody who has watched him for three weeks. He stands exactly like this. */
  const RICH = { calm: 0.2, hl: [-0.42, 0.62, 0.10], hr: [0.42, 0.62, 0.10], sl: -0.6, sr: -0.6, fl: 0.8, fr: 0.8, pitch: 0.14, lift: 0.02, frown: 0.95, brow: -0.1, smile: -0.75, shut: 0.38, lean: 0 };

  const shots = [
    // 0 the best eleven minutes of her life, and where they went
    [0, (q, t) => { home(t); F.her.root.position.set(-0.95, 0, 0.3); F.her.pose({ ...idle(t), hr: [0.16, 0.90, 0.46], turn: 0.10, yaw: 0.10 + Math.sin(t * 4) * 0.12, pitch: Math.sin(t * 9) * 0.04, open: rant(t), smile: 0.1, frown: 0.7, brow: 0.3, shut: 0.12, lookX: Math.sin(t * 2.2) * 0.5, hl: [-0.42, 1.12 + 0.18 * Math.sin(t * 7), 0.30], fl: -0.8 }); S.shoot(F.s, [-0.80, 1.64, mix(4.9, 4.4, ease(q, 0, 2.6))], [-0.86, 1.34, 0.2], 31); }],
    [() => at(0, 10) - 0.05, (q) => { P.show(0); S.shoot(P.s, [0, 1.34, mix(5.4, 4.7, ease(q, 0, 2.2))], [0, 1.06, 0], 33); }],
    // 1 for her sister
    [() => at(1) - 0.05, (q, t) => { home(t); F.her.root.position.set(-0.95, 0, 0.3); const k = go(t - at(1, 5)); F.her.pose({ calm: 0, turn: 0.08, yaw: 0.02, open: 0.10 + 0.10 * k, smile: mix(-0.15, -0.55, k), brow: 1, frown: -0.7, shut: q > 0.9 && q < 1.05 ? 1 : 0.0, lookX: mix(0.15, 0, k), lookY: mix(-0.55, 0, k), hr: [0.20, 0.80, 0.46], hl: [mix(-0.16, -0.40, k), mix(0.80, 1.18, k), mix(0.44, 0.30, k)], fl: mix(0.5, -0.3, k) }); S.shoot(F.s, [-0.88, 1.62, mix(4.9, 4.3, ease(q, 0, 4))], [-0.92, 1.36, 0.2], 31); }],
    // 2 listening
    [() => at(2) - 0.05, (q, t) => { P.show(t < end(2) - 0.1 ? 1 : 2); S.shoot(P.s, [0, 1.36, mix(4.6, 4.0, ease(q, 0, 2.2))], [0, 1.10, 0], 33); }],
    // 3-4 how bad
    [() => at(3) - 0.10, (q, t) => { home(t); const k = go(q - 0.15); F.her.pose({ calm: 0.2, turn: 0.35, yaw: mix(0.0, 0.34, k), lookX: 0.85, ...say(3, t, 3), smile: -0.45, brow: 1, frown: -0.6, shut: 0.04, hr: [0.24, 0.82, 0.44], hl: [-0.26, 0.88, 0.40], fl: 0.4 }); S.shoot(F.s, [-0.70, 1.66, mix(4.7, 4.4, ease(q, 0, 1.6))], [-0.84, 1.36, 0], 31); }],
    [() => at(3, 4) - 0.05, (q, t) => H.wall(S, q, t)],
    [() => at(4) - 0.12, (q, t) => { home(t, { dol: true }); F.her.root.visible = false; H.listen(4, t, { smile: 0.05, side: 0, brow: 0.75, shut: 0.30 }); S.shoot(F.s, [0.72, 1.62, mix(4.7, 4.4, ease(q, 0, 1.6))], [0.80, 1.38, 0.1], 31); }],
    // 5 the laugh, twice
    [() => at(5) - 0.05, (q, t) => { home(t); const a = clamp((t - at(5, 1)) / 0.2) * (1 - ease(t, at(5, 4), at(5, 4) + 0.2)), b = ease(t, at(5, 7), at(5, 7) + 0.15) * (1 - ease(t, end(5) + 0.1, end(5) + 0.5)), k = Math.max(a * 0.4, b), j = Math.abs(Math.sin(t * 13)); F.her.pose({ calm: 0.3, turn: 0.28, yaw: mix(0.26, 0.0, k), pitch: 0.16 * k, open: k > 0.5 ? 0.45 + 0.4 * j : say(5, t).open, wide: 1.1, smile: mix(-0.45, 0.95, k), brow: mix(0.9, 0.5, k), frown: mix(-0.6, 0, k), shut: mix(0.08, 0.72, k), lookX: mix(0.8, 0, k), bob: k * 0.02 * j, hr: [0.28, 0.82, 0.42], hl: [-0.28, mix(0.82, 0.92, k), 0.40], fl: 0.3 }); S.shoot(F.s, [-0.72, 1.64, mix(4.8, 4.3, ease(q, 0, 3))], [-0.86, 1.36, 0], 31); }],
    // 6 nine in the morning
    [() => at(6) - 0.35, (q, t) => { const shut = L.fx['lid-shut']?.[0] ?? at(6, 8), put = at(6, 15) + 0.05, k = ease(t, at(6, 12), put), down = t >= put, k2 = ease(t, put, put + 0.35); room(t, { down, open: 1 - ease(t, shut - 0.5, shut + 0.02) }); N.rich.root.visible = false;
      N.her.pose({ calm: 0.1, turn: 0.42, yaw: 0.10, lookX: 0.6, lookY: down ? -0.6 : 0, smile: mix(0.35, -0.4, k), open: down ? 0.10 : 0, brow: 1, frown: -0.7, shut: down ? 0 : 0.10, hl: [-0.10, 0.74, 0.42], hr: [0.12, 0.74, 0.42], fl: 0.6, fr: 0.6 });
      N.boss.pose({ calm: 0.4, turn: -0.42, yaw: mix(0.20, -0.08, ease(t, at(6, 9), at(6, 11))), lookX: -0.3, lookY: mix(0, -0.4, k), smile: -0.1, brow: 0.2, shut: 0.38, hl: down ? [mix(-0.40, -0.24, k2), mix(0.80, 0.72, k2), mix(0.40, 0.34, k2)] : [mix(-0.26, -0.44, k), mix(0.84, 0.78, k), mix(0.40, 0.42, k)], hr: [0.34, 0.72, 0.18] }); wide(q, 9.4, 8.6); }],
    // 7 play
    [() => at(7) - 0.05, (q) => { P.show(3); S.shoot(P.s, [0, 1.36, mix(4.6, 4.2, ease(q, 0, 1.6))], [0, 1.10, 0], 33); }],
    [() => at(7, 4) - 0.08, (q, t) => { room(t); const k = clamp((t - at(7, 7)) * 2), s = ease(t, at(7, 7), end(7)); N.her.pose({ calm: 0.1, turn: 0.10, yaw: 0.04, lookX: 0.1 + 0.6 * k, lookY: -0.5 + 0.3 * k, smile: -0.6, brow: 1, frown: -0.8, shut: mix(0.02, 0.34, s), lift: -0.05 * s, open: 0.06, hl: [-0.12, 0.72 + 0.10 * s, 0.42], hr: [0.12, 0.72 + 0.10 * s, 0.42], fl: 0.8, fr: 0.8 }); N.boss.pose({ calm: 0, turn: -0.42, yaw: 0, shut: 0.4, smile: -0.2, lookX: -0.5 }); S.shoot(N.s, [-0.56, 1.64, mix(5.0, 4.6, ease(q, 0, 2.4))], [-0.70, 1.34, 0.2], 31); }],
    // 8 a really long time
    [() => at(8) - 0.10, (q, t) => { room(t); const s = t > at(8, 13) - 0.05; N.her.pose({ calm: 0, turn: 0.42, yaw: 0.1, lookX: 0.7, smile: -0.5, brow: 1, frown: -0.7, shut: 0.04, hl: [-0.12, 0.74, 0.42], hr: [0.12, 0.74, 0.42] }); N.boss.pose({ calm: 0, turn: -0.22, yaw: -0.08, lookX: -0.45, ...(s ? say(8, t, 13) : { open: 0 }), smile: -0.15, brow: 0.0, frown: 0.25, cock: s ? 1 : 0, shut: q > 2.0 && q < 2.13 ? 1 : 0.42, hl: [-0.24, 0.72, 0.34], hr: [0.30, 0.72, 0.24] }); S.shoot(N.s, [0.62, 1.64, mix(5.6, 4.4, ease(q, 0, 4.6))], [0.72, 1.36, 0.2], 31); }],
    // 9 it is worse
    [() => at(9) - 0.05, (q, t) => { room(t); const k = ease(t, at(9, 3), at(9, 3) + 0.2), w = go(t - at(9, 6)); N.boss.pose({ ...laugh(t, 0, k), turn: -0.30, yaw: -0.02, hl: [mix(-0.24, -0.36, k), mix(0.72, 1.0, k), 0.36], fl: -0.4, hr: [0.18, 0.72, 0.30], fr: 0.2 }); N.her.pose({ calm: 0.1, turn: 0.42, yaw: 0.10, lookX: 0.7, brow: 1, frown: -0.3, shut: 0.02, open: 0.12 + 0.14 * clamp(w), smile: mix(-0.3, 0.55, w), hl: [-0.14, 0.76, 0.42], hr: [0.14, 0.76, 0.42] }); wide(q, 8.9, 8.4); }],
    // 10 both of them
    [() => at(10) - 0.05, (q, t) => { room(t, { cry: true }); const s = go(t - at(10, 7) + 0.1); N.her.pose({ ...laugh(t, 1.4), turn: 0.36, yaw: 0.05, hl: [-0.20, 0.98, 0.42], fl: 0.1, hr: [0.26, 0.74, 0.36] }); N.boss.pose({ ...laugh(t, 0, 1 - 0.55 * s), ...(s > 0 ? say(10, t, 7) : {}), turn: -0.36, yaw: -0.05, lookX: -0.5, hl: [mix(-0.18, -0.36, s), mix(0.78, 0.98, s), 0.42], fl: s > 0 ? 0.5 : 0, hr: [0.22, 0.74, 0.34] }); wide(q, 8.6, 8.3); }],
    // 11 her Richard
    [() => at(11) - 0.05, (q, t) => { room(t, { cry: true }); const k = go(t - at(11, 4) + 0.05), g = 1 - Math.abs(Math.sin(t * 9)) * 0.5; N.her.pose({ ...RICH, hl: [mix(-0.30, -0.42, k), mix(0.74, 0.62, k), 0.12], hr: [mix(0.30, 0.42, k), mix(0.74, 0.62, k), 0.12], turn: 0.10, yaw: 0.05, frown: 0.95 * k, smile: mix(0.6, -0.75, k), pitch: 0.14 * k, shut: mix(0.3, 0.40, k), open: k > 0 ? 0.55 * (1 - g) * 2 : 0, wide: 0.85 }); N.boss.pose({ ...laugh(t, 0.6), turn: -0.42, yaw: 0, hl: [-0.24, 0.74, 0.36], hr: [0.20, 0.98, 0.42], fr: 0.1 }); S.shoot(N.s, [-0.12, 1.64, mix(8.5, 8.0, ease(q, 0, 3.4))], [-0.12, 1.30, 0.2], 31); }],
    // 12 the same man
    [() => at(12) - 0.10, (q, t) => { const o = ease(t, at(12, 0), at(12, 3) + 0.15), k = go(t - at(12, 3)); room(t, { open: Math.max(o, 0.001), cry: true }); apart(ease(t, at(12, 3), at(12, 3) + 0.35)); N.rich.pose({ ...RICH, ...(t > at(12, 10) - 0.05 ? say(12, t, 10) : { open: 0 }), cock: t > at(12, 10) ? 1 : 0 });
      N.her.pose({ ...RICH, turn: mix(0.10, 0.30, k), yaw: mix(0.05, 0.35, k), lookX: mix(0, 0.9, k), frown: mix(0.95, -0.7, k), brow: mix(-0.1, 1, k), smile: mix(-0.75, -0.35, k), shut: mix(0.4, 0, k), open: k > 0 ? 0.12 : 0.3 * Math.abs(Math.sin(t * 9)), calm: 0 }); N.boss.pose(k > 0.5 ? { calm: 0, turn: -0.30, yaw: -0.35, lookX: -0.9, brow: 1, frown: -0.7, smile: -0.3, shut: 0, open: 0.12, hl: [-0.24, 0.74, 0.36], hr: [0.24, 0.74, 0.36] } : { ...laugh(t, 0.6), turn: -0.36, hl: [-0.24, 0.74, 0.36], hr: [0.20, 0.98, 0.42] }); wide(q, 10.4, 10.0); }],
    // 13 who it was
    [() => end(12) + 0.28, (q, t) => { room(t, { open: 1, cry: true }); apart(1); const s = t > at(13, 4) - 0.05, e = t - end(13), k = go(q - 0.12), nod = e > 0.35 ? Math.sin(clamp((e - 0.35) / 0.9) * Math.PI * 2) : 0; N.rich.pose({ ...RICH, open: 0, frown: mix(0.95, 0.1, clamp(e * 2)), brow: mix(-0.1, 0.3, clamp(e * 2)), smile: mix(-0.75, -0.25, clamp(e * 2)), pitch: 0.06 - 0.16 * Math.max(0, nod) });
      const two = (d) => ({ calm: 0, turn: d * 0.10, yaw: d * mix(0.40, 0.03, s ? 1 : k * 0.2), lookX: s ? 0 : d * 0.9, brow: 0.8, frown: -0.2, shut: 0.14, smile: s ? 0.35 : -0.2, ...(s ? say(13, t, 4) : { open: 0 }), hl: [-0.24, 0.74, 0.36], hr: [0.24, 0.74, 0.36] }); N.her.pose(two(1)); N.boss.pose(two(-1)); wide(q, 10.0, 9.6); }],
    // 14 the plant hears about it
    [() => at(14) - 0.35, (q, t) => { home(t); mine.visible = false; F.her.pose({ ...idle(t), calm: 0.4, turn: 0.30, yaw: 0.10, open: rant(t) * 0.7, smile: 0.7, brow: 0.6, shut: 0.30, lookX: 0.5, hl: [-0.36, 0.94 + 0.10 * Math.sin(t * 5), 0.36], fl: -0.5, hr: [0.36, 0.86, 0.34], fr: -0.3 }); S.shoot(F.s, [-0.58, 1.64, mix(5.3, 4.9, ease(q, 0, 2.5))], [-0.72, 1.34, 0], 31); }],
    [() => at(14, 5) - 0.05, (q, t) => H.wall(S, q, t)],
    // 15 it is always Kevin
    [() => at(15) - 0.12, (q, t) => { home(t, { dol: true }); mine.visible = false; const e = t - end(15), k = go(e - 0.1); H.listen(15, t, { smile: 0.55, cock: 1 }); F.her.pose({ calm: 0.2, turn: 0.35, yaw: mix(0.0, 0.26, k), smile: mix(0.3, 0.95, k), open: 0.35 * clamp(k) * (1 - ease(e, 0.9, 1.3)), brow: mix(0.4, 0.9, k), shut: 0.3, lookX: 0.8, hr: [0.32, 0.84, 0.34], hl: [-0.3, 0.8, 0.26] }); H.both(S, ease(q, 0.8, 2.0)); }],
  ].map(([a, d]) => [typeof a === 'function' ? a() : a, d]);
  return tell({ S, canvas, scale, T, lines: L.lines, shots });
}
