/* The example in CARD.md. It names props.js, so shoot.mjs loads that first. Copy it, then replace everything in it. */
/* global LOOK, T, G, KIND, SKIN, clamp, mix, ease, actor, camera, L, over, roll, box, say, pin, rays, line, oval, INK */
const S = T.shots;
// A new character: how wide at each height (prof, 0 the bottom, 1 the top), where the face sits, three colours
KIND.mug = { w: 250, h: 520, prof: (v) => (v < 0.08 ? 0.84 + 2 * v : 1), eye: 0.60, er: 74, gap: 82, mouth: 0.32 };
KIND.teabag = { w: 170, h: 380, prof: (v) => (v < 0.72 ? 1 : mix(1, 0.42, (v - 0.72) / 0.28)), eye: 0.56, er: 56, gap: 60, mouth: 0.26 };
SKIN.mug = ['#ff7a59', '#d9553a', '#ffb199']; SKIN.teabag = ['#e9c98f', '#c39a58', '#fff0cf'];
LOOK.over.mug = (b) => pin(b, -1, 0.42, () => { G.beginPath(); G.ellipse(-8, 0, 62, 92, 0, 1.75, 4.55); line(62); line(34, SKIN.mug[0]); });
LOOK.over.teabag = (b) => pin(b, 0, 1, () => { G.beginPath(); G.moveTo(0, 0); G.quadraticCurveTo(60, -120, 150, -70); line(8); box(120, -110, 90, 90, 10, '#fff', 8); });

const mug = (t, keys, opt) => actor('mug', t, [[0, { x: 300, y: 1190, lx: 0.9, ba: -0.5, ...keys[0] }], ...keys.slice(1)], opt);
const bag = (t, keys, opt) => actor('teabag', t, [[0, { x: 850, y: 1190, lx: -0.9, lid: 0.45, smile: 0.7, lh: [-1.1, 0.15], lg: 'hip', ...keys[0] }], ...keys.slice(1)], opt);

roll([
  ['fight', 0, (t, q) => {
    LOOK.set('mint', t, q);
    camera(0.88 + 0.04 * q, 560, 880, () => {
      mug(t, [{ lh: [-1.2, 0.2], lg: 'hip' }, [L(0) + 0.5, { rh: [1.45, 0.75], rg: 'point', rot: 0.05 }], [L(1), { rh: [1.2, 0.2], rg: 'fist', smile: -0.4 }]]);
      bag(t, [{ y: 1190 }, [L(1) + 0.1, { bh: 0.6, rot: 0.05, rh: [1.4, 0.8] }]]);
    }, 0, t);
  }],
  ['thursday', S.thursday, (t, q) => {
    LOOK.set('red', t, q); rays(540, 900, t, '#e23b50', '#ff5d73');
    camera(1.35 + 0.1 * q, 540, 900, () => mug(t, [{ x: 540, lx: 0, ba: -0.9, sq: -0.08 }, [L(2) + 0.12, { sq: 0.14, lh: [-1.6, 1.0], rh: [1.6, 1.0], loud: 1.3 }]]), 10, t);
  }],
  ['stronger', S.stronger, (t, q) => {
    LOOK.set('night', t, q);
    camera(1.5 + 0.15 * q, 540, 960, () => bag(t, [{ x: 540, lx: 0, sq: -0.1 }, [L(3) + 0.1, { lid: 0.55, ba: -0.4, smile: 1.1, lh: [-1.4, 0.8], lg: 'fist', rh: [1.4, 0.8], rg: 'fist' }]]), 0, t);
  }],
]);
