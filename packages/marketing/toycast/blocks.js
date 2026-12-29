/** People and helpers built from boxes, for a two-character explainer: one asks, one shows. Same `.pose()` words as people.js. */
import { THREE, clamp, mix, vinyl, box, group } from './stage.js';
import { acted } from './act.js';

/** look: skin, hair, top, trousers, shoes. A square head with a square face, and hinged arms. */
export function blockPerson(look) {
  const o = { skin: '#e0a57e', hair: '#b4552d', top: '#7a4fa3', trousers: '#33405c', shoes: '#f2ece0', ...look }, root = group(), body = group(0, 0, 0, root), skin = vinyl(o.skin, 0.5, { as: 'skin' });
  for (const s of [-1, 1]) { box(0.17, 0.44, 0.19, vinyl(o.trousers, 0.62), s * 0.11, 0.31, 0, root, 0.02); box(0.18, 0.09, 0.27, vinyl(o.shoes, 0.6), s * 0.11, 0.045, 0.04, root, 0.02); }
  box(0.50, 0.54, 0.29, vinyl(o.top, 0.62), 0, 0.78, 0, body, 0.035); box(0.16, 0.08, 0.16, skin, 0, 1.07, 0, body, 0.01);
  const head = group(0, 1.38, 0, body); box(0.62, 0.60, 0.52, skin, 0, 0, 0, head, 0.045); for (const s of [-1, 1]) box(0.06, 0.13, 0.11, skin, s * 0.33, -0.02, 0, head, 0.02); box(0.075, 0.10, 0.07, skin, 0, -0.045, 0.285, head, 0.015);
  o.wear ? o.wear(head) : [[0, 0.34, 0, 0.68, 0.14, 0.58], [0, 0.10, -0.26, 0.68, 0.42, 0.08], [-0.2, 0.27, 0.27, 0.24, 0.13, 0.09], [0.06, 0.29, 0.275, 0.22, 0.10, 0.09], [0.25, 0.26, 0.265, 0.15, 0.14, 0.09], [-0.12, 0.44, 0.05, 0.26, 0.10, 0.3], [0.14, 0.45, -0.05, 0.22, 0.12, 0.26]].forEach(([x, y, z, w, h, d], i) => { box(w, h, d, vinyl(o.hair, 0.55), x, y, z, head, 0.025).rotation.z = i > 1 ? (i % 2 ? 0.08 : -0.07) : 0; });
  const eyes = [-1, 1].map((s) => { const g = group(s * 0.145, 0.055, 0.262, head); box(0.155, 0.155, 0.02, '#fffaf2', 0, 0, 0, g, 0.004); const p = box(0.075, 0.09, 0.02, '#17131a', 0, 0, 0.008, g, 0.004); box(0.024, 0.024, 0.02, '#ffffff', -0.02, 0.025, 0.004, p, 0.002); const l = box(0.17, 0.16, 0.03, skin, 0, 0.16, 0.012, g, 0.004); return { p, l }; });
  const brows = [-1, 1].map((s) => box(0.17, 0.04, 0.04, vinyl(o.hair, 0.55), s * 0.145, 0.185, 0.28, head, 0.008)), hole = box(0.17, 1, 0.02, '#3a1218', 0, -0.18, 0.262, head, 0.002), teeth = box(0.15, 0.03, 0.02, '#fffaf2', 0, -0.15, 0.268, head, 0.002), lip = [-1, 0, 1].map((k) => box(0.075, 0.028, 0.02, '#5a2420', k * 0.066, -0.18, 0.264, head, 0.004));
  const arms = [-1, 1].map((s) => { const a = group(s * 0.33, 1.0, 0, body); box(0.145, 0.30, 0.17, vinyl(o.top, 0.62), 0, -0.11, 0, a, 0.025); const f = group(0, -0.24, 0, a); box(0.135, 0.22, 0.155, vinyl(o.top, 0.62), 0, -0.08, 0, f, 0.025); box(0.13, 0.12, 0.14, skin, 0, -0.23, 0, f, 0.025); return { a, f }; });
  /** armL, armR: [swing forward, out to the side, elbow], in turns of a radian. */
  const self = { root, body, head, hold: arms.map((q) => q.f) }; acted(self, { lookX: 0, lookY: 0, shut: 0.1, squint: 0, brow: 0, frown: 0, open: 0, smile: 0.2, yaw: 0, pitch: 0, roll: 0, lean: 0, bow: 0, turn: 0, hop: 0, bob: 0, armL: [0, 0.08, 0.1], armR: [0, 0.08, 0.1] }, (e) => {
    const push = clamp(e.vhop ? Math.abs(e.vhop) * 0.03 : 0, 0, 0.12) - clamp(-e.hop * 2, 0, 0.14); root.scale.set(1 - push * 0.5, 1 + push, 1 - push * 0.5);
    root.rotation.y = e.turn; root.position.y = Math.max(0, e.hop); body.position.y = e.bob; body.rotation.set(e.bow, e.yaw * 0.28, -e.lean); head.scale.y = 1 + clamp(e.open) * 0.035; head.rotation.set(-e.pitch, e.yaw, -e.roll, 'YXZ');
    eyes.forEach(({ p: q, l }) => { q.position.set(clamp(e.lookX, -1, 1) * 0.038, clamp(e.lookY, -1, 1) * 0.03, 0.008); l.position.y = 0.16 - 0.155 * clamp(e.shut); }); brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = 0.185 + e.brow * 0.05; b.rotation.z = s * (e.frown * 0.35 - e.brow * 0.08); });
    const o2 = clamp(e.open); hole.visible = teeth.visible = o2 > 0.05; hole.scale.y = mix(0.03, 0.15, o2); hole.position.y = -0.165 - o2 * 0.045; teeth.position.y = -0.165 - 0.012; lip.forEach((q, i) => { q.visible = o2 <= 0.05; q.position.y = -0.18 + (i === 1 ? 0 : e.smile * 0.035); q.rotation.z = (i - 1) * e.smile * 0.35; });
    [e.armL, e.armR].forEach(([f, out, el], i) => { arms[i].a.rotation.set(-f, 0, (i ? 1 : -1) * out); arms[i].f.rotation.x = -el; });
  });
  /** Put hand i (0 left, 1 right) on a point of a thing, after pose(): the elbow bends to fit. Returns how far short the arm falls, which should be 0. */
  self.grip = (i, thing, x, y, z) => {
    const { a, f } = arms[i]; root.updateWorldMatrix(true, true); thing.updateWorldMatrix(true, false);
    const p = body.worldToLocal(thing.localToWorld(new THREE.Vector3(x, y, z))).sub(a.position), far = p.length(), d = clamp(far, 0.12, 0.469), el = Math.acos(clamp((d * d - 0.24 * 0.24 - 0.23 * 0.23) / (2 * 0.24 * 0.23), -1, 1));
    a.quaternion.setFromUnitVectors(new THREE.Vector3(0, -0.24 - 0.23 * Math.cos(el), 0.23 * Math.sin(el)).normalize(), p.normalize()); f.rotation.x = -el; return Math.max(0, far - d);
  };
  /** Fingers that close round a thing, drawn on the thing: a block on each side given, at x, reaching to the front at z. */
  self.fingers = (thing, spots) => { const g = group(0, 0, 0, thing); for (const [x, y, z, w = 0.045, h = 0.12, dd = 0.16] of spots) box(w, h, dd, skin, x, y, z, g, 0.015); return g; };
  return self.pose({});
}
/** The one who knows: a box with legs, two eyes that are only lines, and stubs that wave. Make it the app's own thing. */
export function helper({ color = '#5b7fd6', w = 0.86, h = 0.66 } = {}) {
  const root = group(), body = group(0, 0.52, 0, root), m = vinyl(color, 0.65); box(w, h, 0.6, m, 0, 0, 0, body, 0.05); for (const [x, z] of [[-0.3, 0.18], [0.3, 0.18], [-0.3, -0.18], [0.3, -0.18]]) box(0.10, 0.22, 0.10, m, x, 0.10, z, root, 0.02);
  const arm = [-1, 1].map((s) => { const g = group(s * w / 2, 0.02, 0.05, body); box(0.2, 0.14, 0.14, m, s * 0.09, 0, 0, g, 0.025); return g; }), eyes = [-1, 1].map((s) => { const g = group(s * 0.17, 0.09, 0.305, body); const up = [-1, 1].map((k) => { const b = box(0.075, 0.026, 0.02, '#17131a', k * 0.027, 0, 0, g, 0.004); b.rotation.z = -k * 0.75; return b; }); const dot = box(0.055, 0.12, 0.02, '#17131a', 0, 0, 0, g, 0.006); return { up, dot }; });
  /** happy: closed laughing eyes, or two dots that look. hop: off the ground. The box stretches on the way up and squashes when it lands. */
  const self = { root, body }; acted(self, { happy: 1, lookX: 0, shut: 0, open: 0, hop: 0, wave: 0, wave2: 0, turn: 0, lean: 0, bow: 0, yaw: 0, pitch: 0, roll: 0 }, (e) => {
    const push = clamp(Math.abs(e.vhop ?? 0) * 0.035, 0, 0.14) - clamp(-e.hop * 2.4, 0, 0.18); root.rotation.y = e.turn + e.yaw * 0.6; root.position.y = Math.max(0, e.hop); root.scale.set(1 - push * 0.6, 1 + push, 1 - push * 0.6); body.rotation.set(e.bow - e.pitch * 0.5, 0, -e.lean - e.roll * 0.5);
    eyes.forEach(({ up, dot }, i) => { const smile = e.happy > 0.5; up.forEach((u) => { u.visible = smile; }); dot.visible = !smile; dot.position.x = clamp(e.lookX, -1, 1) * 0.05; dot.scale.y = Math.max(0.12, 1 - e.shut); void i; }); arm[1].rotation.z = e.wave; arm[0].rotation.z = -e.wave2;
  });
  return self.pose({});
}
