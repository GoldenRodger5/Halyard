// The cast in each finish. node shoot.mjs OUT --film look --at 0,1,2,3,4
import { stage, box, card, finish, rnd } from './stage.js';
import { person, messyBun, rollers, shortHair, onion, tomato } from './people.js';
import { blockPerson, helper } from './blocks.js';
export function build(canvas, scale) {
  const S = stage(canvas, scale), her = { hair: messyBun('#7a3b22'), freckles: '#b0643f', lashes: 1, lid: '#d88a5c' }, dol = { skin: '#a8683f', blush: '#b9493b', hair: rollers('#cfc9d6', '#ec7fa6'), glasses: '#2f8f8a', age: '#8a4f2e', lid: '#6aa6c9', lashes: 1, top: '#c95f8c', brow: '#a79fae', trousers: '#c95f8c' };
  const pair = (how) => { finish(how); const s = S.world({ back: how === 'facet' ? '#d8b98a' : '#6d4a5e', keyPower: 3 }); box(8, 0.1, 8, '#8a5a4a', 0, -0.05, 0, s); const a = person(her), b = person(how === 'facet' ? { skin: '#b9774c', hair: shortHair('#2e2028', 0.1), top: '#a63a3a', trousers: '#8a8a92', brow: '#2e2028', lid: '#a5663f' } : dol); a.root.position.x = -0.62; b.root.position.x = 0.62; s.add(a.root, b.root); finish('vinyl'); return { s, a, b }; };
  const v = pair('vinyl'), f = pair('facet');
  const k = S.world({ back: '#0f1636', key: '#fff2dc', keyPower: 2.8, rim: '#4a6bff', rimPower: 3, fill: 0.3 }); box(12, 0.1, 12, '#121b44', 0, -0.05, 0, k); const m = blockPerson({}), h = helper({ color: '#e0a13a' }); m.root.position.set(-0.55, 0, 0); h.root.position.set(0.55, 0, 0.1); k.add(m.root, h.root); card(6, 5, (x, w, q) => { x.fillStyle = '#0f1636'; x.fillRect(0, 0, w, q); for (let i = 0; i < 60; i++) { x.fillStyle = `hsla(${200 + rnd(i) * 180},70%,65%,.22)`; x.beginPath(); x.arc(rnd(i + 90) * w, rnd(i + 40) * q, 8 + rnd(i + 7) * 24, 0, 7); x.fill(); } }, 0, 2, -3, k, { px: 200 });
  const w = S.world({ back: '#cbb08a', key: '#ffe3b0', keyPower: 3.6, fill: 0.55, rim: '#fff', rimPower: 2 }); card(8, 5, (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#b08d62'); g.addColorStop(1, '#e9d6b4'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.filter = 'blur(26px)'; for (let i = 0; i < 9; i++) { x.fillStyle = ['#7b5a3a', '#f4e9d2', '#6b8a4a'][i % 3]; x.fillRect(rnd(i) * W, H * 0.45 + rnd(i + 3) * 60, 90 + rnd(i + 5) * 140, 120 + rnd(i + 6) * 100); } }, 0, 1.4, -3, w, { px: 160 }); box(2.6, 0.14, 1.7, '#b9834e', 0, -0.07, 0.1, w, 0.05); const o = person(onion()), t = person(tomato()); w.add(o.root, t.root);
  return { T: 5, canvas, draw(t0) {
    const i = Math.min(4, Math.floor(t0)), talk = 0.3 + 0.5 * Math.abs(Math.sin(t0 * 9));
    if (i < 2) { const q = i ? f : v; q.a.pose({ open: talk, smile: 0.1, hr: [0.42, 1.2, 0.3], yaw: 0.35, brow: 0.6, lookX: 0.5 }); q.b.pose({ smile: 0.7, yaw: -0.3, side: 0.5, cock: 1, shut: 0.45, lookX: -0.4 }); S.shoot(q.s, [0, 1.5, 6.2], [0, 1.12, 0], 30); }
    else if (i === 2) { m.pose({ open: talk, brow: 0.8, turn: 0.3, armR: [1.2, 0.3, 0.5], lookX: 0.5 }); h.pose({ turn: -0.3, wave: 0.5 }); S.shoot(k, [0, 1.3, 5.6], [0, 0.95, 0], 28); }
    else { o.root.visible = i === 3; t.root.visible = i === 4; (i === 3 ? o : t).pose({ open: talk, smile: 0.5, brow: 0.5, cock: 1, shut: 0.18, yaw: 0.15, hr: [0.78, 0.72, 0.3], hl: [-0.7, 0.3, 0.2] }); S.shoot(w, [0.1, 0.95, 5.4], [0, 0.62, 0], 28); }
  } };
}
