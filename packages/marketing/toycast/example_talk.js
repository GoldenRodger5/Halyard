/** Eight seconds to copy: one room, two people, a wall that answers. Words in example_talk.lines.json, everything it uses in CARD.md. */
import { film, room, home, onWall, bothFlats, glassed, AT_WALL, HER, OLDER, counter, pane, frame, table, mug, book, hold, go } from './easy.js';

function kitchen(S) {
  const R = room(S, { hour: 'night', wall: ['spots', '#5f7f7a', '#587772', '#7d9b92'], cast: { her: HER, gary: { ...OLDER, top: '#8a6a3f' } } });
  counter(R, 1.5, -0.8); pane(R, 0.1, 1.95, -1.07); frame(R, -1.3, 1.9, -1.07, { art: 'HOME\nSWEET\nHOME' }); const t = table(R, -1.6, -0.5); const cup = mug(); cup.position.set(0.2, 0.81, 0); t.add(cup);
  hold(R, 'gary', 'l', book('#c98d52')); return R;
}
export const build = (canvas, scale, L) => film(canvas, scale, L, {
  rooms: { K: kitchen, F: home }, voices: { dolores: 'dol' },
  shots: ({ at, end }) => [
    [0, 'K', ['body', 'her gary'], { her: ['stare', { x: -0.62, z: 0.4, turn: 0.5, lookX: 0.8 }], gary: ['tells', { x: 0.62, z: 0.3, turn: -0.5, yaw: -0.1, lookX: -0.6, smile: 0.5, open: 0.2 }] }],
    [at(0, 7) - 0.05, 'K', ['face', 'gary', { side: 0.2 }], { gary: ['smug', { x: 0.62, z: 0.3, turn: -0.2 }, at(0, 11), (q) => ({ roll: 0.1 * go(q - 0.6), brow: 0.8 })] }],
    [at(1) - 0.05, 'F', onWall(at(2)), {}],
    [end(2) + 0.1, 'F', bothFlats, { her: ['shock', { x: -0.98, z: 0.12, turn: 0.45 }], dol: AT_WALL }, (q, t, R) => glassed(R)],
  ],
});
