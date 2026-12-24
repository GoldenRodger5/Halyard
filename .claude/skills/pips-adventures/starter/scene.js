/**
 * EPISODE_TITLE, in the bold cartoon. ONE SENTENCE: what Pip wants, and what goes wrong.
 * Needs props.js and xmas.js. Words and silences are in scene3d/toon_NAME.lines.json, facts in facts/pip-NAME.md.
 */
/* global ZOOM:writable, PACE:writable, LEAD:writable, LOOK, T, G, KIND, SKIN, WALL, PLAIN, INK, LINE, line, oval, poly, actor, camera, clamp, ease, mix, rnd, snap, spring, L, over, part, box, say, place, pin, wrap, note, rays, confetti, drops, cook, ladle, inFist, PIP, HIP, FRONT, roll */
ZOOM = 0.86; PACE = 0.62; LEAD = 0.22; // the pace and distance of the approved Onion. Leave these alone

// ── The guest ─────────────────────────────────────────────────────────────
// w and h are half the width and the full height. prof(v) is how wide it is at each height: v 0 is the bottom, 1 the top, 1 is full width.
// eye and mouth are heights on the body, er the size of an eye, gap the distance of each eye from the middle. `feet: 1` adds legs.
Object.assign(KIND, { GUEST: { w: 235, h: 520, prof: (v) => (v < 0.06 ? mix(0.9, 1, v / 0.06) : v < 0.8 ? 1 : 0.8), eye: 0.60, er: 66, gap: 70, mouth: 0.40 } });
Object.assign(SKIN, { GUEST: ['#f0cf7a', '#d3a848', '#fff1c4'] }); // color, its shadow, its shine
LOOK.inside.GUEST = (b) => { wrap(b, 0.06, 0.26, '#fff'); pin(b, 0, 0.15, () => say('LABEL', 0, 16, 60, '#e23b50')); }; // painted on the body, clipped to it
LOOK.over.GUEST = (b) => wrap(b, 0.89, 1.2, '#e23b50'); // over the body: a lid, a hat, pearls

const STAND = { x: 540, y: 1200, lid: 0.45, ba: 0.25 }; // how this one stands. lid 1 is asleep. ba: above zero is sad, below is angry
const spoon = { held: (b, _left, right) => ladle(...right, 0.12, 0.85, 170) }; // a prop goes THROUGH the hand. Never draw a second hand over it

// ── The scenes ────────────────────────────────────────────────────────────
// [name, when it starts, how it's drawn]. Start on a line: L(n) is when line n starts, over(n) when it ends, part(n)(0.6) is 60% through it.
// Poses arrive at a time and stay: [[time, { changes }], ...]. Hands are [across, up] on the body, so [1.2, 0.7] is out to the right and high.
const LIST = [
  ['alarm', 0, function alarm(t) { // two of them: a place() each, and they look at each other (lx)
    camera(mix(1.0, 1.05, ease(t, 0, over(0))), 540, 870, () => {
      LOOK.set('gold', t);
      place(260, 1290, 0.86, () => actor('bruno', t, [[0, { ...PIP, lid: 0, bh: 1, lx: 0.7, lh: [-0.9, 0.85], rh: [0.9, 0.85] }]], { mw: 1.3, loud: 1.3 }));
      place(820, 1290, 0.86, () => actor('pip', t, [[0, { ...PIP, lx: -0.7, rh: [1.12, 0.32], rg: 'fist' }]], spoon));
    });
  }],
  ['want', () => L(1) - 0.10, function want(t) { // one of them, shouting: close, on rays
    const l = L(1);
    camera(1.22, 540, 850, () => {
      LOOK.set('pip', t); rays(540, 780, t, '#2fcabb', '#189a90');
      actor('pip', t, [[l - 0.2, { ...PIP, rh: [1.15, 0.3], rg: 'fist' }], [l, { sq: 0.13, mw: 1.35, loud: 1.35, bh: 0.7, lh: [-1.35, 0.7], rh: [1.2, 0.72] }]], spoon);
    });
  }],
  ['guest', () => L(2) - 0.40, function guest(t, q) { // somebody new: alone, a slow push in, up long enough to read the label
    const l = L(2);
    camera(1.0 + 0.12 * q, 540, 900, () => { LOOK.set('plum', t); actor('GUEST', t, [[l - 0.5, { ...STAND, lid: 0.7 }], [l, { lid: 0.4, rh: [1.25, 0.55], rg: 'open' }]]); });
  }],
  ['ask', () => L(3) - 0.16, function ask(t) {
    const l = L(3);
    camera(1.26, 540, 850, () => { LOOK.set('pip', t); actor('pip', t, [[l - 0.3, { ...PIP, lid: 0.2, lx: 0.7 }], [l, { lid: 0, bh: 0.7, ba: 0.3 }]]); });
  }],
  ['sad', () => L(4) - 0.36, function sad(t, q) { // the quiet beat: one slow push, hardly any acting
    const l = L(4);
    camera(1.12 + 0.18 * q, 540, 900, () => { LOOK.set('hush', t); actor('GUEST', t, [[l - 0.5, { ...STAND, lid: 0.45, lx: 0.5 }], [l, { lx: 0 }], [over(4) + 0.1, { lid: 0.85 }]]); });
  }],
  ['fact', () => L(5) - 0.22, function fact(t) { // the lesson: said by somebody who wants something, with a note that shows it
    const l = L(5), m = part(5);
    camera(1.0, 540, 890, () => { LOOK.set('green', t); place(540, 1330, 0.80, () => actor('milk', t, [[l - 0.3, { ...FRONT, x: 540, lid: 0.45, ...HIP }], [m(0.2), { rh: [1.3, 0.6], rg: 'point', lx: 0.5, ly: -0.3 }]])); });
    note(['THE FACT,', 'in five words'], t, m(0.15), 540, 470);
  }],
  ['pull', () => L(6) - 0.22, function pull(t) { // the next problem
    const l = L(6);
    camera(1.02, 540, 870, () => {
      LOOK.set('sack', t);
      place(265, 1290, 0.88, () => actor('pip', t, [[l - 0.3, { ...PIP, lx: 0.8 }]]));
      place(815, 1290, 0.88, () => actor('bruno', t, [[l - 0.3, { ...PIP, lx: -0.8, lid: 0.1 }], [l, { bh: 0.9, lh: [-1.3, 0.6], lg: 'point' }]]));
    });
  }],
  ['end', () => L(7) - 0.36, function end(t) { // held for two seconds after the last word
    const l = L(7), e = over(7);
    camera(mix(1.20, 1.06, ease(t, l + 0.2, e + 0.9)), 540, 870, () => {
      LOOK.set('pip', t);
      actor('pip', t, [[l - 0.4, { ...PIP, lid: 0.1, bh: 0.5 }], [l - 0.05, { lid: 0.5, bh: 0, ba: -0.14 }], [e + 0.7, { lx: 0.8, lid: 0.3 }], [e + 1.5, { lx: 0, lid: 0.99 }]], spoon);
    });
  }],
];
roll(LIST);
