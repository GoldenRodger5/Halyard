/** "Thin walls": a woman tells her plant about her boss, and the wall answers. Words in thin_walls.lines.json. */
import { THREE, V, stage, captions, vinyl, mesh, ball, box, rod, pill, lathe, card, group, clamp, mix, ease, go, shape, shake, rnd, play, W, H } from './stage.js';
import { notebook, BOOK } from './next_door.js';
import { person, messyBun, rollers, shortHair, bob } from './people.js';

// ── Things ────────────────────────────────────────────────────────────────
function leaf(len, wide, color) {
  const g = new THREE.PlaneGeometry(1, 1, 12, 24), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5, w = Math.sin(Math.PI * v ** 0.8) ** 0.75 * wide; p.setXYZ(i, u * w, v * len, -0.35 * len * v * v + Math.abs(u) * w * 0.35 - 0.012 * Math.exp(-u * u * 60)); }
  g.computeVertexNormals(); return new THREE.Mesh(g, vinyl(color, 0.32, { side: THREE.DoubleSide }));
}
export function plant({ saucer = true, bare = false } = {}) {
  const g = group(), top = group(0, 0.27, 0, g), leaves = [];
  if (bare) { for (const [q, w, h] of [[0.12, 0, 0.20], [0.10, 0.03, 0.10], [0.06, -0.01, 0.04]]) ball(q, vinyl('#4a2f22', 1), w, h, 0, g, 1.05, 0.95, 1.05); for (let i = 0; i < 7; i++) { const w = pill(0.007, 0.10, vinyl('#c9a27a', 0.9), Math.cos(i * 2.4) * 0.05, 0.02, Math.sin(i * 2.4) * 0.05, g); w.rotation.set(Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4); } }
  else { lathe([[0.002, 0], [0.12, 0.004], [0.15, 0.13], [0.172, 0.235]], vinyl('#c8663f', 0.75), 0, 0, 0, g); mesh(new THREE.TorusGeometry(0.172, 0.026, 14, 48), vinyl('#c8663f', 0.75), 0, 0.245, 0, g).rotation.x = Math.PI / 2; rod(0.16, 0.16, 0.02, vinyl('#3a241c', 1), 0, 0.235, 0, g); } if (saucer) rod(0.2, 0.18, 0.025, vinyl('#efe3d0', 0.6), 0, 0, 0, g);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, h = 0.13 + i * 0.045, out = 0.17 - i * 0.008, tip = V(Math.cos(a) * out, h + 0.05, Math.sin(a) * out), c = new THREE.QuadraticBezierCurve3(V(0, i * 0.02, 0), V(Math.cos(a) * out * 0.2, h * 0.9, Math.sin(a) * out * 0.2), tip);
    mesh(new THREE.TubeGeometry(c, 14, 0.0105, 8), vinyl('#4f8a4c', 0.5), 0, 0, 0, top);
    const l = leaf(0.27 - i * 0.008, 0.095, ['#2f7d4f', '#3c9159', '#276b49'][i % 3]); l.castShadow = l.receiveShadow = true; const hub = group(0, 0, 0, top); hub.position.copy(tip); hub.rotation.y = Math.PI / 2 - a; l.rotation.x = 0.95 - i * 0.075; hub.add(l); leaves.push([l, l.rotation.x, i]);
  }
  /** Leaves only breathe. The plant never nods, points or answers. */
  g.userData.sway = (t, k = 1) => leaves.forEach(([l, r, i]) => { l.rotation.x = r + Math.sin(t * 1.3 + i) * 0.018 * k; }); return g;
}
/** Since "The plant is half mine" (Dec 30) it lives in her good soup pot. Every later episode starts from flats(S, { soup: true }). */
export function soupPot() {
  const g = group(0, 0, 0); lathe([[0.002, 0], [0.19, 0.004], [0.205, 0.05], [0.205, 0.20], [0.212, 0.215]], vinyl('#d8443a', 0.3), 0, 0, 0, g); rod(0.195, 0.195, 0.02, vinyl('#3a241c', 1), 0, 0.195, 0, g);
  for (const k of [-1, 1]) mesh(new THREE.TorusGeometry(0.050, 0.016, 10, 24), vinyl('#2a2028', 0.4), k * 0.225, 0.15, 0, g).castShadow = true;
  const p = plant({ saucer: false, bare: true }); p.position.set(0, -0.045, 0); g.add(p); g.userData.sway = p.userData.sway; return g;
}
export const paper = (a, b, c, mark) => (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * w / 12, 0, w / 12, h); } x.fillStyle = c; for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) mark(x, (i + 0.5) * w / 12, (j + (i % 2 ? 0.75 : 0.25)) * h / 9, w / 46); };
export const dot = (x, X, Y, r) => { x.beginPath(); x.arc(X, Y, r * 0.55, 0, 7); x.fill(); }, rose = (x, X, Y, r) => { for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(X + Math.cos(i * 1.257) * r * 0.75, Y + Math.sin(i * 1.257) * r * 0.75, r * 0.6, 0, 7); x.fill(); } };
export const boards = (a, b) => (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { x.fillStyle = (i * 7 + j * 3) % 5 < 2 ? a : b; x.fillRect((j - (i % 2) / 2) * w / 2.4, i * h / 8, w, h / 8 - 3); } x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 8; i++) x.fillRect(0, (i + 1) * h / 8 - 3, w, 3); };
export const picture = (parent, w, h, art, x, y, z, frame = '#8a5a34') => { const g = group(x, y, z, parent); box(w + 0.07, h + 0.07, 0.035, vinyl(frame, 0.5), 0, 0, 0, g, 0.015); card(w, h, art, 0, 0, 0.02, g); return g; };

export const HER = { skin: '#e3a27a', blush: '#e2604f', hair: messyBun('#7a3b22'), freckles: '#b0643f', lashes: 1, lid: '#cf8156', top: '#3f8f68', trousers: '#4a4f86', shoes: '#f4ead9', brow: '#4a2718', iris: '#5b3a22' };
export const DOL = { skin: '#a8683f', blush: '#b9493b', hair: rollers('#cfc9d6', '#ec7fa6'), glasses: '#2f8f8a', age: '#8a4f2e', lid: '#7fb4cf', lashes: 1, top: '#d3689a', brow: '#a79fae', trousers: '#d3689a', shoes: '#f5b7cf', earring: '#e9b949' };
export const KEV = { skin: '#e0a080', blush: '#d96a55', hair: shortHair('#8f6a34', 0.12), brow: '#7a5726', top: '#8fa9c9', iris: '#4e7a8f', lid: '#d09070', browThick: 0.022 };
const BOSS = { skin: '#d9a184', blush: '#cf6552', hair: shortHair('#4a4650', 0.02), brow: '#3a3640', top: '#5a6478', iris: '#3d4a55', lid: '#c98f70', browThick: 0.026, wear: (b) => { const c = box(0.15, 0.42, 0.03, '#f2efe8', 0, 0.86, 0.215, b, 0.01); c.rotation.x = -0.14; const t = box(0.055, 0.34, 0.03, '#b23a3a', 0, 0.85, 0.235, b, 0.01); t.rotation.x = -0.14; } };
export const NICE = { skin: '#7d4a2f', blush: '#a8412f', hair: bob('#241a22'), brow: '#1e1418', top: '#e0a13a', lashes: 1, lid: '#c06a4a', lip: '#a8323f', iris: '#3a2418', earring: '#f0d9a0' };

/** Two flats and the wall they share, open at the front like a doll's house. */
export function flats(S, { soup = false } = {}) {
  const s = S.world({ back: '#17132b', key: '#ffd9a6', keyAt: [-3.0, 3.5, 4.4], keyPower: 3.3, sky: 0.7, fill: 0.30, rim: '#6d8cff', rimAt: [-3, 3.2, -0.6], rimPower: 1.6, room: 7 });
  const wallL = card(2.6, 2.6, paper('#5f7f7a', '#587772', '#7d9b92', dot), -1.37, 1.3, -1.1, s), wallR = card(2.6, 2.6, paper('#d58a94', '#cd7f8b', '#eab3b3', rose), 1.37, 1.3, -1.1, s);
  card(2.6, 2.2, boards('#8a5434', '#7c4a2d'), -1.37, 0, 0, s).rotation.x = -Math.PI / 2; card(2.6, 2.2, boards('#6f3f3a', '#653834'), 1.37, 0, 0, s).rotation.x = -Math.PI / 2;
  box(0.14, 2.6, 2.2, vinyl('#cdbfae', 0.95), 0, 1.3, 0, s, 0.005); for (const [x, y] of [[-1, 0], [1, 0]]) void x, y;
  const face = card(2.2, 2.6, paper('#5f7f7a', '#587772', '#7d9b92', dot), -0.0715, 1.3, 0, s); face.rotation.y = -Math.PI / 2; const face2 = card(2.2, 2.6, paper('#d58a94', '#cd7f8b', '#eab3b3', rose), 0.0715, 1.3, 0, s); face2.rotation.y = Math.PI / 2;
  // Bricks where the wall is sawn through, and the floors above and below
  card(0.14, 2.6, (x, w, h) => { x.fillStyle = '#d9c9b4'; x.fillRect(0, 0, w, h); x.fillStyle = '#b4533c'; for (let i = 0; i < 26; i++) for (let j = -1; j < 3; j++) x.fillRect((j + (i % 2) / 2) * w * 0.62 + 3, i * h / 26 + 3, w * 0.62 - 6, h / 26 - 6); }, 0, 1.3, 1.102, s);
  for (const y of [-0.13, 2.73]) box(5.6, 0.26, 2.24, vinyl('#4a3550', 0.95), 0, y, 0, s, 0.01);
  card(5.4, 1.4, (x, w, h) => { x.fillStyle = '#241d3d'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe9b8'; for (let i = 0; i < 40; i++) x.fillRect(rnd(i) * w, rnd(i + 50) * h, 5, 5); }, 0, 3.5, -1, s, { px: 300 });
  // The neighbours below, asleep, so the house goes on under the words
  card(5.4, 2.4, paper('#3b3560', '#373159', '#4a4374', dot), 0, -1.46, -1.05, s); box(0.14, 2.4, 2.2, vinyl('#4a3550', 0.95), 0, -1.46, 0, s, 0.005); for (const x of [-0.75, 0.85]) { box(0.62, 0.72, 0.04, vinyl('#574a78', 0.7), x, -1.0, -1.02, s, 0.02); card(0.5, 0.6, (q, w, h) => { q.fillStyle = '#1b2350'; q.fillRect(0, 0, w, h); q.fillStyle = '#e9dcb0'; q.beginPath(); q.arc(w * 0.7, h * 0.3, w * 0.1, 0, 7); q.fill(); }, x, -1.0, -0.995, s); }
  // Her kitchen
  box(1.5, 0.82, 0.5, vinyl('#d9a441', 0.6), -1.9, 0.41, -0.82, s); box(1.56, 0.06, 0.56, vinyl('#f1e6d4', 0.4), -1.9, 0.85, -0.82, s); for (let i = 0; i < 3; i++) { const d = box(0.44, 0.6, 0.03, vinyl('#e5b455', 0.6), -2.4 + i * 0.5, 0.42, -0.57, s); ball(0.026, vinyl('#6b4a2a', 0.4), 0.16, 0.18, 0.03, d); }
  const oven = box(0.62, 0.36, 0.36, vinyl('#efe7da', 0.45), -1.62, 1.07, -0.85, s, 0.05); card(0.36, 0.24, (x, w, h) => { x.fillStyle = '#2b2430'; x.fillRect(0, 0, w, h); }, -0.08, 0, 0.182, oven); card(0.13, 0.06, (x, w, h) => { x.fillStyle = '#0d1a14'; x.fillRect(0, 0, w, h); x.fillStyle = '#7dffb0'; x.font = `bold ${h * 0.86}px monospace`; x.textAlign = 'center'; x.fillText('11:07', w / 2, h * 0.8, w * 0.92); }, 0.21, 0.09, 0.183, oven, { glow: 1, px: 2400 });
  card(0.7, 0.8, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b2350'); g.addColorStop(1, '#3c4a86'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(w * 0.66, h * 0.3, w * 0.12, 0, 7); x.fill(); x.fillStyle = '#141a38'; for (let i = 0; i < 6; i++) { const b = h * (0.62 + rnd(i) * 0.2); x.fillRect(i * w / 6, b, w / 6 - 4, h); } x.fillStyle = '#f6c65b'; for (let i = 0; i < 9; i++) x.fillRect(rnd(i + 3) * w, h * (0.84 + rnd(i + 8) * 0.12), 8, 11); }, -0.62, 1.72, -1.085, s); for (const [w, h, x, y] of [[0.8, 0.05, -0.62, 2.13], [0.86, 0.06, -0.62, 1.30], [0.05, 0.86, -0.99, 1.72], [0.05, 0.86, -0.25, 1.72], [0.03, 0.8, -0.62, 1.72]]) box(w, h, 0.05, vinyl('#f1e6d4', 0.6), x, y, -1.07, s, 0.01);
  const lampL = group(-1.2, 2.6, 0.1, s); rod(0.008, 0.008, 0.36, '#2a2028', 0, -0.18, 0, lampL); lathe([[0.03, 0], [0.09, -0.02], [0.2, -0.16]], vinyl('#e2574c', 0.4, { side: THREE.DoubleSide }), 0, -0.34, 0, lampL); ball(0.055, new THREE.MeshBasicMaterial({ color: '#fff0c4' }), 0, -0.49, 0, lampL).castShadow = false;
  const pl = new THREE.PointLight('#ffc27a', 1.35, 4.5, 1.6); pl.position.set(-1.2, 2.0, 0.5); s.add(pl);
  const stool = group(-0.34, 0, 0.1, s); rod(0.23, 0.23, 0.05, vinyl('#b9784a', 0.6), 0, 0.92, 0, stool); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5, l = rod(0.02, 0.026, 0.92, vinyl('#a56840', 0.6), Math.cos(a) * 0.14, 0.46, Math.sin(a) * 0.14, stool); l.rotation.set(Math.sin(a) * 0.09, 0, -Math.cos(a) * 0.09); }
  const pot = soup ? soupPot() : plant(); pot.position.set(-0.34, 0.95, 0.1); s.add(pot);
  const pic = picture(s, 0.42, 0.52, (x, w, h) => { x.fillStyle = '#f7ecd8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d0665a'; x.lineWidth = 10; x.setLineDash([16, 10]); x.strokeRect(26, 26, w - 52, h - 52); x.fillStyle = '#b8463f'; x.textAlign = 'center'; x.font = `${h * 0.155}px Hand`; ['HOME', 'SWEET', 'HOME'].forEach((q, i) => x.fillText(q, w / 2, h * (0.29 + i * 0.18))); x.fillStyle = '#3f7d5d'; for (const k of [0.28, 0.5, 0.72]) { x.beginPath(); x.ellipse(w * k, h * 0.82, w * 0.07, h * 0.03, k * 4, 0, 7); x.fill(); } }, -0.095, 1.78, -0.48, '#e9c27a'); pic.rotation.y = -Math.PI / 2;
  // Her neighbour's front room
  const chair = group(1.72, 0, -0.55, s); box(0.95, 0.42, 0.7, vinyl('#4f9a94', 0.9), 0, 0.30, 0, chair, 0.12); box(0.95, 0.95, 0.24, vinyl('#4f9a94', 0.9), 0, 0.72, -0.3, chair, 0.12); for (const k of [-1, 1]) box(0.2, 0.62, 0.72, vinyl('#468b86', 0.9), k * 0.46, 0.38, 0, chair, 0.09); card(0.4, 0.3, (x, w, h) => { x.fillStyle = '#fff6e6'; x.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = i % 2 ? 0.47 : 0.42; x.lineTo(w / 2 + Math.cos(a) * w * r, h / 2 + Math.sin(a) * h * r); } x.fill(); x.fillStyle = '#4f9a94'; for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(w / 2 + Math.cos(i * 0.628) * w * 0.3, h / 2 + Math.sin(i * 0.628) * h * 0.3, w * 0.035, 0, 7); x.fill(); } }, 0, 1.0, -0.175, chair).material.transparent = true;
  const cal = card(0.44, 0.54, (x, w, h) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); x.fillStyle = '#d64545'; x.fillRect(0, 0, w, h * 0.24); x.fillStyle = '#fff'; x.font = `${h * 0.15}px Cap`; x.textAlign = 'center'; x.fillText('MARCH', w / 2, h * 0.175); x.lineWidth = 5; x.strokeStyle = '#d64545'; for (let i = 0; i < 20; i++) { const X = (i % 5 + 0.6) * w / 5.2, Y = h * (0.34 + Math.floor(i / 5) * 0.17); x.beginPath(); x.moveTo(X - 14, Y - 14); x.lineTo(X + 14, Y + 14); x.moveTo(X + 14, Y - 14); x.lineTo(X - 14, Y + 14); x.stroke(); } }, 0.62, 1.95, -1.08, s); void cal;
  picture(s, 0.36, 0.36, (x, w, h) => { x.fillStyle = '#bfe0e6'; x.fillRect(0, 0, w, h); x.fillStyle = '#f0b45a'; x.beginPath(); x.ellipse(w / 2, h * 0.7, w * 0.26, h * 0.24, 0, 0, 7); x.arc(w / 2, h * 0.42, w * 0.18, 0, 7); x.fill(); x.beginPath(); x.moveTo(w * 0.33, h * 0.36); x.lineTo(w * 0.36, h * 0.14); x.lineTo(w * 0.48, h * 0.27); x.moveTo(w * 0.67, h * 0.36); x.lineTo(w * 0.64, h * 0.14); x.lineTo(w * 0.52, h * 0.27); x.fill(); x.fillStyle = '#2a1c18'; x.fillRect(w * 0.42, h * 0.39, 14, 18); x.fillRect(w * 0.55, h * 0.39, 14, 18); }, 1.62, 1.98, -1.07, '#c99a3a');
  const lampR = group(1.12, 0, -0.75, s); rod(0.016, 0.016, 1.35, vinyl('#c99a3a', 0.35), 0, 0.68, 0, lampR); rod(0.13, 0.15, 0.03, vinyl('#c99a3a', 0.35), 0, 0.02, 0, lampR); lathe([[0.12, 0.3], [0.17, 0.12], [0.24, 0]], new THREE.MeshStandardMaterial({ color: '#ffe0b0', emissive: '#ffb45e', emissiveIntensity: 0.75, side: THREE.DoubleSide }), 0, 1.3, 0, lampR);
  const pr = new THREE.PointLight('#ffb070', 1.7, 4, 1.6); pr.position.set(1.0, 1.7, 0.4); s.add(pr);
  const her = person(HER), dol = person(DOL); s.add(her.root, dol.root); her.root.position.set(-1.02, 0, 0.12); dol.root.position.set(0.70, 0, 0.18);
  const spoon = her.take('r', group(), 'side', { r: 0.018, up: 0.02 }); pill(0.017, 0.34, vinyl('#c98d52', 0.7), 0, 0.12, 0, spoon); ball(0.06, vinyl('#c98d52', 0.7), 0, 0.33, 0, spoon, 1, 1.3, 0.45);
  const glass = dol.take('l', group(), 'wall', { r: 0.066, up: 0.09 }), clear = new THREE.MeshPhysicalMaterial({ color: '#d8f2f4', roughness: 0.08, transparent: true, opacity: 0.42, side: THREE.DoubleSide }); lathe([[0.062, 0], [0.066, 0.09], [0.078, 0.19]], clear, 0, 0, 0, glass).castShadow = false; rod(0.062, 0.062, 0.012, clear, 0, 0, 0, glass);
  return { s, her, dol, pot, pic, spoon, glass, wallL, wallR };
}

export function hall(S) {
  const s = S.world({ back: '#3a2a3a', key: '#ffe6c0', keyAt: [-1.6, 3.6, 4.2], keyPower: 3, fill: 0.36, rim: '#ff9d7a', rimAt: [2.5, 2.6, -1.4], rimPower: 1.6, room: 6 });
  card(1.6, 2.8, paper('#c9b27c', '#c2aa73', '#dcc897', dot), -1.42, 1.4, -0.5, s); card(1.6, 2.8, paper('#c9b27c', '#c2aa73', '#dcc897', dot), 1.42, 1.4, -0.5, s); box(1.3, 0.6, 0.06, vinyl('#c5ad76', 0.95), 0, 2.62, -0.53, s); card(5, 4, boards('#7a4a3c', '#6d4035'), 0, 0, 0.6, s).rotation.x = -Math.PI / 2;
  card(3, 2.8, paper('#d58a94', '#cd7f8b', '#eab3b3', rose), 0, 1.4, -2.3, s); for (const k of [-1, 1]) box(0.09, 2.36, 0.14, vinyl('#f1e6d4', 0.5), k * 0.64, 1.16, -0.5, s); box(1.37, 0.09, 0.14, vinyl('#f1e6d4', 0.5), 0, 2.32, -0.5, s);
  const hinge = group(0.59, 0, -0.52, s), door = box(1.18, 2.26, 0.06, vinyl('#3f7f9a', 0.5), -0.59, 1.14, 0, hinge); for (const y of [0.55, -0.5]) box(0.8, 0.75, 0.02, vinyl('#4a8dab', 0.5), 0, y, 0.035, door); ball(0.05, vinyl('#e0b34a', 0.25), -0.47, -0.05, 0.08, door); card(0.24, 0.16, (x, w, h) => { x.fillStyle = '#e0b34a'; x.fillRect(0, 0, w, h); x.fillStyle = '#4a3010'; x.font = `${h * 0.8}px Cap`; x.textAlign = 'center'; x.fillText('4B', w / 2, h * 0.78); }, 0, 0.72, 0.05, door);
  const her = person(HER), dol = person(DOL); s.add(her.root, dol.root); her.root.position.set(-0.55, 0, 0.75); dol.root.position.set(0.12, 0, -0.72);
  const muffin = her.take('r', group(), 'under'); lathe([[0.002, 0], [0.07, 0.002], [0.095, 0.11]], vinyl('#e7dcc6', 0.8), 0, 0, 0, muffin); mesh(new THREE.SphereGeometry(0.115, 30, 16, 0, 7, 0, 1.7), vinyl('#b9773a', 0.75), 0, 0.10, 0, muffin); for (let i = 0; i < 17; i++) { const a = i * 2.4, e = 0.25 + (i / 17) ** 0.6 * 1.2; ball(0.012 + rnd(i) * 0.005, vinyl('#3d3a7a', 0.4), Math.cos(a) * Math.sin(e) * 0.113, 0.10 + Math.cos(e) * 0.113, Math.sin(a) * Math.sin(e) * 0.113, muffin); }
  const book = dol.take('l', notebook(), 'edge', BOOK);
  return { s, her, dol, hinge, muffin, book };
}

function pages(S) {
  const s = S.world({ back: '#5a2f48', key: '#ffe6c0', keyAt: [-1.5, 3, 3.5], keyPower: 3.1, fill: 0.4, rimPower: 0.8 });
  card(4, 4, paper('#a34f73', '#9a496b', '#b9688a', rose), 0, 1, -0.4, s); const b = group(0, 1, 0, s); b.rotation.set(-0.12, 0, 0.05); box(1.30, 1.62, 0.07, vinyl('#6b3fa0', 0.6), 0, 0, -0.05, b);
  const rows = [['Mar 3', 'the boss.'], ['Mar 9', 'KEVIN.'], ['Mar 10', 'Kevin again.'], ['Mar 22', 'she sang. not bad'], ['Apr 2', 'KEVIN!!!'], ['Apr 14', 'the boss. the boss.'], ['May 1', 'told her LEAVE.'], ['', '(did not hear me)']];
  card(1.2, 1.52, (x, w, h) => { x.fillStyle = '#fff8e8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b8d2e6'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, h * (0.165 + i * 0.103)); x.lineTo(w, h * (0.165 + i * 0.103)); x.stroke(); } x.strokeStyle = '#e58a8a'; x.beginPath(); x.moveTo(w * 0.30, 0); x.lineTo(w * 0.30, h); x.stroke(); rows.forEach(([d, q], i) => { const y = h * (0.15 + i * 0.103); x.font = `${h * 0.066}px Hand`; x.fillStyle = '#a83232'; x.fillText(d, w * 0.045, y, w * 0.24); x.fillStyle = '#2f2a55'; x.fillText(q, w * 0.33, y, w * 0.63); }); }, 0, 0, 0.0, b, { px: 1100 });
  for (let i = 0; i < 11; i++) mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 24), vinyl('#d9d4df', 0.25, { metalness: 0.7 }), -0.5 + i * 0.1, 0.77, 0, b).rotation.y = Math.PI / 2;
  const him = group(9, 0, 0, s); // Kevin, in a frame, with his fish
  const k = person(KEV); k.root.position.set(0, -0.05, -0.15); him.add(k.root); card(1.9, 2.4, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fd0ea'); g.addColorStop(0.55, '#d9f0f2'); g.addColorStop(0.56, '#3f8fb0'); g.addColorStop(1, '#2f7898'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, 0, 1.4, -0.9, him);
  const f = vinyl('#c99a3a', 0.35); for (const [w, h, x, y] of [[1.42, 0.11, 0, 2.31], [1.42, 0.11, 0, 0.72], [0.11, 1.7, -0.66, 1.515], [0.11, 1.7, 0.66, 1.515]]) box(w, h, 0.12, f, x, y, 0.62, him, 0.03); for (const [w, h, x, y] of [[6, 3, 0, 3.86], [6, 3, 0, -0.83], [3, 1.7, -2.2, 1.515], [3, 1.7, 2.2, 1.515]]) box(w, h, 0.05, vinyl('#5f7f7a', 0.95), x, y, 0.56, him, 0.001);
  const fish = group(0, 0.97, 0.50, him); ball(0.17, vinyl('#7fa68f', 0.3), 0, 0, 0, fish, 2.1, 0.85, 0.5); ball(0.165, vinyl('#dfe8d6', 0.3), 0, -0.025, 0.006, fish, 2.0, 0.72, 0.5); const tail = mesh(new THREE.ConeGeometry(0.13, 0.2, 24), vinyl('#6b957d', 0.4), 0.42, 0, 0, fish); tail.rotation.z = Math.PI / 2; tail.scale.z = 0.3; ball(0.032, '#fff', -0.24, 0.03, 0.075, fish); ball(0.018, '#1a1418', -0.245, 0.03, 0.103, fish); fish.rotation.z = 0.06;
  k.pose({ hl: [-0.31, 1.0, 0.55], hr: [0.31, 1.02, 0.55], smile: 0.9, side: 0.6, shut: 0.36, cock: 1, brow: 0.2, roll: 0.12, yaw: 0.08 }); return { s, k };
}

export function office(S, kind) {
  const old = kind === 'old', s = S.world({ back: old ? '#6d7a80' : '#e9c9a0', key: old ? '#eef6ff' : '#fff0d0', keyAt: [-2, 4, 4], keyPower: old ? 2.6 : 3.4, fill: old ? 0.42 : 0.5, rim: old ? '#b9d2e0' : '#ffb36b', rimPower: 1.6 });
  card(5, 3, old ? paper('#8b979b', '#869296', '#8b979b', () => 0) : paper('#f0cf9c', '#ecc890', '#f6ddb4', dot), 0, 1.5, -1.1, s); card(5, 3, boards(old ? '#5b6266' : '#b9784a', old ? '#565d61' : '#ad6e42'), 0, 0, 0.4, s).rotation.x = -Math.PI / 2;
  box(1.9, 0.06, 0.6, vinyl(old ? '#a8adb0' : '#d9a06a', 0.5), 0.2, 0.78, -0.02, s); for (const x of [-0.65, 1.05]) box(0.07, 0.76, 0.5, vinyl(old ? '#7d8488' : '#c08a58', 0.6), x, 0.38, -0.02, s);
  const her = person({ ...HER, ...(old ? { top: '#77808c' } : { top: '#e2705a' }) }), boss = person(old ? BOSS : NICE); s.add(her.root, boss.root);
  if (old) { her.root.position.set(-0.5, 0, 0.72); boss.root.position.set(0.72, 0, -0.55); card(0.62, 0.62, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#d64545'; x.fillRect(0, 0, w, h * 0.26); x.fillStyle = '#fff'; x.font = `${h * 0.17}px Cap`; x.textAlign = 'center'; x.fillText('FRIDAY', w / 2, h * 0.195); x.fillStyle = '#2b2430'; x.font = `${h * 0.46}px Cap`; x.fillText('12', w / 2, h * 0.78); }, -0.62, 2.12, -1.08, s); }
  else { her.root.position.set(-0.60, 0, 0.35); boss.root.position.set(0.64, 0, 0.30); const p = plant(); p.position.set(0.95, 0.81, -0.1); s.add(p); card(0.9, 0.7, (x, w, h) => { x.fillStyle = '#bfe6f2'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (const [a, b, r] of [[0.3, 0.4, 0.1], [0.4, 0.36, 0.13], [0.52, 0.42, 0.1]]) { x.beginPath(); x.arc(w * a, h * b, w * r, 0, 7); x.fill(); } x.fillStyle = '#8cc08a'; x.fillRect(0, h * 0.75, w, h); }, -0.1, 2.12, -1.07, s); }
  const crate = group(0, 0, 0, her.body); if (old) { box(0.52, 0.34, 0.36, vinyl('#c4925a', 0.9), 0, 0.92, 0.46, crate, 0.01); box(0.54, 0.05, 0.38, vinyl('#b5824c', 0.9), 0, 1.08, 0.46, crate, 0.01); const m = rod(0.05, 0.05, 0.13, '#e2574c', -0.15, 1.15, 0.44, crate); void m; const p = plant(); p.scale.setScalar(0.5); p.position.set(0.14, 1.0, 0.44); crate.add(p); }
  return { s, her, boss };
}

/** Turn a held thing to face a fixed way in the room, whatever the hand is doing. */
export const still = (o, x = 0, y = 0, z = 0) => { if (o.userData.held) return; o.parent.updateWorldMatrix(true, false); const q = new THREE.Quaternion(); o.parent.getWorldQuaternion(q); o.quaternion.copy(q.invert()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))); };

// ── The film ──────────────────────────────────────────────────────────────
export function build(canvas, scale, L) {
  const S = stage(canvas, scale), flat = document.createElement('canvas'); flat.width = W * scale; flat.height = H * scale; const ctx = flat.getContext('2d');
  const F = flats(S), D = hall(S), P = pages(S), O = office(S, 'old'), N = office(S, 'new');
  const at = (i, word = 0) => L.lines[i].words[word].at, end = (i) => L.lines[i].at + L.lines[i].dur, T = L.T;
  /** How open a mouth is now, from the recording of line i. */
  const lips = (i, t) => { const l = L.lines[i], k = (t - l.at) * 24; if (k < 0 || k >= l.mouth.length - 1) return 0; const j = Math.floor(k); return clamp(mix(l.mouth[j], l.mouth[j + 1], k - j) * 0.95); }, say = (i, t) => ({ open: lips(i, t + 0.03), wide: shape(L.lines[i], t + 0.03) });
  const rant = (t) => clamp(0.42 + 0.45 * Math.sin(t * 21) * Math.sin(t * 7.3 + 1));
  const lid = (base) => base, idle = (t, n = 0) => ({ bob: Math.sin(t * 2.4 + n) * 0.006, roll: Math.sin(t * 1.1 + n) * 0.025 });
  const LISTEN = { turn: -0.10, yaw: -0.10, roll: -0.20, hl: [-0.56, 1.42, 0.12], sl: 0, hr: [0.30, 0.66, 0.16], fl: 0.75 };
  /** Reset what a shot may have hidden, then the shot sets what it needs. */
  const both = (t) => { for (const r of [F.her, F.dol, D.her, D.dol]) r.root.visible = true; F.pot.userData.sway(t); F.spoon.visible = true; F.glass.visible = true; F.her.root.position.set(-1.02, 0, 0.12); F.dol.root.position.set(0.70, 0, 0.18); F.pic.rotation.z = 0; };
  const knock = (t, t0) => { F.pic.rotation.z = shake(t - t0, 6, 5) * 0.16; };
  const toWall = (s, near) => [[mix(-2.5, -2.5 + near, ease(s, 0, 2.2)), 1.62, -0.05], [0, 1.60, -0.36], 36];

  const shots = [
    // 0 the rant
    [0, (s, t) => { both(t); F.her.pose({ ...idle(t), fr: 0.95, fl: 0.7, turn: 0.42, yaw: 0.18 + Math.sin(t * 5) * 0.06, pitch: 0.05 + Math.sin(t * 9) * 0.03, open: rant(t), smile: -0.35, frown: 0.9, shut: lid(0.2, t), lookX: 0.5, hr: [0.40, 1.18 + 0.16 * Math.abs(Math.sin(t * 7.5)), 0.36], hl: [-0.36, 0.78, 0.20], lean: 0.05 }); F.dol.root.visible = false; S.shoot(F.s, [mix(-0.42, -0.50, s / 2), 1.66, mix(4.5, 4.1, ease(s, 0, 2))], [-0.70, 1.34, 0], 31); }],
    [() => at(0, 5) - 0.05, (s, t) => { both(t); F.her.pose({ ...idle(t), fr: 0.95, fl: -0.7, turn: 0.45, yaw: 0.15, pitch: -0.05, roll: 0.1 * Math.sin(t * 6), open: rant(t), smile: -0.2, frown: 0.7, brow: 0.3, shut: lid(0.1, t), lookX: 0.4, hr: [0.44, 1.38 + 0.12 * Math.sin(t * 11), 0.30], hl: [-0.42, 1.2, 0.26] }); S.shoot(F.s, [-0.25 + s * 0.04, 1.42, 3.1], [-0.66, 1.34, 0.05], 36); }],
    // 1-2 the wall
    [() => at(1) - 0.05, (s, t) => { both(t); knock(t, at(2)); F.her.root.visible = false; F.dol.root.visible = false; S.shoot(F.s, ...toWall(s, 0.7)); }],
    [() => end(2) + 0.18, (s, t) => { both(t); const k = go(s - 0.15); F.her.pose({ fr: 0.95, fl: 0.1, turn: 0.25, yaw: mix(-0.1, 0.42, k), open: 0.12 + lips(3, t) * 0.5 * (t > at(3, 2) - 0.05), wide: 0.75, smile: -0.1, brow: 0.9, shut: lid(0.02, t * 0.4), lookX: mix(0.2, 0.85, go(s)), hr: [0.38, mix(1.2, 0.95, k), 0.38] }); S.shoot(F.s, [-0.70, 1.66, mix(3.5, 3.1, ease(s, 0, 2))], [-0.88, 1.33, 0], 31); }],
    [() => at(4) - 0.08, (s, t) => { both(t); knock(t, at(4)); F.pic.rotation.z += shake(t - at(4, 5), 6, 5) * 0.16; F.her.root.visible = false; F.dol.root.visible = false; S.shoot(F.s, [mix(-1.75, -1.35, ease(s, 0, 2.5)), 1.62, -0.18], [0, 1.62, -0.42], 36); }],
    [() => at(4, 3) - 0.04, (s, t) => { both(t); F.spoon.visible = s < 0; F.her.pose({ calm: 0.3, fl: -0.8, fr: -0.8, turn: 0.2, yaw: 0.28, open: 0.5 * go(s), wide: 0.7, smile: -0.35, brow: 1, shut: 0.0, lookX: 0.7, hl: [-0.2, 0.95, 0.3], hr: [0.2, 0.95, 0.3], pitch: 0.03 }); S.shoot(F.s, [-0.80, 1.66, mix(2.9, 2.6, s / 1.6)], [-0.92, 1.33, 0], 33); }],
    // 5-6 Dolores
    [() => at(5) - 0.05, (s, t) => { both(t); F.her.root.visible = false; F.glass.visible = false; const k = go(s - 0.2); F.dol.pose({ ...idle(t), fr: -0.5, turn: 0.05, yaw: 0.05, smile: 0.75, side: 0.4, shut: lid(0.32, t, 0.4), cock: k, lookX: 0, hr: [0.42, mix(0.7, 1.30, k), 0.34], sr: Math.sin(t * 9) * 0.35, hl: [-0.36, 0.64, 0.14] }); F.dol.root.position.set(0.92, 0, 0.15); S.shoot(F.s, [0.96, 1.62, mix(4.3, 3.8, ease(s, 0, 3))], [0.96, 1.36, 0], 33); }],
    [() => at(6) - 0.05, (s, t) => { both(t); F.dol.root.position.x = 0.80; F.dol.pose({ ...LISTEN, smile: 0.35, side: 0.5, shut: lid(0.55, t, 0.2), lookX: -0.3, brow: 0.4, pitch: Math.sin(t * 3.2) * 0.05 }); F.her.pose({ ...idle(t), turn: 0.45, yaw: 0.2, open: rant(t), smile: -0.3, frown: 0.8, hr: [0.40, 1.18 + 0.16 * Math.abs(Math.sin(t * 7.5)), 0.36], hl: [-0.36, 1.0, 0.26] }); still(F.glass, 0, 0, Math.PI / 2); S.shoot(F.s, [mix(-0.35, 0.02, ease(s, 0, 2.2)), 1.62, mix(9.2, 9.8, ease(s, 0, 2.2))], [-0.12, 1.22, 0], 29); }],
    // 7-12 the visit
    [() => at(7) - 0.05, (s, t) => { both(t); D.hinge.rotation.y = 0; D.dol.root.visible = false; D.her.root.position.set(-0.1, 0, 0.55); D.her.pose({ ...idle(t), fr: 0.55, turn: 0.12, yaw: 0.0, pitch: -0.04, smile: 0.25, wide: 1.25, open: 0, brow: 0.8, frown: -0.6, shut: lid(0.14, t), lookX: Math.sin(t * 2.6) * 0.45, hr: [0.24, 1.02, 0.46], hl: [-0.22, 0.98, 0.42] }); still(D.muffin); S.shoot(D.s, [0.05, 1.62, mix(5.0, 4.5, ease(s, 0, 2.4))], [0, 1.32, 0], 31); }],
    [() => at(8) - 0.05, (s, t) => { both(t); D.hinge.rotation.y = -1.75 * ease(s, -0.3, 0.45); D.book.visible = true; const k = go(s - 0.35); D.dol.pose({ ...idle(t), smile: 0.5, side: 0.4, shut: lid(0.4, t, 0.3), cock: 1, lookX: -0.35, yaw: -0.15, hl: [-0.24, mix(0.7, 1.05, k), 0.44], hr: [0.36, 0.7, 0.2] }); D.her.root.position.set(-0.72, 0, 1.25); D.her.pose({ turn: 2.7, yaw: 0.1, hr: [0.24, 1.0, 0.44] }); still(D.book, -0.15, -0.1, 0.06); S.shoot(D.s, [0.22, 1.62, mix(3.3, 2.95, ease(s, 0, 1.8))], [0.08, 1.34, -0.7], 33); }],
    [() => at(9) - 0.05, (s) => { S.shoot(P.s, [0, 0.95, mix(4.1, 3.7, ease(s, 0, 2.4))], [0, 0.70, 0], 33); }],
    [() => at(10) - 0.05, (s, t) => { both(t); D.hinge.rotation.y = -1.75; const k = ease(t, at(11) - 0.45, at(11)); D.dol.pose({ pitch: mix(0, -0.20, k), smile: mix(0.1, -0.35, k), ...say(11, t), shut: lid(mix(0.35, 0.46, k), t, 0.7), lookX: -0.12, lookY: mix(0, 0.35, k), yaw: -0.08, brow: k * 0.8, frown: k * 0.25, hl: [-0.24, 1.0, 0.44], hr: [0.36, 0.7, 0.2], roll: Math.sin(t * 1.5) * 0.02 }); D.her.root.visible = false; still(D.book, -0.15, -0.1, 0.06); S.shoot(D.s, [0.08, 1.62, mix(2.75, 2.2, ease(s, 0, 2.6))], [0.11, 1.30, -0.7], 33); }],
    [() => at(12) - 0.05, (s) => { S.shoot(P.s, [9, 1.52, mix(4.6, 4.2, ease(s, 0, 2.4))], [9, 1.22, 0], 33); }],
    // 13 Friday
    [() => at(13) - 0.05, (s, t) => { const w = s * 5.2; O.her.root.position.set(-0.52 + s * 0.12, Math.abs(Math.sin(w)) * 0.035, 0.72); O.her.pose({ turn: 0.45, yaw: -0.25, smile: 0.95, open: 0.25, shut: lid(0.42, t), brow: 0.4, roll: Math.sin(w) * 0.06, hl: [-0.30, 0.86, 0.44], hr: [0.30, 0.86, 0.44] }); O.boss.pose({ fl: -0.8, fr: -0.8, open: 0.75 * go(s - 0.3), wide: 0.8, smile: -0.4, brow: 1, shut: 0, lookX: -0.6, lookY: -0.1, yaw: -0.4, hl: [-0.42, 1.05, 0.2], hr: [0.42, 1.05, 0.2] }); S.shoot(O.s, [0.0, 1.66, mix(5.7, 5.3, ease(s, 0, 2))], [0.03, 1.36, 0], 31); }],
    // 14-15 nothing, then clapping
    [() => at(14) - 0.05, (s, t) => { both(t); F.dol.root.visible = false; F.spoon.visible = false; const k = go(s - 0.35); F.her.pose({ ...idle(t), turn: 0.35, yaw: 0.2, open: 0.35 + rant(t) * 0.5, smile: 1, brow: 0.9, shut: lid(0.1, t), lookX: 0.4, fl: -0.7, fr: -0.7, hl: [-0.42, mix(0.9, 1.62, k), 0.22], hr: [0.44, mix(0.9, 1.62, k), 0.30], bob: Math.abs(Math.sin(t * 7)) * 0.03 }); S.shoot(F.s, [-0.5, 1.68, mix(4.6, 4.2, ease(s, 0, 2))], [-0.72, 1.36, 0], 31); }],
    [() => at(14, 9) - 0.05, (s, t) => { both(t); F.her.root.visible = false; F.dol.root.visible = false; F.pot.userData.sway(t, 0.35); S.shoot(F.s, [-0.44, 1.40, mix(2.9, 2.35, ease(s, 0, 2.6))], [-0.34, 1.20, 0.1], 33); }],
    [() => at(15) - 0.05, (s, t) => { both(t); F.spoon.visible = false; F.dol.root.visible = false; F.her.pose({ turn: 0.2, yaw: mix(0, 0.38, go(s - 0.2)), smile: 0.1, wide: 0.8, brow: 0.8, shut: lid(0.05, t * 0.5), lookX: 0.8, hl: [-0.3, 0.9, 0.3], hr: [0.3, 0.9, 0.3] }); S.shoot(F.s, [-0.76, 1.66, mix(3.2, 2.9, s / 2)], [-0.94, 1.44, 0], 31); }],
    [() => at(15, 5) - 0.06, (s, t) => { both(t); F.glass.visible = false; const c = L.fx.clap.reduce((m, q) => Math.max(m, 1 - Math.min(1, Math.abs(t - q) / 0.24)), 0), gap = mix(0.24, 0.035, c * c); F.dol.pose({ ...idle(t), turn: -0.35, yaw: -0.15, smile: 0.7, side: 0.3, shut: lid(0.62, t, 0.5), brow: 0.5, lookX: -0.4, crisp: 1, fl: 0, fr: 0, hl: [-gap, 1.02, 0.42], hr: [gap, 1.02, 0.42], pitch: -0.06 * c }); F.her.pose({ turn: 0.55, yaw: 0.35, smile: ease(s, 1.2, 2.2) * 0.8, wide: 0.9, brow: 0.8, shut: lid(0.12, t), lookX: 0.7, hl: [-0.3, 0.8, 0.26], hr: [0.3, 0.8, 0.26] }); S.shoot(F.s, [mix(0.55, 0.0, ease(s, 1.6, 3.2)), 1.62, mix(5.2, 9.8, ease(s, 1.5, 3.3))], [mix(0.72, -0.12, ease(s, 1.5, 3.3)), mix(1.36, 1.22, ease(s, 1.5, 3.3)), 0], 29); }],
    // 16 the new job
    [() => at(16) - 0.05, (s, t) => { const k = go(s - 0.4); N.her.pose({ ...idle(t), turn: 0.3, yaw: 0.2, smile: 0.9, open: 0.15, shut: lid(0.2, t), brow: 0.5, lookX: 0.4, hr: [0.36, 0.8, 0.3], hl: [-0.36, 0.7, 0.2] }); N.boss.pose({ ...idle(t, 2), turn: -0.3, yaw: -0.15, smile: 1, open: 0.3 + 0.25 * Math.abs(Math.sin(t * 8)), shut: lid(0.3, t, 0.5), brow: 0.5, lookX: -0.4, hl: [-0.44, mix(0.8, 1.22, k), 0.36], hr: [0.36, 0.72, 0.2] }); S.shoot(N.s, [0.05, 1.64, mix(6.7, 6.2, ease(s, 0, 3.6))], [0.03, 1.34, 0], 31); }],
    // 17-19 the whisper
    [() => at(17) - 0.05, (s, t) => { both(t); F.spoon.visible = false; F.dol.root.visible = false; F.her.root.position.set(-0.96, 0, 0.12); F.her.pose({ turn: 0.50, yaw: 0.05, lean: 0.10, pitch: -0.06, open: 0.12 + 0.16 * Math.abs(Math.sin(t * 10)), wide: 0.7, smile: 0.4, brow: 0.7, shut: lid(0.3, t), lookX: 0.4, fr: 0, hr: [0.10, 1.34, 0.56], sr: 1.2, hl: [-0.3, 0.8, 0.26] }); S.shoot(F.s, [-0.40, 1.52, mix(3.5, 3.1, ease(s, 0, 3))], [-0.66, 1.34, 0.05], 33); }],
    [() => at(18) - 0.05, (s, t) => { both(t); F.her.root.visible = false; F.dol.root.visible = false; S.shoot(F.s, ...toWall(s, 0.75)); }],
    [() => at(19) - 0.12, (s, t) => { both(t); F.spoon.visible = false; F.dol.root.position.x = 0.80; F.dol.pose({ ...LISTEN, ...say(19, t), smile: 0.45 + 0.3 * ease(s, 0.8, 1.3), side: 0.3, shut: lid(0.5, t, 0.2), brow: 0.7, lookX: -0.4 }); const k = go(s - 0.75); F.her.pose({ turn: 0.45, yaw: 0.1, lean: mix(0.10, 0, k), smile: mix(0.2, 1, k), open: 0.35 * clamp(k) * (1 - ease(s, 1.7, 2.1)), brow: mix(0.6, 1, k), shut: lid(mix(0.3, 0.12, k), t), lookX: 0.7, hr: [mix(0.12, 0.34, k), mix(1.3, 0.8, k), 0.36], hl: [-0.3, 0.8, 0.26] }); still(F.glass, 0, 0, Math.PI / 2); S.shoot(F.s, [mix(0.45, 0.0, ease(s, 0.5, 1.7)), 1.62, mix(5.4, 9.8, ease(s, 0.5, 1.7))], [mix(0.56, -0.12, ease(s, 0.5, 1.7)), mix(1.40, 1.22, ease(s, 0.5, 1.7)), 0], 29); }],
  ].map(([a, draw]) => [typeof a === 'function' ? a() : a, draw]);

  return { T, canvas, flat, starts: shots.map((q) => q[0]), draw(t) {
    const i = shots.findLastIndex(([a]) => a <= t + 1e-6);
    play(S, shots[i][0], t, shots[i][1]); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(canvas, 0, 0, flat.width, flat.height); ctx.scale(scale, scale); captions(ctx, L.lines, t);
  } };
}
