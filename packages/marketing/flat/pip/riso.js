/** Two-colour print: blue and coral ink on cream paper, dots for every shade, the second ink a little off. A sample of a look made from cartoon.js and finish.js. */
/* global G, LOOK, INK:writable, LINE:writable, poly, cover, grain, dots, duotone, misprint */
INK = '#26348c'; LINE = 9;
const drawn = { ...LOOK };
Object.assign(LOOK, {
  rate: 12, // print moves in steps
  set(name, t, q) {
    drawn.set.call(LOOK, name, t, q);
    cover('#ffffff', 'source-over', 0.5);
    duotone('#6f86ea', '#fff3dc'); // the room is only blue ink, printed light, so whoever speaks stands out
    dots('#26348c', 16, 3.5, 0.35);
  },
  after(t) {
    misprint(8, 5, 0.35);
    cover('#fff1d6', 'multiply', 0.9); // cream paper
    grain(t, 0.22, 0, 2);
  },
});
