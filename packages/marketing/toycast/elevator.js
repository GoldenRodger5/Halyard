/** Rant to a Plant, episode 7: stuck in the elevator, with the ring in the plant. */
import { THREE, film, room, HER, DOL, KEV, FAIR, curls, soupPot, door, lampOn, frame, table, mug, hold, carry, handset, dogOf, ring, pane, box, ball, rod, card, group, vinyl, mix, ease, go } from './easy.js';

const JES = { ...FAIR, hair: curls('#2c1b1e'), brow: '#2c1b1e', skin: '#e2a883', lid: '#c98468', iris: '#5b3a22', top: '#f3e4c8', trousers: '#5a6fa8' };
const brass = () => vinyl('#d9a441', 0.28, { metalness: 0.55 }), RED = '#d8332f';
const BOX = { at: [0, 0.50, 0.42] };          // the pot, in both her arms
function redBox(p, x, y, z, word = 'ELEVATOR\nEMERGENCY') { const g = group(x, y, z, p); box(0.42, 0.52, 0.12, vinyl(RED, 0.3), 0, 0, 0, g, 0.03); frame(g, 0, 0.12, 0.05, { w: 0.32, h: 0.17, art: word, color: '#f4e3c4' }); for (let i = 0; i < 9; i++) ball(0.02, vinyl('#fff1dc', 0.4), (i % 3 - 1) * 0.08, -0.05 - 0.07 * (i / 3 | 0), 0.065, g); return g; }
const carpet = (R, c, w = 8) => { const m = box(w, 0.02, 4, vinyl(c, 0.8), 0, -0.02, 6.55, R.s, 0.005); m.castShadow = false; };
const keep = (R) => { const b = R.bulb.intensity; R.reset.push(() => { R.bulb.intensity = b; }); R.base = b; };

/** Inside the elevator. Its own lamp, a brass rail, walnut and wine red. The speaker is on the right wall. */
/** pot: who holds the plant, her or nu. gem: Jessica has the ring in her right hand. */
function lift(S, pot = 'her', gem = false) {
  const R = room(S, { hour: 'evening', wide: 3.3, tall: 3.3, back: -0.95, wall: ['stripes', '#8d4038', '#833a34'], floor: ['checks', '#e8d3ae', '#7c5a4c'], cast: { her: HER, kev: KEV, nu: JES } });
  rod(0.028, 0.028, 3.1, brass(), 0, 0.98, -0.84, R.s).rotation.z = Math.PI / 2; for (const x of [-1.2, 0, 1.2]) rod(0.018, 0.018, 0.12, brass(), x, 0.98, -0.89, R.s).rotation.x = Math.PI / 2;
  box(3.3, 0.06, 0.04, brass(), 0, 2.62, -0.92, R.s); box(3.3, 0.06, 0.04, brass(), 0, 0.72, -0.92, R.s);
  const quiet = (m) => { m.castShadow = false; return m; };                                      // walls, ceiling and its lamp reach past the lens: a closed box
  for (const k of [-1, 1]) { quiet(box(0.05, 3.3, 5.4, vinyl('#8a3f37', 0.6), k * 1.68, 1.65, 1.7, R.s, 0.01)); rod(0.028, 0.028, 5, brass(), k * 1.60, k < 0 ? 0.98 : 0.66, 1.7, R.s).rotation.x = Math.PI / 2; }
  quiet(box(3.4, 0.05, 5.6, vinyl('#e9d2a6', 0.6), 0, 3.02, 1.7, R.s, 0.01)); for (const z of [0.1, 1.7]) quiet(rod(0.62, 0.62, 0.05, brass(), 0, 2.98, z, R.s)), quiet(rod(0.54, 0.54, 0.05, new THREE.MeshBasicMaterial({ color: '#ffe9bd' }), 0, 2.965, z, R.s));
  carpet(R, '#4f2b2c'); box(3.4, 0.05, 0.16, brass(), 0, 0.0, 4.58, R.s, 0.01); const w = group(1.62, 1.5, 0.05, R.s); w.rotation.y = -Math.PI / 2; box(0.66, 1.2, 0.04, brass(), 0, 0, 0, w, 0.03);
  for (let i = 0; i < 6; i++) { const x = i % 2 ? 0.14 : -0.14, y = -0.12 - (i / 2 | 0) * 0.13; rod(0.05, 0.05, 0.03, vinyl('#fff3dc', 0.35), x, y, 0.03, w).rotation.x = Math.PI / 2; card(0.055, 0.055, (c, a, b) => { c.fillStyle = '#fff3dc'; c.fillRect(0, 0, a, b); c.fillStyle = '#5b2a2a'; c.font = `${b * 0.95}px Cap`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(6 - i), a / 2, b * 0.55); }, x, y, 0.047, w); }
  const sp = group(0, 0.27, 0.03, w); box(0.44, 0.4, 0.03, vinyl('#4a2a2c', 0.4), 0, 0, 0, sp, 0.03); for (let i = 0; i < 25; i++) ball(0.017, vinyl('#1c0f12', 0.6), (i % 5 - 2) * 0.062, 0.03 + ((i / 5 | 0) - 2) * 0.055, 0.016, sp); frame(w, 0, 0.525, 0.02, { w: 0.42, h: 0.075, art: 'EMERGENCY', color: '#f4e3c4', ink: RED });
  R.led = ball(0.026, new THREE.MeshBasicMaterial({ color: '#5a1512' }), 0.16, -0.15, 0.03, sp); R.glow = new THREE.PointLight('#ff4a30', 0, 1.6, 1.6); R.glow.position.set(1.35, 1.7, 0.1); R.s.add(R.glow);
  keep(R); R.reset.push(() => { R.led.material.color.set('#5a1512'); R.glow.intensity = 0; R.dark(1); if (R.gem) R.gem.visible = false; });
  if (pot === 'her') { const p = carry(R, 'her', soupPot()); R.gem = ring(p, 1.05); R.gem.position.set(0.075, 0.145, 0.085); R.gem.rotation.set(-0.25, 0.35, -0.12); }
  else { const p = soupPot(); p.scale.setScalar(0.56); hold(R, 'nu', 'l', p, { way: 'under' }); R.reset.push((t) => p.userData.sway(t)); }
  if (gem) hold(R, 'nu', 'r', ring(null, 1.4), { way: 'edge', h: 0.10, t: 0.03 }); R.tears = [-1, 1].map((k) => ball(0.026, vinyl('#bfe9ff', 0.05), k * 0.2, 0, 0.44, R.nu.head, 0.8, 1.3, 0.6)); R.reset.push(() => R.tears.forEach((w) => { w.visible = false; }));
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
  const b = group(-0.64, 1.10, 0.16, R.s); rod(0.05, 0.07, 1.2, vinyl('#4a3a44', 0.5), 0, -0.62, 0, b); box(0.5, 0.36, 0.2, vinyl('#ffd23f', 0.4), 0, 0, 0, b, 0.04); R.stop = ball(0.13, vinyl(RED, 0.25), 0, 0.17, 0, b, 1, 0.6, 1); frame(b, 0, -0.02, 0.10, { w: 0.40, h: 0.2, art: 'STOP', color: '#ffd23f', ink: '#2a1a1a' });
  R.butt = b; R.reset.push(() => { b.visible = false; R.stop.position.y = 0.17; }); hold(R, 'dol', 'r', handset(), { turn: [0, 0, -0.25] }); return R;
}
/** Last night: her door, his dog, and what he has in his mouth. */
function night(S) {
  const R = room(S, { hour: 'night', wall: ['spots', '#7d6a9a', '#745f91', '#a392bf'], floor: ['boards', '#6b4538', '#5f3d32'], cast: { her: { ...HER, top: '#e58aa0' } } });
  box(1.16, 2.26, 0.03, vinyl('#f2c98c', 0.8), 0.55, 1.14, -1.04, R.s, 0.005); const d = door(R, 0.55, -0.95, { name: '4A' }); d.rotation.y = -2.3; (R.lamp = new THREE.PointLight('#ffcf8a', 2.2, 3, 1.5)).position.set(0.55, 1.7, -0.5); R.s.add(R.lamp);
  lampOn(table(R, -1.55, -0.6, { w: 0.6 }), 0, 0, { h: 0.5 }); frame(R, -0.75, 1.95, -1.07, { w: 0.42, h: 0.42, art: 'HOME\nSWEET\nHOME' }); keep(R);
  R.dog = dogOf(R.s); R.bite = ring(R.dog.userData.mouth, 1.5); R.bite.rotation.x = 1.2; R.bite.position.set(0, -0.03, 0.03); R.hers = hold(R, 'her', 'r', ring(null, 1.5), { way: 'under' }); return R;
}
/** The burial. Pot on the table, the dog as the only witness. */
function grave(S) {
  const R = room(S, { hour: 'night', wall: ['spots', '#7d6a9a', '#745f91', '#a392bf'], floor: ['boards', '#6b4538', '#5f3d32'], cast: { her: { ...HER, top: '#e58aa0' } } });
  const t = table(R, 0, 0.5, { w: 2.2, d: 0.6, h: 0.62 }); R.pot = soupPot(); R.pot.position.set(0, 0.65, 0.02); t.add(R.pot); R.gem = ring(R.pot, 1.7); pane(R, -1.2, 1.9, -1.05); lampOn(t, 0.86, -0.1, { h: 0.42 }); keep(R);
  R.dog = dogOf(R.s); R.dog.position.set(-0.78, 0.42, 0.28); R.reset.push((q) => R.pot.userData.sway(q)); return R;
}
/** The inside of the ring, as big as a room. */
function inside(S) {
  const R = room(S, { hour: 'evening', wall: ['plain', '#6b2f35'], floor: ['plain', '#5a272d'] }), g = R.big = group(0, 1.35, 0, R.s), gold = vinyl('#f0bf4a', 0.22, { metalness: 0.5, side: THREE.DoubleSide }), H = 0.42, Q = 0.86; keep(R);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(Q, Q, H, 90, 1, true), gold); g.add(tube); for (const k of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(Q, 0.045, 14, 90), gold); m.rotation.x = Math.PI / 2; m.position.y = k * H / 2; g.add(m); }
  const words = card(1.7, 0.36, (c, a, b) => { c.fillStyle = '#ffe08a'; c.fillRect(0, 0, a, b); c.fillStyle = '#5b2a14'; c.font = `${b * 0.74}px Cap`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MARCH 9', a / 2, b * 0.54); }, 0, 0, 0, g, { glow: 1, px: 1600 }), P = new THREE.PlaneGeometry(1.7, 0.36, 60, 1), v = P.attributes.position;
  for (let i = 0; i < v.count; i++) { const k = v.getX(i) / (Q - 0.02); v.setX(i, Math.sin(k) * (Q - 0.02)); v.setZ(i, -Math.cos(k) * (Q - 0.02)); } P.computeVertexNormals(); words.geometry = P;
  g.rotation.x = 0.50; const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), new THREE.MeshStandardMaterial({ color: '#d6f4ff', emissive: '#8fdcff', emissiveIntensity: 0.5, roughness: 0.05 })); st.position.set(0, 0.0, -Q - 0.34); g.add(st); return R;
}
/** The hall outside: doors that open, and the other way down. */
function hall(S, pot = 'her') {
  const R = room(S, { hour: 'day', wide: 6.4, back: -2.35, wall: ['stripes', '#8d4038', '#833a34'], floor: ['checks', '#ead9b8', '#b7a58c'], cast: { her: HER, kev: KEV, nu: JES } }), W = vinyl('#7fa79a', 0.7), s = R.s;
  box(1.9, 4.4, 0.14, W, -2.3, 2.2, -0.95, s, 0.01); box(1.9, 4.4, 0.14, W, 2.3, 2.2, -0.95, s, 0.01); box(2.7, 1.96, 0.14, W, 0, 3.42, -0.95, s, 0.01);
  for (const k of [-1, 1]) { box(0.1, 2.5, 0.2, brass(), k * 1.36, 1.25, -0.92, s); box(0.05, 2.5, 1.3, vinyl('#8d4038', 0.5), k * 1.42, 1.25, -1.7, s); } box(2.82, 0.1, 0.2, brass(), 0, 2.47, -0.92, s); box(2.8, 0.05, 1.4, vinyl('#f1dcb4', 0.5), 0, 2.6, -1.7, s);
  frame(s, 0, 2.72, -0.86, { w: 0.42, h: 0.24, art: '4', color: '#d9a441' });
  R.l = box(1.34, 2.44, 0.05, vinyl('#cfd6d4', 0.25, { metalness: 0.5 }), 0, 1.22, -1.0, s, 0.01); R.r = box(1.34, 2.44, 0.05, vinyl('#cfd6d4', 0.25, { metalness: 0.5 }), 0, 1.22, -1.0, s, 0.01);
  const lamp = new THREE.PointLight('#ffd9a0', 3.2, 4, 1.6); lamp.position.set(0, 2.3, -1.2); s.add(lamp);
  door(s, 2.18, -0.86, { color: '#c9803f', panel: '#d68e4c' }); frame(s, 2.18, 1.72, -0.76, { w: 0.62, h: 0.2, art: 'STAIRS', color: '#fff3dc', ink: '#2f6f5f' });
  keep(R); R.open = (k) => { R.l.position.x = -0.675 - 1.3 * k; R.r.position.x = 0.675 + 1.3 * k; }; R.reset.push(() => R.open(1)); if (pot === 'her') carry(R, 'her', soupPot()); else { const p = soupPot(); p.scale.setScalar(0.56); hold(R, 'nu', 'l', p, { way: 'under' }); R.reset.push((t) => p.userData.sway(t)); } return R;
}
const A = { x: -0.98, z: 0.12 }, K = { x: 0, z: -0.12 }, N = { x: 0.98, z: 0.12 };              // where the three stand
const TEA = { hr: [0.60, 1.40, 0.16], fr: 0.95, hl: [-0.24, 0.9, 0.34], fl: 0.4 };
const CUP = { hl: [-0.24, 0.66, 0.42], fl: 0.4 };                                              // the pot on Jessica's left palm
const cry = (R, t) => R.tears.forEach((w, i) => { const k = (t * 0.7 + i * 0.45) % 1; w.visible = true; w.position.y = mix(-0.02, -0.26, k * k); w.scale.setScalar(k > 0.9 ? 0.01 : 1); });
export const build = (canvas, scale, L) => film(canvas, scale, L, {
  rooms: { E: lift, N: (S) => lift(S, 'nu'), Q: (S) => lift(S, 'nu', true), W: (S) => lift(S, 'her', true), G: dial, D: dolores, F: night, B: grave, I: inside, H: hall, J: (S) => hall(S, 'nu') }, voices: { dolores: 'dol' },
  shots: ({ at, end }) => {
    const c = (i, w = 0) => at(i, w) - 0.05, jolt = (q) => ({ y: 0.09 * Math.exp(-q * 6) * Math.abs(Math.cos(q * 16)) });
    const flick = (q, R) => { const off = q > 0.05 && q < 0.16 || q > 0.3 && q < 0.5; R.bulb.intensity = R.base * (off ? 0.12 : 1); R.dark(off ? 0.3 : 1); };
    const dirt = (S, R, q) => S.shoot(R.s, [A.x + 0.30, 1.75, mix(2.15, 1.95, ease(q, 0, 1.4))], [A.x + 0.03, 0.62, 0.5], 30);
    return [
    // 0 stuck, and why it is bad
    [0, 'E', ['body', 'her nu', { push: 0.06 }], { her: ['stare', A, BOX, { lookX: 0.7, squint: 0.2, frown: 0.3 }, jolt], kev: ['shock', K, { hl: [-0.3, 1.0, 0.2], hr: [0.3, 1.0, 0.2] }, jolt], nu: ['sad', N, { lookY: -0.3 }, jolt] }, (q, t, R) => flick(q, R)],
    [c(0, 6), 'E', ['face', 'kev', { side: -0.25 }], { kev: ['sad', K, { smile: 0.35, side: 0.8, hr: [0.36, 1.28, 0.26], fr: -0.6, lookX: -0.7, turn: -0.25, brow: 0.9 }, (q) => ({ sr: 0.35 * Math.sin(q * 11) * Math.exp(-q) })] }],
    [c(0, 9), 'E', ['half', 'nu', { side: 0.3 }], { nu: ['sad', N, { hr: [0.12, 1.2, 0.36], fr: 0.3, hl: [-0.1, 0.9, 0.34] }] }, (q, t, R) => cry(R, t)],
    [c(0, 12), 'E', dirt, { her: ['guilty', A, BOX] }, (q, t, R) => { R.gem.visible = true; }],
    [end(0) - 0.25, 'E', ['tight', 'her', { side: 0.12 }], { her: ['stare', A, BOX, { calm: 0, lookX: 0, lookY: 0, shut: 0.2, brow: 0.5 }, (q) => ({ lookY: q < 0.25 ? -0.8 : 0 })] }],
    // 1 last night
    [at(1) - 0.35, 'F', ['body', 'her', { dx: 0.55, side: 0.1, push: 0.08 }], { her: ['doubt', { x: -0.55, z: 0.15, turn: 0.5, lookX: 0.8, lookY: -0.6 }] }, (q, t, R) => { R.hers.visible = false; R.dog.visible = true; R.dog.position.set(0.55, 0, -0.1); R.dog.rotation.y = -0.15; R.dog.userData.act(t, { wag: 1, yaw: -0.35, pitch: 0.35 }); R.bite.visible = true; }],
    [c(1, 9), 'F', (S, R, q) => S.shoot(R.s, [0.78, 0.86, mix(2.9, 2.6, ease(q, 0, 1.4))], [0.58, 0.58, 0], 30), {}, (q, t, R) => { R.hers.visible = false; R.dog.visible = R.bite.visible = true; R.dog.position.set(0.55, 0, 0.1); R.dog.rotation.y = 0.05; R.dog.userData.act(t, { wag: 1, yaw: 0.1 * Math.sin(t * 3), pitch: 0.1 }); }],
    [c(2), 'F', ['face', 'her', { side: 0.2 }], { her: ['shock', { x: -0.55, z: 0.2, hr: [0.30, 1.0, 0.42], fr: 0.4 }, (q) => ({ lookX: Math.sin(q * 11) > 0 ? 0.95 : -0.95, yaw: 0.25 * Math.sin(q * 11), open: 0.3 })] }, (q, t, R) => { R.hers.visible = true; R.dog.visible = false; }],
    [c(2, 4), 'B', (S, R, q) => S.shoot(R.s, [0.25, 1.85, mix(5.9, 5.5, ease(q, 0, 1.6))], [0.08, 1.12, 0.2], 31), { her: ['guilty', { x: 0.60, z: -0.16, bow: 0.10, turn: -0.5, lookY: -0.8, lookX: -0.1, hl: [-0.3, 0.98, 0.42], hr: [0.26, 0.98, 0.42], shut: 0.1 }, (q) => ({ hl: [-0.24, mix(1.2, 1.0, go(q - 0.1)), 0.46], hr: [0.2, 0.98, 0.42], lookX: q > 0.8 ? -0.95 : -0.1, lookY: q > 0.8 ? -0.2 : -0.8 })] }, (q, t, R) => { R.gem.position.set(0.09, mix(0.40, 0.04, ease(q, 0.05, 0.7)), 0.10); R.dog.userData.act(t, { yaw: 0.6, pitch: 0.0 }); }],
    // 3 the doors open
    [at(3) - 0.2, 'H', ['half', 'her', { side: 0.2, dx: 0.25, push: 0.05 }], { her: ['smug', { x: -0.55, z: 0.7 }, BOX, (q) => ({ lookX: 0.9 * Math.sin(q * 3), bob: 0.02 * Math.abs(Math.sin(q * 7)), y: 0.02 * Math.abs(Math.sin(q * 7)) })] }, (q, t, R) => R.open(0)],
    [c(3, 6), 'H', ['body', 'her nu', { side: 0.1, up: 0.1 }], { her: ['shock', { x: -0.95, z: 0.5, turn: 0.55, lookX: 0.8 }, BOX, { calm: 0, open: 0.1 }], kev: ['shock', { x: -0.02, z: -1.75, hl: [-0.3, 0.9, 0.2], hr: [0.3, 0.9, 0.2], open: 0.1 }], nu: ['sad', { x: 0.75, z: -1.68 }] }, (q, t, R) => R.open(ease(q, 0, 0.7))],
    [c(3, 11), 'H', ['half', 'kev nu', { side: -0.2 }], { kev: ['guilty', { x: -0.02, z: -1.75, lookX: -0.6, smile: 0.4, brow: 1, hr: [0.36, 1.2, 0.26], fr: -0.6 }], nu: ['sad', { x: 0.95, z: -1.62, lookX: -0.5, lookY: 0, smile: -0.1 }] }],
    // 4 she gets in
    [c(4), 'E', ['half', 'her kev nu', { side: -0.15, up: 0.12, push: 0.03 }], { her: ['stare', A, BOX, { lookX: 0 }, (q) => ({ x: mix(-1.35, -0.98, ease(q, 0, 0.6)) })], kev: ['guilty', K, { lookX: -0.8 }], nu: ['sad', N] }],
    [c(4, 4), 'E', ['tight', 'her', { side: 0.4, push: 0.1 }], { her: ['sad', A, BOX, { smile: 0.1, lookX: 0, lookY: 0.1, shut: 0.1, brow: 1, pitch: 0 }, (q) => ({ yaw: 0.12 * Math.sin(q * 8) * go(q - 0.2) })] }],
    // 5 between three and four
    [c(5), 'G', (S, R, q) => S.shoot(R.s, [0, 1.42, mix(3.3, 3.0, ease(q, 0, 2))], [0, 1.36, -1], 34), {}, (q, t, R) => { const u = at(5, 6) + 0.15; R.hand.rotation.z = -mix(-0.9, 0.0, ease(t, c(5), u)) + (t > u ? 0.12 * Math.sin((t - u) * 40) * Math.exp(-(t - u) * 6) : 0); }],
    [at(5, 6) + 0.45, 'E', ['body', 'her nu', { side: 0.15 }], { her: ['shock', A, BOX, { calm: 0, lookY: 0.7, open: 0.15 }, jolt], kev: ['shock', K, { lookY: 0.8 }, jolt], nu: ['shock', N, { lookY: 0.8, open: 0.2 }, jolt] }, (q, t, R) => flick(q, R)],
    // 6 minute two
    [at(6) - 0.15, 'E', ['half', 'her kev nu', { side: 0.12, push: 0.02 }], { her: ['stare', A, BOX, { lookX: 0 }], kev: ['stare', K, { lookY: 0.7, smile: 0.1 }, (q) => ({ bob: 0.03 * Math.abs(Math.sin(q * 5)) })], nu: ['sad', N, { roll: 0.14 }] }, (q, t, R) => cry(R, t)],
    [c(6, 2), 'E', ['face', 'nu', { side: 0.3 }], { nu: ['sad', N, { shut: 0.6, open: 0.25, hl: [-0.2, 0.98, 0.36], hr: [0.2, 0.98, 0.36] }, (q) => ({ bob: 0.03 * Math.sin(q * 14) })] }, (q, t, R) => cry(R, t)],
    [c(6, 6), 'E', ['half', 'nu', { side: -0.35 }], { nu: ['plead', N, { turn: -0.3, lookX: -0.4, brow: 1, hl: [-0.24, 1.18, 0.36], fl: -1, hr: [0.06, 1.0, 0.36] }], talks: ['nu', 6, 6] }, (q, t, R) => cry(R, t)],
    // 7 oh no
    [c(7), 'E', dirt, { her: ['guilty', A, BOX] }, (q, t, R) => { R.gem.visible = true; }],
    [c(7, 5), 'E', ['face', 'her', { side: -0.25, push: 0.09 }], { her: ['stare', A, BOX, { calm: 0, shut: 0.05, brow: 0.8, smile: -0.25, lookX: 0.5 }, at(7, 8), { lookX: 0, brow: 1 }], talks: ['her', 7, 8] }],
    // 8 just for you
    [c(8), 'E', ['half', 'kev nu', { side: 0.25 }], { kev: ['sweet', K, { turn: 0.5, lookX: 0.8, hr: [0.42, 1.1, 0.34], fr: 0 }], nu: ['sad', N, { turn: -0.4, lookX: -0.7, lookY: 0.2 }], talks: ['kev', 8, 3] }, (q, t, R) => cry(R, t)],
    [c(8, 9), 'E', ['face', 'kev', { side: -0.3 }], { kev: ['sweet', K, { turn: 0.2, lookX: 0.6, hr: [0.10, 1.0, 0.34], hl: [-0.36, 0.8, 0.2], smile: 0.9, side: 0.4 }], talks: ['kev', 8, 9] }],
    [end(8) - 0.3, 'E', ['half', 'her kev', { side: 0.2 }], { her: ['doubt', A, BOX, { turn: 0.4, lookX: 0.95 }], kev: ['guilty', K, { turn: -0.1, lookX: 0.5, smile: 0.5 }, (q) => ({ lookX: q > 0.35 ? -0.8 : 0.5, smile: q > 0.35 ? 0 : 0.5 })] }],
    // 9 minute eleven
    [at(9) - 0.2, 'E', ['body', 'her nu', { side: -0.2 }], { her: ['sad', { x: -1.02, z: 0.0, lean: -0.10 }, BOX, { shut: 0.7 }], kev: ['sad', { x: 0.02, z: -0.3, turn: -0.9, bow: 0.12, shut: 0.6 }], nu: ['sad', { x: 0.98, z: 0, lean: 0.1, shut: 0.5 }] }, (q, t, R) => R.dark(0.85)],
    [c(9, 4), 'E', ['half', 'her nu', { side: 0.25 }], { her: ['shock', { x: -0.62, z: 0.12 }, BOX, { calm: 0, lookX: 0.8, open: 0.05, turn: 0.2 }], nu: ['plead', { x: 0.62, z: 0.12, turn: -0.5, lookX: -0.7, lookY: -0.3 }, { hl: [-0.36, 1.0, 0.4], hr: [0.02, 1.0, 0.46], fl: -0.4, fr: -0.4 }], talks: ['nu', 9, 4] }],
    [end(9) + 0.02, 'E', ['tight', 'her', { side: -0.4 }], { her: ['plead', A, BOX, { smile: 0.5, side: 0.7, brow: 1, lookX: 0.9, lookY: 0 }, (q) => ({ squint: 0.4 * go(q - 0.15) })] }],
    // 10 the plant hears it all
    [c(10), 'N', ['half', 'nu', { side: -0.3 }], { nu: ['sad', N, CUP, { x: 0.6, lookY: -0.6, lookX: -0.3, smile: 0.1, roll: -0.1 }, (q) => ({ hr: [0.42, 1.05 + 0.07 * Math.sin(q * 8), 0.3], fr: -0.4 })], talks: 'nu' }, (q, t, R) => cry(R, t)],
    [c(10, 5), 'N', (S, R, q) => S.shoot(R.s, [0.55, 2.0, mix(3.5, 3.2, ease(q, 0, 1.6))], [0.36, 1.05, 0.2], 32), { her: ['shock', { x: -0.55, z: -0.35, calm: 0, lookX: 0.9, lookY: -0.5, turn: 0.4, open: 0.2 }], nu: ['sad', { x: 0.6, z: 0.12 }, CUP, { lookY: -0.8, lookX: -0.3, smile: 0.2 }, (q) => ({ hr: [-0.13 + 0.05 * Math.sin(q * 7), 0.84, 0.46], fr: 0.1 })] }],
    [c(10, 10), 'N', ['face', 'nu', { side: 0.3, push: 0.1 }], { nu: ['stare', { x: 0.6, z: 0.12 }, CUP, { calm: 0, shut: 0, brow: 0.5, lookX: -0.2, lookY: -0.8, hr: [-0.13, 0.84, 0.46], fr: 0.6 }] }],
    // 11 the ring
    [at(11) - 0.1, 'Q', ['half', 'nu', { side: -0.15, push: 0.06 }], { nu: ['shock', { x: 0.6, z: 0.12 }, CUP, { open: 0.1, wide: 0.9 }, (q) => ({ hr: [mix(-0.04, 0.36, go(q - 0.1)), mix(0.92, 1.24, go(q - 0.1)), 0.44], fr: 0.6, lookX: 0.6 * go(q - 0.2), lookY: 0 })] }],
    [end(11) + 0.1, 'Q', ['half', 'her kev nu', { side: -0.1, up: 0.1, push: 0.04 }], { her: ['stare', A, { calm: 0, lookX: 0.9 }, end(11) + 0.6, { lookX: -0.4, lookY: 0.9, smile: 0.2 }], kev: ['shock', K, { calm: 0, lookX: 0.8, open: 0.2 }, end(11) + 0.7, { lookX: -0.9 }], nu: ['shock', N, CUP, { hr: [0.34, 1.28, 0.42], fr: 0.6, turn: -0.3, lookX: -0.9, open: 0.05 }] }],
    // 12 the dog
    [c(12), 'Q', ['face', 'her', { side: 0.3 }], { her: ['shrug', A, { turn: 0.2, lookX: 0.6, brow: 1, shut: 0.05 }], talks: ['her', 12, 3] }],
    [end(12) + 0.05, 'F', (S, R, q) => S.shoot(R.s, [0.45, 0.9, mix(2.9, 2.75, ease(q, 0, 1.4))], [0.55, 0.6, 0], 30), {}, (q, t, R) => { R.hers.visible = R.bite.visible = false; R.dog.visible = true; R.dog.position.set(0.55, 0, 0.1); R.dog.rotation.y = 0; R.dog.userData.act(t, { yaw: q > 0.3 ? 0.5 : 0, pitch: 0.05 }); }],
    // 13 happy, until
    [c(13), 'Q', ['half', 'her nu', { side: -0.2 }], { her: ['sweet', { x: -0.62, z: 0.12 }, { lookX: 0.7, shut: 0.1, brow: 1 }], nu: ['laugh', { x: 0.62, z: 0.12 }, CUP, { hr: [0.34, 1.26, 0.42], fr: 0.6 }, (q) => ({ y: 0.05 * Math.abs(Math.sin(q * 9)) })] }],
    [c(13, 7), 'I', (S, R, q) => S.shoot(R.s, [0, 1.55, mix(5.0, 4.5, ease(q, 0, 1.8))], [0, 1.30, 0], 30), {}, (q, t, R) => { R.big.rotation.y = mix(-0.9, 0, ease(q, 0, 0.8)); }],
    // 14 what's March ninth
    [c(14), 'Q', ['face', 'nu', { side: -0.35, push: 0.06 }], { nu: ['stare', N, CUP, { calm: 0, hr: [0.32, 1.02, 0.42], fr: 0.6, smile: -0.1 }, (q) => ({ turn: -0.55 * ease(q, 0.1, 0.7), lookX: -0.8 * ease(q, 0, 0.4), frown: 0.5 * ease(q, 0.4, 1) })], talks: ['nu', 14, 3] }],
    [c(14, 4), 'Q', ['half', 'kev nu', { side: 0.3 }], { kev: ['shock', K, { calm: 0, open: 0.05, lookX: 0.7 }, at(14, 5), { lookX: 0 }], nu: ['angry', N, CUP, { turn: -0.6, lookX: -0.8, hr: [0.42, 1.06, 0.40], fr: 0.6, frown: 0.5 }], talks: ['nu', 14, 4] }],
    // 15 nobody
    [end(14) + 0.12, 'Q', ['tight', 'kev', { side: -0.1, push: 0.05 }], { kev: ['stare', K, { calm: 0, shut: 0, brow: 1, smile: 0.25 }, at(15) - 0.3, { lookX: -0.95 }, at(15, 2), { lookX: 0.95 }] }],
    [c(15, 4), 'Q', (S, R, q) => S.shoot(R.s, [mix(-0.55, -0.35, ease(q, 0, 2.4)), 1.6, 0.35], [1.6, 1.62, 0.05], 30), {}, (q, t, R) => { if (t > at(15, 7)) live(R, t); }],
    // 16 Dolores
    [at(16) - 0.12, 'D', (S, R, q) => S.shoot(R.s, [0.3, 1.6, mix(7.0, 6.7, ease(q, 0, 2))], [0.12, 1.4, 0], 29), { dol: ['smug', { x: -0.18, z: 0.1, turn: 0.1 }, TEA, { shut: 0.45, smile: 0.4 }] }],
    [at(16, 3) - 0.05, 'Q', ['face', 'her', { side: -0.2 }], { her: ['guilty', A, { smile: 0.4, brow: 1, lookX: 0.9, turn: 0.15, hl: [-0.2, 0.9, 0.3], hr: [0.34, 1.12, 0.4], fr: -0.7 }, (q) => ({ sr: 0.4 * Math.sin(q * 10), lookX: q > 0.35 ? 0 : 0.9 })] }],
    [end(16) + 0.4, 'Q', ['half', 'her kev nu', { side: 0.2, up: 0.1, push: 0.05 }], { her: ['sweet', A, { smile: 0.35, brow: 0.8, lookX: 0.2, hl: [-0.2, 0.9, 0.3], hr: [0.2, 1.24, 0.34], fr: -0.7 }, (q) => ({ sr: 0.4 * Math.sin(q * 10) })], kev: ['shock', K, { calm: 0, shut: 0, lookX: 0 }], nu: ['stare', N, CUP, { calm: 0, hr: [0.3, 1.1, 0.42], fr: 0.6 }, (q) => ({ turn: -0.6, lookX: q < 0.45 ? -0.35 : -0.95, brow: q < 0.45 ? 0 : 0.8 })] }],
    // 17 every button
    [c(17), 'N', (S, R, q) => S.shoot(R.s, [-0.75, 1.72, 4.3], [0.85, 1.40, 0], 33), { kev: ['shock', { x: 0.82, z: 0.02, turn: 0.75, lookX: 0.8, brow: 1, frown: 0, open: 0.25, hl: [-0.2, 1.0, 0.3] }, (q) => ({ hr: [0.44, 1.36 + 0.13 * Math.sin(q * 17), 0.34 + 0.09 * Math.sin(q * 34)], fr: 0.5, bob: 0.03 * Math.sin(q * 34) })] }, (q, t, R) => live(R, t)],
    // 18 take the stairs
    [at(18) - 0.35, 'J', ['body', 'her nu', { up: 0.05, push: 0.08 }], { her: ['smug', { x: -0.70, z: -1.72 }], kev: ['laugh', { x: 0.02, z: -1.84, open: 0.15 }], nu: ['angry', { x: 0.68, z: -1.66, turn: -0.3, lookX: -0.9, ...CUP, hr: [0.27, 0.76, 0.08] }] }, (q, t, R) => R.open(ease(q, 0.1, 0.8))],
    [c(18, 4), 'J', ['half', 'kev nu', { side: -0.25 }], { kev: ['sweet', { x: 0.1, z: -0.95, turn: 0.3, lookX: 0.7, smile: 0.5 }], nu: ['stare', { x: 1.3, z: -0.5, turn: -0.55, lookX: -0.85, frown: 0.45, shut: 0.3 }, CUP] }],
    [c(18, 7), 'J', ['half', 'nu', { side: 0.35, dx: 0.12 }], { nu: ['angry', { x: 1.25, z: -0.1, turn: -0.4, lookX: -0.7, frown: 0.5, shut: 0.3, smile: 0.1, side: 0.6 }, CUP, (q) => ({ hr: [mix(0.3, 0.62, go(q - 0.1)), mix(0.8, 1.08, go(q - 0.1)), 0.22], fr: 0.5 })], talks: ['nu', 18, 7] }],
    [end(18) + 0.02, 'J', (S, R, q) => S.shoot(R.s, [1.86, 1.6, mix(5.0, 4.8, ease(q, 0, 1.6))], [1.86, 1.42, -0.8], 32), { kev: ['sad', { x: 1.36, z: -0.5, turn: 0.35, calm: 0, brow: 0.9, lookX: 0.9 }, (q) => ({ lookX: q > 0.5 ? 0 : 0.9, yaw: q > 0.5 ? -0.35 : 0.1, lookY: q > 0.5 ? 0.1 : 0.3 })] }],
    // 19 back in the plant
    [c(19), 'W', ['half', 'her nu', { side: 0.15, push: 0.08 }], { her: ['doubt', { x: -0.44, z: 0.12 }, BOX, { lookX: 0.5, lookY: -0.6, turn: 0.2, roll: 0 }], nu: ['stare', { x: 0.52, z: 0.12, turn: -0.75, lookX: -0.6, lookY: -0.6, smile: 0.2, side: 0.5 }, (q) => ({ hr: [mix(0.10, -0.06, ease(q, 0.1, 1.1)), mix(1.12, 1.02, ease(q, 0.4, 1.3)), 0.50], fr: 0.6, hl: [-0.3, 0.8, 0.2] })] }],
    [c(19, 5), 'E', dirt, { her: ['guilty', A, BOX] }, (q, t, R) => { R.gem.visible = true; }],
    // 20 the doors close, again
    [at(20) - 0.15, 'H', ['body', 'her nu', { side: 0.05, push: 0.05 }], { her: ['smug', { x: -0.5, z: -1.72, lookX: 0.6 }, BOX], nu: ['smug', { x: 0.5, z: -1.70, lookX: -0.6, hl: [-0.28, 0.76, 0.1], hr: [0.27, 0.76, 0.08] }] }, (q, t, R) => R.open(1 - ease(q, 0.3, 1.3))],
    [at(20, 7) + 0.12, 'E', ['half', 'her nu', { side: -0.2 }], { her: ['shock', { x: -0.62, z: 0.12 }, BOX, { calm: 0, open: 0.1, lookY: 0.7 }, jolt], nu: ['shock', { x: 0.62, z: 0.12, open: 0.2, lookY: 0.7 }, jolt] }, (q, t, R) => flick(q, R)],
    // 21 Dolores?
    [c(21), 'E', ['face', 'her', { side: 0.35 }], { her: ['doubt', { x: -0.62, z: 0.12 }, BOX, (q) => ({ lookX: 0.9 * go(q - 0.1), turn: 0.4 * go(q - 0.15) })], talks: ['her', 21, 3] }, (q, t, R) => live(R, t)],
    // 22 the rest
    [at(22) - 0.25, 'D', (S, R, q) => S.shoot(R.s, [0.0, 1.62, mix(7.4, 7.0, ease(q, 0, 2.4))], [-0.12, 1.36, 0], 30), { dol: ['smug', { x: -0.05, z: 0.1, turn: 0.05 }, TEA, { shut: 0.4, smile: 0.5, hl: [-0.57, 1.34, 0.06], fl: 0.1 }, end(22), { lookX: -0.7, smile: 0.9 }] }, (q, t, R) => { R.butt.visible = true; R.stop.position.y = 0.14; }],
    [end(22) + 0.9, 'E', ['half', 'her nu', { side: 0.1, push: 0.05 }], { her: ['laugh', { x: -0.56, z: 0.12, turn: 0.35, lookX: 0.7 }, BOX], nu: ['laugh', { x: 0.56, z: 0.12, turn: -0.35, lookX: -0.7, hl: [-0.2, 0.95, 0.3], hr: [0.2, 0.9, 0.3] }] }],
  ]; },
});
