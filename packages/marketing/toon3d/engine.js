/**
 * A cartoon that is really three-dimensional: flat color, one hard shadow and a fat ink line,
 * so it looks drawn, with a camera that can fly around it. three.js supplies shapes and matrices;
 * the shading, the ink and the motion blur are here.
 *
 * Every picture depends on the time alone. Nothing is carried from one frame to the next.
 */
import * as THREE from 'three';

THREE.ColorManagement.enabled = false;
export const INK = '#1d1029';
export const W = 1080, H = 1920;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rgb = (h) => { const c = new THREE.Color(h); return V(c.r, c.g, c.b); };

// ── Numbers that move ─────────────────────────────────────────────────────
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** 0 to 1 with some overshoot. hz is the speed; damp 0.3 is jelly, 0.5 a mascot, 0.7 a solid thing. */
export function spring(s, hz = 2.5, damp = 0.5) {
  if (s <= 0) return 0;
  const w = 2 * Math.PI * hz, d = w * Math.sqrt(1 - damp * damp);
  return 1 - Math.exp(-damp * w * s) * (Math.cos(d * s) + damp * w / d * Math.sin(d * s));
}
/** The wobble after a hit: starts at 0, swings, dies. */
export const ring = (s, hz = 5, fade = 9) => (s <= 0 ? 0 : Math.exp(-fade * s) * Math.sin(2 * Math.PI * hz * s));
const EASE = { in: (k) => k * k, out: (k) => 1 - (1 - k) ** 2, io: (k) => k * k * (3 - 2 * k), lin: (k) => k, in3: (k) => k ** 3, out3: (k) => 1 - (1 - k) ** 3, back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, hold: (k) => (k < 1 ? 0 : 1) };
/** track(t, [[time, value, how it arrives], ...]) */
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, x] = keys[i - 1], [b, y, how = 'io'] = keys[i]; return mix(x, y, EASE[how]((t - a) / (b - a))); }
  return keys.at(-1)[1];
}
/** A smooth line through every key that never stops at one: for cameras. Loops over `T`, and may gain `turn` per loop. */
export function glide(t, keys, T, turn = 0) {
  const n = keys.length, at = (i) => { const k = Math.floor(i / n), [a, v] = keys[((i % n) + n) % n]; return [a + k * T, v + k * turn]; };
  let i = keys.findLastIndex(([a]) => a <= t);
  const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)], h = p2[0] - p1[0], k = (t - p1[0]) / h;
  const flat = (a, b, c) => { const s1 = (b[1] - a[1]) / (b[0] - a[0]), s2 = (c[1] - b[1]) / (c[0] - b[0]); return s1 * s2 <= 0 ? 0 : 2 * s1 * s2 / (s1 + s2); };
  const m1 = flat(p0, p1, p2) * h, m2 = flat(p1, p2, p3) * h, k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * p1[1] + (k3 - 2 * k2 + k) * m1 + (3 * k2 - 2 * k3) * p2[1] + (k3 - k2) * m2;
}

// ── Paint ─────────────────────────────────────────────────────────────────
export const SUN = V(-0.45, 0.95, 0.62).normalize();
const shared = { uSun: { value: SUN }, uShadowM: { value: new THREE.Matrix4() }, uShadow: { value: null }, uEye: { value: V() }, uJit: { value: new THREE.Vector2() } };
const VERT = `
out vec3 vN; out vec3 vP; out vec3 vO; out vec2 vUv; out vec3 vON;
uniform vec2 uJit; uniform float uFront;
#ifdef BEND
uniform float uBend, uTall, uCut;
#endif
#ifdef LIMB
uniform vec3 uA, uB, uC; uniform vec2 uR;
#endif
void main(){
  vec3 p = position, n = normal; vUv = uv; vO = position; vON = normal;
  #ifdef BEND
    if (p.x > uCut) { p.x = uCut; n = vec3(1., 0., 0.); } vO = p;
    float ba = uBend * p.y / uTall, bx = p.x, by = p.y; p.x = sin(ba * .5) * by + bx * cos(ba); p.y = by * cos(ba * .35) - bx * sin(ba); n.xy = vec2(cos(ba) * n.x + sin(ba) * n.y, cos(ba) * n.y - sin(ba) * n.x);
  #endif
  #ifdef LIMB
    float s = p.z; vec3 c = mix(mix(uA, uB, s), mix(uB, uC, s), s), d = normalize(mix(uB - uA, uC - uB, s) + 1e-5);
    vec3 a = normalize(cross(d, abs(d.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), b = cross(d, a);
    n = a * p.x + b * p.y; p = c + n * mix(uR.x, uR.y, s);
    vec4 w = vec4(p, 1.); vN = n;
  #else
    mat4 M = modelMatrix;
    #ifdef USE_INSTANCING
      M = M * instanceMatrix;
    #endif
    vec4 w = M * vec4(p, 1.); vN = mat3(transpose(inverse(M))) * n;
  #endif
  vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
  gl_Position.xy += uJit * gl_Position.w;
  gl_Position.z = mix(gl_Position.z, -gl_Position.w + (gl_Position.z + gl_Position.w) * .02, uFront);
}`;
const FRAG = `
precision highp float;
in vec3 vN; in vec3 vP; in vec3 vO; in vec2 vUv; in vec3 vON;
layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oInfo;
uniform vec3 uBase, uDark, uLight, uSun, uEye; uniform float uId, uLine, uLayer, uThr, uSpec, uFlat, uRim, uTime;
uniform mat4 uShadowM; uniform highp sampler2D uShadow;
#ifdef MAP
uniform sampler2D uMap;
#endif
#ifdef BEND
uniform float uBend, uTall, uCut;
#endif
#ifdef EYE
uniform vec3 uLook; uniform vec3 uLid; uniform vec3 uSkin;
#endif
float lit(vec3 p){ vec4 q = uShadowM * vec4(p, 1.); vec3 c = q.xyz * .5 + .5; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.) return 1.;
  vec2 S = vec2(textureSize(uShadow, 0)), f = c.xy * S - .5, i = floor(f); f -= i; vec4 d;
  for (int k = 0; k < 4; k++) d[k] = step(c.z - .0022, texelFetch(uShadow, ivec2(i) + ivec2(k & 1, k >> 1), 0).r);
  return smoothstep(.35, .65, mix(mix(d.x, d.y, f.x), mix(d.z, d.w, f.x), f.y)); }
void main(){
  vec3 n = normalize(vN), v = normalize(uEye - vP); if (!gl_FrontFacing) n = -n;
  vec3 base = uBase, dark = uDark, light = uLight; float id = uId, over = 0.; vec3 ink = vec3(0.);
  #ifdef CREASE
    vec3 q = abs(vON); id += q.x > q.y && q.x > q.z ? (vON.x > 0. ? .1 : .2) : q.y > q.z ? (vON.y > 0. ? .3 : .4) : (vON.z > 0. ? .5 : .6);
  #endif
  PAINT
  #ifdef MAP
    vec4 m = texture(uMap, MAPUV);
    #ifdef DISC
      if (m.a < .5) discard;
    #endif
    base = mix(base, m.rgb / max(m.a, .001), m.a); dark = mix(dark, m.rgb / max(m.a, .001) * vec3(.80, .74, .88), m.a); light = mix(light, base, step(.3, m.a));
  #endif
  #ifdef BEND
    CUTFACE
  #endif
  float s = lit(vP + n * .02), l = smoothstep(-.03, .03, dot(n, uSun) - uThr) * s;
  vec3 c = mix(dark, base, mix(l, 1., uFlat));
  vec3 h = normalize(uSun + v); c = mix(c, light, smoothstep(.0, .012, pow(max(dot(n, h), 0.), 40.) - uSpec) * l);
  c = mix(c, light, uRim * smoothstep(.60, .66, 1. - dot(n, v)) * smoothstep(-.1, .1, dot(n, normalize(vec3(uSun.x, .2, -.3)))));
  #ifdef EYE
    vec3 o = normalize(vO); float k = dot(o, normalize(uLook)); vec3 r = normalize(cross(vec3(0., 1., 0.), uLook)), up = cross(uLook, r);
    c = mix(vec3(1.), vec3(.86, .84, .95), 1. - l); c = mix(c, vec3(.114, .063, .161), smoothstep(.858, .872, k));
    c = mix(c, vec3(1.), smoothstep(.985, .99, dot(o, normalize(uLook + r * -.17 + up * .22))));
    float y = o.y * uLid.y - uLid.x + o.x * uLid.z; c = mix(c, mix(uSkin * .72, uSkin, l), smoothstep(-.01, .01, y)); c = mix(c, vec3(.114, .063, .161), smoothstep(.075, .06, abs(y)));
  #endif
  c = mix(c, ink, over);
  oCol = vec4(c, 1.); oInfo = vec4(id, uLine, length(uEye - vP), uLayer);
}`;
const DEPTH = `precision highp float; out vec4 o; void main(){ o = vec4(gl_FragCoord.z, 0., 0., 1.); }`;
let nextId = 1;
/** paint(base, dark, light, options). `code` is extra GLSL that may change base and dark by position (vP world, vO own, vUv). */
export function paint(base, dark, light, o = {}) {
  const u = { ...shared, uBase: { value: rgb(base) }, uDark: { value: rgb(dark ?? base) }, uLight: { value: rgb(light ?? base) }, uId: { value: o.id ?? nextId++ }, uLine: { value: o.line ?? 9 }, uLayer: { value: o.layer ?? 0 }, uThr: { value: o.thr ?? 0.12 }, uSpec: { value: light && !o.matte ? o.spec ?? 0.55 : 9 }, uFlat: { value: o.flat ?? 0 }, uRim: { value: o.rim ?? 0 }, uFront: { value: o.front ?? 0 }, ...o.uniforms };
  const d = {};
  if (o.map) { d.MAP = 1; u.uMap = { value: o.map }; }
  if (o.disc) d.DISC = 1;
  if (o.bend) { d.BEND = 1; Object.assign(u, o.bend); }
  if (o.crease) d.CREASE = 1;
  if (o.limb) { d.LIMB = 1; Object.assign(u, { uA: { value: V() }, uB: { value: V() }, uC: { value: V() }, uR: { value: new THREE.Vector2(0.05, 0.05) } }); }
  if (o.eye) { d.EYE = 1; Object.assign(u, { uLook: { value: V(0, 0, 1) }, uLid: { value: V(2, 1, 0) }, uSkin: { value: rgb(o.eye) } }); }
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, defines: d, vertexShader: VERT, fragmentShader: FRAG.replace('PAINT', o.code ?? '').replace('MAPUV', o.uv ?? 'vUv').replace('CUTFACE', o.cutface ?? '').replace('void main', (o.head ?? '') + '\nvoid main'), side: o.side ?? THREE.FrontSide });
  m.userData.depth = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, defines: d, vertexShader: VERT, fragmentShader: DEPTH, side: THREE.DoubleSide });
  return m;
}
export const colour = (m, name, hex) => m.uniforms[name].value.copy(rgb(hex));
export function mesh(geo, mat, parent, { shadow = true } = {}) { const m = new THREE.Mesh(geo, mat); m.userData.casts = shadow; m.frustumCulled = !mat.defines.LIMB; parent?.add(m); return m; }
export function many(geo, mat, n, parent) { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.userData.casts = true; parent?.add(m); return m; }
const O = new THREE.Object3D();
/** Put one of `many` somewhere. */
export function put(m, i, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) { O.position.set(x, y, z); O.scale.set(sx, sy, sz); O.rotation.set(rx, ry, rz); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; }

// ── Shapes ────────────────────────────────────────────────────────────────
const tubeGeo = (() => { const g = new THREE.BufferGeometry(), p = [], ix = [], R = 10, N = 14; for (let i = 0; i <= N; i++) for (let j = 0; j < R; j++) p.push(Math.cos(j / R * 6.28319), Math.sin(j / R * 6.28319), i / N); for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; ix.push(a, b, a + R, b, b + R, a + R); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); return g; })();
/** An arm, a leg, a cable: a tube bent through three points, moved with `.bend(a, b, c)`. */
export function limb(parent, colour, r0, r1 = r0, o = {}) {
  const mat = paint(colour, o.dark ?? colour, null, { limb: 1, side: THREE.DoubleSide, ...o }); mat.uniforms.uR.value.set(r0, r1);
  const m = mesh(tubeGeo, mat, parent); m.bend = (a, b, c) => { mat.uniforms.uA.value.copy(a); mat.uniforms.uB.value.copy(b); mat.uniforms.uC.value.copy(c); }; return m;
}
export const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
export const ball = (r = 1, n = 28) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
export function slab(w, h, d, r = 0.08, bevel = 0.04) {
  const s = new THREE.Shape(), a = w / 2 - bevel, b = d / 2 - bevel; r = Math.min(r, a, b);
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  return solid(s, h, bevel).rotateX(-Math.PI / 2);
}
/** A drawn outline with thickness, standing on 0. */
export const solid = (shape, depth, bevel = 0.04, curve = 8) => new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, depth - 2 * bevel), bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: curve }).translate(0, 0, bevel);
export const wrapUv = 'vec2(atan(vO.x, vO.z) / 6.28319 + .5, vUv.y)';

// ── Camera, ink, blur ─────────────────────────────────────────────────────
const FULL = 'out vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const INKED = `
precision highp float; precision highp int; in vec2 v; out vec4 o;
uniform sampler2D uCol, uInfo; uniform vec2 uPx; uniform float uN, uSpin, uK, uLens; uniform vec3 uSky, uSky2; uniform vec4 uWipe; uniform vec3 uW1, uW2; uniform float uRay, uGlow;
bool gone(vec4 i, vec2 p){ return i.a < .5 && (i.r < .5 || uWipe.w > .5) && length((p - uWipe.xy) * vec2(1., ${(H / W).toFixed(4)})) < uWipe.z; }
void main(){
  vec4 me = texture(uInfo, v); bool out0 = gone(me, v); if (out0) me = vec4(0., 0., 900., 0.); if (me.r < .05) me.b = 900.;
  vec3 c = texture(uCol, v).rgb;
  if (me.r < .05) { c = mix(uSky2, uSky, smoothstep(.25, .8, v.y)); }
  if (out0) { vec2 d = (v - uWipe.xy) * vec2(1., ${(H / W).toFixed(4)}); float a = fract(atan(d.y, d.x) / 6.28319 * 14. + uRay), r = length(d); c = mix(uW1, uW2, smoothstep(.48, .5, a) * smoothstep(.0, .01, abs(a - .99))); c = mix(c, uW2 * 1.5 + .05, uGlow * smoothstep(.62, .60, r) * .35 ); c = mix(c, uW2 * 1.9 + .07, uGlow * smoothstep(.42, .405, r) * .4); }
  float ink = 0.;
  for (int k = 0; k < 30; k++) { float R = k < 8 ? .3 : k < 18 ? .65 : 1., a = uSpin + float(k) * (k < 8 ? .7854 : k < 18 ? .6283 : .5236); vec2 q = vec2(cos(a), sin(a)) * R * 13. * uK;
    vec4 i = texture(uInfo, v + q * uPx); if (gone(i, v + q * uPx)) i = vec4(0., 0., 900., 0.); if (i.r < .05) i.b = 900.;
    if (abs(i.r - me.r) < .05) continue;
    bool near = me.b <= i.b; vec4 f = near ? me : i; float w = f.g * clamp(uLens / f.b, .28, 1.5) * uK * (abs(floor(i.r + .01) - floor(me.r + .01)) < .5 ? .45 : 1.);
    if (R * 13. * uK <= w * (near ? .5 : 1.)) ink = 1.; }
  if (out0 || length((v - uWipe.xy) * vec2(1., ${(H / W).toFixed(4)})) > uWipe.z) { float e = abs(length((v - uWipe.xy) * vec2(1., ${(H / W).toFixed(4)})) - uWipe.z); if (uWipe.w > .5 && uWipe.z > .001 && e < .008 && me.a < .5) ink = 1.; }
  c = mix(c, vec3(.114, .063, .161), ink);
  o = vec4(pow(c, vec3(2.2)) / uN, 1.);
}`;
const SHOW = 'precision highp float; in vec2 v; out vec4 o; uniform sampler2D uSum; void main(){ o = vec4(pow(texture(uSum, v).rgb, vec3(1./2.2)), 1.); }';

export class Studio {
  constructor(canvas, scale = 1) {
    canvas.width = W * scale; canvas.height = H * scale; this.k = scale; this.w = canvas.width; this.h = canvas.height;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(this.w, this.h, false); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(45, W / H, 0.15, 160);
    this.sunCam = new THREE.OrthographicCamera(-11, 11, 11, -11, 1, 60);
    const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.pic = new THREE.WebGLRenderTarget(this.w, this.h, { count: 2, ...near }); this.pic.textures[1].type = THREE.HalfFloatType;
    this.shade = new THREE.WebGLRenderTarget(2048, 2048, { ...near, type: THREE.FloatType, format: THREE.RedFormat }); shared.uShadow.value = this.shade.texture;
    this.sum = new THREE.WebGLRenderTarget(this.w, this.h, { ...near, type: THREE.HalfFloatType, depthBuffer: false });
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.u = { uCol: { value: this.pic.textures[0] }, uInfo: { value: this.pic.textures[1] }, uPx: { value: new THREE.Vector2(1 / this.w, 1 / this.h) }, uN: { value: 1 }, uSpin: { value: 0 }, uK: { value: scale }, uLens: { value: 7 }, uSky: { value: rgb('#23b5a6') }, uSky2: { value: rgb('#23b5a6') }, uWipe: { value: new THREE.Vector4(0.5, 0.5, 0, 1) }, uW1: { value: rgb('#2b1650') }, uW2: { value: rgb('#43207a') }, uRay: { value: 0 }, uGlow: { value: 0 } };
    const quad = (f, u, add) => { const s = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FULL, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, ...(add ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } : {}) })); m.frustumCulled = false; s.add(m); return s; };
    this.inked = quad(INKED, this.u, true); this.show = quad(SHOW, { uSum: { value: this.sum.texture } });
  }
  sky(name, hex) { this.u[name].value.copy(rgb(hex)); }
  /** pose(t) moves everything; `n` moments inside the open shutter are averaged. */
  shoot(t, pose, n = 1, open = 0.5 / 30) {
    const { r } = this, clear = (rt, c = 0, a = 0) => { r.setRenderTarget(rt); r.setClearColor(c, a); r.clear(); };
    clear(this.sum); this.u.uN.value = n;
    for (let k = 0; k < n; k++) {
      pose(t + open * ((k + 0.5) / n - 0.5), k);
      const hx = n > 1 ? [0.5, 0.25, 0.75, 0.125, 0.625, 0.375, 0.875, 0.0625, 0.5625, 0.3125, 0.8125, 0.1875][k % 12] - 0.5 : 0, hy = n > 1 ? (k + 0.5) / n - 0.5 : 0;
      this.scene.updateMatrixWorld(); this.cam.updateMatrixWorld(); this.cam.updateProjectionMatrix();
      const f = this.focus ?? V(); this.sunCam.position.copy(f).addScaledVector(SUN, 30); this.sunCam.lookAt(f); this.sunCam.translateX(22 / 2048 * hx * 1.5); this.sunCam.translateY(22 / 2048 * hy * 1.5); this.sunCam.updateMatrixWorld();
      shared.uShadowM.value.multiplyMatrices(this.sunCam.projectionMatrix, this.sunCam.matrixWorldInverse); shared.uEye.value.copy(this.cam.position);
      const swap = []; this.scene.traverseVisible((o) => { if (o.isMesh) { swap.push([o, o.material, o.visible]); if (o.userData.casts && o.material.uniforms.uFront.value < 0.5) o.material = o.material.userData.depth; else o.visible = false; } });
      shared.uJit.value.set(0, 0); shared.uShadow.value = null; clear(this.shade, 0xffffff, 1); r.render(this.scene, this.sunCam);
      for (const [o, m, v] of swap) { o.material = m; o.visible = v; }
      shared.uShadow.value = this.shade.texture; shared.uJit.value.set(2 * hx / this.w, 2 * hy / this.h); clear(this.pic); r.render(this.scene, this.cam);
      this.u.uSpin.value = k * 0.37; r.setRenderTarget(this.sum); r.render(this.inked, this.flat);
    }
    r.setRenderTarget(null); r.render(this.show, this.flat);
  }
}
export { THREE };
