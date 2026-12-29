/** Starter: a story one person tells, acted by people folded from flat planes. A new picture for each phrase, and an object that keeps coming back. */
import { stage, box, finish, group, rod, lathe, mix, ease, pop, tell, rough, lips } from './stage.js';
import { person, shortHair, bob } from './people.js';
export function build(canvas, scale, L) {
  const lines = L?.lines ?? rough([['narr', 'My landlord came to fix the sink.', 0.1, 1.6], ['narr', 'He brought a lamp.', 1.9, 1.0], ['narr', 'That was Tuesday.', 3.2, 0.9], ['narr', 'There are nine lamps now.', 4.3, 1.4]]), T = L?.T ?? 6.6, at = (i) => lines[i].at - 0.05;
  const S = stage(canvas, scale); finish('facet');
  const s = S.world({ back: '#d8b98a', key: '#ffdca6', keyPower: 3.6, keyAt: [-3, 3.6, 3], fill: 0.4, rim: '#69b7b0', rimPower: 1.6 }); box(10, 0.1, 12, '#8d4a3c', 0, -0.05, 2, s); box(10, 5, 0.1, '#3d7f7c', 0, 2.5, -1.5, s); box(10, 0.16, 0.08, '#e9d6b0', 0, 0.12, -1.42, s); box(1.3, 0.9, 0.05, '#e3a13c', -1.0, 2.1, -1.42, s); box(1.12, 0.72, 0.05, '#8d2f35', -1.0, 2.1, -1.40, s);
  const me = person({ hair: bob('#3a2030'), top: '#e3a13c', trousers: '#6b2b3a', skin: '#b56f43', lid: '#9c5c36', brow: '#3a2030', blush: '#b56f43', nose: '#a8633a', iris: '#1d1210', lashes: 1 }), man = person({ hair: shortHair('#8b8f98', 0.02), top: '#5f7a4e', trousers: '#4a4350', skin: '#e0a683', brow: '#6f737c', lid: '#c98d6c', blush: '#e0a683', nose: '#d3946f', iris: '#1d1210' }); s.add(me.root, man.root);
  const lamp = (x, z, parent, k = 1) => { const g = group(x, 0, z, parent); lathe([[0.002, 0], [0.13, 0.01], [0.09, 0.08], [0.05, 0.2], [0.03, 0.34]], '#8d2f35', 0, 0, 0, g); rod(0.12, 0.24, 0.24, '#f3dfae', 0, 0.44, 0, g).material.emissive?.set('#6b4a16'); g.scale.setScalar(k); return g; };
  const held = lamp(0, 0, s), rest = [...Array(9).keys()].map((i) => lamp(-1.25 + (i % 5) * 0.62 + (i > 4 ? 0.31 : 0), i > 4 ? 0.75 : -0.75, s, 1.15 + (i % 3) * 0.25)); finish('vinyl');
  const say = (t) => lips(lines, 'narr', t), only = (...on) => { me.root.visible = on.includes('me'); man.root.visible = on.includes('man'); held.visible = on.includes('lamp'); rest.forEach((r, i) => { r.visible = on.includes('all') && on.at(-1) > i; }); };
  const shots = [
    [0, (q, t) => { only('me', 'man'); me.root.position.set(-0.62, 0, 0.1); man.root.position.set(0.66 + 0.6 * (1 - ease(q, 0, 0.8)), 0, 0); me.pose({ open: say(t), yaw: 0.05, turn: 0.15, brow: 0.5, hr: [0.42, 1.1, 0.35] }); man.pose({ turn: -0.35, smile: 0.7, shut: 0.35, lookX: -0.4 }); S.shoot(s, [0, 1.6, mix(8.6, 8.1, q / 2)], [0, 1.12, 0], 30); }],
    [at(1), (q) => { only('man', 'lamp'); man.root.position.set(0, 0, 0); man.pose({ smile: 1, shut: 0.3, brow: 0.7, hl: [-0.2, 0.72, 0.5], hr: [0.2, 0.72, 0.5] }); held.position.set(0, 0.70 - 0.3 * (1 - pop(q, 2.4)), 0.56); held.scale.setScalar(1); S.shoot(s, [0, 1.5, 6.2 - q * 0.3], [0, 1.12, 0], 30); }],
    [at(2), (q, t) => { only('me'); me.root.position.set(0, 0, 0); me.pose({ open: say(t) * 0.6, smile: -0.5, brow: -0.2, shut: 0.5, wide: 0.8, roll: 0.06 }); S.shoot(s, [0, 1.62, 4.3 - q * 0.25], [0, 1.36, 0], 31); }],
    [at(3), (q, t) => { const n = Math.min(9, 1 + Math.floor(q / 0.13)); only('me', 'all', n); me.root.position.set(0, 0, 0); me.pose({ open: say(t), smile: -0.3, shut: 0.15, brow: 0.9, lookX: Math.sin(q * 4) * 0.8, yaw: Math.sin(q * 4) * 0.25 }); S.shoot(s, [0, 1.75, mix(5.8, 6.9, ease(q, 0, 1.8))], [0, 1.1, 0], 30); }],
  ];
  return tell({ canvas, scale, T, lines, shots });
}
