// Every way to hold something, to look at after touching a hand. node shoot.mjs OUT --film grips --at 0,1,2,3,4,5
import { stage, box, card, ball, vinyl, lathe, group, pill, rod } from './stage.js';
import { person } from './people.js';
import { HER, DOL, KEV, plant } from './thin_walls.js';
import { phone, notebook } from './next_door.js';
export function build(canvas, scale) {
  const S = stage(canvas, scale), s = S.world({ back: '#6d4a5e', keyPower: 3 }); box(8, 0.1, 8, '#8a5a4a', 0, -0.05, 0, s);
  const a = person(HER), b = person(DOL), k = person(KEV), all = [a, b, k]; all.forEach((q) => s.add(q.root));
  const book = b.take('l', notebook('Next door', '#6b3fa0'), 'edge', { h: 0.38, t: 0.045 }), pen = b.take('r', group(), 'side', { r: 0.014, up: 0 }); pill(0.013, 0.22, vinyl('#e9a13b', 0.4), 0, 0.02, 0, pen);
  const ph = a.take('r', phone(), 'phone', { h: 0.32, t: 0.022 }), pot = a.carry(plant({ saucer: false }), { r: 0.158, up: 0.15 }), spare = plant({ saucer: false }); s.add(spare);
  const mug = b.take('r', group(), 'side', { r: 0.072, up: 0.08 }); lathe([[0.002, 0], [0.07, 0.002], [0.072, 0.15], [0.066, 0.155]], vinyl('#e2574c', 0.4), 0, 0, 0, mug);
  const muffin = k.take('l', group(), 'under'); ball(0.1, vinyl('#b9773a', 0.7), 0, 0.09, 0, muffin); rod(0.09, 0.07, 0.09, vinyl('#e7dcc6', 0.8), 0, 0.045, 0, muffin);
  const spoon = k.take('r', group(), 'side', { r: 0.018, up: 0.04 }); pill(0.017, 0.34, vinyl('#c98d52', 0.7), 0, 0.12, 0, spoon); ball(0.06, vinyl('#c98d52', 0.7), 0, 0.33, 0, spoon, 1, 1.3, 0.45);
  const views = [[0, 0.95, 2.6], [1.8, 1.2, 1.9], [-1.8, 1.2, 1.9]];
  return { T: 9, canvas, draw(t) { const i = Math.floor(t + 1e-6), what = Math.floor(i / 3), v = views[i % 3]; all.forEach((q) => { q.root.visible = false; }); for (const q of [book, pen, ph, pot, mug, muffin, spoon, spare]) q.visible = false;
    if (what === 0) { b.root.visible = book.visible = mug.visible = true; b.pose({ raw: 1, hl: [-0.20, 0.86, 0.40], hr: [0.30, 0.90, 0.38] }); }
    if (what === 1) { a.root.visible = pot.visible = true; a.pose({ raw: 1, at: [0, 0.52, 0.44] }); }
    if (what === 2) { a.root.visible = k.root.visible = spare.visible = true; a.root.position.set(-0.62, 0, 0); k.root.position.set(0.62, 0, 0); spare.position.set(0, 0.70, 0.05); const pull = { world: [0, 0.70, 0.05], r: 0.158, up: 0.15 }; a.pose({ raw: 1, turn: 1.5, pull }); k.pose({ raw: 1, turn: -1.5, pull }); }
    if (what === 3) { k.root.visible = muffin.visible = spoon.visible = true; k.root.position.set(0, 0, 0); k.pose({ raw: 1, hl: [-0.24, 0.86, 0.40], hr: [0.34, 1.0, 0.34] }); }
    if (what === 4) { a.root.visible = ph.visible = true; a.root.position.set(0, 0, 0); a.pose({ raw: 1, hr: [0.16, 0.92, 0.42] }); }
    S.shoot(s, [v[0], v[1], v[2]], [0, 0.88, 0.2], 34, 0, { close: true }); } };
}
