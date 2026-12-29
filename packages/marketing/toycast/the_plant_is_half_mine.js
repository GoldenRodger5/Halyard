/** "The plant is half mine": he took the couch, the TV and the dog, and now he wants the plant. Rant to a Plant, episode 2. Words in the_plant_is_half_mine.lines.json. */
import { THREE, stage, vinyl, ball, box, rod, pill, lathe, card, group, clamp, mix, ease, go, shake, rnd, tell } from './stage.js';
import { person } from './people.js';
import { HER, DOL, KEV, plant, boards, flats } from './thin_walls.js';
import { spots, sign, page, notebook, BOOK, house, clock } from './next_door.js';


/** The landing: her door 4A, Dolores's 4B, and the elevator nobody takes. */
export function landing(S) {
  const s = S.world({ back: '#3a2a3a', key: '#ffe6c0', keyAt: [-1.6, 3.6, 4.2], keyPower: 3.2, sky: 1.0, fill: 0.42, rim: '#ff9d7a', rimAt: [2.5, 2.6, -1.4], rimPower: 1.4, room: 10 });
  const wall = spots('#c9b27c', '#c2aa73', '#dcc897'), trim = vinyl('#f1e6d4', 0.5);
  for (const [a, b] of [[-3.4, -1.7], [-0.5, 0.5], [1.7, 2.7], [3.9, 6.4]]) { card(b - a, 2.9, wall, (a + b) / 2, 1.45, -0.5, s); box(b - a, 0.16, 0.05, trim, (a + b) / 2, 0.08, -0.48, s, 0.01); }
  for (const x of [-1.1, 1.1, 3.3]) { card(1.2, 0.62, wall, x, 2.59, -0.5, s); for (const k of [-1, 1]) box(0.09, 2.32, 0.14, trim, x + k * 0.62, 1.14, -0.5, s); box(1.33, 0.09, 0.14, trim, x, 2.32, -0.5, s); }
  card(10, 4, boards('#7a4a3c', '#6d4035'), 1.4, 0, 0.6, s).rotation.x = -Math.PI / 2; box(10, 0.3, 4, vinyl('#4a3550', 0.95), 1.4, 3.05, 0.6, s, 0.01).castShadow = false;
  card(2.2, 2.8, spots('#5f7f7a', '#587772', '#7d9b92'), -1.1, 1.4, -2.1, s); card(2.2, 2.8, spots('#d58a94', '#cd7f8b', '#eab3b3'), 1.1, 1.4, -2.1, s);
  for (const [x, c] of [[-1.1, '#ffc27a'], [1.1, '#ffb070']]) { const l = new THREE.PointLight(c, 1.5, 3.4, 1.6); l.position.set(x, 1.95, -1.2); s.add(l); }
  const front = new THREE.PointLight('#ffdcae', 1.9, 3.2, 1.4); front.position.set(0.45, 1.75, 0.75); s.add(front); // a lamp on the landing, or the door frame puts her neighbour in the dark
  const door = (x, color, panel, name) => { const hinge = group(x + 0.57, 0, -0.52, s), d = box(1.13, 2.26, 0.06, vinyl(color, 0.5), -0.565, 1.14, 0, hinge); for (const y of [0.55, -0.5]) box(0.78, 0.75, 0.02, vinyl(panel, 0.5), 0, y, 0.035, d); ball(0.05, vinyl('#e0b34a', 0.25), -0.45, -0.05, 0.08, d); card(0.24, 0.16, sign('#e0b34a', '#4a3010', name), 0, 0.72, 0.05, d); return hinge; };
  const mine = door(-1.1, '#a8483f', '#b9574c', '4A'), hers = door(1.1, '#3f7f9a', '#4a8dab', '4B');
  // The elevator: two leaves over a bright empty box
  const lift = group(3.3, 0, 0, s); box(1.2, 2.3, 0.04, vinyl('#e8d9b8', 0.6), 0, 1.15, -1.5, lift, 0.005); for (const k of [-1, 1]) box(0.04, 2.3, 1, vinyl('#d9c79f', 0.6), k * 0.6, 1.15, -1.02, lift, 0.005); box(1.2, 0.04, 1, vinyl('#6b4a3a', 0.7), 0, 0.01, -1.02, lift, 0.005); rod(0.025, 0.025, 1.0, vinyl('#c99a3a', 0.3), 0, 0.95, -1.44, lift).rotation.z = Math.PI / 2;
  const glow = new THREE.PointLight('#fff0cc', 0, 3, 1.5); glow.position.set(0, 1.9, -1.0); lift.add(glow);
  const leaves = [-1, 1].map((k) => { const d = box(0.57, 2.26, 0.05, vinyl('#b9b2a6', 0.32, { metalness: 0.35 }), k * 0.285, 1.14, -0.56, lift, 0.01); box(0.40, 1.9, 0.012, vinyl('#c9c2b4', 0.35, { metalness: 0.3 }), 0, 0, 0.028, d, 0.01); return [d, k]; });
  const lamp = ball(0.055, new THREE.MeshStandardMaterial({ color: '#8a7a5a', emissive: '#ffcf5a', emissiveIntensity: 0 }), 0, 2.48, -0.47, lift); card(0.17, 0.17, sign('#e0b34a', '#4a3010', '▼', 0.6), 0.80, 1.18, -0.47, lift);
  card(0.66, 0.20, sign('#3f7d5d', '#fff6e6', 'STAIRS  →', 0.62), 1.04, 1.92, -0.47, lift);
  /** k from 0 shut to 1 open. */
  const slide = (k) => { leaves.forEach(([d, q]) => { d.position.x = q * (0.285 + 0.50 * k); d.visible = k < 0.98; }); glow.intensity = 2.6 * k; lamp.material.emissiveIntensity = k > 0.001 ? 3 : 0; };
  slide(0);
  const her = person(HER), dol = person(DOL), kev = person(KEV); s.add(her.root, dol.root, kev.root); const pot = plant({ saucer: false }); pot.scale.setScalar(0.80); s.add(pot);
  const book = dol.take('l', notebook(), 'edge', BOOK);
  return { s, her, dol, kev, pot, book, mine, hers, slide, front };
}

/** Nine at night at a gas station, and the last present in town. */
function gas(S) {
  const s = S.world({ back: '#10142e', key: '#dff2ff', keyAt: [-1.2, 4.4, 3.2], keyPower: 2.8, sky: 0.55, skyColor: '#8fb2ff', fill: 0.26, rim: '#ff5f8a', rimAt: [2.8, 2.4, -1.6], rimPower: 2.4, room: 7 });
  card(7, 5, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d1230'); g.addColorStop(1, '#2c3568'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff3cf'; for (let i = 0; i < 60; i++) x.fillRect(rnd(i) * w, rnd(i + 70) * h * 0.7, 5, 5); }, 0, 2.2, -3, s, { px: 300 }); card(7, 5, (x, w, h) => { x.fillStyle = '#3a3f55'; x.fillRect(0, 0, w, h); }, 0, 0, 0, s, { px: 100 }).rotation.x = -Math.PI / 2;
  box(3.0, 2.7, 0.1, vinyl('#e9e3d6', 0.8), 0.1, 1.35, -1.2, s); box(3.3, 0.42, 0.5, vinyl('#d8443a', 0.45), 0.1, 2.72, -1.0, s); card(1.7, 0.32, sign('#d8443a', '#fff6e0', 'GAS & GIFTS', 0.8), 0.0, 2.72, -0.742, s, { glow: 1 });
  card(1.5, 1.3, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ffeeb8'); g.addColorStop(1, '#ffd078'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let j = 0; j < 3; j++) { x.fillStyle = '#b98a4a'; x.fillRect(0, h * (0.31 + j * 0.32), w, 14); for (let i = 0; i < 9; i++) { x.fillStyle = ['#d8443a', '#3f8fb0', '#4f8a4c', '#e9a13b'][(i * 3 + j) % 4]; x.fillRect(w * (0.03 + i * 0.108), h * (0.13 + j * 0.32), w * 0.075, h * 0.18); } } }, -0.62, 1.45, -1.14, s, { glow: 1 }); box(1.62, 0.07, 0.08, vinyl('#c9c2b4', 0.5), -0.62, 0.78, -1.12, s);
  card(0.44, 0.24, (x, w, h) => { x.fillStyle = '#160d14'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff6a4d'; x.font = `bold ${h * 0.7}px monospace`; x.textAlign = 'center'; x.fillText('9:02 PM', w / 2, h * 0.73, w * 0.9); }, -0.45, 2.30, -1.13, s, { glow: 1, px: 1400 });
  // A rack of sad plants with a price
  const rack = group(-0.42, 0.24, 0.0, s); box(0.92, 0.06, 0.42, vinyl('#c9c2b4', 0.5), 0, 0.62, 0, rack); for (const [x, z] of [[-0.42, -0.17], [0.42, -0.17], [-0.42, 0.17], [0.42, 0.17]]) rod(0.02, 0.02, 0.86, vinyl('#8a8f9a', 0.4), x, 0.19, z, rack); for (const [x, k] of [[-0.25, 0.5], [0.24, 0.55]]) { const p = plant(); p.scale.setScalar(k); p.position.set(x, 0.65, 0); p.rotation.y = x * 5; rack.add(p); }
  card(0.80, 0.34, (x, w, h) => { x.fillStyle = '#ffd94a'; x.fillRect(0, 0, w, h); x.fillStyle = '#b3261e'; x.textAlign = 'center'; x.font = `${h * 0.42}px Cap`; x.fillText('PLANT $6.99', w / 2, h * 0.42, w * 0.9); x.fillStyle = '#2b2430'; x.font = `${h * 0.32}px Cap`; x.fillText('free with 2 hot dogs', w / 2, h * 0.84, w * 0.9); }, 0, 0.21, 0.235, rack);
  const shop = new THREE.PointLight('#ffe9b8', 2.6, 4, 1.4); shop.position.set(-0.3, 1.9, 1.7); s.add(shop);
  const k = person(KEV); s.add(k.root); const p = k.take('r', plant({ saucer: false }), 'side', { r: 0.105, up: 0.10 }); p.scale.setScalar(0.70);
  const dog = k.take('l', group(), 'side', { r: 0.045, up: 0.03 }); pill(0.045, 0.17, vinyl('#e2ab62', 0.7), 0, 0.10, 0, dog); pill(0.032, 0.23, vinyl('#b5452f', 0.4), 0, 0.10, 0.032, dog); return { s, k, p, dog };
}


/** What is left when somebody moves out, and the somebody. */
export function dogOf(parent) {
  const g = group(0, 0, 0, parent), fur = vinyl('#d9a15c', 0.8), pale = vinyl('#f3dcb4', 0.8), ear = vinyl('#a8683a', 0.8); const b = pill(0.15, 0.26, fur, 0, 0.33, 0, g); b.rotation.x = Math.PI / 2; ball(0.13, pale, 0, 0.30, 0.10, g, 0.95, 0.9, 1.1); for (const x of [-0.085, 0.085]) for (const z of [-0.15, 0.17]) { pill(0.045, 0.14, fur, x, 0.13, z, g); ball(0.055, pale, x, 0.045, z + 0.02, g, 1, 0.7, 1.25); }
  const h = group(0, 0.55, 0.24, g); ball(0.20, fur, 0, 0, 0, h, 1.05, 0.98, 0.95); ball(0.105, pale, 0, -0.065, 0.15, h, 1.1, 0.8, 1); ball(0.040, vinyl('#2a1a18', 0.25), 0, -0.02, 0.25, h, 1.2, 0.9, 0.8); const ears = [-1, 1].map((s) => { const e = group(s * 0.17, 0.10, 0, h); const q = ball(0.075, ear, s * 0.02, -0.10, 0.02, e, 0.6, 1.6, 0.9); q.rotation.z = s * 0.15; return e; });
  for (const s of [-1, 1]) { ball(0.050, '#fffaf2', s * 0.078, 0.055, 0.145, h); ball(0.032, vinyl('#1a1014', 0.15), s * 0.080, 0.055, 0.170, h); ball(0.009, new THREE.MeshBasicMaterial({ color: '#fff' }), s * 0.080 - 0.01, 0.072, 0.198, h).castShadow = false; const w = pill(0.011, 0.045, ear, s * 0.08, 0.135, 0.165, h); w.rotation.z = Math.PI / 2 - s * 0.35; }
  const tail = group(0, 0.42, -0.26, g); const q = pill(0.030, 0.16, fur, 0, 0.09, -0.04, tail); q.rotation.x = -0.5; const c = mesh2(g); void c;
  /** wag 0..1, look: where the head turns [yaw, pitch], sad drops the ears. */
  g.userData.act = (t, { wag = 0, yaw = 0, pitch = 0, trot = 0 } = {}) => { tail.rotation.z = Math.sin(t * 16) * 0.6 * wag; h.rotation.set(-pitch, yaw, Math.sin(t * 1.3) * 0.04, 'YXZ'); ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.05 + 0.12 * trot * Math.abs(Math.sin(t * 9))); }); g.position.y = Math.abs(Math.sin(t * 9)) * 0.05 * trot; }; g.userData.head = undefined; g.userData.mouth = group(0, -0.13, 0.24, h); return g;
}
const mesh2 = (g) => { const c = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.020, 10, 36), vinyl('#c23a32', 0.5)); c.position.set(0, 0.42, 0.17); c.rotation.x = Math.PI / 2 - 0.55; g.add(c); const t = ball(0.028, vinyl('#e9b949', 0.25, { metalness: 0.6 }), 0, 0.36, 0.30, g); t.castShadow = false; return c; };

/** Her old living room, by day, while it still had things in it. */
function before(S) {
  const s = S.world({ back: '#3a4a58', key: '#fff0d0', keyAt: [-2.6, 3.8, 3.8], keyPower: 3.1, sky: 0.9, fill: 0.42, rim: '#ffb36b', rimAt: [2.6, 2.6, -1.6], rimPower: 1.6, room: 8 });
  card(8, 3.4, spots('#d9c39a', '#d2bb90', '#e8d6b4'), 0, 1.7, -1.3, s); box(8, 0.16, 0.05, vinyl('#f1e6d4', 0.5), 0, 0.08, -1.27, s, 0.01); card(9, 5, boards('#a8714a', '#9c6641'), 0, 0, 0.8, s).rotation.x = -Math.PI / 2; box(9, 0.3, 3, vinyl('#4a3550', 0.95), 0, 3.3, 0, s, 0.01).castShadow = false;
  const pale = (w, h, x, y) => card(w, h, (q, a, b) => { q.fillStyle = '#e4d2ae'; q.fillRect(0, 0, a, b); }, x, y, -1.294, s); pale(1.20, 0.74, 0.02, 1.72); const rug = card(2.6, 1.5, (x, w, h) => { x.fillStyle = '#b5574a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f0d9a0'; x.lineWidth = 16; x.strokeRect(30, 30, w - 60, h - 60); }, 0, 0.006, 0.45, s); rug.rotation.x = -Math.PI / 2;
  const couch = group(0, 0, -0.55, s), c = vinyl('#4f7fa0', 0.9); box(2.1, 0.40, 0.80, c, 0, 0.32, 0, couch, 0.12); box(2.1, 0.85, 0.26, c, 0, 0.66, -0.32, couch, 0.12); for (const k of [-1, 1]) box(0.24, 0.62, 0.84, vinyl('#46738f', 0.9), k * 1.05, 0.40, 0, couch, 0.10);
  const tv = group(0, 0.92, -1.22, s); box(1.20, 0.74, 0.07, vinyl('#1c1824', 0.35), 0, 0.80, 0, tv, 0.03); card(1.10, 0.64, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#6ec3e0'); g.addColorStop(1, '#3f8f68'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff6e0'; x.beginPath(); x.arc(w * 0.72, h * 0.32, h * 0.13, 0, 7); x.fill(); x.fillStyle = '#2f6f4c'; x.beginPath(); x.ellipse(w * 0.35, h, w * 0.42, h * 0.38, 0, 0, 7); x.fill(); }, 0, 0.80, 0.037, tv, { glow: 1 });
  const dog = dogOf(s), her = person(HER), kev = person(KEV); s.add(her.root, kev.root); const pot = her.carry(plant({ saucer: false }), { r: 0.100, up: 0.10 }); pot.scale.setScalar(0.62); return { s, couch, tv, dog, her, kev, pot };
}

export function build(canvas, scale, L) {
  const S = stage(canvas, scale), A = landing(S), G = gas(S), B = before(S), T = L.T, C = clock(L), { at, end, say, idle } = C, F = flats(S), H = house(F, C);
  const HOLD = { r: 0.100, up: 0.10 }, tug = [0, 0.74, 0.52];
  const mine = A.her.carry(plant({ saucer: false }), HOLD); mine.scale.setScalar(0.62); // the one in her arms; A.pot is the one they pull at
  // The plant without its pot, the pot without its plant
  const bare = A.her.take('l', plant({ saucer: false, bare: true }), 'side', { r: 0.065, up: 0.17 }); bare.scale.setScalar(0.62);
  const empty = group(); lathe([[0.002, 0], [0.12, 0.004], [0.15, 0.13], [0.172, 0.235]], vinyl('#c8663f', 0.75, { side: THREE.DoubleSide }), 0, 0, 0, empty); lathe([[0.158, 0.235], [0.196, 0.238], [0.196, 0.268], [0.158, 0.27]], vinyl('#c8663f', 0.75), 0, 0, 0, empty); rod(0.15, 0.13, 0.02, vinyl('#3a241c', 1), 0, 0.17, 0, empty); empty.scale.setScalar(0.62); A.kev.carry(empty, HOLD);
  const spare = A.her.take('r', empty.clone(), 'side', { r: 0.100, up: 0.10 });
  const loose = empty.clone(); A.s.add(loose); loose.visible = false;
  const crumbs = Array.from({ length: 14 }, (_, i) => ball(0.012 + rnd(i) * 0.014, vinyl('#3a241c', 1), 0, 0, 0, A.s));
  // The good soup pot, on the stool
  const soup = group(-0.34, 0.95, 0.1, F.s), steel = vinyl('#d8443a', 0.3); lathe([[0.002, 0], [0.19, 0.004], [0.205, 0.05], [0.205, 0.20], [0.212, 0.215]], steel, 0, 0, 0, soup); rod(0.195, 0.195, 0.02, vinyl('#3a241c', 1), 0, 0.195, 0, soup); for (const k of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.016, 10, 24), vinyl('#2a2028', 0.4)); h.position.set(k * 0.225, 0.15, 0); h.castShadow = true; soup.add(h); } const inPot = plant({ saucer: false, bare: true }); inPot.position.set(0, -0.045, 0); soup.add(inPot);
  const clear = (t) => { spare.visible = loose.visible = false; for (const r of [A.her, A.dol, A.kev]) r.root.visible = false; A.pot.visible = mine.visible = bare.visible = empty.visible = false; crumbs.forEach((q) => { q.visible = false; }); for (const p of [A.pot, mine, bare, inPot]) p.userData.sway(t); A.pot.rotation.z = 0; A.book.visible = true; A.mine.rotation.y = -1.9; A.hers.rotation.y = 0; A.slide(0); A.front.intensity = 0; };
  const stand = (who, x, z) => { who.root.visible = true; who.root.position.set(x, 0, z); };
  const HUG = { at: [0.06, 0.48, 0.42] };
  const dolores = (t, x = 1.05, z = -0.45) => { A.hers.rotation.y = -1.85; stand(A.dol, x, z); A.front.intensity = 1.9; };
  /** Dirt that falls out when the roots come up. k is seconds since. */
  const dirt = (k, x, y, z) => crumbs.forEach((q, i) => { const u = k - i * 0.018; q.visible = u > 0; const a = i * 2.4, vy = 0.9 * rnd(i + 3), f = Math.max(0.02, y + vy * u - 4.9 * u * u), v = Math.min(u, 0.5); q.position.set(x + Math.cos(a) * (0.10 + 0.30 * rnd(i)) * v * 2, f, z + Math.sin(a) * 0.35 * v + 0.05); });

  const shots = [
    // 0 custody
    [0, (q, t) => { clear(t); A.pot.visible = true; const pull = Math.sin(t * 5.2), x = 0.05 * pull; stand(A.her, -0.62 + x * 0.5, 0.48); stand(A.kev, 0.62 + x * 0.5, 0.48); const w = [x, tug[1], tug[2]]; A.pot.position.set(...w); A.pot.rotation.z = 0.05 * pull; const grab = { world: w, r: 0.126, up: 0.12 };
      A.her.pose({ turn: 1.25, yaw: -0.45, pull: grab, lookX: 0.8, frown: 0.95, brow: 0.1, smile: -0.5, open: 0.12, shut: 0.12, lean: -0.10 - 0.05 * pull, calm: 0.5 });
      A.kev.pose({ turn: -1.25, yaw: 0.45, pull: grab, lookX: -0.7, brow: 0.7, smile: 0.7, side: 0.5, open: 0.1, shut: 0.32, lean: 0.10 - 0.05 * pull, calm: 0 }); S.shoot(A.s, [0, 1.62, mix(6.9, 6.3, ease(q, 0, 3))], [0, 1.32, 0.3], 31); }],
    // 1 the couch, the TV, and the dog
    [() => at(1) - 0.05, (q, t) => { const out = (k, d = 0.55) => { const u = clamp((t - k) / d); return u * u * 5.2; }, c = out(at(1, 7) - 0.1), v = out(at(1, 9) - 0.1), g = t - (at(1, 12) - 0.25); B.pot.visible = false; B.her.root.visible = B.kev.root.visible = true; B.couch.position.x = c; B.tv.position.set(0.02 + v, 0.92, -1.22); B.couch.visible = c < 5; B.tv.visible = v < 5;
      const go1 = clamp(g / 1.1), dx = 0.10 + go1 * go1 * 2.6; B.dog.visible = true; B.dog.position.set(dx, 0, 0.85); B.dog.rotation.y = go1 > 0 ? 1.2 : 0.1; B.dog.userData.act(t, { wag: go1 > 0 ? 0 : 1, yaw: go1 > 0 ? -1.3 : 0, trot: go1 > 0 ? 1 : 0 });
      B.her.root.position.set(-0.66, 0, 0.35); B.her.pose({ calm: 0.4, turn: 0.35, yaw: 0.15, lookX: 0.8, lookY: g > 0 ? -0.6 : -0.1, brow: mix(0.5, 1, clamp(g * 3)), frown: g > 0 ? -0.9 : -0.3, smile: g > 0 ? -0.6 : -0.3, open: g > 0 ? 0.14 : 0, shut: 0.12, hl: [-0.30, 0.74, 0.24], hr: [0.30, 0.74, 0.24] });
      B.kev.root.position.set(0.76 + (g > 0 ? dx - 0.10 : 0), 0, 0.10); B.kev.pose({ ...idle(t), turn: g > 0 ? 1.1 : -0.35, yaw: 0, smile: 0.6, shut: 0.35, brow: 0.5, lookX: g > 0 ? 0.4 : -0.2, hr: [0.40, 0.9, 0.30], hl: [-0.36, 0.72, 0.2] }); S.shoot(B.s, [0.04, 1.62, mix(7.5, 7.1, ease(q, 0, 4))], [0.0, 1.16, 0], 31); }],
    // 2 what she kept
    [() => at(2) - 0.05, (q, t) => { B.couch.visible = B.tv.visible = B.dog.visible = B.kev.root.visible = false; B.pot.visible = true; B.pot.userData.sway(t); B.her.root.visible = true; B.her.root.position.set(0, 0, 0.2); const k = go(t - at(2, 4)); B.her.pose({ calm: 0.3, at: [0.04, mix(0.40, 0.50, k), 0.42], turn: 0.05, yaw: mix(0.05, 0.02, k), pitch: mix(-0.10, 0, k), lookX: 0, lookY: mix(-0.6, 0, k), brow: 0.8, frown: -0.8, smile: mix(-0.55, 0.12, k), shut: mix(0.34, 0.20, k) }); S.shoot(B.s, [0, 1.60, mix(7.4, 5.4, ease(q, 0, 3))], [0, 1.18, 0], 31); }],
    // 3 the gas station
    [() => at(3) - 0.06, (q, t) => { G.p.userData.sway(t); G.k.root.position.set(0.48, 0, 0.45); const k = go(t - at(3, 7)), d = go(t - at(3, 10) + 0.1); G.k.pose({ ...idle(t), turn: -0.10, yaw: mix(-0.4, 0.0, k), lookX: mix(-0.7, -0.05, k), smile: mix(0.1, 0.85, k), side: 0.4, brow: mix(0.1, 0.8, k), shut: 0.25, hr: [0.40, 0.80, 0.36], hl: [-0.38, mix(0.86, 1.16, d), 0.30] }); S.shoot(G.s, [mix(-0.10, 0.04, ease(q, 0, 4)), 1.62, mix(7.4, 6.6, ease(q, 0, 4.5))], [0.10, 1.40, 0], 31); }],
    // 4 half his
    [() => at(4) - 0.05, (q, t) => { clear(t); mine.visible = true; stand(A.her, -0.66, 0.42); stand(A.kev, 0.68, 0.45); const k = go(t - at(4, 8) + 0.05), h = go(t - at(4, 12)); A.kev.pose({ ...idle(t), turn: -0.50, yaw: 0.05, open: 0.1 + 0.4 * Math.abs(Math.sin(t * 11)) * clamp(k), smile: 0.6, brow: 0.6, shut: 0.35, lookX: -0.5, lookY: -0.3 * h, hl: [-0.24, mix(0.80, 1.06, h), 0.42], fl: 0.1, sl: 1.5, hr: [0.38, mix(0.72, 0.95, k), 0.26], fr: -0.2 }); A.her.pose({ ...HUG, turn: 0.45, yaw: 0.12, lookX: mix(0.8, 0.2, h), lookY: mix(0, -0.7, h), frown: 0.7, brow: 0.2, smile: -0.45, shut: 0.12, lean: -0.05 }); S.shoot(A.s, [0.04, 1.62, mix(6.9, 6.4, ease(q, 0, 3))], [0.02, 1.32, 0.3], 31); }],
    // 5 because that is what she does
    [() => at(5) - 0.05, (q, t) => { clear(t); mine.visible = true; stand(A.her, -1.0, 0.5); const k = ease(q, 0.4, 2.2), g = ease(t, at(5, 9), end(5) + 0.2); A.her.pose({ at: [0.06, mix(0.46, 0.54, g), mix(0.40, 0.48, g)], calm: 0.5, turn: 0.20, yaw: 0.05, pitch: -0.13 * k, roll: 0.09 * k, lookX: 0.05, lookY: -0.75 * k, brow: 0.75, frown: -0.75 * k, smile: -0.5 * k, open: 0, shut: mix(0.2, 0.46, k) }); S.shoot(A.s, [-0.94, 1.60, mix(5.0, 3.4, ease(q, 0, 5))], [-0.97, 1.30, 0.4], 31); }],
    // 6 the next door
    [() => at(6) - 0.55, (q, t) => { clear(t); const k = ease(q, 0.10, 0.55), e = ease(q, 0.50, 1.10); dolores(t, mix(-0.05, 1.05, e), mix(-1.05, -0.55, e)); A.hers.rotation.y = -1.85 * k; A.dol.root.position.y = Math.abs(Math.sin(e * 9.4)) * 0.03; const n = go(t - at(6, 11)); A.dol.pose({ calm: 0.3, turn: -0.08, smile: mix(0.0, 0.55, n), side: 0.4 * n, cock: n, shut: 0.45, lookX: mix(-0.5, 0, n), brow: 0.1, hl: [-0.24, mix(0.60, 0.80, n), 0.44], hr: [0.36, 0.7, 0.2] }); S.shoot(A.s, [0.95, 1.62, mix(6.0, 4.3, ease(q, 0, 5))], [1.05, 1.28, -0.5], 31); }],
    // 7 March ninth
    [() => at(7) - 0.40, (q, t) => { clear(t); dolores(t); const up = go(t - at(7, 2)); A.dol.pose({ calm: 0.4, turn: -0.10, pitch: mix(-0.16, 0.02, up), yaw: mix(0, -0.14, up), ...say(7, t), smile: -0.2, brow: mix(0.1, 0.55, up), shut: mix(0.55, 0.38, up), lookX: mix(-0.1, -0.5, up), lookY: mix(-0.6, 0, up), hl: [-0.20, 0.74, 0.44], hr: [0.36, 0.7, 0.2] }); S.shoot(A.s, [0.98, 1.62, mix(4.0, 3.4, ease(q, 0, 4))], [1.02, 1.32, -0.6], 31); }],
    [() => at(7, 4) - 0.05, (q, t) => { clear(t); stand(A.kev, 0.2, 0.35); const u = go(t - at(7, 10)), w = q < 9 ? Math.sin(t * 2.2) : 0; A.kev.pose({ calm: 0.3, turn: 0.14, yaw: mix(0.12 + 0.05 * w, 0.30, u), smile: mix(0.5, -0.35, u), brow: mix(0.4, 1, u), frown: -0.5 * u, shut: mix(0.32, 0.02, u), lookX: mix(0.4, 0.85, u), hl: [-0.36, 0.70, 0.18], hr: [mix(0.36, 0.30, u), mix(0.70, 0.98, u), mix(0.18, 0.38, u)], fr: -0.4 }); S.shoot(A.s, [0.16, 1.62, mix(5.4, 4.0, ease(q, 0, 2.6))], [0.20, 1.32, 0.3], 31); }],
    [() => at(7, 12) - 0.05, (q, t) => { clear(t); dolores(t); A.dol.pose({ calm: 0, turn: -0.10, yaw: -0.16, pitch: -0.05, ...say(7, t), smile: -0.3, frown: 0.45, cock: 1, shut: 0.40, lookX: -0.55, hl: [-0.20, 0.60, 0.44], hr: [0.36, 0.7, 0.2] }); S.shoot(A.s, [0.98, 1.60, mix(3.2, 2.7, ease(q, 0, 2.2))], [1.02, 1.36, -0.6], 31); }],
    // 8 who
    [() => end(7) + 0.35, (q, t) => { clear(t); mine.visible = true; stand(A.her, -1.0, 0.5); const k = go(q - 0.35), s = t > at(8, 3) - 0.05; A.her.pose({ ...HUG, calm: 0, turn: mix(0.05, 0.40, k), yaw: mix(-0.05, 0.20, k), lookX: mix(0.2, 0.75, k), brow: mix(0.6, 0.2, k), frown: mix(-0.3, 0.9, k), smile: -0.45, ...(s ? say(8, t, 3) : { open: 0.05 }), shut: 0.10, lean: 0.05 * k }); S.shoot(A.s, [-0.86, 1.62, mix(4.2, 3.4, ease(q, 0, 2.6))], [-0.94, 1.32, 0.4], 31); }],
    // 9 the elevator is no help
    [() => end(8) + 0.25, (q, t) => { clear(t); mine.visible = true; dolores(t, 1.52, -0.25); stand(A.her, -0.80, 0.42); stand(A.kev, 0.34, 0.52); const k = go(t - at(9, 7)); A.her.pose({ ...HUG, calm: 0, turn: 0.55, yaw: 0.25, lookX: 0.8, frown: 0.9, brow: 0.1, smile: -0.5, shut: 0.12 }); A.dol.pose({ calm: 0, turn: -0.45, yaw: -0.25, lookX: -0.7, smile: -0.1, shut: 0.46, hl: [-0.22, 0.60, 0.44], hr: [0.36, 0.7, 0.2] }); A.kev.pose({ calm: 0, turn: mix(0, 0.45, k), yaw: mix(0, 0.5, k), lookX: mix(q > 0.5 && q < 1.0 ? -0.8 : 0, 0.95, k), brow: 1, frown: -0.5, smile: -0.35, shut: 0, hl: [-0.36, 0.66, 0.14], hr: [0.36, 0.66, 0.14] }); S.shoot(A.s, [0.34, 1.62, mix(9.4, 8.8, ease(q, 0, 4))], [0.34, 1.26, 0], 31); }],
    // 10 half
    [() => at(10) - 0.45, (q, t) => { clear(t); mine.visible = true; stand(A.her, -1.0, 0.5); const y = go(t - at(10, 5) + 0.05), h = go(t - at(10, 7) + 0.1); A.her.pose({ at: [0.06, 0.48, 0.42], calm: 0.2, turn: 0.35, yaw: 0.12, ...(t > at(10, 3) - 0.05 ? say(10, t, 3) : { open: 0 }), lookX: 0.6, brow: mix(0.3, 0.6, y), frown: mix(0.5, 0, y), smile: mix(-0.3, 0.45, y), side: 0.6 * h, cock: h, shut: mix(0.22, 0.42, h) }); S.shoot(A.s, [-0.86, 1.62, mix(4.4, 3.3, ease(q, 0, 4))], [-0.94, 1.32, 0.4], 31); }],
    // 11 out it comes
    [() => at(11) - 0.05, (q, t) => { clear(t); stand(A.her, -0.58, 0.45); stand(A.kev, 0.66, 0.45); const p = L.fx.pops?.[0] ?? at(11, 4), out = t >= p, k = t - p, h0 = at(11, 8) - 0.05, h1 = h0 + 0.42, g = go(t - at(11, 11)); mine.visible = !out; bare.visible = out; empty.visible = t >= h1; const keep = out && t < h0, mid = t >= h0 && t < h1; spare.visible = keep;
      A.pot.visible = false; if (out) dirt(k, -0.42, 0.95, 0.80);
      A.her.pose(out ? { calm: 0.2, crisp: k < 0.3 ? 1 : 0, turn: 0.40, yaw: 0.10, hl: [mix(-0.10, -0.46, clamp(k * 1.6)), 0.90 + 0.25 * Math.exp(-k * 5), 0.36], hr: keep ? [0.24, 0.66, 0.40] : [0.32, mix(0.70, 0.80, clamp((t - h1) * 3)), 0.38], fr: 0, smile: 0.5, side: 0.5, brow: 0.6, shut: 0.32, lookX: mix(-0.3, 0.6, clamp(k * 2)) } : { calm: 0.3, at: [0.02, 0.48 - 0.03 * Math.max(0, Math.sin((p - t) * 14)), 0.42], turn: 0.30, yaw: 0.05, pitch: -0.14, lookY: -0.7, frown: 0.7, smile: -0.2, shut: 0.30, brow: 0.1 });
      A.kev.pose(empty.visible ? { calm: 0, at: [0, 0.54, 0.42], turn: -0.18, yaw: -0.02, pitch: -0.16 * g, lookY: mix(0, -0.85, g), lookX: -0.1, brow: 1, frown: -0.5, smile: -0.3, open: 0.22, wide: 0.8, shut: 0.02 } : { calm: 0.2, turn: -0.50, yaw: 0.05, lookX: -0.6, brow: 0.9, smile: 0.1, open: out ? 0.3 : 0, shut: 0.05, hl: [-0.22, 0.84, 0.40], hr: [0.22, 0.84, 0.40], fl: 0, fr: 0 }); if (mid) { A.pot.visible = false; empty.visible = false; loose.visible = true; const u = ease(t, h0, h1); loose.position.set(mix(-0.24, 0.52, u), 0.56 + Math.sin(u * Math.PI) * 0.12, mix(0.86, 0.85, u)); loose.rotation.z = -0.5 * Math.sin(u * Math.PI); } else loose.visible = false; S.shoot(A.s, [-0.06, 1.62, mix(7.4, 6.9, ease(q, 0, 4))], [-0.06, 1.28, 0.3], 31); }],
    // 12 the stairs
    [() => at(12) - 0.10, (q, t) => { clear(t); loose.visible = false; const w = q * 15; stand(A.kev, 1.75 + q * 2.4, 0.35); A.kev.root.visible = q < 1.9; empty.visible = true; A.kev.root.position.y = Math.abs(Math.sin(w)) * 0.09; A.kev.pose({ at: [0, 0.60 + 0.03 * Math.sin(w * 2), 0.40], turn: 0.95, yaw: -0.25, bow: 0.12, wide: 0.9, open: 0.35, smile: -0.4, brow: 1, frown: -0.5, shut: 0, lookX: q < 0.9 ? -0.7 : 0.6 }); const d = (L.fx.ding?.[0] ?? end(12)) + 0.12; A.slide(ease(t, d, d + 0.65)); S.shoot(A.s, [3.66, 1.55, mix(7.1, 6.6, ease(q, 1, 5))], [3.66, 1.36, 0], 31); }],
    // 13 the good soup pot
    [() => at(13) - 0.45, (q, t) => { H.home(t); F.pot.visible = false; inPot.userData.sway(t); F.her.root.position.set(-1.0, 0, 0.12); const k = go(q - 0.9); F.her.pose({ ...idle(t), turn: 0.42, yaw: mix(0.16, 0.05, k), smile: mix(0.55, 0.7, k), side: 0.3, brow: 0.5, shut: 0.36, lookX: mix(0.6, 0.35, k), lookY: -0.1, hr: [0.36, mix(0.98, 0.84, k), 0.34], fr: 0.2, hl: [-0.30, 0.76, 0.24] }); S.shoot(F.s, [-0.46, 1.60, mix(5.4, 4.5, ease(q, 0, 4))], [-0.66, 1.30, 0.05], 31); }],
    [() => at(13, 9) - 0.05, (q, t) => { inPot.userData.sway(t); H.wall(S, q, t); }],
    // 14 the dog
    [() => at(14) - 0.12, (q, t) => { H.home(t, { dol: true }); F.pot.visible = false; inPot.userData.sway(t); const e = t - end(14), k = go(e - 0.05); H.listen(14, t, { smile: 0.55, cock: 1 }); F.her.root.position.set(-1.0, 0, 0.12); F.her.pose({ calm: 0.2, turn: 0.45, yaw: mix(0.10, 0.24, k), smile: mix(0.3, 0.75, k), side: 0.6 * k, brow: mix(0.3, 0.9, k), cock: k, shut: mix(0.25, 0.36, k), lookX: 0.8, hr: [0.34, 0.82, 0.32], hl: [-0.3, 0.8, 0.26] }); H.both(S, ease(q, 0.9, 2.2)); }],
  ].map(([a, d]) => [typeof a === 'function' ? a() : a, d]);
  return tell({ S, canvas, scale, T, lines: L.lines, shots });
}
