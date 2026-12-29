/** Rant to a Plant, episode 7: stuck in the elevator. */
import { THREE, film, room, HER, DOL, KEV, FAIR, bob, door, lampOn, frame, table, mug, plant, hold, carry, handset, cake, cone, banner, dial as clock, go, box, ball, rod, lathe, card, sign, group, vinyl, mix, ease } from './easy.js';

const NEW = { ...FAIR, top: '#f2c14b', trousers: '#5a6fa8' };
const brass = () => vinyl('#d9a441', 0.28, { metalness: 0.55 }), RED = '#d8332f';
const BOX = { at: [0, 0.50, 0.42] };          // the pot, in both her arms
function redBox(p, x, y, z, word = 'ELEVATOR\nEMERGENCY') { const g = group(x, y, z, p); box(0.42, 0.52, 0.12, vinyl(RED, 0.3), 0, 0, 0, g, 0.03); frame(g, 0, 0.12, 0.05, { w: 0.32, h: 0.17, art: word, color: '#f4e3c4' }); for (let i = 0; i < 9; i++) ball(0.02, vinyl('#fff1dc', 0.4), (i % 3 - 1) * 0.08, -0.05 - 0.07 * (i / 3 | 0), 0.065, g); return g; }
const carpet = (R, c, w = 8) => { const m = box(w, 0.02, 4, vinyl(c, 0.8), 0, -0.02, 6.55, R.s, 0.005); m.castShadow = false; };
const keep = (R) => { const b = R.bulb.intensity; R.reset.push(() => { R.bulb.intensity = b; }); R.base = b; };

/** Inside the elevator. Its own lamp, a brass rail, walnut and wine red. The speaker is on the right wall. */
function lift(S) {
  const R = room(S, { hour: 'evening', wide: 3.3, tall: 3.3, back: -0.95, wall: ['stripes', '#8d4038', '#833a34'], floor: ['checks', '#e8d3ae', '#7c5a4c'], cast: { her: HER, kev: KEV, nu: NEW } });
  rod(0.028, 0.028, 3.1, brass(), 0, 0.98, -0.84, R.s).rotation.z = Math.PI / 2; for (const x of [-1.2, 0, 1.2]) rod(0.018, 0.018, 0.12, brass(), x, 0.98, -0.89, R.s).rotation.x = Math.PI / 2;
  box(3.3, 0.06, 0.04, brass(), 0, 2.62, -0.92, R.s); box(3.3, 0.06, 0.04, brass(), 0, 0.72, -0.92, R.s);
  const quiet = (m) => { m.castShadow = false; return m; };                                      // walls, ceiling and its lamp reach past the lens: a closed box
  for (const k of [-1, 1]) { quiet(box(0.05, 3.3, 5.4, vinyl('#8a3f37', 0.6), k * 1.68, 1.65, 1.7, R.s, 0.01)); rod(0.028, 0.028, 5, brass(), k * 1.60, k < 0 ? 0.98 : 0.66, 1.7, R.s).rotation.x = Math.PI / 2; }
  quiet(box(3.4, 0.05, 5.6, vinyl('#e9d2a6', 0.6), 0, 3.02, 1.7, R.s, 0.01)); for (const z of [0.1, 1.7]) quiet(rod(0.62, 0.62, 0.05, brass(), 0, 2.98, z, R.s)), quiet(rod(0.54, 0.54, 0.05, new THREE.MeshBasicMaterial({ color: '#ffe9bd' }), 0, 2.965, z, R.s));
  carpet(R, '#4f2b2c'); box(3.4, 0.05, 0.16, brass(), 0, 0.0, 4.58, R.s, 0.01); const w = group(1.62, 1.5, 0.05, R.s); w.rotation.y = -Math.PI / 2; box(0.66, 1.2, 0.04, brass(), 0, 0, 0, w, 0.03);
  for (let i = 0; i < 6; i++) { const x = i % 2 ? 0.14 : -0.14, y = -0.12 - (i / 2 | 0) * 0.13; rod(0.05, 0.05, 0.03, vinyl('#fff3dc', 0.35), x, y, 0.03, w).rotation.x = Math.PI / 2; card(0.055, 0.055, (c, a, b) => { c.fillStyle = '#fff3dc'; c.fillRect(0, 0, a, b); c.fillStyle = '#5b2a2a'; c.font = `${b * 0.95}px Cap`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(6 - i), a / 2, b * 0.55); }, x, y, 0.047, w); }
  const sp = group(0, 0.27, 0.03, w); box(0.44, 0.4, 0.03, vinyl('#4a2a2c', 0.4), 0, 0, 0, sp, 0.03); for (let i = 0; i < 25; i++) ball(0.017, vinyl('#1c0f12', 0.6), (i % 5 - 2) * 0.062, 0.03 + ((i / 5 | 0) - 2) * 0.055, 0.016, sp); frame(w, 0, 0.525, 0.02, { w: 0.42, h: 0.075, art: 'EMERGENCY', color: '#f4e3c4', ink: RED });
  R.led = ball(0.026, new THREE.MeshBasicMaterial({ color: '#5a1512' }), 0.16, -0.15, 0.03, sp); R.glow = new THREE.PointLight('#ff4a30', 0, 1.6, 1.6); R.glow.position.set(1.35, 1.7, 0.1); R.s.add(R.glow);
  keep(R); R.reset.push(() => { R.led.material.color.set('#5a1512'); R.glow.intensity = 0; R.dark(1); }); carry(R, 'her');
  const all = [], discs = []; R.s.traverse((o) => { if (o.isLight && o !== R.glow && o !== R.bulb) all.push([o, o.intensity]); if (o.isMesh && o.material.isMeshBasicMaterial && o.material.color.getHexString() === 'ffe9bd') discs.push([o, o.material.color.clone()]); });
  R.dark = (k) => { for (const [o, b] of all) o.intensity = b * k; for (const [o, c] of discs) o.material.color.copy(c).multiplyScalar(k); }; return R;
}
const live = (R, t) => { const k = 0.6 + 0.4 * Math.abs(Math.sin(t * 9)); R.led.material.color.set('#ff5a3c').multiplyScalar(0.6 + 0.6 * k); R.glow.intensity = 0.6 * k; };

/** The dial over the doors: stuck between two floors. */
function dial(S) {
  const R = room(S, { hour: 'evening', wall: ['stripes', '#8d4038', '#833a34'] }), g = group(0, 1.5, -1.0, R.s); keep(R);
  const disc = (q, c, z) => { rod(q, q, 0.04, c, 0, -0.4, z, g).rotation.x = Math.PI / 2; }; disc(0.86, brass(), 0.0); disc(0.79, vinyl('#fff3dc', 0.5), 0.02); box(2.1, 1.0, 0.12, vinyl('#a9762b', 0.3, { metalness: 0.5 }), 0, -0.98, 0, g, 0.03);
  for (let i = 0; i < 6; i++) { const k = -1.25 + i * 0.5; card(0.13, 0.15, (c, a, b) => { c.fillStyle = '#fff3dc'; c.fillRect(0, 0, a, b); c.fillStyle = '#5b2a2a'; c.font = `${b * 0.95}px Cap`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), a / 2, b * 0.55); }, Math.sin(k) * 0.63, -0.4 + Math.cos(k) * 0.63, 0.045, g); }
  R.hand = group(0, -0.4, 0.06, g); box(0.035, 0.46, 0.02, vinyl(RED, 0.3), 0, 0.23, 0, R.hand, 0.01); ball(0.06, brass(), 0, 0, 0.01, R.hand); return R;
}

/** Dolores at home, at night, with the elevator's phone screwed to her wall. */
function dolores(S) {
  const R = room(S, { hour: 'night', wall: ['spots', '#4f7d86', '#48747d', '#8fb7b4'], floor: ['boards', '#6b4538', '#5f3d32'], cast: { dol: DOL } });
  redBox(R.s, 0.94, 1.55, -1.02).scale.setScalar(1.35); frame(R, 0.9, 2.35, -1.07, { w: 0.5, h: 0.5, art: 'BINGO\nQUEEN' }); lampOn(table(R, -1.05, -0.55, { w: 0.6 }), 0, 0, { h: 0.5 }); keep(R);
  hold(R, 'dol', 'r', handset(), { turn: [0, 0, -0.25] }); hold(R, 'dol', 'l', mug('#e9b949')); return R;
}
/** The same phone, a long time ago. */
function then(S) {
  const Y = { ...DOL, hair: bob('#2a1c16'), brow: '#2a1c16', glasses: undefined, age: 0, top: '#b98a55', lip: '#8a4a34' };
  const R = room(S, { hour: 'evening', wall: ['stripes', '#c9a878', '#c09d6c'], floor: ['boards', '#7a5a3c', '#6d5035'], cast: { dol: Y } });
  redBox(R.s, 0.94, 1.55, -1.02).scale.setScalar(1.35); frame(R, 0.9, 2.35, -1.07, { w: 0.5, h: 0.5, art: 'MAY\n1968', ink: '#5b3a24' }); keep(R);
  hold(R, 'dol', 'r', handset(), { turn: [0, 0, -0.25] }); hold(R, 'dol', 'l', mug('#e9b949')); return R;
}
/** The birthday: her, a cake, a plant in a party hat, and the hour. */
function birthday(S) {
  const R = room(S, { hour: 'night', wall: ['spots', '#6c5a8c', '#645383', '#a08fc0'], floor: ['boards', '#5a3d44', '#50363d'], cast: { her: { ...HER, top: '#e58aa0' }, kev: KEV } });
  banner(R.s, 2.42, -1.0); R.nine = frame(R, -1.0, 1.9, -1.07, { w: 0.42, h: 0.42, art: clock(9, 0), color: '#e2574c' }); R.eleven = frame(R, -1.0, 1.9, -1.07, { w: 0.42, h: 0.42, art: clock(9, 11), color: '#e2574c' }); keep(R);
  const tag = (p) => { const k = group(0.0, 0.13, 0.165, p); card(0.17, 0.10, (c, a, h) => { c.fillStyle = '#ffe14d'; c.fillRect(0, 0, a, h); c.fillStyle = '#c2272d'; c.font = `${h * 0.7}px Cap`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$4.99', a / 2, h * 0.55); }, 0, 0, 0, k).rotation.set(-0.16, 0, 0.08); return p; };
  const t = table(R, 0, 0.45, { w: 1.9, d: 0.6, h: 0.72 }); cake(t, 0.16, 0.76, 0.06, false, true); R.left = tag(plant({ saucer: false })); R.left.position.set(-0.5, 0.76, 0.05); t.add(R.left); for (const x of [0.55, 0.78]) { const m = mug('#f0b53f'); m.position.set(x, 0.76, 0.05); t.add(m); }
  box(1.16, 2.26, 0.03, vinyl('#f2c98c', 0.8), 1.55, 1.14, -1.0, R.s, 0.005); R.d = door(R, 1.55, -0.95, { color: '#3f7f9a', panel: '#4a8dab' }); carry(R, 'kev', tag(plant({ saucer: false }))); R.reset.push((q) => R.left.userData.sway(q));
  R.late = (k) => { R.nine.visible = !k; R.eleven.visible = R.left.visible = !!k; (R.d.userData.hinge ?? R.d.children[R.d.children.length - 1]).rotation.y = k ? 0 : -2.5; }; return R;
}
/** The hall outside: doors that open, and the other way down. */
function hall(S) {
  const R = room(S, { hour: 'day', wide: 6.4, back: -2.35, wall: ['stripes', '#8d4038', '#833a34'], floor: ['checks', '#ead9b8', '#b7a58c'], cast: { her: HER, kev: KEV, nu: NEW } }), W = vinyl('#7fa79a', 0.7), s = R.s;
  box(1.9, 4.4, 0.14, W, -2.3, 2.2, -0.95, s, 0.01); box(1.9, 4.4, 0.14, W, 2.3, 2.2, -0.95, s, 0.01); box(2.7, 1.96, 0.14, W, 0, 3.42, -0.95, s, 0.01);
  for (const k of [-1, 1]) { box(0.1, 2.5, 0.2, brass(), k * 1.36, 1.25, -0.92, s); box(0.05, 2.5, 1.3, vinyl('#8d4038', 0.5), k * 1.42, 1.25, -1.7, s); } box(2.82, 0.1, 0.2, brass(), 0, 2.47, -0.92, s); box(2.8, 0.05, 1.4, vinyl('#f1dcb4', 0.5), 0, 2.6, -1.7, s);
  frame(s, 0, 2.72, -0.86, { w: 0.42, h: 0.24, art: '4', color: '#d9a441' });
  R.l = box(1.34, 2.44, 0.05, vinyl('#cfd6d4', 0.25, { metalness: 0.5 }), 0, 1.22, -1.0, s, 0.01); R.r = box(1.34, 2.44, 0.05, vinyl('#cfd6d4', 0.25, { metalness: 0.5 }), 0, 1.22, -1.0, s, 0.01);
  const lamp = new THREE.PointLight('#ffd9a0', 3.2, 4, 1.6); lamp.position.set(0, 2.3, -1.2); s.add(lamp);
  door(s, 2.18, -0.86, { color: '#c9803f', panel: '#d68e4c' }); frame(s, 2.18, 1.72, -0.76, { w: 0.62, h: 0.2, art: 'STAIRS', color: '#fff3dc', ink: '#2f6f5f' });
  keep(R); R.open = (k) => { R.l.position.x = -0.675 - 1.3 * k; R.r.position.x = 0.675 + 1.3 * k; }; R.reset.push(() => R.open(1)); carry(R, 'her'); return R;
}
/** Last picture: the birthday, done properly, at Dolores's. */
function party(S) {
  const R = room(S, { hour: 'night', wall: ['spots', '#4f7d86', '#48747d', '#8fb7b4'], floor: ['boards', '#6b4538', '#5f3d32'], cast: { dol: DOL, her: HER, nu: NEW } });
  banner(R.s, 2.42, -1.0); redBox(R.s, 0.6, 2.95, -1.02).scale.setScalar(1.2); carpet(R, '#5c3a30'); keep(R); const t = table(R, 0, 0.5, { w: 2.1, d: 0.6, h: 0.72 }); R.cake = cake(t, 0.12, 0.76, 0.08, true, false); const p = plant(); p.scale.setScalar(0.62); p.position.set(-0.36, 0.76, 0.1); t.add(p); cone(p, 0.02, 0.93, 0.04, 1.5, '#e2574c'); const m = mug('#e9b949'); m.position.set(0.5, 0.76, 0.1); t.add(m);
  R.reset.push((q) => { p.userData.sway(q); R.cake.userData.fire.forEach((f, i) => f.scale.set(0.8, 1.6 + 0.3 * Math.sin(q * 17 + i * 2), 0.8)); }); hold(R, 'dol', 'r', handset(), { turn: [0, 0, -0.25] }); return R;
}

const A = { x: -0.98, z: 0.12 }, K = { x: 0, z: -0.12 }, N = { x: 0.98, z: 0.12 };              // where the three stand
const TEA = { hr: [0.56, 1.36, 0.34], fr: 0.95, hl: [-0.24, 1.0, 0.36], fl: 0.9 };
export const build = (canvas, scale, L) => film(canvas, scale, L, {
  rooms: { E: lift, G: dial, D: dolores, Y: then, B: birthday, H: hall, P: party }, voices: { dolores: 'dol' },
  shots: ({ at, end }) => { const c = (i, w = 0) => at(i, w) - 0.05; const jolt = (q) => ({ y: 0.09 * Math.exp(-q * 6) * Math.abs(Math.cos(q * 16)) }); return [
    // 0 stuck
    [0, 'E', ['body', 'her nu', { push: 0.06 }], { her: ['stare', A, BOX, { lookX: 0.7, squint: 0.2, frown: 0.3 }, jolt], kev: ['shock', K, { hl: [-0.3, 1.0, 0.2], hr: [0.3, 1.0, 0.2] }, jolt], nu: ['listens', N, { smile: 0.5, lookY: 0.6, brow: 0.6 }, jolt] }, (q, t, R) => { const off = q > 0.05 && q < 0.16 || q > 0.3 && q < 0.5; R.bulb.intensity = R.base * (off ? 0.12 : 1); R.dark(off ? 0.3 : 1); }],
    [c(0, 6), 'E', ['face', 'kev', { side: -0.25 }], { kev: ['sad', K, { smile: 0.35, side: 0.8, hr: [0.36, 1.28, 0.26], fr: -0.6, lookX: -0.7, turn: -0.25, brow: 0.9 }, (q) => ({ sr: 0.35 * Math.sin(q * 11) * Math.exp(-q) })] }],
    [c(0, 9), 'E', ['half', 'nu', { side: 0.3 }], { nu: ['sweet', N, { hr: [0.38, 1.42, 0.24], fr: -1, smile: 0.9, open: 0.25, turn: -0.3, roll: 0.1 }, (q) => ({ sr: 0.5 * Math.sin(q * 13), bob: 0.03 * Math.sin(q * 13) })] }],
    // 1 twenty minutes
    [c(1), 'E', ['tight', 'her', { side: 0.1, push: 0.05 }], { her: ['stare', A, BOX, { shut: 0.42, calm: 0, lookX: 0 }, at(1, 1) + 0.2, { lookX: 0.95 }, at(1, 2) + 0.25, { lookX: -0.1, shut: 0.55, frown: 0.35 }] }],
    [c(1, 3), 'G', (S, R, q) => S.shoot(R.s, [0, 1.42, mix(3.3, 2.9, ease(q, 0, 3))], [0, 1.36, -1], 34), {}, (q, t, R) => { R.hand.rotation.z = -(0.0 + 0.035 * Math.sin(q * 21) * Math.exp(-((q * 1.1) % 1) * 5)); }],
    [c(1, 6), 'E', ['face', 'kev', { side: 0.3, push: 0.04 }], { kev: ['guilty', K, { turn: -0.1, lookX: 0.3, lookY: 0.9, brow: 0.8, shut: 0, smile: 0.1, side: -0.5, pitch: -0.12, hl: [-0.08, 0.92, 0.36], hr: [0.08, 0.92, 0.36] }, (q) => ({ bob: 0.035 * Math.abs(Math.sin(q * 5)), roll: 0.05 * Math.sin(q * 5), lookX: q > 0.8 ? -0.9 : 0.3, lookY: q > 0.8 ? 0 : 0.9 }), end(1) + 0.1, { brow: 1 }] }],
    // 2 can I ask you something
    [c(2), 'E', ['half', 'her kev nu', { side: 0.1, up: 0.1 }], { her: ['listens', A, BOX, { turn: 0.25, lookX: 0.2 }, at(2, 4), { lookX: 0.95, brow: 0.5 }], kev: ['doubt', K, { lookX: 0.8, yaw: 0.2 }], nu: ['listens', N, { turn: -0.2 }, (q) => ({ lean: 0.24 * go(q - 0.35), turn: -0.2 - 0.6 * go(q - 0.35), roll: -0.16 * go(q - 0.35), lookX: -0.9 })] }],
    [c(2, 7), 'E', ['face', 'nu', { side: -0.35 }], { nu: ['plead', N, { turn: -0.55, lookX: -0.4, smile: 0.35, brow: 0.8, hl: [-0.1, 1.0, 0.36], hr: [0.1, 1.0, 0.36] }], talks: ['nu', 2, 8] }],
    // 3 no
    [c(3), 'E', ['face', 'kev', { side: 0.15 }], { kev: ['shock', K, { lookX: 0.8, smile: -0.2, open: 0.05 }, at(3, 3), 'plead', { open: 0.2, brow: 0.9, lookX: -0.5, hl: [-0.24, 1.02, 0.36], hr: [0.24, 1.02, 0.36], fl: -1, fr: -1 }, (q, t) => ({ yaw: 0.28 * Math.sin((t - at(3, 3)) * 15) * Math.exp(-(t - at(3, 3)) * 1.2) })], talks: ['kev', 3, 3] }],
    // 4 always late
    [c(4), 'E', ['half', 'kev nu', { side: -0.3 }], { kev: ['stare', K, { turn: 0.3, lookX: 0.6, calm: 0 }], nu: ['tells', N, { turn: -0.6, lookX: -0.8, brow: 0.7, hl: [-0.42, 1.12, 0.26], fl: 0.5 }], talks: ['nu', 4, 3] }],
    [c(4, 5), 'E', ['face', 'kev', { side: 0.4 }], { kev: ['guilty', K, { turn: 0.1, lookX: 0.9, side: 0.7, smile: 0.2, hr: [0.12, 1.12, 0.28], fr: 0.7 }, (q) => ({ lookX: q > 0.55 ? -0.9 : 0.9, lookY: 0.4, roll: 0.08 * go(q - 0.2) })] }],
    // 5 nice
    [c(5), 'E', ['half', 'her kev', { side: 0.25 }], { her: ['stare', A, BOX, { lookX: 0.3 }, at(5, 2) - 0.2, { lookX: 0.9, turn: 0.55, shut: 0.35 }], kev: ['plead', K, { turn: -0.55, lookX: -0.9, hl: [-0.07, 1.0, 0.36], hr: [0.07, 1.0, 0.36], brow: 1 }] }],
    [c(5, 5), 'E', ['face', 'her', { side: -0.3, push: 0.1 }], { her: ['sweet', A, BOX, { turn: 0.15, lookX: 0.1 }, (q) => ({ smile: 0.95 * go(q - 0.3), roll: 0.08 * go(q - 0.5) })] }],
    [c(5, 11), 'E', ['tight', 'her', { side: 0.55 }], { her: ['stare', A, BOX, { smile: 0.8, side: 0.5, calm: 0, turn: 0.1 }, (q) => ({ cock: 0.5, squint: 0.35 + 0.3 * (Math.sin(q * 26) > 0.4 && q > 0.35 && q < 1 ? 1 : 0), lookX: q > 0.9 ? 0.8 : 0 })] }],
    // 6 the little speaker
    [c(6), 'E', (S, R, q) => S.shoot(R.s, [mix(-0.55, -0.35, ease(q, 0, 2.4)), 1.6, 0.35], [1.6, 1.62, 0.05], 30), {}, (q, t, R) => { if (t > at(6, 4)) live(R, t); }],
    [c(6, 5), 'E', ['half', 'her kev nu', { side: -0.2, up: 0.15 }], { her: ['doubt', A, BOX, (q) => ({ lookX: 0.95, turn: 0.6 * go(q - 0.22) })], kev: ['doubt', K, { brow: 0.8 }, (q) => ({ lookX: 0.95, turn: 0.6 * go(q - 0.12) })], nu: ['doubt', N, { brow: 0.6, shut: 0.2, squint: 0 }, (q) => ({ lookX: 0.95, turn: 0.6 * go(q) })] }, (q, t, R) => live(R, t)],
    // 7 the birthday
    [at(7) - 0.12, 'E', (S, R, q) => S.shoot(R.s, [mix(0.45, 0.6, ease(q, 0, 2)), 1.62, 0.5], [1.6, 1.74, 0.05], 34), {}, (q, t, R) => live(R, t)],
    [c(7, 4), 'E', ['half', 'her kev', { side: -0.2 }], { her: ['smug', A, BOX, { lookX: 0.9, turn: 0.3 }], kev: ['shock', K, { calm: 0, lookX: 0.5, open: 0.1 }, end(7) - 0.1, { open: 0.35, brow: 1, hl: [-0.3, 1.5, 0.2], hr: [0.3, 1.5, 0.2], fl: -1, fr: -1, lookX: 0 }] }, (q, t, R) => { if (t < end(7)) live(R, t); }],
    // 8 Dolores
    [c(8), 'D', (S, R, q) => S.shoot(R.s, [0.3, 1.6, mix(7.4, 7.1, ease(q, 0, 2))], [0.12, 1.4, 0], 29), { dol: ['smug', { x: -0.28, z: 0.1, turn: 0.1 }, TEA, { shut: 0.45, smile: 0.5 }, at(8, 3), { lookX: 0.7, brow: 0.7 }] }],
    [c(8, 5), 'Y', (S, R, q) => S.shoot(R.s, [0.3, 1.6, mix(7.4, 7.1, ease(q, 0, 2))], [0.12, 1.4, 0], 29), { dol: ['smug', { x: -0.28, z: 0.1, turn: 0.1 }, TEA, { shut: 0.45, smile: 0.5 }, at(8, 7) + 0.3, { lookX: 0.7, brow: 0.7 }] }],
    // 9 all of it
    [c(9), 'E', ['half', 'her nu', { side: 0.15, up: 0.05 }], { her: ['tells', A, BOX, { x: -0.6, turn: 0.5, lookX: 0.8, frown: 0.3 }, (q) => ({ hl: [-0.42, 1.18 + 0.08 * Math.sin(q * 9), 0.3], fl: -0.7 })], nu: ['listens', N, { x: 0.6, turn: -0.5, lookX: -0.8, brow: 0.9 }], talks: 'her' }],
    [c(9, 4), 'B', (S, R, q) => S.shoot(R.s, [mix(0.5, 0.58, ease(q, 0, 2)), 1.65, mix(7.3, 6.9, ease(q, 0, 2))], [0.55, 1.38, -0.3], 31), { her: ['stare', { x: -0.12, z: -0.1, turn: 0.55, lookX: 0.9, shut: 0.45, calm: 0, hl: [-0.2, 0.9, 0.3], hr: [0.2, 0.9, 0.3] }], kev: ['sweet', { x: 1.26, z: -0.4, turn: -0.4, lookX: -0.6, smile: 0.9, open: 0.2, brow: 0.8, at: [0, 0.52, 0.42] }] }, (q, t, R) => R.late(0)],
    [c(9, 9), 'B', (S, R, q) => S.shoot(R.s, [mix(-0.3, -0.22, ease(q, 0, 2)), 1.7, mix(6.3, 5.9, ease(q, 0, 2))], [-0.3, 1.42, 0], 30), { her: ['sad', { x: 0.05, z: -0.1, shut: 0.45, lookX: -0.9, lookY: 0.2, roll: 0.14, hl: [-0.2, 0.95, 0.3], hr: [0.2, 0.95, 0.3] }, at(9, 12), { lookX: 0, shut: 0.5, roll: 0 }] }, (q, t, R) => R.late(1)],
    // 10 the gym
    [c(10), 'E', ['half', 'kev nu', { side: 0.2, push: 0.1 }], { kev: ['guilty', K, { lookX: 0, smile: 0.35, brow: 1, calm: 0 }, at(10, 4), { lookX: 0.8 }], nu: ['stare', N, { calm: 0, brow: 0.2 }, (q) => ({ turn: -0.7 * ease(q, 0.1, 0.9), lookX: -0.9 * ease(q, 0, 0.5), frown: 0.6 * ease(q, 0.6, 1.0) })] }],
    [c(10, 5), 'E', ['face', 'nu', { side: -0.35, push: 0.1 }], { nu: ['angry', N, { turn: -0.5, lookX: -0.6, shut: 0.25, frown: 0.5, hl: [-0.3, 0.7, 0.12], hr: [0.3, 0.7, 0.12] }], talks: ['nu', 10, 8] }],
    [end(10) + 0.05, 'E', ['half', 'her kev', { side: -0.1, push: 0.06 }], { her: ['doubt', A, BOX, { turn: 0.5, lookX: 0.9, brow: 0.9, squint: 0 }], kev: ['shock', K, { calm: 0, lookX: 0.7, open: 0.15 }, (q) => ({ lookX: q > 0.75 ? 0 : 0.7, bob: 0.03 * Math.exp(-q * 5) * Math.cos(q * 20) })] }],
    // 11 the doors
    [at(11) - 0.55, 'H', ['body', 'her nu', { up: 0.05, push: 0.08 }], { her: ['smug', { x: -0.70, z: -1.72 }, BOX], kev: ['guilty', { x: 0.02, z: -1.84 }], nu: ['angry', { x: 0.68, z: -1.66, turn: -0.25, lookX: -0.9, hl: [-0.28, 0.76, 0.1], hr: [0.27, 0.76, 0.08] }, at(11, 3), { turn: 0, lookX: 0, shut: 0.3 }] }, (q, t, R) => R.open(ease(t, at(11) - 0.35, at(11, 3) + 0.1))],
    [c(11, 4), 'H', ['half', 'nu', { side: -0.35, push: 0.02 }], { her: ['smug', { x: -0.70, z: -1.72, lookX: 0.8 }, BOX], kev: ['shock', { x: 0.02, z: -1.84, lookX: 0.6 }], nu: ['stare', { x: 0.5, shut: 0.35, smile: -0.1, lean: -0.04, brow: 0.4 }, (q) => ({ z: -1.2 + 1.0 * ease(q, 0, 1.3), bob: 0.03 * Math.abs(Math.sin(q * 8)), yaw: 0.05 * Math.sin(q * 8) })] }],
    [c(11, 8), 'H', ['half', 'kev', { side: 0.25 }], { her: ['smug', { x: -0.70, z: -1.72, lookX: 0.8 }, BOX], kev: ['sweet', { x: 0.1, smile: 0.55, side: 0.6, brow: 0.8, lookX: 0.5, hl: [-0.36, 1.0, 0.3], fl: -0.4 }, (q) => ({ z: -1.6 + 0.65 * ease(q, 0.1, 1.5), bob: 0.03 * Math.abs(Math.sin(q * 8)) })] }],
    // 12 the stairs
    [c(12), 'H', ['half', 'kev nu', { side: -0.2 }], { kev: ['shock', { x: 0.1, z: -0.85, turn: 0.4, lookX: 0.8, lean: -0.1 }], nu: ['stare', { x: 1.25, z: -0.1, turn: -0.55, lookX: -0.8, frown: 0.4, shut: 0.3 }, (q) => ({ hl: [-0.34, mix(0.8, 1.28, go(q)), 0.4], fl: -1 })] }],
    [c(12, 3), 'H', ['face', 'nu', { side: 0.35 }], { nu: ['angry', { x: 1.25, z: -0.1, turn: -0.4, lookX: -0.7, frown: 0.5, shut: 0.3, smile: 0.1, side: 0.6 }, (q) => ({ hr: [mix(0.3, 0.52, go(q - 0.1)), mix(0.8, 1.3, go(q - 0.1)), 0.1], fr: 0.4 })], talks: 'nu' }],
    [end(12) - 0.1, 'H', (S, R, q) => S.shoot(R.s, [1.86, 1.6, mix(5.0, 4.7, ease(q, 0, 1.6))], [1.86, 1.42, -0.8], 32), { kev: ['sad', { x: 1.36, z: -0.5, turn: 0.35, calm: 0, brow: 0.9, lookX: 0.9 }, (q) => ({ lookX: q > 0.8 ? 0 : 0.9, yaw: q > 0.8 ? -0.35 : 0.1, lookY: q > 0.8 ? 0.1 : 0.3 })] }],
    [end(12) + 1.45, 'P', (S, R, q) => S.shoot(R.s, [0.2, 1.75, mix(7.6, 7.2, ease(q, 0, 2))], [0, 1.38, 0], 32), { dol: ['smug', { x: 0, z: -0.42, smile: 0.8, shut: 0.45 }, { hr: [0.42, 1.36, 0.3], fr: 0.95 }], her: ['laugh', { x: -0.86, z: 0.0, turn: 0.4, hl: [-0.2, 0.9, 0.3], hr: [0.2, 0.95, 0.3] }], nu: ['laugh', { x: 0.86, z: 0.0, turn: -0.4, hl: [-0.2, 0.95, 0.3], hr: [0.2, 0.9, 0.3] }] }],
  ]; },
});
