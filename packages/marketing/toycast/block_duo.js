/** Starter: one asks, one shows. A person who doubts and a helper who knows, in the dark, with the answer built behind them. */
import { stage, box, card, rnd, mix, ease, pop, clamp, tell, rough, lips } from './stage.js';
import { blockPerson, helper } from './blocks.js';
export function build(canvas, scale, L) {
  const lines = L?.lines ?? rough([['kid', 'I threw out half my fridge again.', 0.1, 1.5], ['box', 'That was forty dollars.', 1.8, 1.2], ['kid', 'Forty?!', 3.1, 0.6], ['box', 'Three steps. Step one: look.', 3.9, 1.9]]), T = L?.T ?? 6.4, at = (i) => lines[i].at - 0.05;
  const S = stage(canvas, scale), s = S.world({ back: '#0f1636', key: '#fff2dc', keyPower: 2.8, rim: '#4a6bff', rimPower: 3, fill: 0.3 });
  card(14, 14, (x, w) => { x.fillStyle = '#121b44'; x.fillRect(0, 0, w, w); x.strokeStyle = '#33438f'; x.lineWidth = 4; for (let i = 0; i <= 28; i++) { const q = i / 28 * w; x.beginPath(); x.moveTo(q, 0); x.lineTo(q, w); x.moveTo(0, q); x.lineTo(w, q); x.stroke(); } }, 0, 0, 0, s, { px: 110 }).rotation.x = -Math.PI / 2;
  card(12, 8, (x, w, h) => { x.fillStyle = '#0f1636'; x.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) { x.fillStyle = `hsla(${200 + rnd(i) * 180},70%,65%,.2)`; x.beginPath(); x.arc(rnd(i + 90) * w, rnd(i + 40) * h, 8 + rnd(i + 7) * 24, 0, 7); x.fill(); } }, 0, 3, -5, s, { px: 140 });
  const kid = blockPerson({}), it = helper({ color: '#e0a13a' }); kid.root.position.set(-0.52, 0, 0); it.root.position.set(0.56, 0, 0.1); s.add(kid.root, it.root);
  // The thing they talk about is really there: 40 coins, one for each dollar
  const coins = [...Array(40).keys()].map((i) => { const c = box(0.24, 0.07, 0.24, '#ffd45e', -0.96 + (i % 5) * 0.48, 0, -1.7 - (i % 2) * 0.1, s, 0.02); c.userData.y = 0.04 + Math.floor(i / 5) * 0.075; return c; });
  const talk = (t) => { const o = lips(lines, 'kid', t), b = lips(lines, 'box', t); kid.pose({ open: o, turn: 0.35, lookX: 0.6, shut: t % 2.7 < 0.1 ? 1 : 0.08, brow: 0.5 + o, frown: 0.4, bob: o * 0.02, armR: [0.4 + o, 0.2, 0.7], armL: [0.2 + o * 0.6, 0.15, 0.5] }); it.pose({ turn: -0.35, hop: b * 0.07, wave: b * 1.2, happy: 1, tilt: b * 0.06 }); };
  const shots = [
    [0, (q) => S.shoot(s, [0, 1.35, mix(8.3, 7.7, ease(q, 0, 1.8))], [0, 1.05, 0], 29)],
    [at(1), (q) => S.shoot(s, [0.3, 1.2, mix(6.6, 6.1, ease(q, 0, 1.3))], [0.36, 0.95, 0], 29)],
    [at(2), (q) => { kid.pose({ open: 0.9 * pop(q, 4), brow: 1, shut: 0, turn: 0.1, lookX: 0.2, armL: [2.4 * pop(q, 3), 0.5, 0.4], armR: [2.4 * pop(q, 3), 0.5, 0.4] }); S.shoot(s, [-0.4, 1.35, 4.5 - q * 0.3], [-0.52, 1.10, 0], 29); }],
    [at(3), (q) => S.shoot(s, [mix(0.5, 0, ease(q, 0, 2)), 1.45, mix(7.4, 8.0, ease(q, 0, 2))], [0, 1.05, 0], 29)],
  ];
  return tell({ canvas, scale, T, lines, shots, look: { y: 1330 }, before: (t) => { talk(t); coins.forEach((c, i) => { const k = pop(t - at(1) - 0.2 - i * 0.022, 3, 0.7); c.visible = k > 0; c.position.y = c.userData.y + (1 - clamp(k, 0, 1.2)) * 1.6; }); },
    over(x, t) { // the label that says where we are, and how much is left
      const step = t >= at(3) ? 1 : 0; x.save(); x.translate(540, 300); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-270, -44, 540, 88, 44); x.fill(); x.fillStyle = '#17131a'; x.font = '46px Cap'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(step ? '1. Look first' : 'Stop wasting food', 0, 3); for (let i = 0; i < 3; i++) { x.fillStyle = i < step ? '#ffd45e' : 'rgba(255,255,255,.3)'; x.beginPath(); x.roundRect(-141 + i * 98, 66, 86, 12, 6); x.fill(); } x.restore();
      const k = clamp((t - at(1) - 0.2) / 0.9); if (t > at(1) && t < at(2)) { x.save(); x.translate(540, 590); const z = 1 + 0.06 * (1 - k); x.scale(z, z); x.fillStyle = '#ffd45e'; x.font = '190px Cap'; x.textAlign = 'center'; x.lineWidth = 22; x.lineJoin = 'round'; x.strokeStyle = '#0f1636'; x.strokeText('$' + Math.round(40 * k), 0, 0); x.fillText('$' + Math.round(40 * k), 0, 0); x.restore(); }
    } });
}
