/**
 * Toy-cast stories: rounded vinyl people on small lit sets, one shot for each phrase of a narrator.
 * This file has the clock helpers, the materials, the light and the camera. `people.js` has the cast,
 * `NAME.js` has one story. Every picture depends on the time alone.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { now } from './act.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };
export const W = 1080, H = 1920;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** 0 to 1, a little too far, back. For heads, hands and anything that arrives. */
export const pop = (s, hz = 2.6, damp = 0.55) => { if (s <= 0) return 0; const w = 2 * Math.PI * hz, d = w * Math.sqrt(1 - damp * damp); return 1 - Math.exp(-damp * w * s) * (Math.cos(d * s) + damp * w / d * Math.sin(d * s)); };
/** For a pose: a small move the other way first, then there. The acting pass adds the overshoot, so never put `pop` in a pose. */
export const go = (s, wind = 0.12, back = 0.16) => (s <= 0 ? 0 : s < wind ? -back * Math.sin(s / wind * Math.PI / 2) : 1);
/** The shake after a knock: starts at 0, swings, dies. */
export const shake = (s, hz = 9, fade = 7) => (s <= 0 ? 0 : Math.exp(-fade * s) * Math.sin(2 * Math.PI * hz * s));

/** 'vinyl' is round and smooth. 'facet' cuts every shape into a few flat planes, like folded card. Set it before building a cast. */
let cut = 1; export const finish = (name) => { cut = name === 'facet' ? 0.2 : 1; }; export const segs = (n, least = 5) => Math.max(least, Math.round(n * cut)); export const faceted = () => cut < 1;
const mats = new Map();
/**
 * What a surface is made of, added to three's own shading. `skin`: light goes a little way in, so the edge of a shadow
 * is warm and never hard. `knit`: rows of stitches. `grain`: the small unevenness of plaster, paper or moulded plastic.
 */
export function made(mat, kind, amount = 1) {
  mat.customProgramCacheKey = () => kind + amount; mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));');
    let f = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vAt;
float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float rise(vec3 p){ ${kind === 'knit' ? 'float a = atan(p.x, p.z) * 26.; float r = p.y * 62. + abs(fract(a / 6.2832 * 1.) - .5) * 2.2; return .0042 * abs(sin(r * 3.1416)) * (.45 + .55 * abs(sin(a * .5)));' : kind === 'skin' ? 'return .00055 * n3(p * 95.);' : 'return .0016 * n3(p * 26.) + .0010 * n3(p * 90.);'} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${amount ? `{ vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); float h = rise(vAt) * ${amount.toFixed(3)}, hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 g = sign(det) * (hx * r1 + hy * r2); float near = smoothstep(.12, .4, abs(dot(normal, normalize(vViewPosition)))); vec3 bent = abs(det) * normal + g * near; if (dot(bent, bent) > 1e-20 && abs(det) > 1e-9) normal = normalize(bent); }` : ''}`);
    if (kind === 'skin') f = f.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment
      // The gloss keeps the true angle (past the edge its formula runs away to white sparks); only the soft part wraps round
      .replace('// Light reflected by the specular interface', 'vec3 wrap = vec3(.42, .16, .10), soft = saturate((dot(geometryNormal, directLight.direction) + wrap) / (1. + wrap)); irradiance = soft * mix(vec3(1.), soft, .35) * directLight.color;\n\t// Light reflected by the specular interface'))
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap([^;]*?) : 1\.0;/, 'directLight.color *= pow(vec3((directLight.visible && receiveShadow) ? getShadow( directionalShadowMap$1 : 1.0), vec3(.62, 1., 1.12));'));
    sh.fragmentShader = f;
  };
  return mat;
}
/** One material for each colour and finish. rough 0.35 is glossy plastic, 0.5 skin or a toy, 0.8 and up cloth or a wall. */
export function vinyl(color, rough = 0.5, o = {}) {
  if (cut < 1) o = { flatShading: true, ...o, }; const key = JSON.stringify([color, rough, o]);
  if (!mats.has(key)) { const { as, bump, ...set } = o, kind = as ?? (rough >= 0.8 || cut < 1 ? 'grain' : null), m = new THREE.MeshStandardMaterial({ color, roughness: cut < 1 ? Math.max(rough, 0.75) : rough, metalness: 0, ...set }); mats.set(key, kind ? made(m, kind, bump ?? (cut < 1 && kind === 'grain' ? 0.6 : 1)) : m); }
  return mats.get(key);
}
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? vinyl(mat) : mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent?.add(m); return m;
}
export const ball = (r, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, segs(40, 7), segs(28, 5)), mat, x, y, z, parent); m.scale.set(sx, sy, sz); return m; };
export const box = (w, h, d, mat, x, y, z, parent, r = 0.03) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat, x, y, z, parent);
export const rod = (r1, r2, h, mat, x, y, z, parent) => mesh(new THREE.CylinderGeometry(r1, r2, h, segs(36, 8)), mat, x, y, z, parent);
export const pill = (r, l, mat, x, y, z, parent) => mesh(new THREE.CapsuleGeometry(r, l, segs(8, 2), segs(24, 6)), mat, x, y, z, parent);
/** A turned shape from [radius, height] points. */
export const lathe = (pts, mat, x, y, z, parent) => mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([r, h]) => new THREE.Vector2(r, h))).getPoints(segs(40, 6)), segs(48, 8)), mat, x, y, z, parent);
export const group = (x = 0, y = 0, z = 0, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };

/** A flat picture (a page, a clock, a poster) painted with a 2D canvas. */
export function card(w, h, draw, x, y, z, parent, o = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * (o.px ?? 900)); c.height = Math.round(h * (o.px ?? 900));
  draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  const m = mesh(new THREE.PlaneGeometry(o.size?.[0] ?? w, o.size?.[1] ?? h), o.glow ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : made(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 'grain', o.grain ?? 0.35), x, y, z, parent);
  m.castShadow = false; return m;
}

// The rotation of the shadow's soft edge changes with every sample, so what is left after adding them up has no pattern
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replaceAll('interleavedGradientNoise( gl_FragCoord.xy ) * PI2', '( interleavedGradientNoise( gl_FragCoord.xy ) + shadowRadius * 7.31 ) * PI2');
const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
/**
 * One picture is several, added up: the lamp, the sky, the lens and the clock each stand somewhere else in every one.
 * That gives shadows that are sharp where things touch and soft further out, dark in the corners, a lens that
 * has a focus, and movement that smears a little, as in a film camera. `samples` is how many; 4 to look, 8 to 12 to keep.
 * `fine` below 1 draws the scene smaller than the film and enlarges it under sharp captions: 0.7 halves the time and hardly shows.
 */
export function stage(canvas, scale, { samples = window.SAMPLES ?? 12, fine = window.FINE ?? 1 } = {}) {
  scale *= fine;
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }), w = Math.round(W * scale), h = Math.round(H * scale);
  r.setPixelRatio(1); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.autoClear = true;
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), 0.04).texture, cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 60);
  const target = (a, b, depth) => new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: depth, samples: 0 }), one = target(w, h, true), sum = target(w, h, false), small = [target(w >> 2, h >> 2, false), target(w >> 2, h >> 2, false)];
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(), eye2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; flat.add(quad);
  const pass = (frag, uniforms, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; ' + frag, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  // Samples are added squeezed and opened again afterwards, or one spark in one sample would shine through all of them
  const open = 'vec3 full(vec3 c){ return c / max(.04, 1. - max(c.r, max(c.g, c.b))); } ', add = pass('uniform sampler2D a; uniform float k; void main(){ vec3 c = max(texture2D(a, u).rgb, 0.); gl_FragColor = vec4(c / (1. + max(c.r, max(c.g, c.b))) * k, 1.); }', { a: { value: one.texture }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const blur = pass(open + 'uniform sampler2D a; uniform vec2 d; uniform float cut; void main(){ vec3 c = vec3(0.); float n = 0.; for (int i = -8; i <= 8; i++) { float q = exp(-float(i * i) / 26.); vec3 s = texture2D(a, u + d * float(i)).rgb; if (cut > 0.) s = full(s); c += q * max(s - cut, 0.); n += q; } gl_FragColor = vec4(c / n, 1.); }', { a: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } });
  // The film stock: a soft shoulder, shadows that lean cool and lights that lean warm, a little glow, darker corners
  const print = pass(open + `uniform sampler2D a, g; uniform vec3 lift, gain; uniform float power, glow, corner, rich;
vec3 aces(vec3 x){ const mat3 m = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), n = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x = m * x; x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .4329510) + .238081); return clamp(n * x, 0., 1.); }
void main(){ vec3 c = full(texture2D(a, u).rgb) + texture2D(g, u).rgb * glow; vec2 q = u - .5; c *= 1. - corner * smoothstep(.12, .62, dot(q * vec2(.8, 1.), q)); c = aces(c * power / .6); float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(y), c, rich); c = c * mix(vec3(1.), gain, y) + lift * (1. - y) * (1. - y); c = clamp(c, 0., 1.); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.); }`, { a: { value: sum.texture }, g: { value: small[1].texture }, lift: { value: new THREE.Vector3(0.006, 0.004, 0.016) }, gain: { value: new THREE.Vector3(1.02, 1.0, 0.96) }, power: { value: 1.05 }, glow: { value: 0.55 }, corner: { value: 0.32 }, rich: { value: 1.08 } });
  /**
   * One small world: its own light, so a kitchen at night and an office at noon never share a lamp. `lamp` is how wide the
   * key is (0 a bare sun, 0.8 a big window), `sky` how much comes from everywhere else and `skyColor` its colour.
   */
  const world = ({ back = '#241a2e', key = '#ffe2b8', keyAt = [-2.2, 4.2, 3.6], keyPower = 3.2, lamp = 0.45, sky = 0.85, skyColor = '#cfd6ff', fill = 0.35, rim = '#7fa0ff', rimAt = [2.6, 3.2, -2.2], rimPower = 2.2, room = 6 }) => {
    const s = new THREE.Scene(); s.background = new THREE.Color(back); s.environment = env; s.environmentIntensity = fill * 0.45;
    const lit = (c, power, size, soft) => { const k = new THREE.DirectionalLight(c, power); k.target.position.set(0, 1, 0); k.castShadow = true; k.shadow.mapSize.set(size, size); Object.assign(k.shadow.camera, { left: -room / 2, right: room / 2, top: room / 2, bottom: -room / 2, near: 0.5, far: 16 }); k.shadow.bias = -0.0005; k.shadow.normalBias = 0.006; k.shadow.radius = soft; s.add(k, k.target); return k; };
    const k = lit(key, keyPower, 2048, 2.5), d = lit(skyColor, sky, 1024, 5), b = new THREE.DirectionalLight(rim, rimPower); b.position.set(...rimAt); b.target.position.set(0, 1, 0); s.add(b, b.target);
    s.userData = { k, d, at: V(...keyAt), lamp, jitter: 0 }; return s;
  };
  const move = (s, i) => { const { k, d, at, lamp } = s.userData, a = halton(i + 1, 2), b = halton(i + 1, 3), side = at.clone().cross(V(0, 1, 0)).normalize(), up = side.clone().cross(at).normalize(), q = Math.sqrt(a) * lamp, z = b * Math.PI * 2;
    k.position.copy(at).addScaledVector(side, Math.cos(z) * q).addScaledVector(up, Math.sin(z) * q); k.shadow.radius = 2.5 + i * 0.013; const u = halton(i + 1, 5), e = Math.acos(1 - 0.86 * u), f = halton(i + 1, 7) * Math.PI * 2, n = V(0, 0.62, 0.78), n1 = V(1, 0, 0), n2 = n.clone().cross(n1); d.position.copy(n).multiplyScalar(Math.cos(e)).addScaledVector(n1, Math.sin(e) * Math.cos(f)).addScaledVector(n2, Math.sin(e) * Math.sin(f)).multiplyScalar(7); d.position.y = Math.max(d.position.y, 0.8) + 1; d.shadow.radius = 5 + i * 0.017; };
  /** No face fills the picture: a camera nearer than about 4.3 to a head it looks at is moved back along its own line. A push in still pushes, only from further away. */
  const heads = new Map(), room = (s, eye, look, zoom) => {
    if (!heads.has(s)) { const l = []; s.traverse((q) => { if (q.userData.head) l.push(q); }); heads.set(s, l); }
    const e = V(...eye), to = V(...look).sub(e).normalize(), tan = Math.tan(zoom * Math.PI / 360); let near = 1e9;
    for (const h of heads.get(s)) { let on = true; for (let q = h; q; q = q.parent) if (!q.visible) on = false; if (!on) continue; const p = h.getWorldPosition(V()).sub(e), z = p.dot(to); if (z < 0.4) continue; const side = p.addScaledVector(to, -z).length(); if (side < z * tan * 1.0) near = Math.min(near, z * tan / 0.2773 / (h.userData.head / 0.62)); }
    if (near >= 4.75) return eye; const want = 4.25 + near * 0.105; return e.addScaledVector(to, (near - want) * 0.2773 / tan).toArray();
  };
  const draw = (m, to) => { quad.material = m; r.setRenderTarget(to); r.render(flat, eye2); };
  let sample = 0, all = 1, bare = true; const S = { r, cam, world, samples, print: print.uniforms, shutter: 0.5, lens: 0.022,
    begin(n) { r.setRenderTarget(sum); r.setClearColor(0, 0); r.clear(); all = n; bare = false; },
    end() { const auto = r.autoClear; r.autoClear = false; blur.uniforms.a.value = sum.texture; blur.uniforms.cut.value = 0.72; blur.uniforms.d.value.set(2.2 / w * scale * 2, 0); draw(blur, small[0]); blur.uniforms.a.value = small[0].texture; blur.uniforms.cut.value = 0; blur.uniforms.d.value.set(0, 2.2 / h * scale * 2); draw(blur, small[1]); draw(print, null); r.autoClear = auto; bare = true; },
    sample(i) { sample = i; },
    /** eye and look are [x, y, z]; zoom is the vertical angle, small numbers are long lenses. What `look` points at is sharp; `lens` is how fast the rest goes soft. */
    shoot(s, eye, look, zoom = 30, roll = 0, { lens = S.lens, close = false } = {}) {
      if (now.mode === 'step') return; if (!close) eye = room(s, eye, look, zoom); const alone = bare; if (alone) S.begin(samples);
      for (const i of alone ? Array(samples).keys() : [sample]) {
        const a = Math.sqrt(halton(i + 1, 3)) * lens, z = halton(i + 1, 2) * Math.PI * 2; cam.fov = zoom; cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.position.set(...eye); cam.lookAt(...look); cam.translateX(Math.cos(z) * a); cam.translateY(Math.sin(z) * a); cam.lookAt(...look);
        cam.setViewOffset(w, h, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, w, h); cam.updateProjectionMatrix(); move(s, i); r.autoClear = true; r.setRenderTarget(one); r.render(s, cam); add.uniforms.k.value = 1 / all; r.autoClear = false; draw(add, sum); r.autoClear = true;
      }
      if (alone) S.end();
    } };
  return S;
}
/**
 * Draw a shot at time t: `run(seconds into the shot, film time)` poses and shoots. First the last second is played
 * without a picture, so everybody arrives where they are with weight; then the samples, spread over half a frame.
 */
export function play(S, start, t, run, fps = 24) {
  now.epoch++; const n = S.samples, open = S.shutter / fps, go = (x, mode) => { now.dt = Math.max(1e-4, x - now.t); now.t = x; now.tick++; now.mode = mode; run(x - start, x); };
  let x = Math.max(start, t - 1.1); now.t = x - 1 / 60; for (; x < t - 1e-6; x += 1 / 60) go(x, 'step'); S.begin(n);
  for (let i = 0; i < n; i++) { S.sample(i); go(t + open * i / n, 'show'); } S.end(); now.mode = 'still';
}

/** Two or three words at a time, inside every phone's safe area. `hot` words and quoted lines get the accent colour. */
export function captions(ctx, lines, t, { y = 1285, font = 'Cap', size = 74, plain = '#fff', said = '#ffd76a', edge = '#1c1420' } = {}) {
  const n = lines.findLastIndex((l) => l.at <= t + 0.02); if (n < 0) return;
  const l = lines[n], groups = []; let g = [];
  for (const w of l.words) { g.push(w); const chars = g.map((q) => q.text).join(' ').length; if (g.length === 3 || chars > 13 || /[.,?!]["”]?$/.test(w.text)) { groups.push(g); g = []; } }
  if (g.length) groups.push(g);
  const i = groups.findLastIndex((q) => q[0].at <= t + 0.02); if (i < 0) return;
  const end = Math.max(l.at + l.dur + 0.35, groups[i][0].at + 0.5), next = lines[n + 1]?.at ?? 1e9; if (t > Math.min(end, next)) return;
  const text = groups[i].map((w) => w.text).join(' '), k = 0.9 + 0.1 * pop(t - groups[i][0].at + 0.05, 4, 0.6);
  ctx.save(); ctx.font = `${size}px ${font}`; const wide = ctx.measureText(text).width; ctx.translate(W / 2 - 30, y); ctx.scale(k * Math.min(1, 790 / wide), k * Math.min(1, 790 / wide)); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = 18; ctx.strokeStyle = edge; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowOffsetY = 6; ctx.shadowBlur = 8; ctx.strokeText(text, 0, 0); ctx.shadowColor = 'transparent';
  ctx.fillStyle = /[“”]/.test(l.words.map((w) => w.text).join('')) && l.who !== 'narr' ? said : plain; ctx.fillText(text, 0, 0); ctx.restore();
}

/** Words with made-up times, for a test before anything is recorded: ['who', 'text', start, seconds]. */
export const rough = (rows) => rows.map(([who, text, at, dur]) => { const w = text.split(' '), all = text.length; let c = 0; return { who, at, dur, words: w.map((q) => { const a = at + dur * c / all; c += q.length + 1; return { text: q, at: a, dur: dur * q.length / all }; }) }; });
/** Shots are [start, (seconds into the shot, film time) => {}]. Each poses its cast and calls shoot. `over` paints on top, under the captions. */
export function tell({ S, canvas, scale, T, lines, shots, before, over, look = {} }) {
  const flat = document.createElement('canvas'); flat.width = W * scale; flat.height = H * scale; const ctx = flat.getContext('2d');
  return { T, canvas, flat, starts: shots.map((q) => q[0]), draw(t) {
    const i = Math.max(0, shots.findLastIndex(([a]) => a <= t + 1e-6)); play(S, shots[i][0], t, (q, x) => { before?.(x); shots[i][1](q, x); });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(canvas, 0, 0, flat.width, flat.height); ctx.scale(scale, scale); over?.(ctx, t); if (!(t > look.until)) captions(ctx, lines, t, look); // until: from here a card stands where the words would
  } };
}
/** How open a mouth is at `t`: from how loud the recording is, or made up from the words before there is one. */
/** How wide the lips are for the sound being made (1 is plain, less is an oo, more is an ee), from sound.py. */
export const shape = (l, t) => { const k = (t - l.at) * 24, j = Math.floor(k); return l.shape && k >= 0 && j < l.shape.length - 1 ? mix(l.shape[j], l.shape[j + 1], k - j) : 1; };
export const lips = (lines, who, t) => { for (const l of lines) if (l.who === who) if (l.mouth) { if (t >= l.at && t < l.at + l.dur) return l.mouth[Math.floor((t - l.at) * 24)] ?? 0; } else for (const w of l.words) if (t >= w.at && t < w.at + w.dur) return 0.22 + 0.55 * Math.abs(Math.sin((t - w.at) * 13 + 0.6)); return 0; };
