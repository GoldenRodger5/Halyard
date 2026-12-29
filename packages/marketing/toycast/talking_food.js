/** Starter: a food tells you what you are doing wrong, standing where it goes wrong. One locked picture for each tip, attitude first. */
import { stage, box, card, rnd, mix, ease, rod, tell, rough, lips } from './stage.js';
import { person, onion } from './people.js';
export function build(canvas, scale, L) {
  const lines = L?.lines ?? rough([['onion', 'Oh, now you are crying?', 0.15, 1.3], ['onion', 'Put me in the fridge first. Half an hour.', 1.8, 2.3], ['onion', 'I am calmer cold.', 4.5, 1.1]]), T = L?.T ?? 6.6;
  const S = stage(canvas, scale), s = S.world({ back: '#cbb08a', key: '#ffe3b0', keyPower: 3.6, keyAt: [-2.6, 3.2, 2.4], fill: 0.5, rim: '#ffffff', rimPower: 2, room: 5 });
  // A kitchen out of focus: a window, a shelf, a green plant. Blurred when it is painted, so it costs nothing
  card(9, 6, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9c7f5e'); g.addColorStop(1, '#e6d2ae'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.filter = 'blur(22px)'; x.fillStyle = '#fff6df'; x.fillRect(w * 0.36, h * 0.1, w * 0.13, h * 0.44); x.fillStyle = '#8a6a47'; x.fillRect(w * 0.54, h * 0.38, w * 0.4, 16); for (let i = 0; i < 6; i++) { x.fillStyle = ['#7b8f5a', '#c86a48', '#f1e6cf'][i % 3]; x.fillRect(w * (0.55 + i * 0.035), h * 0.38 - 60 - rnd(i) * 40, 42, 60 + rnd(i) * 40); } for (let i = 0; i < 14; i++) { x.fillStyle = i % 2 ? '#5f8248' : '#7ca35c'; x.beginPath(); x.ellipse(w * 0.385 + (rnd(i) - 0.5) * 110, h * 0.48 - rnd(i + 5) * 110, 16, 44, rnd(i + 2) * 3, 0, 7); x.fill(); } }, 0, 1.5, -3.2, s, { px: 150 });
  card(3.4, 2, (x, w, h) => { x.fillStyle = '#b77f4b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 130; i++) { x.strokeStyle = `rgba(${i % 2 ? '96,56,26' : '232,186,128'},${0.08 + rnd(i) * 0.16})`; x.lineWidth = 1 + rnd(i + 3) * 5; const y = rnd(i + 9) * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + 14 * (rnd(i + 1) - 0.5), w * 0.7, y + 14 * (rnd(i + 2) - 0.5), w, y); x.stroke(); } }, 0, 0.001, 0.2, s, { px: 420 }).rotation.x = -Math.PI / 2; box(3.4, 1.6, 2, '#a26c3c', 0, -0.805, 0.2, s, 0.05);
  // The knife that is the problem, and slices
  const blade = box(0.95, 0.018, 0.20, '#dfe6ea', 0.42, 0.03, 0.80, s, 0.008); blade.material = blade.material.clone(); blade.material.metalness = 0.9; blade.material.roughness = 0.22; blade.rotation.y = 0.5; box(0.5, 0.07, 0.11, '#2c2522', -0.18, 0.045, 1.12, s, 0.03).rotation.y = 0.5;
  for (const [x, z, r] of [[-0.72, 0.42, 0], [0.80, 0.42, 0.6]]) for (let i = 0; i < 4; i++) rod(0.23 - i * 0.055, 0.23 - i * 0.055, 0.05 + i * 0.004, i % 2 ? '#fbf1f6' : '#c98bab', x, 0.028, z, s).rotation.y = r;
  const o = person(onion()); s.add(o.root);
  return tell({ canvas, scale, T, lines, look: { y: 1400, size: 66 }, shots: [[0, (q, t) => {
    const v = lips(lines, 'onion', t), smug = ease(t, 1.5, 1.9), end = ease(t, 4.4, 4.8), wag = Math.sin(t * 8) * 0.10 * (1 - smug);
    o.pose({ open: v, smile: mix(-0.1, 0.6, smug), side: 0.4 * smug, brow: 0.4 + 0.5 * v, frown: 0.7 * (1 - smug), cock: 1, shut: t % 3.1 < 0.1 ? 1 : mix(0.18, 0.42, end), yaw: Math.sin(t * 1.7) * 0.12, roll: Math.sin(t * 2.3) * 0.05, bob: v * 0.03, lookY: 0.05, hr: [mix(0.80, 0.66, end), mix(0.86, 0.35, end) + wag, 0.34], hl: [-0.66, mix(0.28, 0.62, smug * (1 - end)), 0.24] });
    S.shoot(s, [0.05, 0.98, mix(6.7, 6.2, ease(t, 0, T))], [0, 0.56, 0], 28); }]] });
}
