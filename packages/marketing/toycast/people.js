/**
 * The cast. `person(look)` builds one toy; `.pose(p)` puts it in an attitude. Faces lie on the head's own
 * surface, so a mouth stays on the cheek when the head turns.
 */
import { THREE, V, clamp, mix, rnd, made, vinyl, mesh, ball, rod, pill, lathe, group, segs } from './stage.js';
import { acted } from './act.js';

const A = 0.5, B = 0.5, C = 0.44; // half width, half height, half depth of a head
const wide = (y) => A * (1 - 0.13 * (y / B) - 0.05 * (y / B) ** 2);
/** How far forward the face is at x, y. */
const face = (x, y) => C * Math.sqrt(Math.max(0.0001, 1 - (x / wide(y)) ** 2 - (y / B) ** 2));
const onFace = (x, y, out = 0) => { const e = 0.004, z = face(x, y), n = V(-(face(x + e, y) - z) / e, -(face(x, y + e) - z) / e, 1).normalize(); return V(x, y, z).addScaledVector(n, out); };

function headShape(grow = 0) {
  const g = new THREE.SphereGeometry(1, segs(72, 12), segs(56, 9)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) * B; p.setXYZ(i, p.getX(i) * wide(y) * (1 + grow), y * (1 + grow), p.getZ(i) * C * (1 + grow)); }
  g.computeVertexNormals(); return g;
}
/** Combed hair: a shell over the head whose lower edge is `line(angle)` (0 is the face, 1 the crown), with grooves that run down it. */
function hairShell(line, { thick = 0.075, comb = 34, deep = 0.02, part = 0, lift = 0.05 } = {}) {
  const N = segs(260, 26), M = segs(60, 9), g = new THREE.BufferGeometry(), pos = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const a = i / N * Math.PI * 2 - Math.PI, k = j / M, hang = clamp((1 - k) / 0.14), el = mix(Math.PI / 2, Math.asin(clamp(line(a), -0.98, 0.98)), k), y = Math.sin(el), c = Math.cos(el), x = Math.sin(a) * c, z = Math.cos(a) * c;
    const off = Math.atan2(x - part, z + 0.35), groove = Math.abs(Math.sin(off * comb / 2 + 2.2 * y + 0.5 * Math.sin(off * 5))) ** 0.6;
    const t = Math.sqrt(1 - (1 - hang) ** 2) * (thick + lift * Math.max(0, y)) + (groove - 0.6) * deep * hang - (j === M ? 0.03 : 0);
    pos.push(x * (wide(y * B) + t), y * (B + t), z * (C + t));
    if (i < N && j < M) { const q = i * (M + 1) + j, r = q + M + 1; idx.push(q, q + 1, r, r, q + 1, r + 1); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function twist(r, turns = 5, deep = 0.09) {
  const g = new THREE.SphereGeometry(r, segs(120, 11), segs(80, 8)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), a = Math.atan2(v.x, v.z), k = 1 - deep + deep * 1.6 * Math.abs(Math.sin(a * turns / 2 + v.y / r * 3.4)) ** 0.6; p.setXYZ(i, v.x * k, v.y * k * 0.9, v.z * k); }
  g.computeVertexNormals(); return g;
}

/** The mouth: `open` 0..1, `smile` -1..1, `wide` around 1, `side` a smirk. Teeth on top, tongue below, lips round it. */
function mouth(parent, lip, y0) {
  const N = 36, M = 16, geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * (M + 1) * 3), col = new Float32Array(pos.length), idx = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const hole = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0, parent); hole.castShadow = false; hole.frustumCulled = false;
  const line = mesh(new THREE.BufferGeometry(), vinyl(lip, 0.35), 0, 0, 0, parent); line.castShadow = false;
  const dark = new THREE.Color('#3a0f1c'), teeth = new THREE.Color('#fff8ee'), tongue = new THREE.Color('#e2606c'), c = new THREE.Color();
  return ({ open = 0, smile = 0.2, wide: w = 1, side = 0, x: dx = 0 }) => {
    const half = 0.115 * w * (1 - 0.22 * open * (smile < 0.35 ? 1 : 0)), gap = 0.20 * open, up = [], down = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N * 2 - 1, corner = smile * 0.075 * (u * u) + side * 0.045 * u, arch = Math.sqrt(Math.max(0, 1 - u * u));
      const top = y0 + corner + arch * gap * 0.22 - smile * 0.02, low = y0 + corner - arch * gap * 0.80 - smile * 0.02;
      up.push([u * half + dx, top]); down.push([u * half + dx, low]);
      for (let j = 0; j <= M; j++) { const band = Math.min(0.034, (top - low) * 0.5), yy = j <= 4 ? top - band * j / 4 : mix(top - band, low, j === 5 ? 0.012 : (j - 5) / (M - 5)), k = clamp((top - yy) / (top - low + 1e-6)), q = onFace(u * half + dx, yy, 0.0035), o = (i * (M + 1) + j) * 3; q.toArray(pos, o); c.copy(j <= 4 && open > 0.22 ? teeth : k > 0.68 && Math.abs(u) < 0.62 && open > 0.3 ? tongue : dark); c.toArray(col, o); }
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); hole.visible = open > 0.03;
    const ring = open > 0.03 ? [...up, ...down.slice(1, -1).reverse()] : up, pts = ring.map(([x, y]) => onFace(x, y, 0.004));
    line.geometry.dispose(); line.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, open > 0.03), open > 0.03 ? 72 : 36, open > 0.03 ? 0.0105 : 0.0125, 8, open > 0.03);
    line.userData.ends ??= [ball(0.0125, vinyl(lip, 0.35), 0, 0, 0, parent), ball(0.0125, vinyl(lip, 0.35), 0, 0, 0, parent)];
    line.userData.ends.forEach((e, i) => { e.visible = open <= 0.03; e.position.copy(pts[i ? pts.length - 1 : 0]); });
  };
}

const irises = new Map();
/** Dark at the rim, light where the lamp comes through at the bottom, and fine rays. */
function irisOf(color) {
  if (!irises.has(color)) {
    const c = document.createElement('canvas'), w = 512, h = 64; c.width = w; c.height = h; const x = c.getContext('2d'), base = new THREE.Color(color), css = (q) => '#' + base.clone().lerp(new THREE.Color(q > 0 ? '#ffcf8a' : '#0d0509'), Math.abs(q)).getHexString();
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, css(-0.8)); g.addColorStop(0.4, css(-0.1)); g.addColorStop(0.72, css(-0.88)); g.addColorStop(1, css(-0.92)); x.fillStyle = css(0); x.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) { x.globalAlpha = 0.10 + rnd(i) * 0.25; x.fillStyle = css(rnd(i + 9) > 0.45 ? 0.5 : -0.5); x.fillRect(i * 3 + rnd(i + 3) * 3, 0, 1.6, h); } x.globalAlpha = 0.55; const low = x.createRadialGradient(w * 0.25, h * 0.6, 4, w * 0.25, h * 0.6, w * 0.2); low.addColorStop(0, css(0.62)); low.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = low; x.fillRect(0, 0, w, h); x.globalAlpha = 1; x.fillStyle = g; x.globalCompositeOperation = 'multiply'; const rim = x.createLinearGradient(0, h, 0, 0); rim.addColorStop(0, '#120810'); rim.addColorStop(0.16, '#5a4a50'); rim.addColorStop(0.36, '#fff'); x.fillStyle = rim; x.fillRect(0, 0, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = THREE.RepeatWrapping; irises.set(color, new THREE.MeshStandardMaterial({ map: t, roughness: 0.18 }));
  }
  return irises.get(color);
}

function eye(parent, x, y, iris, lid, lashes) {
  const R = 0.118, g = group(0, 0, 0, parent); g.position.copy(onFace(x, y, -0.052)); g.rotation.y = x * 0.55;
  ball(R, vinyl('#fffaf2', 0.22), 0, 0, 0, g);
  const look = group(0, 0, 0, g), cap = (r, a, m) => { const q = mesh(new THREE.SphereGeometry(r, 36, 16, 0, Math.PI * 2, 0, a), m, 0, 0, 0, look); q.rotation.x = Math.PI / 2; q.castShadow = false; return q; };
  cap(R * 1.006, 0.60, irisOf(iris)); cap(R * 1.012, 0.34, vinyl('#120a10', 0.12));
  const shine = ball(0.019, new THREE.MeshBasicMaterial({ color: '#fff' }), -0.034, 0.042, R * 0.94, g), glint = ball(0.008, new THREE.MeshBasicMaterial({ color: '#cfdcff' }), 0.036, -0.036, R * 0.97, g); shine.castShadow = glint.castShadow = false;
  const half = new THREE.SphereGeometry(R * 1.075, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), top = group(0, 0, 0, g), low = group(0, 0, 0, g);
  mesh(half, vinyl(lid, 0.5, { as: 'skin', bump: 0, side: THREE.DoubleSide }), 0, 0, 0, top);
  const edge = mesh(new THREE.TorusGeometry(R * 1.08, 0.0095, 8, 48, Math.PI), vinyl('#22141c', 0.5), 0, 0, 0, top); edge.rotation.x = Math.PI / 2;
  if (lashes) for (const k of [0.30, 0.52, 0.76]) { const s = Math.sign(x), a = Math.PI / 2 - s * (Math.PI / 2 - k), l = pill(0.0075, 0.045, vinyl('#22141c', 0.5), Math.cos(a) * R * 1.2, 0.012, Math.sin(a) * R * 1.2, top); l.rotation.set(0.5, 0, -s * 1.0); }
  mesh(half, vinyl(lid, 0.5, { as: 'skin', bump: 0, side: THREE.DoubleSide }), 0, 0, 0, low).rotation.x = Math.PI;
  return ({ lookX = 0, lookY = 0, shut = 0.25, squint = 0, tilt = 0 }) => { look.rotation.set(-lookY * 0.5, lookX * 0.55, 0); shine.position.set(-0.034 + lookX * 0.03, 0.042 + lookY * 0.02, R * 0.94); glint.position.set(0.036 + lookX * 0.03, -0.036 + lookY * 0.02, R * 0.96); top.rotation.set(mix(-1.15, 0.30, clamp(shut)), 0, tilt * Math.sign(x)); low.rotation.set(mix(1.25, 0.10, clamp(squint)), 0, 0); };
}

const UP = V(0, 1, 0);
const between = (m, a, b) => { m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); };
function arm(parent, side, sleeve, skin, thick, from = [0.235, 1.0, 0], o2 = {}) {
  const u = 0.25, f = 0.25, cloth = o2.food ? vinyl(sleeve, 0.45, { as: 'skin' }) : vinyl(sleeve, 0.85, { as: 'knit' }), flesh = vinyl(skin, 0.5, { as: 'skin' }), up = pill(thick, u, cloth, 0, 0, 0, parent), fore = pill(thick * 0.97, f * 0.72, cloth, 0, 0, 0, parent), cuff = mesh(new THREE.TorusGeometry(thick * 0.86, thick * 0.32, 12, 30), cloth, 0, 0, 0, parent);
  const hand = group(0, 0, 0, parent); ball(0.088, flesh, 0, 0.045, 0, hand, 0.95, 1, 0.72); const fingers = [];
  for (let i = 0; i < 4; i++) { const q = group((i - 1.5) * 0.041, 0.095 - Math.abs(i - 1.4) * 0.009, 0.008, hand), long = i === 3 ? 0.8 : 1; pill(0.0255, 0.026 * long, flesh, 0, 0.018, 0, q); const tip = group(0, 0.036 * long, 0, q); pill(0.0245, 0.024 * long, flesh, 0, 0.016, 0, tip); fingers.push([q, tip, i - 1.5]); }
  const th = pill(0.029, 0.05, flesh, -side * 0.088, 0.055, 0.025, hand); th.rotation.z = side * 0.75;
  const root = V(side * from[0], from[1], from[2]);
  /** to: where the hand is, from the feet up. spin: turn of the hand round the forearm. curl: 0 a flat hand, 1 a fist, below 0 spread wide. moving: how fast the hand goes, so it trails its wrist. */
  return (to, spin = 0, bend = 0, curl = 0.3, moving = null, grip = null) => {
    const goal = V(...to), d = goal.clone().sub(root), len = Math.min(d.length(), u + f - 0.004), dir = d.normalize(), wrist = root.clone().addScaledVector(dir, len);
    const a = (u * u - f * f + len * len) / (2 * len), h = Math.sqrt(Math.max(0, u * u - a * a)), pole = V(side * 0.9, -0.7, -0.35 + bend), off = pole.sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize(), elbow = root.clone().addScaledVector(dir, a).addScaledVector(off, h);
    between(up, root, elbow); between(fore, elbow, wrist); const fd = wrist.clone().sub(elbow).normalize(); cuff.position.copy(wrist).addScaledVector(fd, -0.03); cuff.quaternion.setFromUnitVectors(V(0, 0, 1), fd);
    fingers.forEach(([q, tip, k]) => { const c = clamp(curl + Math.abs(k) * 0.05); q.rotation.set(0.08 + c * 1.25, 0, -k * (0.10 + 0.16 * clamp(-curl) - 0.06 * c)); tip.rotation.x = 0.10 + c * 1.35; }); th.rotation.z = side * (0.75 - 0.35 * clamp(curl) + 0.35 * clamp(-curl)); th.rotation.x = 0.5 * clamp(curl);
    hand.position.copy(wrist); if (grip) { // a hand on a thing is turned by the thing, not by the arm
      hand.quaternion.copy(grip.q); fingers.forEach(([q, tip, k]) => { q.rotation.set(grip.a, 0, -k * 0.05); tip.rotation.x = grip.b; }); th.rotation.set(grip.thumb ?? 0.55, 0, side * 0.45); return hand; }
    th.rotation.y = 0; const at = fd.clone(); if (moving) { const v = V(...moving).multiplyScalar(-0.16); v.clampLength(0, 0.62); at.add(v).normalize(); }
    hand.quaternion.setFromUnitVectors(UP, at).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin)); return hand;
  };
}

// ── Holding things ────────────────────────────────────────────────────────
/** Where a hand touches what it holds, in the hand: just below the fingers, on the skin of the palm. */
const PALM = V(0, 0.082, 0.058), REACH = 0.492;
/** A hand whose fingers point along f and whose palm looks along p. */
const turned = (f, p) => { const y = f.clone().normalize(), z = p.clone().addScaledVector(y, -p.dot(y)).normalize(), x = y.clone().cross(z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
/** How far the two finger joints bend so they lie on something round of radius r. */
const wraps = new Map(), wrap = (r) => { const key = Math.round(r * 500); if (!wraps.has(key)) { const cy = PALM.y, cz = PALM.z + r, R = r + 0.022, off = (y, z) => Math.hypot(y - cy, z - cz) - R; let a = 0, b = 0; while (a < 1.9 && off(0.092 + 0.050 * Math.cos(a), 0.008 + 0.050 * Math.sin(a)) > 0.004) a += 0.02; const y = 0.092 + 0.036 * Math.cos(a), z = 0.008 + 0.036 * Math.sin(a); while (b < 1.7 && off(y + 0.050 * Math.cos(a + b), z + 0.050 * Math.sin(a + b)) > 0.002) b += 0.02; wraps.set(key, { a, b }); } return wraps.get(key); };
/**
 * The ways to hold something in one hand. Each gives the hand (f, p), the bend of the fingers and where the thing's own
 * origin is, seen from the touch, in body directions (x its left to right, y up, z out of the chest). s is -1 for the left hand.
 *   edge   a book, a clipboard, a letter: { h, t }, held by the middle of its lower edge, fingers up the front
 *   phone  { h, t }: its back in the palm, the screen to whoever holds it
 *   side   a mug, a bottle, a glass, a spoon, a pen: { r, up }: the hand round it, `up` from its origin to where it is held
 *   under  a muffin, a plate: { }: on the open palm
 *   wall   a glass against the plaster: { r, up }: lying in the palm, its mouth to the wall
 */
const WAYS = {
  edge: (s, { h = 0.38, t = 0.045 }) => ({ f: V(0, 0, 1), p: V(0, 1, 0), a: 1.42, b: 0.20, at: V(0, h / 2, -0.013 - t / 2) }),
  phone: (s, { h = 0.32, t = 0.024 }) => ({ f: V(-s * 0.12, 1, 0), p: V(0, 0, -1), a: 0.10, b: 0.22, at: V(0, h / 2 - 0.085, -t / 2) }),
  side: (s, { r = 0.07, up = 0.1 }) => ({ f: V(0, 0, 1), p: V(-s, 0, 0), ...wrap(r), at: V(-s * r, -up, 0) }),
  under: () => ({ f: V(0, 0.10, 1), p: V(0, 1, 0), a: 0.02, b: 0.16, at: V(0, 0, 0.0) }),
  wall: (s, { r = 0.07, up = 0.1 }) => ({ f: V(0, 0, 1), p: V(0, 1, 0), ...wrap(r), at: V(-s * up, r, 0), turn: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -s * Math.PI / 2) }),
};

export const FOOD_REST = { hl: [-0.62, 0.22, 0.16], hr: [0.62, 0.22, 0.16] }, REST = { hl: [-0.36, 0.60, 0.10], hr: [0.36, 0.60, 0.10] };
/**
 * look: skin, blush, iris, lid, lip, brow, hair (a function that dresses the head), top, trousers, shoes, sleeve,
 * glasses, freckles, lashes, earring, age (lines beside the mouth), collar
 * In a pose, besides what the names say: fl and fr are how far the hands close (0 flat, 1 a fist, -1 spread), and act.js explains raw, crisp and calm.
 */
export function person(look) {
  const o = { skin: '#d98f63', blush: '#e0604f', iris: '#5b3a22', lip: '#b8434a', brow: '#3b2218', top: '#3f7d5d', trousers: '#46608c', shoes: '#f4ead9', thick: 0.082, ...look };
  const drops = [], HY = o.food ? 0.62 : 1.60, root = group(), body = group(0, 0, 0, root), head = group(0, HY, 0, body), skin = o.food?.skin ?? vinyl(o.skin, 0.5, { as: 'skin' }), knit = (c) => vinyl(c, 0.85, { as: 'knit' });
  if (o.food) for (const s of [-1, 1]) { pill(0.036, 0.10, vinyl(o.skin, 0.5), s * 0.16, 0.12, 0, root); ball(0.075, vinyl(o.shoes ?? o.skin, 0.5), s * 0.17, 0.045, 0.04, root, 0.95, 0.6, 1.4); }
  else {
  for (const s of [-1, 1]) { pill(0.098, 0.30, vinyl(o.trousers, 0.85), s * 0.125, 0.33, 0, root); ball(0.12, vinyl(o.shoes, 0.5), s * 0.135, 0.075, 0.05, root, 0.95, 0.66, 1.4); }
  lathe(o.shape ?? [[0.002, 0.42], [0.25, 0.43], [0.30, 0.50], [0.285, 0.72], [0.265, 0.92], [0.20, 1.06], [0.11, 1.12], [0.002, 1.13]], knit(o.top), 0, 0, 0, body).scale.z = 0.82;
  o.wear?.(body); rod(0.092, 0.105, 0.14, skin, 0, 1.13, 0, body);
  }
  mesh(headShape(), skin, 0, 0, 0, head);
  if (!o.food) for (const s of [-1, 1]) { ball(0.085, skin, s * 0.50, -0.04, 0.0, head, 0.55, 1.05, 0.85); ball(0.045, vinyl(o.blush, 0.7), s * 0.525, -0.04, 0.03, head, 0.5, 1, 0.8); if (o.earring) { const g = group(s * 0.525, -0.135, 0.02, head), r = mesh(new THREE.TorusGeometry(0.05, 0.011, 10, 30), vinyl(o.earring, 0.25, { metalness: 0.6 }), 0, -0.05, 0, g); r.rotation.y = 0.9; drops.push({ at: g, hz: 2.1, damp: 0.12, k: 2.2 }); } }
  if (o.nose !== null) ball(0.068, vinyl(o.nose ?? o.blush, 0.36, { as: 'skin' }), 0, -0.045, face(0, -0.045) + 0.022, head, 1.1, 0.92, 0.9);
  // Blush is a soft stain, so it is drawn on the skin and not stuck to it
  const stain = document.createElement('canvas'); stain.width = stain.height = 128; const q = stain.getContext('2d'), gr = q.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);
  const stainMat = new THREE.MeshStandardMaterial({ color: o.blush, alphaMap: undefined, map: new THREE.CanvasTexture(stain), transparent: true, depthWrite: false, roughness: 0.6 });
  const patch = (cx, cy, r, m, out) => { const g = new THREE.PlaneGeometry(2, 2, 14, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) onFace(cx + p.getX(i) * r, cy + p.getY(i) * r * 0.8, out).toArray(p.array, i * 3); g.computeVertexNormals(); const k = mesh(g, m, 0, 0, 0, head); k.castShadow = false; return k; };
  for (const s of [-1, 1]) patch(s * 0.265, -0.135, 0.125, stainMat, 0.002);
  if (o.freckles) for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, k = ball(0.0085, vinyl(o.freckles, 0.7), 0, 0, 0, head, 1, 1, 0.4); k.position.copy(onFace(s * (0.18 + (i >> 1) * 0.036), -0.10 - [0, 0.035, 0.008, 0.045, 0.012][i >> 1], 0)); k.castShadow = false; }
  if (o.age) for (const s of [-1, 1]) for (const [x0, y0, x1, y1] of [[0.155, -0.10, 0.195, -0.215], [0.36, 0.05, 0.405, 0.075], [0.36, 0.02, 0.41, 0.015]]) { const c = new THREE.CatmullRomCurve3([0, 0.5, 1].map((k) => onFace(s * (mix(x0, x1, k) + Math.sin(k * Math.PI) * 0.012), mix(y0, y1, k), 0))); mesh(new THREE.TubeGeometry(c, 14, 0.005, 6), vinyl(o.age, 0.7), 0, 0, 0, head).castShadow = false; }
  const eyes = [-1, 1].map((s) => eye(head, s * 0.165, 0.075, o.iris, o.lid ?? o.skin, o.lashes)), say = mouth(head, o.lip, -0.235);
  const brows = [-1, 1].map((_s) => { const c = new THREE.CatmullRomCurve3([-1, 0, 1].map((k) => V(k * 0.082, -k * k * 0.018, -k * k * 0.012))), b = mesh(new THREE.TubeGeometry(c, 16, o.browThick ?? 0.018, 10), vinyl(o.brow, 0.8), 0, 0, 0, head); for (const k of [-1, 1]) ball(o.browThick ?? 0.018, vinyl(o.brow, 0.8), k * 0.082, -0.018, -0.012, b); return b; });
  if (o.glasses) for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.152, 0.014, 14, 56), vinyl(o.glasses, 0.25), s * 0.172, 0.045, 0.455, head); r.rotation.y = s * 0.20; const l = pill(0.010, 0.30, vinyl(o.glasses, 0.25), s * 0.40, 0.09, 0.27, head); l.rotation.x = Math.PI / 2; l.rotation.z = s * 0.55; }
  if (o.glasses) { const b = pill(0.012, 0.035, vinyl(o.glasses, 0.25), 0, 0.075, 0.475, head); b.rotation.z = Math.PI / 2; }
  const hair = o.hair?.(head); if (hair?.length) drops.push(...hair);
  const from = o.food ? [0.44, 0.50, 0.05] : undefined, armL = arm(body, -1, o.sleeve ?? o.top, o.skin, o.thick, from, o), armR = arm(body, 1, o.sleeve ?? o.top, o.skin, o.thick, from, o), hold = { l: null, r: null };
  head.userData.head = o.food ? 0.5 : 0.62; const items = [], tip = new THREE.Quaternion(), eul = new THREE.Euler();
  const self = { root, body, head, hold }; let two = null; acted(self, { lookX: 0, lookY: 0, shut: 0.25, squint: 0, tilt: 0, brow: 0, frown: 0, open: 0, smile: 0.2, wide: 1, side: 0, yaw: 0, pitch: 0, roll: 0, lean: 0, turn: 0, bob: 0, bow: 0, lift: 0, cock: 0, fl: 0.3, fr: 0.3, sl: 0, sr: 0, ...(o.food ? FOOD_REST : REST) }, (e) => {
    body.rotation.set(e.bow, o.food ? 0 : e.yaw * 0.10, -e.lean); body.scale.set(1 - e.bob * 0.4, 1 + e.bob, 1 - e.bob * 0.4); root.rotation.y = e.turn;
    head.rotation.set(-e.pitch, e.yaw, -e.roll, 'YXZ'); head.position.y = HY + e.lift; const give = clamp(e.open) * 0.030 + clamp(e.brow, -1, 1) * 0.010; head.scale.set(1 - give * 0.55, 1 + give, 1);
    eyes.forEach((f) => f(e)); say(e);
    brows.forEach((b, i) => { const s = i ? 1 : -1, y = 0.262 + e.brow * 0.062 - e.frown * 0.022 + (i ? e.cock ?? 0 : 0) * 0.05; b.position.copy(onFace(s * 0.168, y, 0.012)); b.rotation.set(-0.5, s * 0.30, s * (-e.brow * 0.10 + e.frown * 0.34 - 0.04)); });
    const grips = [null, null];
    if (e.grab) grips.splice(0, 2, ...e.grab.hands.map((h) => h.grip));
    for (const it of items) if (it.obj.visible && !(e.grab)) { tip.setFromEuler(eul.set(...(e['tip' + it.side] ?? it.tip))); grips[it.side === 'l' ? 0 : 1] = { ...it.grip, q: tip.clone().multiply(it.grip.q) }; }
    hold.l = armL(e.hl, e.sl, e.bl, e.fl, e.vl, grips[0]); hold.r = armR(e.hr, e.sr, e.br, e.fr, e.vr, grips[1]);
    if (e.grab?.obj) { const [a, b] = e.grab.hands, m = V().addVectors(hold.l.position, hold.r.position).multiplyScalar(0.5), n = V().addVectors(a.wrist, b.wrist).multiplyScalar(0.5); e.grab.obj.position.copy(e.grab.at).add(m).sub(n); }
  });
  self.soft.push(...drops); self.pose({});
  /**
   * Put a thing in a hand and leave it there: `take('l', book, 'edge', { h: 0.38 })`. While it is visible the hand is shut round it; hidden, the hand is free.
   * In a pose hl and hr still say where the hand is, and tipl or tipr [x, y, z] tilt hand and thing together.
   */
  self.take = (side, obj, way, size = {}) => { const s = side === 'l' ? -1 : 1, w = WAYS[way](s, size), q = turned(w.f, w.p), back = q.clone().invert(), spot = group(0, 0, 0, hold[side]); spot.position.copy(PALM).add(w.at.clone().applyQuaternion(back)); spot.quaternion.copy(back); if (w.turn) spot.quaternion.multiply(w.turn); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.userData.held = true; spot.add(obj); items.push({ side, obj, top: way === 'edge' ? size.h ?? 0.38 : 0, tip: size.tip ?? [0, 0, 0], grip: { q, a: w.a, b: w.b, thumb: w.thumb } }); return obj; };
  /** Two hands on something round, r wide where they hold it and `up` above its foot. a: 0.2 from both sides, 1 from behind it. Pulled closer if the arms are too short. */
  const both = (at, { r = 0.13, up = 0.12, a = 0.22 }) => { const c = V(...at), hands = () => [-1, 1].map((s) => { const p = V(-s * Math.cos(a), 0, Math.sin(a)), g = turned(V(s * Math.sin(a), 0, Math.cos(a)), p); const touch = c.clone().add(V(0, up, 0)).addScaledVector(p, -r); return { wrist: touch.sub(PALM.clone().applyQuaternion(g)), grip: { q: g, ...wrap(r) } }; });
    let h = hands(); for (let i = 0; i < 60 && h.some((q, k) => q.wrist.distanceTo(V((k ? 1 : -1) * 0.235, 1, 0)) > REACH); i++) { c.lerp(V(0, 0.80 - up, 0.34), 0.05); h = hands(); } return { at: c, hands: h }; };
  /** A pot in both arms: `carry(pot, { r, up })`; then `at: [x, y, z]` in a pose is where its foot is, from the feet of whoever carries it. Hidden, both hands are free. */
  self.carry = (obj, size = {}) => { body.add(obj); two = { obj, size }; return obj; };
  const act = self.pose, rest0 = REST;
  /** `pull: { world: [x, y, z], r, up, a }` is two hands on something that stands or is held elsewhere. */
  self.pose = (p) => { let g = null; if (!p.high) for (const it of items) if (it.top && it.obj.visible) { const k = 'h' + it.side, h = p[k] ?? rest0[k]; p = { ...p, [k]: [h[0], Math.min(h[1], 1.10 - it.top), h[2]] }; } // a book never covers the mouth, unless the pose says high
    if (p.pull) { const w = V(...p.pull.world).sub(root.position), t = -(p.turn ?? 0); g = both([w.x * Math.cos(t) + w.z * Math.sin(t), w.y, -w.x * Math.sin(t) + w.z * Math.cos(t)], { a: 0.8, ...p.pull }); } else if (two && two.obj.visible && two.obj.parent === body) g = { ...both(p.at ?? [0, 0.56, 0.42], two.size), obj: two.obj }; return act(g ? { ...p, grab: g, hl: g.hands[0].wrist.toArray(), hr: g.hands[1].wrist.toArray() } : p); };
  return self;
}

// ── Hair and hats, each a function that dresses a head ────────────────────
export const messyBun = (color) => (h) => {
  const m = vinyl(color, 0.55); mesh(hairShell((a) => 0.80 - 1.30 * clamp((Math.abs(a) - 0.55) / 0.95) ** 1.3 + 0.03 * Math.sin(a * 3 + 1), { part: 0.12 }), m, 0, 0, 0, h);
  const top = group(0.04, 0.44, -0.09, h), b = mesh(twist(0.235, 7, 0.13), m, 0.01, 0.16, -0.01, top); b.rotation.set(0.3, 0.4, -0.2); const t = mesh(new THREE.TorusGeometry(0.125, 0.035, 12, 32), vinyl('#e9a13b', 0.7), -0.005, 0.035, 0, top); t.rotation.x = Math.PI / 2 + 0.25;
  for (const [x, y, z, a, l] of [[-0.10, 0.74, -0.05, 0.7, 0.13], [0.20, 0.73, -0.06, -0.8, 0.12], [0.06, 0.80, -0.14, 0.1, 0.10]]) { const s = pill(0.022, l, m, x - 0.04, y - 0.44, z + 0.09, top); s.rotation.z = a; }
  const loose = []; for (const s of [-1, 1]) { const lock = group(s * 0.40, 0.20, 0.27, h), from = lock.position; loose.push({ at: lock, hz: 1.9, damp: 0.16, k: 1.6 }); const c = new THREE.CatmullRomCurve3([V(s * 0.40, 0.20, 0.27), V(s * 0.475, 0.02, 0.24), V(s * 0.455, -0.17, 0.23), V(s * 0.49, -0.29, 0.20)].map((q) => q.sub(from))); mesh(new THREE.TubeGeometry(c, 30, 0.021, 10), m, 0, 0, 0, lock); ball(0.021, m, s * 0.09, -0.49, -0.07, lock); }
  return [{ at: top, hz: 2.5, damp: 0.2, k: 1.3 }, ...loose];
};
export const rollers = (color, plastic) => (h) => {
  const m = vinyl(color, 0.6), p = vinyl(plastic, 0.4), pin = vinyl('#f6efe2', 0.4); mesh(hairShell((a) => 0.82 - 1.25 * clamp((Math.abs(a) - 0.6) / 0.95) ** 1.3, { thick: 0.045, comb: 26 }), m, 0, 0, 0, h);
  const put = (az, el, len) => { const g = group(0, 0, 0, h), y = Math.sin(el), c = Math.cos(el), n = V(Math.sin(az) * c, y, Math.cos(az) * c); g.position.set(n.x * (wide(y * B) + 0.075), y * (B + 0.085), n.z * (C + 0.075)); g.quaternion.setFromUnitVectors(V(0, 0, 1), n); const r = rod(0.082, 0.082, len, m, 0, 0, 0, g); r.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const e = mesh(new THREE.TorusGeometry(0.076, 0.017, 10, 30), p, s * len / 2, 0, 0, g); e.rotation.y = Math.PI / 2; } for (const k of [-0.5, 0, 0.5]) { const b = mesh(new THREE.TorusGeometry(0.083, 0.008, 8, 30), p, k * len * 0.62, 0, 0, g); b.rotation.y = Math.PI / 2; } };
  put(0, 0.72, 0.30); put(0, 1.18, 0.32); put(Math.PI, 1.25, 0.30); put(Math.PI, 0.75, 0.30); for (const s of [-1, 1]) { put(s * 0.92, 0.74, 0.21); put(s * 1.45, 0.42, 0.2); put(s * 2.1, 0.72, 0.22); put(s * 1.5, 0.98, 0.18); } void pin;
};
export const shortHair = (color, quiff = 0.06) => (h) => { mesh(hairShell((a) => 0.80 - 0.95 * clamp((Math.abs(a) - 0.6) / 0.9) ** 1.2, { thick: 0.07, comb: 30, part: -0.3, lift: quiff }), vinyl(color, 0.55), 0, 0, 0, h); };
export const bob = (color) => (h) => { mesh(hairShell((a) => 0.70 - 1.60 * clamp((Math.abs(a) - 0.6) / 0.6) ** 1.1, { thick: 0.10, comb: 40, part: 0.2, lift: 0.06 }), vinyl(color, 0.5), 0, 0, 0, h); };

// ── Food that talks: a head with arms and feet. The skin is painted by position, so it bends with nothing. ─
const painted = (draw, rough, w = 1024, h = 512) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return made(new THREE.MeshPhysicalMaterial({ map: t, roughness: rough, clearcoat: 0.35, clearcoatRoughness: 0.35 }), 'skin', 2); };
export const onion = () => ({ skin: '#a34a78', top: '#a34a78', blush: '#c04a78', lip: '#6b2147', brow: '#5a1c3c', iris: '#6b3f22', lid: '#a9527f', nose: null, thick: 0.034, browThick: 0.024, food: { skin: painted((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7d2a55'); g.addColorStop(0.45, '#bb6a94'); g.addColorStop(0.8, '#d9a3bd'); g.addColorStop(1, '#8c3a62'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const X = i / 90 * w + rnd(i) * 9; x.strokeStyle = i % 3 ? `rgba(110,28,72,${0.18 + rnd(i + 5) * 0.3})` : 'rgba(255,226,240,.32)'; x.lineWidth = 1.5 + rnd(i + 8) * 5; x.beginPath(); x.moveTo(X, 0); x.bezierCurveTo(X + 6, h * 0.3, X - 6, h * 0.7, X, h); x.stroke(); } }, 0.28) },
  hair: (h0) => { const h = group(0, 0.45, 0, h0); lathe([[0.15, 0], [0.085, 0.07], [0.045, 0.17], [0.055, 0.25], [0.02, 0.29]], vinyl('#c98f6a', 0.7), 0, 0, 0, h); for (let i = 0; i < 6; i++) { const s = pill(0.008, 0.10, vinyl('#b67a50', 0.8), Math.cos(i) * 0.03, 0.29, Math.sin(i) * 0.03, h); s.rotation.set(Math.sin(i * 2) * 0.5, 0, Math.cos(i * 2) * 0.5); } return [{ at: h, hz: 3, damp: 0.16, k: 0.8 }]; } });
export const tomato = () => ({ skin: '#c9392b', top: '#c9392b', blush: '#e2503a', lip: '#7a1a16', brow: '#5a1512', iris: '#4a3018', lid: '#c23a2c', nose: null, thick: 0.034, browThick: 0.024, food: { skin: painted((x, w, h) => { x.fillStyle = '#d5402e'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(120,150,50,.55)'); g.addColorStop(0.16, 'rgba(230,120,50,.25)'); g.addColorStop(0.4, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { x.fillStyle = 'rgba(255,190,150,.18)'; x.fillRect(rnd(i) * w, rnd(i + 0.5) * h, 2.5, 2.5); } }, 0.18) },
  hair: (h) => { for (let i = 0; i < 6; i++) { const a = i * 1.047, c = new THREE.QuadraticBezierCurve3(V(0, 0.50, 0), V(Math.cos(a) * 0.16, 0.56, Math.sin(a) * 0.16), V(Math.cos(a) * 0.31, 0.44, Math.sin(a) * 0.28)); mesh(new THREE.TubeGeometry(c, 12, 0.026, 8), vinyl('#3f7d3a', 0.7), 0, 0, 0, h); } pill(0.03, 0.10, vinyl('#4d8a40', 0.7), 0.01, 0.58, 0, h).rotation.z = -0.25; } });
