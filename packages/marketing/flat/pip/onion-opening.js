/** The first eleven seconds of The Onion: the scene every style was compared on. */
/* global LOOK, G, CUT, SHOTS, H, W, actor, camera, ease, mix, mouthOf, snap, spring */
window.CUT = [0, 1.375, 2.375, 4.0834, 5.4168, 7.2917, 9.6]; // where the 3D film cuts, on the frame
const POP = 4.8742;

window.END = 11.2;
window.SHOTS = [
  function dontCry(t, q) {
    camera(1.12 + 0.05 * ease(t, 0, 1.4), 540, 850, () => {
      LOOK.set('onion', t, q);
      actor('onion', t, [
        [0, { x: 540, y: 1190, lid: 0.95, smile: 0.5, rot: 0.10, sq: -0.05, lh: [-0.98, 0.05], rh: [0.95, 0.08] }],
        [0.17, { lid: 0.42, lidB: -0.05, br: 1.0, rot: -0.10, bend: -0.10, lx: 0.2, smile: 0.9, rh: [1.12, 0.55], rg: 'open', ra: -0.2, lh: [-1.0, 0.12], lg: 'hip' }],
        [0.66, { rot: 0.09, bend: 0.12, lid: 0.50, lidB: 0.5, lx: -0.2, rh: [0.95, 0.66], ra: 0.3, br: 0.4, smile: 1.2 }],
      ]);
    });
  },
  function notCrying(t, q) {
    camera(1.18, 540, 880, () => {
      LOOK.set('pip', t, q);
      actor('pip', t, [
        [1.3, { x: 540, y: 1120, floor: 1240, lid: 0.05, ba: -0.45, bh: 0.6, smile: -0.7, sq: -0.13, mw: 0.7, lh: [-0.75, 0.14], rh: [0.75, 0.14], lg: 'fist', rg: 'fist', lx: -0.15, ly: -0.3 }],
        [1.44, { sq: 0.12, rot: -0.06, ba: 0.42, bh: 0, lid: 0.0, smile: -0.4, mw: 1.35, loud: 1.3, lh: [-1.45, 0.20], rh: [1.45, 0.20], tear: 0.25 }],
        [1.80, { sq: 0.04, rot: 0.08, bend: -0.10, lid: 0.12, lh: [-1.55, 0.72], rh: [1.55, 0.72], lg: 'open', rg: 'open', tear: 0.6 }],
        [2.10, { sq: -0.08, rot: -0.03, lid: 0.0, lh: [-1.30, 0.05], rh: [1.30, 0.05], lg: 'fist', rg: 'fist', lx: 0.5, tear: 1 }],
      ]);
    }, 5 * (mouthOf(t, 'pip') > 0.5), t);
  },
  function lastTime(t, q) {
    camera(1.10 + 0.04 * q, 540, 860, () => {
      LOOK.set('onion', t, q);
      actor('onion', t, [
        [2.3, { x: 520, y: 1190, lid: 0.45, br: 0.8, smile: 0.7, rot: 0.06, lx: 0.5, lh: [-1.0, 0.12], rh: [1.0, 0.12], lg: 'hip', rg: 'hip' }],
        [2.42, { rot: -0.13, bend: -0.08, lx: 0.65, rh: [1.30, 0.45], rg: 'open', ra: 0.3 }],
        [2.95, { rot: 0.10, bend: 0.12, lx: -0.5, lid: 0.98, smile: 1.0, rh: [1.05, 0.62], ra: -1.0 }],
        [3.42, { rot: -0.06, bend: 0, lx: 0.7, lid: 0.40, lidB: 0.18, br: 1.2, smile: 1.1, rh: [0.55, 0.05], rg: 'point', lh: [-1.02, 0.30], lg: 'open' }],
        [3.95, { lx: 0, ly: 1, lid: 0, br: 0, bh: 0.3, smile: 0.1 }],
      ]);
    });
  },
  function chop(t, q) {
    const after = t - POP, cut = after > 0;
    camera(1.02 + (cut ? 0.10 * Math.exp(-9 * after) : 0), 540, 830, () => {
      LOOK.set('chop', t, q);
      const b = actor('onion', t, [
        [4.0, { x: 500, y: 1190, ly: 1, lid: 0, bh: 0.5, smile: 0.1, lh: [-1.0, 0.1], rh: [0.98, 0.1], armsBack: true }],
        [4.35, { sq: -0.07, rot: -0.03, smile: -0.1 }],
        [POP, { sq: 0.0, rot: -0.07, ly: 0, lx: 0.8, lid: 0.45, smile: 0.6 }],
        [5.12, { lx: 0, lid: 0.45, br: 1, smile: 1.1 }],
      ], { cut: cut ? 0.8 : 0 });
      const y = cut ? 1200 : mix(-150, 560, ease(t, 4.02, 4.25)) + 14 * Math.sin(t * 46) * (t > 4.25);
      if (cut) LOOK.slice(b, t, after);
      LOOK.knife(790, y, t, cut ? spring(after, 0.10, 40, 7) : 0, after > -0.09 && after < 0.02);
      if (cut) LOOK.burst(770, 760, after, t);
    }, cut ? 26 * Math.exp(-8 * after) : 0, t);
    if (after > -0.001 && after < 0.07) LOOK.flash(after);
  },
  function whyThis(t, q) {
    camera(1.12 + 0.05 * q, 560, 880, () => {
      LOOK.set('pip', t, q);
      G.save(); G.translate(150, 210); G.scale(0.62, 0.62);
      actor('sack', t, [[5, { x: 90, y: 1130, ba: -0.5, bh: 0.5, smile: -0.8, tear: 0.8, lid: 0.25, lx: 0.4, lh: [-0.9, 0.2], rh: [0.6, 0.55], shake: 5 }]]);
      G.restore();
      actor('pip', t, [
        [5.4, { x: 600, y: 1120, floor: 1240, lid: 0.55, ba: -0.55, bh: 0.5, smile: -0.9, tear: 1, sq: -0.10, lh: [-0.85, 0.30], rh: [0.85, 0.30] }],
        [5.55, { sq: 0.12, bend: -0.15, lid: 0.05, mw: 1.3, loud: 1.25, lh: [-1.35, 1.0], rh: [1.35, 1.0], ly: 0.6 }],
        [6.10, { sq: -0.03, rot: 0.10, bend: 0.12, lx: -0.8, ly: 0, ba: 0.35, lh: [-1.75, 0.55], lg: 'point', rh: [0.95, 0.10], rg: 'fist' }],
        [6.62, { sq: 0.12, rot: -0.05, bend: -0.05, lx: 0, ba: -0.6, lid: 0.0, lh: [-1.5, 0.85], rh: [1.5, 0.85], lg: 'open', rg: 'open' }],
        [7.05, { sq: -0.16, lid: 0.9, lh: [-0.55, 0.52], rh: [0.55, 0.52], smile: -1 }],
      ]);
    }, 4 * (mouthOf(t, 'pip') > 0.5), t);
  },
  function lyingHere(t, q) {
    const lie = snap(t - 8.18);
    camera(1.08 + 0.05 * ease(t, 8.2, 9.6), 540, 860, () => {
      LOOK.set('onion', t, q);
      LOOK.knife(955, 1200, t, 0.02, false);
      actor('onion', t, [
        [7.2, { x: 440, y: 1190, lid: 0.45, smile: 0.4, lx: 0.4, cut: 0.8, lh: [-1.0, 0.1], rh: [0.9, 0.1] }],
        [7.33, { lid: 0, bh: 0.8, smile: 0.1, sq: 0.06, lx: 0.1, lh: [-1.25, 0.42], rh: [0.98, 0.42] }],
        [7.72, { lid: 0.98 }], [7.82, { lid: 0 }],
        [8.18, { x: 760, sx: -190, y: 1120, rot: -0.98, sq: 0, lid: 0.48, lidB: 0.05, br: 1, bh: 0, smile: 1.1, lx: -0.1, lh: [-0.62, 0.62], lg: 'open', la: -0.4, rh: [0.85, -0.02], rg: 'hip' }],
        [8.85, { rot: -1.10, br: 1.4, lidB: 0.5, smile: 1.3, rh: [1.12, 0.30], rg: 'open' }],
      ], { cut: 0.8, y: mix(1190, 1030, lie) });
    });
  },
  function allergies(t, q) {
    camera(1.16 + 0.04 * q, 540, 880, () => {
      LOOK.set('sack', t, q);
      actor('sack', t, [
        [9.5, { x: 540, y: 1200, smile: -0.7, ba: -0.5, bh: 0.4, lid: 0.3, tear: 0.9, sq: -0.08, lh: [-0.7, 0.35], rh: [0.7, 0.35] }],
        [9.66, { sq: 0.10, ba: 0.30, lid: 0, smile: 0.5, mw: 1.4, loud: 1.3, lh: [-1.35, 0.55], rh: [1.35, 0.55], tear: 1, lx: 0.2 }],
        [10.28, { sq: 0.02, rot: 0.09, ba: -0.4, lx: -0.7, smile: -0.2, rh: [0.25, 0.42], rg: 'fist', lh: [-1.30, 0.30], tear: 1.2 }],
        [10.72, { rot: -0.08, sq: 0.08, lx: 0.6, lh: [-1.4, 0.8], rh: [1.3, 0.2] }],
      ], { shake: 5 });
    });
  },
];
