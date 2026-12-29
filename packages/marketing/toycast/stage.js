/**
 * Toy-cast stories: rounded vinyl people on small lit sets, one shot for each phrase of a narrator.
 * This file has the clock helpers, the materials, the light and the camera. `people.js` has the cast,
 * `NAME.js` has one story. Every picture depends on the time alone.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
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
/** The shake after a knock: starts at 0, swings, dies. */
export const shake = (s, hz = 9, fade = 7) => (s <= 0 ? 0 : Math.exp(-fade * s) * Math.sin(2 * Math.PI * hz * s));

/** 'vinyl' is round and smooth. 'facet' cuts every shape into a few flat planes, like folded card. Set it before building a cast. */
let cut = 1; export const finish = (name) => { cut = name === 'facet' ? 0.2 : 1; }; export const segs = (n, least = 5) => Math.max(least, Math.round(n * cut)); export const faceted = () => cut < 1;
const mats = new Map();
/** One material for each colour and finish. rough 0.35 is glossy vinyl, 0.55 a toy, 0.95 cloth or wall. */
export function vinyl(color, rough = 0.5, o = {}) {
  if (cut < 1) o = { flatShading: true, ...o, }; const key = JSON.stringify([color, rough, o]);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: cut < 1 ? Math.max(rough, 0.75) : rough, metalness: 0, ...o }));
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
  const m = mesh(new THREE.PlaneGeometry(o.size?.[0] ?? w, o.size?.[1] ?? h), o.glow ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), x, y, z, parent);
  m.castShadow = false; return m;
}

export function stage(canvas, scale) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(W * scale, H * scale, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 60);
  /** One small world: its own light, so a kitchen at night and an office at noon never share a lamp. */
  const world = ({ back = '#241a2e', key = '#ffe2b8', keyAt = [-2.2, 4.2, 3.6], keyPower = 3.2, fill = 0.35, rim = '#7fa0ff', rimAt = [2.6, 3.2, -2.2], rimPower = 2.2, room = 6 }) => {
    const s = new THREE.Scene(); s.background = new THREE.Color(back); s.environment = env; s.environmentIntensity = fill;
    const k = new THREE.DirectionalLight(key, keyPower); k.position.set(...keyAt); k.target.position.set(0, 1, 0); k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -room / 2, right: room / 2, top: room / 2, bottom: -room / 2, near: 0.5, far: 16 }); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.02; k.shadow.radius = 5;
    const b = new THREE.DirectionalLight(rim, rimPower); b.position.set(...rimAt); b.target.position.set(0, 1, 0);
    s.add(k, k.target, b, b.target); return s;
  };
  /** eye and look are [x, y, z]; zoom is the vertical angle, small numbers are long lenses. */
  const shoot = (s, eye, look, zoom = 30, roll = 0) => { cam.fov = zoom; cam.position.set(...eye); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(...look); cam.updateProjectionMatrix(); r.render(s, cam); };
  return { r, cam, world, shoot };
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
export function tell({ canvas, scale, T, lines, shots, before, over, look = {} }) {
  const flat = document.createElement('canvas'); flat.width = W * scale; flat.height = H * scale; const ctx = flat.getContext('2d');
  return { T, canvas, flat, starts: shots.map((q) => q[0]), draw(t) {
    const i = Math.max(0, shots.findLastIndex(([a]) => a <= t + 1e-6)); before?.(t); shots[i][1](t - shots[i][0], t);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(canvas, 0, 0); ctx.scale(scale, scale); over?.(ctx, t); captions(ctx, lines, t, look);
  } };
}
/** How open a mouth is at `t`: from how loud the recording is, or made up from the words before there is one. */
export const lips = (lines, who, t) => { for (const l of lines) if (l.who === who) if (l.mouth) { if (t >= l.at && t < l.at + l.dur) return l.mouth[Math.floor((t - l.at) * 24)] ?? 0; } else for (const w of l.words) if (t >= w.at && t < w.at + w.dur) return 0.22 + 0.55 * Math.abs(Math.sin((t - w.at) * 13 + 0.6)); return 0; };
