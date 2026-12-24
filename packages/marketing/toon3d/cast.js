/** The kitchen's people in three dimensions, wearing the faces of flat/pip/cartoon.js. */
import { THREE, INK, V, paint, colour, mesh, limb, lathe, ball, solid, slab, clamp, mix, rnd, wrapUv, SUN } from './engine.js';

const U = 1 / 321; // one drawn pixel in film units: Pip's body is 610 px and 1.9 units tall
// ── Faces: drawn flat, wrapped on ─────────────────────────────────────────
const LINE = 13, FW = 1024, FH = 640;
function faceMaker(k, skin, extra) {
  const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH; const G = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.colorSpace = THREE.NoColorSpace; tex.premultiplyAlpha = false; tex.wrapS = THREE.RepeatWrapping;
  const line = (w = LINE, c = INK) => { G.strokeStyle = c; G.lineWidth = w; G.lineJoin = G.lineCap = 'round'; G.stroke(); };
  const oval = (x, y, a, b, r = 0) => { G.beginPath(); G.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b), r, 0, 7); };
  let last = '';
  const draw = (p, open) => {
    const key = JSON.stringify([p.lx, p.ly, p.lid, p.lidB, p.ba, p.bh, p.br, p.smile, p.mw, p.tear, open].map((v) => +(v ?? 0).toFixed(3))); if (key === last) return; last = key;
    G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, FW, FH); extra?.(G, line, oval);
    const R = k.er; G.translate(FW / 2 + 16 * p.lx, FH - k.eye * FH - 8 * p.ly);
    for (const s of [-1, 1]) {
      const lid = clamp(s < 0 ? p.lid : p.lid + (p.lidB ?? 0)); G.save(); G.translate(s * k.gap, 0); const sc = 1 + 0.06 * s * p.lx; G.scale(sc, sc);
      oval(0, 0, R, R * 1.12); G.fillStyle = '#fff'; G.fill(); G.save(); oval(0, 0, R, R * 1.12); G.clip();
      if (p.tear > 0) { oval(0, R * 1.25, R * 1.1, R * 0.55); G.fillStyle = '#7fdcff'; G.fill(); }
      const r = R * 0.35 * (p.pup ?? 1), x = p.lx * R * 0.46 - s * R * 0.14, y = -p.ly * R * 0.5 + lid * R * 0.18;
      oval(x, y, r, r * 1.12); G.fillStyle = INK; G.fill(); oval(x + r * 0.35, y - r * 0.42, r * 0.3, r * 0.3); G.fillStyle = '#fff'; G.fill();
      if (lid > 0.02) { G.save(); G.rotate(s * p.ba * 0.5); G.beginPath(); G.rect(-R * 2, -R * 3, R * 4, mix(-R * 1.2, R * 1.15, lid) + R * 3); G.fillStyle = skin[1]; G.fill(); line(); G.restore(); }
      G.restore(); oval(0, 0, R, R * 1.12); line();
      if (k.lash) for (const a of [0.15, 0.5]) { const e = [s * R * Math.cos(a), -R * 1.12 * Math.sin(a) * (lid > 0.6 ? 0.1 : 1)]; G.beginPath(); G.moveTo(...e); G.lineTo(e[0] + s * 26, e[1] - 20); line(11); }
      G.restore();
      const w = R * 0.92; G.save(); G.translate(s * k.gap, -R * (1.32 + 0.45 * p.bh + (s > 0 ? 0.45 * (p.br ?? 0) : 0))); G.rotate(s * p.ba); G.beginPath(); G.moveTo(-w * 0.62, 5); G.quadraticCurveTo(0, -20, w * 0.62, 5); line(k.brow ?? 25); G.restore();
    }
    G.translate(0, (k.eye - k.mouth) * FH);
    const w = R * (0.80 + 0.2 * open) * (p.mw ?? 1), o = open * R * 1.2, sm = p.smile * R * 0.5;
    if (o < 7) { G.beginPath(); G.moveTo(-w * 0.62, -sm * 0.7); G.quadraticCurveTo(0, sm * 1.5, w * 0.62, -sm * 0.7); line(); }
    else { const shape = () => { G.beginPath(); G.moveTo(-w, -sm * 0.8); G.quadraticCurveTo(0, sm * 0.5 - o * 0.25, w, -sm * 0.8); G.bezierCurveTo(w * 0.95, o * 1.35 + 8, -w * 0.95, o * 1.35 + 8, -w, -sm * 0.8); G.closePath(); };
      shape(); G.fillStyle = '#5a0b2c'; G.fill(); G.save(); shape(); G.clip(); oval(w * 0.1, o * 1.12, w * 0.62, o * 0.55); G.fillStyle = '#ff5d73'; G.fill(); G.beginPath(); G.roundRect(-w * 0.72, -o * 0.45 - sm * 0.3, w * 1.44, o * 0.55 + sm * 0.12, 10); G.fillStyle = '#fff'; G.fill(); G.restore(); shape(); line(); }
    tex.needsUpdate = true;
  };
  return { tex, draw };
}
export const FACE = { lx: 0, ly: 0, lid: 0, lidB: 0, ba: 0, bh: 0, br: 0, smile: 0.3, mw: 1, pup: 1 };

/** A round body with a face that can slide around it: `turn` is where the face looks, in radians, apart from the body. */
export function creature(k, skin, o = {}) {
  const h = k.h * U, w = k.w * U, pts = [];
  for (let i = 0; i <= 40; i++) { const v = 0.5 - 0.5 * Math.cos(Math.PI * i / 40); pts.push([Math.max(0.0001, k.prof(v)) * w, v * h]); }
  const face = faceMaker(k, skin, o.under), turn = { value: 0 }, wide = (k.face ?? 205) * 2 * Math.PI / FW;
  const mat = paint(skin[0], skin[1], skin[2], { map: face.tex, thr: 0.0, spec: 0.72, rim: 0.0, line: o.line ?? 11, layer: o.layer ?? 0, uniforms: { uTurn: turn }, head: `uniform float uTurn; vec2 faceUv(){ float a = atan(vO.x, vO.z) - uTurn; a = mod(a + 3.14159, 6.28319) - 3.14159; return vec2(clamp(a / 6.28319 * ${wide.toFixed(4)} + .5, .001, .999), vO.y / ${h.toFixed(4)}); }`, uv: 'faceUv()', code: o.code, bend: o.bend, cutface: o.cutface });
  const g = new THREE.Group(), body = mesh(o.shape ? o.shape(lathe(pts, 96)) : lathe(pts, o.bend ? 96 : 56), mat, g);
  return { g, body, mat, h, w, k, face: (p, open = 0) => face.draw({ ...FACE, ...p }, open), turn: (a) => { turn.value = a; }, r: (v) => k.prof(v) * w };
}
const eggProf = (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) * (1.10 - 0.36 * v) * 1.06, smooth = (v, a, b) => { const q = clamp((v - a) / (b - a)); return q * q * (3 - 2 * q); };
export const EGG = { w: 235, h: 610, prof: eggProf, eye: 0.565, er: 78, gap: 76, mouth: 0.30 };
export const ONION = { w: 330, h: 640, eye: 0.445, er: 82, gap: 88, mouth: 0.20, lash: 1, face: 290, prof: (v) => { const b = Math.sqrt(Math.max(0, 1 - ((v - 0.35) / 0.36) ** 2)); return Math.max(v < 0.70 ? b : 0, v > 0.62 ? mix(0.42, 0.17, smooth(v, 0.62, 0.80)) : 0) * (v > 0.995 ? 0.01 : 1); } };
export const SKIN = { pip: ['#f0a765', '#d97f45', '#ffd3a0'], onion: ['#b0246b', '#7d1257', '#f05c9a'], pearl: ['#fff3e2', '#dcc3b0', '#ffffff'], blue: ['#9adbe6', '#63aebd', '#dffaff'], speck: ['#e6bf92', '#c4956a', '#fbe3c4'] };

// ── A hand, drawn like the drawn ones ─────────────────────────────────────
export function hand(parent, side, layer) {
  const g = new THREE.Group(); parent.add(g); const m = paint('#ffffff', '#cfc3ea', null, { line: 8, layer, thr: -0.1 });
  mesh(ball(0.135, 18), m, g).scale.set(1, 1, 0.75); const F = [];
  for (let i = 0; i < 4; i++) F.push(mesh(new THREE.CapsuleGeometry(0.052, 0.13, 4, 10).translate(0, 0.10, 0), m, g));
  g.show = (kind) => { const open = [[0.09, 0.05, -0.62], [0.03, 0.10, -0.12], [-0.05, 0.09, 0.32], [-0.10, 0.0, 1.15]], fist = [[0.07, 0.03, -0.2], [0.02, 0.05, 0], [-0.04, 0.04, 0.2], [-0.08, 0, 1.3]], point = [[0.06, 0.09, -0.02], [0.02, 0.0, 0.2], [-0.03, 0.0, 0.3], [-0.09, 0.0, 1.1]];
    F.forEach((f, i) => { const [x, y, a] = { open, fist, point }[kind][i]; f.position.set(x * side * -1, y, 0.01); f.rotation.z = -a * side * -1; f.scale.y = kind === 'fist' || (kind === 'point' && i) ? 0.45 : kind === 'point' ? 1.5 : 1; }); };
  return g;
}

/** Pip: an egg with a headband, black arms and legs, white gloves and red shoes. `set` takes one pose and puts every part in the world. */
export function pip(scene, layer = 1) {
  const c = creature(EGG, SKIN.pip, { layer, line: 12 }), red = paint('#e8403a', '#a81f33', '#ff8d78', { layer, line: 9 });
  const root = new THREE.Group(), tilt = new THREE.Group(), squash = new THREE.Group(); scene.add(root); root.add(tilt); tilt.add(squash); squash.add(c.g);
  const ring = []; for (let i = 0; i <= 8; i++) { const v = 0.795 + 0.075 * i / 8, bulge = 0.03 * Math.sin(Math.PI * i / 8); ring.push([c.r(v) + 0.012 + bulge, v * c.h]); } mesh(lathe(ring, 48), red, c.g); red.side = THREE.DoubleSide;
  const knot = mesh(ball(0.105, 14), red, c.g); const tails = [0, 1].map(() => limb(scene, '#e8403a', 0.085, 0.05, { layer, line: 9, dark: '#a81f33' }));
  const arms = [-1, 1].map((s) => ({ s, l: limb(scene, INK, 0.05, 0.05, { layer, line: 3 }), h: hand(scene, s, layer) })), legs = [-1, 1].map((s) => ({ s, l: limb(scene, INK, 0.05, 0.05, { layer, line: 3 }), f: new THREE.Group() }));
  const shoe = new THREE.SphereGeometry(0.2, 20, 14, 0, 6.2832, 0, Math.PI / 2).scale(0.78, 0.85, 1.35).translate(0, 0, 0.09), sole = slab(0.33, 0.07, 0.56, 0.16, 0.02).translate(0, -0.05, 0.09), sm = paint('#fff3e2', '#cdb6d8', null, { layer, line: 7 });
  for (const q of legs) { mesh(shoe, red, q.f); mesh(sole, sm, q.f); scene.add(q.f); }
  const HIP = 0.40, up = V(0, 1, 0), M = new THREE.Matrix4();
  return { c, root, tilt,
    /** p: x y z (feet), yaw, pitch, roll, sq, turn, hands lh/rh [x, y, z] in body widths, feet lf/rf [x, y, z] from the ground point, wind (tail direction) */
    set(p, t) {
      root.position.set(p.x, p.y, p.z); root.rotation.set(0, p.yaw ?? 0, 0); tilt.position.y = HIP * (p.hip ?? 1); tilt.rotation.set(p.pitch ?? 0, 0, p.roll ?? 0);
      const s = 1 + clamp(p.sq ?? 0, -0.45, 0.45), q = 1 / Math.sqrt(s); squash.scale.set(q, s, q); c.turn(p.turn ?? 0); root.updateMatrixWorld(true);
      const at = (x, y, z) => V(x, y, z).applyMatrix4(c.g.matrixWorld), flat = (x, y, z) => V(x, y, z).applyMatrix4(root.matrixWorld);
      const a0 = (p.turn ?? 0); knot.position.set(Math.sin(2.25 + a0) * c.r(0.83) * 1.05, 0.83 * c.h, Math.cos(2.25 + a0) * c.r(0.83) * 1.05);
      const k = at(knot.position.x, knot.position.y, knot.position.z), wd = p.wind ?? V(0, 0, -1);
      tails.forEach((m, i) => { const f = Math.sin(t * 27 + i * 1.9), e = k.clone().addScaledVector(wd, 0.62 - 0.1 * i).add(V(0.13 * f + 0.1 * (i - 0.5), 0.10 * Math.sin(t * 23 + i) + (i ? -0.18 : 0.10), 0)); m.bend(k, k.clone().addScaledVector(wd, 0.3).add(V(-0.10 * f, 0.08, 0)), e); });
      for (const a of arms) {
        const h = a.s < 0 ? p.lh : p.rh, v = 0.42, sh = at(a.s * c.r(v) * 0.94, v * c.h, 0.05), to = at(h[0] * c.w, h[1] * c.h, (h[2] ?? 0.2) * c.w), d = to.clone().sub(sh), len = d.length(), sag = Math.max(0.05, 0.85 - len) * 0.5;
        const el = sh.clone().add(to).multiplyScalar(0.5).add(V(a.s * sag * 0.9, -sag * 0.7, -0.1 * sag).applyQuaternion(root.quaternion)); a.l.bend(sh, el, to);
        a.h.position.copy(to); const dir = to.clone().sub(el).normalize().lerp(V(-0.25 * a.s, 1, 0), p.palms ?? 0).normalize(); a.h.quaternion.setFromUnitVectors(up, dir); a.h.show((a.s < 0 ? p.lg : p.rg) ?? 'open'); if (p.eye) { const f = p.eye.clone().sub(to); const l = f.applyQuaternion(a.h.quaternion.clone().invert()); a.h.rotateY(Math.atan2(l.x, l.z)); }
      }
      for (const l of legs) {
        const f = l.s < 0 ? p.lf : p.rf, hip = at(l.s * 0.26, 0.08, 0), foot = p.air ? at(f[0], f[1] - 0.05, f[2]) : flat(f[0], f[1], f[2]); foot.y += 0.09;
        const kn = hip.clone().add(foot).multiplyScalar(0.5).add(V(l.s * 0.05, 0, 0.16 + 0.1 * Math.max(0, f[1])).applyQuaternion(root.quaternion)); l.l.bend(hip, kn, foot.clone().add(V(0, 0.08, 0)));
        l.f.position.copy(foot); l.f.quaternion.copy(p.air ? tilt.getWorldQuaternion(new THREE.Quaternion()) : root.quaternion); l.f.rotateX(f[3] ?? 0);
      }
    } };
}

export function onion(scene) {
  const stripes = `float A = atan(vO.x, vO.z), g = abs(fract(A * 2.2282) - .5); if (g < .035 && vO.y < 1.45 && abs(A) > .95) { base = mix(base, light, .8); dark = mix(dark, vec3(.36, .04, .27), .9); }`;
  const c = creature(ONION, SKIN.onion, { code: stripes }); scene.add(c.g);
  const sprout = [[-0.4, 0.34], [-0.1, 0.5], [0.22, 0.44], [0.5, 0.3]].map(([a, l]) => { const m = limb(c.g, '#e7b25a', 0.045, 0.03, { line: 8, dark: '#b9803a' }); m.a = a; m.l = l; return m; });
  const arms = [-1, 1].map((s) => ({ s, l: limb(scene, INK, 0.05, 0.05, { line: 3 }), h: hand(scene, s, 0) }));
  return { c, show(v) { c.g.visible = v; arms.forEach((a) => { a.l.visible = a.h.visible = v; }); }, place(x, y, z, yaw, lh, rh, sway, eye) { c.g.position.set(x, y, z); c.g.rotation.set(0, yaw, sway); c.g.updateMatrixWorld(true); const at = (...q) => V(...q).applyMatrix4(c.g.matrixWorld);
    for (const m of sprout) m.bend(at(m.a * 0.12, 1.94, 0), at(m.a * 0.25, 1.98 + m.l * 0.6, 0), at(m.a * 0.9, 1.96 + m.l, 0.04));
    for (const a of arms) { const h = a.s < 0 ? lh : rh, sh = at(a.s * c.r(0.32) * 0.95, 0.32 * c.h, 0.05), to = at(h[0], h[1], h[2]), el = sh.clone().add(to).multiplyScalar(0.5).add(V(a.s * 0.2, -0.2, 0)); a.l.bend(sh, el, to); a.h.position.copy(to); a.h.quaternion.setFromUnitVectors(V(0, 1, 0), to.clone().sub(el).normalize()); a.h.show('open'); } } };
}

/**
 * The Pan: a skillet with a lid for a jaw, two furious eyes, and a strip of bacon for a tongue.
 * `set` puts it down by the middle of its base; `open` is the jaw in radians; `look` is a world point.
 */
export function pan(scene, layer = 1) {
  const R = 2.05, g = new THREE.Group(), iron = paint('#4a4470', '#2f2a52', '#8d86c4', { layer, line: 13, spec: 0.8, side: THREE.DoubleSide }), rim = paint('#77709f', '#4a4470', '#c6c0ee', { layer, line: 11 }), hot = paint('#ff8a2b', '#ff8a2b', null, { layer, flat: 1, line: 8, code: 'float r = length(vO.xz); base = r < 1.05 ? vec3(1., .80, .30) : r < 1.5 ? vec3(1., .64, .20) : base;' }), enamel = paint('#e8403a', '#a81f33', '#ff9a86', { layer, line: 13, spec: 0.8 }), under = paint('#8a1c3a', '#5d1030', null, { layer, line: 9, side: THREE.DoubleSide });
  scene.add(g); g.rotation.order = 'YXZ';
  mesh(lathe([[0.001, 0], [R * 0.80, 0], [R * 0.86, 0.05], [R * 0.99, 0.62], [R * 0.94, 0.62], [R * 0.82, 0.12], [0.001, 0.12]], 64), iron, g); mesh(new THREE.TorusGeometry(R * 0.965, 0.075, 10, 64).rotateX(Math.PI / 2).translate(0, 0.62, 0), rim, g);
  mesh(new THREE.CylinderGeometry(R * 0.80, R * 0.80, 0.02, 48).translate(0, 0.14, 0), hot, g);
  const hs = new THREE.Shape(); hs.absarc(0, 2.55, 0.34, 0, Math.PI); hs.lineTo(-0.2, 0); hs.lineTo(0.2, 0); hs.closePath(); const hole = new THREE.Path(); hole.absarc(0, 2.52, 0.15, 0, Math.PI * 2); hs.holes.push(hole);
  mesh(solid(hs, 0.2, 0.05).rotateX(-Math.PI / 2 - 0.16).translate(0, 0.40, -R * 0.9), iron, g);
  const jaw = new THREE.Group(); g.add(jaw); jaw.position.set(0, 0.68, -R * 0.96); const top = new THREE.Group(); jaw.add(top); top.position.z = R * 0.96;
  mesh(lathe([[R * 0.985, 0.0], [R * 0.985, 0.09], [R * 0.90, 0.20], [R * 0.62, 0.48], [R * 0.3, 0.62], [0.001, 0.66]], 64), enamel, top); mesh(lathe([[R * 0.975, 0.01], [R * 0.86, 0.12], [R * 0.6, 0.38], [0.001, 0.52]], 48), under, top);
  mesh(lathe([[0.1, 0.62], [0.1, 0.76], [0.26, 0.84], [0.24, 0.98], [0.001, 1.02]], 24), iron, top);
  const eyes = [-1, 1].map((s) => { const m = paint('#ffffff', '#d9d4f0', null, { layer, eye: '#c22f38', line: 11 }), e = mesh(ball(0.47, 36), m, top); e.position.set(s * 0.56, 0.86, R * 0.64); return { s, e, m }; });
  const brow = eyes.map(({ s }) => limb(scene, INK, 0.075, 0.06, { layer, line: 3 }));
  const tongueGeo = new THREE.PlaneGeometry(1, 1, 5, 26), tongueMat = paint('#e2434f', '#a92745', '#ff9d92', { layer, line: 9, side: THREE.DoubleSide, thr: -0.2, matte: 1, code: 'float w = abs(vUv.x - .5 + .05 * sin(vUv.y * 21.)); if (w < .10 || (w > .27 && w < .36)) { base = vec3(1., .82, .74); dark = vec3(.86, .60, .60); }' }), tongue = mesh(tongueGeo, tongueMat, g); tongue.frustumCulled = false;
  return { g, R, top, set(p, t) {
    g.position.set(p.x, p.y, p.z); g.rotation.set(p.pitch ?? 0, p.yaw ?? 0, p.roll ?? 0); const s = 1 + (p.sq ?? 0), q = 1 / Math.sqrt(s); g.scale.set(q, s, q); jaw.rotation.x = -p.open; g.updateMatrixWorld(true);
    const a = tongueGeo.attributes.position, lash = p.lash ?? 0;
    for (let j = 0, i = 0; j <= 26; j++) for (let k = 0; k <= 5; k++, i++) { const v = 1 - j / 26, u = k / 5 - 0.5, z = -0.7 + v * (2.2 + 0.9 * lash), wave = Math.sin(v * 9 - t * 17) * 0.10 * v; a.setXYZ(i, u * 0.62 + 0.22 * Math.sin(v * 4 - t * 9) * v, 0.30 + 0.62 * Math.sin(clamp(v * 1.25) * Math.PI * 0.62) * Math.min(1, p.open * 2) - 0.75 * Math.max(0, v - 0.72) + wave + 0.05 * Math.cos(u * 6), z); }
    a.needsUpdate = true; tongueGeo.computeVertexNormals(); tongue.visible = p.open > 0.16;
    for (const [i, { s, e, m }] of eyes.entries()) { const l = e.worldToLocal(p.look.clone()).normalize(); m.uniforms.uLook.value.copy(l); m.uniforms.uLid.value.set(p.lid ?? 0.30, 1, (p.anger ?? 0.55) * -s); const w = (x, y, z) => e.localToWorld(V(x, y, z)), A = p.anger ?? 0.55; brow[i].bend(w(-s * 0.42, 0.62 - 0.36 * A, 0.30), w(0, 0.66, 0.36), w(s * 0.46, 0.60 + 0.30 * A, 0.22)); }
  } };
}
