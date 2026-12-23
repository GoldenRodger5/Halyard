/** Anyone from the drawn films as a solid body: takes the drawn pose, in drawn pixels, and stands in the kitchen with it. */
import { THREE, INK, V, paint, mesh, limb, lathe, ball, slab, many, put, clamp, mix, rnd } from './engine.js';
import { creature, hand, EGG, ONION, SKIN } from './cast.js';

export const U = 1 / 321;
const sackProf = (v) => (v < 0.012 ? 0.80 : v < 0.80 ? 1 - 0.10 * Math.sin(v * 3.6) : v < 0.86 ? mix(0.98, 0.62, (v - 0.80) / 0.06) : v < 0.985 ? mix(0.62, 0.92, (v - 0.86) / 0.14) : 0.90) * (v < 0.0005 || v > 0.9995 ? 0.001 : 1);
const SACK = { w: 255, h: 620, prof: sackProf, eye: 0.55, er: 72, gap: 72, mouth: 0.33, face: 270 };
const BRUNO = { ...EGG, w: 268, h: 650, eye: 0.60, er: 74, gap: 74, mouth: 0.36, brow: 36 };
const CAST = { pip: { k: EGG, skin: SKIN.pip, legs: 1, base: 1120, sh: 0.40 }, bruno: { k: BRUNO, skin: ['#b5683a', '#8f4a28', '#dc9462'], legs: 1, base: 1120, sh: 0.40 }, onion: { k: { ...ONION, face: 300 }, skin: SKIN.onion, base: 1190, sh: 0.32 }, sack: { k: SACK, skin: ['#efe0bf', '#d2b88d', '#fff6de'], base: 1200, sh: 0.40 } };
/** The clean side a knife leaves: rings, on whatever is left at x = cut. */
export const RINGS = (y, z, r0) => `float cr = sqrt(${y} * ${y} + ${z} * ${z}) / ${r0}; base = vec3(1., .89, .94); if (cr < .27) base = vec3(1., .61, .77); for (int i = 0; i < 4; i++) { float q = .27 + float(i) * .235; if (abs(cr - q) < .022) base = vec3(.85, .28, .55); } if (cr > .955) base = vec3(.69, .14, .42); dark = base * vec3(.84, .70, .84); light = base;`;
const square = (g) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), r = Math.hypot(x, z) || 1, k = 1 / Math.pow(Math.abs(x / r) ** 5 + Math.abs(z / r) ** 5, 0.2); a.setXYZ(i, x * k * 0.93, a.getY(i), z * k * 0.72); } g.computeVertexNormals(); return g; };

export function doll(who, scene, layer = 0) {
  const { k, skin, legs: walks, base, sh } = CAST[who], bend = { uBend: { value: 0 }, uTall: { value: k.h * U }, uCut: { value: 99 } }, o = { layer, line: 12, bend };
  if (who === 'onion') { o.code = 'float A = atan(vO.x, vO.z), g = abs(fract(A * 2.2282) - .5); if (g < .035 && vO.y < 1.45 && abs(A) > .95) { base = mix(base, light, .8); dark = mix(dark, vec3(.36, .04, .27), .9); }'; o.cutface = `{ float yy = vO.y / uTall - .35, w = uCut / ${(k.w * U).toFixed(4)}, rr = sqrt(max(.01, 1. - w * w)); if (vO.x > uCut - .02 && length(vec2(yy / .36, vO.z / ${(k.w * U).toFixed(4)})) < rr) { id += .37; ${RINGS('(yy / .36)', `(vO.z / ${(k.w * U).toFixed(4)})`, 'rr')} n = normalize(mix(n, uSun, .5)); } }`; }
  if (who === 'bruno') o.code = 'if (vO.y < .42 + .04 * cos(atan(vO.x, vO.z) * 3.)) { base = vec3(1.); dark = vec3(.80, .76, .92); light = base; id += .3; }';
  if (who === 'sack') { o.shape = square; o.under = (G) => { G.font = '92px Lilita'; G.textAlign = 'center'; G.fillStyle = '#c4a676'; G.fillText('FLOUR', 512, 640 - 0.075 * 640); }; }
  const root = new THREE.Group(), tilt = new THREE.Group(), squash = new THREE.Group(); scene.add(root); root.add(tilt); tilt.add(squash);
  const c = creature(k, skin, o); squash.add(c.g);
  const red = paint('#e8403a', '#a81f33', '#ff8d78', { layer, line: 9, bend: { ...bend, uCut: { value: 99 } }, side: THREE.DoubleSide }), loose = [], add = (m) => { loose.push(m); return m; };
  const band = (a, b, fat = 0.03) => { const pts = []; for (let i = 0; i <= 8; i++) { const v = a + (b - a) * i / 8; pts.push([c.r(v) + (who === 'sack' ? 0.10 : 0.012) + fat * Math.sin(Math.PI * i / 8), v * c.h]); } const g = lathe(pts, 64); mesh(who === 'sack' ? square(g) : g, red, c.g); };
  let knot, tails; if (who === 'pip') { band(0.795, 0.87); knot = add(mesh(ball(0.105, 14), paint('#e8403a', '#a81f33', null, { layer, line: 9 }), scene)); tails = [0, 1].map(() => add(limb(scene, '#e8403a', 0.085, 0.05, { layer, line: 9, dark: '#a81f33' }))); }
  if (who === 'sack') band(0.825, 0.865, 0.05);
  const sprout = who === 'onion' ? [[-0.4, 0.30], [-0.1, 0.44], [0.22, 0.38], [0.5, 0.26]].map(([a, l]) => { const m = add(limb(scene, '#e7b25a', 0.045, 0.03, { line: 8, dark: '#b9803a' })); m.a = a; m.l = l; return m; }) : [];
  const arms = [-1, 1].map((s) => ({ s, l: add(limb(scene, INK, 0.05, 0.05, { layer, line: 3 })), h: add(hand(scene, s, layer)) }));
  const shoes = walks ? [-1, 1].map((s) => { const f = add(new THREE.Group()); scene.add(f); mesh(new THREE.SphereGeometry(0.2, 20, 14, 0, 6.2832, 0, Math.PI / 2).scale(0.78, 0.85, 1.35).translate(0, 0, 0.09), paint('#e8403a', '#a81f33', '#ff8d78', { layer, line: 9 }), f); mesh(slab(0.33, 0.07, 0.56, 0.16, 0.02).translate(0, -0.05, 0.09), paint('#fff3e2', '#cdb6d8', null, { layer, line: 7 }), f); return { s, f, l: add(limb(scene, INK, 0.05, 0.05, { layer, line: 3 })) }; }) : [];
  const jets = [-1, 1].map((s) => ({ s, l: add(limb(scene, '#7fdcff', 0.05, 0.1, { layer, line: 9, dark: '#58bdee' })) })), drops = add(many(ball(1, 10), paint('#d6f6ff', '#8fd8f5', null, { layer, line: 6 }), 14, scene));
  const up = V(0, 1, 0), self = {
    who, c, root, arms, at: null, show(v) { root.visible = v; loose.forEach((m) => { m.visible = v; }); },
    /** x, z on the counter; s = size; p the drawn pose; t; mouth 0..1; o: turn, yaw, reach {l, r}: world points, y0, eye */
    set(x, z, s, p, t, open, q = {}) {
      self.show(true); const sq = clamp(p.sq, -0.32, 0.36), lift = q.y ?? (base - p.y) * U * s, stand = walks && !p.seated ? 0.374 * s : 0;
      root.position.set(x, lift + stand, z); root.rotation.set(0, q.yaw ?? 0, 0); root.scale.setScalar(s); tilt.rotation.set(q.pitch ?? 0, 0, -p.rot);
      const w = (1 - 0.62 * sq) * p.wide; squash.scale.set(w, 1 + sq, w); bend.uBend.value = p.bend; bend.uCut.value = p.cut ? p.cut * c.w : 99; c.turn(q.turn ?? 0); c.g.visible = true;
      c.face({ ...p, mw: p.mw }, open * (p.loud ?? 1)); root.updateMatrixWorld(true);
      const curl = (a, b, d) => { const y = b, an = p.bend * y / c.h; return V(Math.sin(an * 0.5) * y + a * Math.cos(an), y * Math.cos(an * 0.35) - a * Math.sin(an), d).applyMatrix4(c.g.matrixWorld); }, flat = (a, b, d) => V(a, b, d).applyMatrix4(root.matrixWorld);
      /** a place on the front of the body: u, v as in the drawing, `out` further towards us */
      const at = self.at = (u, v, out = 0) => { const r = k.prof(clamp(v, 0.001, 0.999)) * (who === 'sack' ? 0.8 : 1), d = Math.sqrt(Math.max(0, r * r - u * u)); return curl(u * c.w, v * c.h, d * c.w * (who === 'sack' ? 0.9 : 1) + out); };
      if (knot) { const a0 = 2.0 + (q.turn ?? 0), r = c.r(0.83) * 1.05; const kp = curl(Math.sin(a0) * r, 0.83 * c.h, Math.cos(a0) * r); knot.position.copy(kp); knot.scale.setScalar(s); tails.forEach((m, i) => { const f = Math.sin(t * 5 + i * 1.9) * 0.05 + 0.25 * p.rot + 0.9 * (p.sq), e = kp.clone().add(V(0.40 - 0.06 * i, (i ? -0.20 : 0.16) + f, -0.10).multiplyScalar(s)); m.material.uniforms.uR.value.set(0.085 * s, 0.05 * s); m.bend(kp, kp.clone().add(V(0.2, (i ? -0.02 : 0.10) + f * 0.4, -0.03).multiplyScalar(s)), e); }); }
      for (const m of sprout) { m.material.uniforms.uR.value.set(0.045 * s, 0.03 * s); m.bend(curl(m.a * 0.12, 1.94, 0), curl(m.a * 0.25, 1.98 + m.l * 0.6, 0), curl(m.a * 0.9 + 0.05 * Math.sin(t * 6 + m.a * 9), 1.96 + m.l, 0.04)); }
      for (const a of arms) {
        const h = a.s < 0 ? p.lh : p.rh, side = a.s > 0 && p.cut ? Math.min(p.cut, k.prof(sh)) : k.prof(sh), from = curl(a.s * side * c.w * 0.95, sh * c.h, 0.03), r = k.prof(clamp(h[1], 0.02, 0.98)) + 0.10, d = Math.sqrt(Math.max(0, r * r - h[0] * h[0])) * c.w * (who === 'sack' ? 0.85 : 1);
        const to = (a.s < 0 ? q.reach?.l : q.reach?.r) ?? curl(h[0] * c.w, h[1] * c.h, Math.max(d, 0.16) + 0.08), len = to.distanceTo(from) / s, sag = Math.max(0.06, 0.80 - len) * 0.5;
        const el = (a.s < 0 ? q.reach?.el : q.reach?.er) ?? from.clone().add(to).multiplyScalar(0.5).add(V(a.s * sag * 0.9, -sag * 0.75, 0.05).multiplyScalar(s)); a.l.material.uniforms.uR.value.setScalar(0.05 * s); a.l.bend(from, el, to);
        a.h.position.copy(to); a.h.scale.setScalar(s * 0.95); a.h.quaternion.setFromUnitVectors(up, to.clone().sub(el).normalize()); const g = (a.s < 0 ? p.lg : p.rg) ?? 'open'; a.h.show(g === 'hip' ? 'fist' : g);
        if (q.eye) { const l = q.eye.clone().sub(to).applyQuaternion(a.h.quaternion.clone().invert()); a.h.rotateY(Math.atan2(l.x, l.z)); }
      }
      for (const f of shoes) { const vis = !p.seated; f.f.visible = f.l.visible = vis; if (!vis) continue; const hip = curl(f.s * 0.26, 0.10, 0), foot = flat(f.s * 0.21 + (p.floor ? 0 : 0), 0.09 - 0.374 + (q.step?.[f.s < 0 ? 0 : 1] ?? 0), 0.02 + (q.step ? 0.1 : 0)); f.l.material.uniforms.uR.value.setScalar(0.05 * s); f.l.bend(hip, hip.clone().add(foot).multiplyScalar(0.5).add(V(f.s * 0.05, 0, 0.12).multiplyScalar(s)), foot.clone().add(V(0, 0.08 * s, 0))); f.f.position.copy(foot); f.f.scale.setScalar(s); f.f.quaternion.copy(root.quaternion); f.f.rotateY(f.s * 0.35); }
      // Tears: a drawn parabola is exactly a bent tube
      const n = p.tear > 0.01 ? p.tear : 0, X = k.gap + k.er * 0.55; for (const j of jets) { j.l.visible = n > 0.04; if (!j.l.visible) continue; const e = Math.min(1.45, 0.30 + n * 1.1), P = (u) => V(j.s * 175 * u * U, (210 * u * n - 330 * u * u) * U, 0.34 * u), p0 = at(j.s * X / k.w, k.eye - 0.02, 0.02), g = (u) => p0.clone().add(P(u).applyQuaternion(root.quaternion).multiplyScalar(s)); const mid = p0.clone().add(V(j.s * 175 * e / 2 * U, 210 * n * e / 2 * U, 0.17 * e).applyQuaternion(root.quaternion).multiplyScalar(s)), end = g(e); end.y = Math.max(end.y, 0.03); j.l.material.uniforms.uR.value.set((0.045 + 0.008 * Math.sin(t * 34)) * s, (0.105 + 0.022 * Math.sin(t * 34 + 2)) * s); j.l.bend(p0, mid, end); j.end = end; }
      for (let i = 0; i < 14; i++) { const j = jets[i % 2], f = (t * 2.3 + rnd(i)) % 1; if (n > 0.3 && j.end) { const a = rnd(i + 5) * 6.28; put(drops, i, j.end.x + Math.cos(a) * 0.45 * f * s, j.end.y + (0.9 * f - 1.2 * f * f) * s * (0.5 + rnd(i + 9)), j.end.z + Math.sin(a) * 0.45 * f * s, 0.055 * s * (1 - f * 0.7)); } else put(drops, i, 0, -50, 0, 0.001); }
      return self;
    } };
  self.show(false); return self;
}
