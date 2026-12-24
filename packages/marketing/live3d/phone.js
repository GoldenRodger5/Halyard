// The phones, the words and the clock. The studio they stand in is studio.js; what they show comes from the shot file.
import * as THREE from 'three';
import { Studio, track, wornMap } from './studio.js';

const TALL = 7; // a phone is seven units high, whatever screen it carries
const outline = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
const picture = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };

/** No maker's name on it and no copy of one maker's back: a phone, so the app is what gets looked at. */
class Phone {
  constructor(spec, shape, worn) {
    this.spec = spec;
    const h = TALL, w = h * shape, edge = 0.12, r = 0.4, deep = 0.36;
    const metal = new THREE.MeshPhysicalMaterial({ color: spec.body, metalness: 1, roughness: 0.42, roughnessMap: worn, envMapIntensity: 2.2 });
    const body = new THREE.ExtrudeGeometry(outline(w + edge * 2 - 0.1, h + edge * 2 - 0.1, r + edge - 0.05), { depth: deep - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 6, curveSegments: 40 });
    body.translate(0, 0, -deep / 2 + 0.05);
    this.root = new THREE.Group(); // turns about its foot
    this.box = new THREE.Group(); this.box.position.y = h / 2 + edge; this.root.add(this.box);
    const put = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = cast; this.box.add(o); return o; };
    put(body, metal);
    const flat = (ww, hh, rr) => { const g = new THREE.ShapeGeometry(outline(ww, hh, rr), 40), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / ww + 0.5, p.getY(i) / hh + 0.5); return g; };
    const front = deep / 2;
    put(flat(w + edge * 2 - 0.09, h + edge * 2 - 0.09, r + edge - 0.045), new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.3, envMapIntensity: 0.5 }), 0, 0, front + 0.002, false);
    this.paint = document.createElement('canvas'); this.paint.width = 1080; this.paint.height = Math.round(1080 / shape);
    this.map = new THREE.CanvasTexture(this.paint); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 16;
    // A lit screen makes its own light, so no lamp and no film look may touch the app's colours.
    this.screen = put(flat(w, h, r), new THREE.MeshBasicMaterial({ map: this.map, toneMapped: false }), 0, 0, front + 0.006, false);
    // Glass only adds light, so a reflection can cross the screen and never dim it.
    if (spec.glass > 0) put(flat(w + edge * 2 - 0.09, h + edge * 2 - 0.09, r + edge - 0.045), new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.04, envMapIntensity: spec.glass, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, front + 0.012, false);
    for (const [side, y, long] of [[-1, 1.75, 0.42], [-1, 1.05, 0.62], [-1, 0.3, 0.62], [1, 0.85, 0.95]]) { const g = new THREE.CapsuleGeometry(0.055, long, 6, 16); g.scale(0.7, 1, 1.5); put(g, metal, side * (w / 2 + edge + 0.005), y, 0); }
    const back = put(flat(w - 0.05, h - 0.05, r), new THREE.MeshPhysicalMaterial({ color: spec.body, roughness: 0.6, roughnessMap: worn, metalness: 0.1 }), 0, 0, -front - 0.002, false); back.rotation.y = Math.PI;
    for (const [x, y] of [[w / 2 - 0.62, h / 2 - 0.65], [w / 2 - 0.62, h / 2 - 1.6]]) { const ring = put(new THREE.CylinderGeometry(0.36, 0.38, 0.14, 48), metal, x, y, -front - 0.07); ring.rotation.x = Math.PI / 2; const lens = put(new THREE.CylinderGeometry(0.27, 0.27, 0.15, 48), new THREE.MeshPhysicalMaterial({ color: '#07080b', roughness: 0.08, clearcoat: 1 }), x, y, -front - 0.075, false); lens.rotation.x = Math.PI / 2; }
  }

  async load(url) { this.pics = new Map(); this.url = url; await this.need(0); }

  /** Which pictures the screen shows at t: the one it is on, and the one it is leaving while it changes. */
  on(t) {
    const list = this.spec.shows, i = Math.max(0, list.findLastIndex((s) => s.at <= t)), s = list[i];
    const pic = (x, at) => (x.frames ? x.frames[Math.min(x.frames.length - 1, Math.max(0, Math.floor((at - x.at) * 30 * (x.speed ?? 1) + 1e-6)))] : x.screen);
    const u = i ? Math.min(1, (t - s.at) / 0.45) : 1;
    return { now: pic(s, t), was: u < 1 ? pic(list[i - 1], t) : undefined, u: 1 - (1 - u) ** 3 };
  }

  async need(t) {
    const { now, was } = this.on(t);
    for (const src of [now, was]) if (src && !this.pics.has(src)) this.pics.set(src, await picture(src));
    if (this.pics.size > 24) for (const k of this.pics.keys()) { if (this.pics.size <= 12) break; if (k !== now && k !== was) this.pics.delete(k); }
  }

  draw(t) {
    const { now, was, u } = this.on(t), key = `${now} ${was} ${u}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const g = this.paint.getContext('2d'), W = this.paint.width, H = this.paint.height;
    const lay = (src, x) => { const p = this.pics.get(src), k = Math.max(W / p.width, H / p.height); g.drawImage(p, x + (W - p.width * k) / 2, 0, p.width * k, p.height * k); };
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (was) { lay(was, -W * 0.3 * u); g.fillStyle = `rgba(0,0,0,${0.35 * u})`; g.fillRect(0, 0, W, H); } // the next screen slides in over the last, as phones do
    lay(now, W * (1 - u));
    this.map.needsUpdate = true;
  }

  pose(t) {
    const v = (k, rest = 0) => (this.spec.moves[k] ? track(t, this.spec.moves[k]) : rest), turn = Math.PI / 180;
    this.root.position.set(v('x'), v('y'), v('z'));
    this.root.rotation.set(v('tilt') * turn, v('turn') * turn, v('roll') * turn, 'YXZ');
  }
}

/** Words rise a line at a time out of nothing. Two lines at most stand at once, clear of the phone and of each app's own buttons. */
function words(g, list, look, t) {
  const w = list.findLast((x) => t >= x.at && t < x.to);
  if (!w) return;
  g.font = `${look.weight} ${w.size}px Show`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  w.lines.forEach((line, i) => {
    const came = w.at === 0 ? 1 : Math.min(1, Math.max(0, (t - w.at - i * 0.12) / 0.5)), u = 1 - (1 - came) ** 4, gone = Math.min(1, (w.to - t) / 0.18);
    const y = w.y + i * w.size * 1.04;
    g.save(); g.globalAlpha = gone; g.beginPath(); g.rect(0, y - w.size, 1080, w.size * 1.3); g.clip();
    g.fillStyle = w.color; g.fillText(line, 540, y + (1 - u) * w.size * 1.25); g.restore();
  });
}

try {
  const { SHOT } = window, page = document.querySelector('canvas').getContext('2d');
  document.fonts.add(await new FontFace('Show', `url("${SHOT.look.font}")`, { weight: '1 1000' }).load());
  const studio = new Studio(1080, 1920, SHOT), worn = wornMap(), phones = [];
  worn.repeat.set(0.35, 0.35);
  for (const spec of SHOT.phones) { const p = new Phone(spec, SHOT.shape, worn); await p.load(); studio.scene.add(p.root); phones.push(p); }
  const cam = (t, k, rest) => (SHOT.camera[k] ? track(t, SHOT.camera[k]) : rest);
  const pose = (t) => {
    for (const p of phones) p.pose(t);
    const a = cam(t, 'around', 0) * Math.PI / 180, up = cam(t, 'above', 6) * Math.PI / 180, far = cam(t, 'far', 19), at = [cam(t, 'x', 0), cam(t, 'y', 3.7), cam(t, 'z', 0)];
    return { at, from: [at[0] + far * Math.sin(a) * Math.cos(up), Math.max(0.3, at[1] + far * Math.sin(up)), at[2] + far * Math.cos(a) * Math.cos(up)], lens: cam(t, 'lens', 60), blur: cam(t, 'blur', 0.05) };
  };
  window.END = SHOT.seconds;
  window.seek = async (t) => {
    for (const p of phones) { await p.need(t); p.draw(t); }
    page.drawImage(studio.shoot(t, pose, { samples: SHOT.samples }), 0, 0);
    words(page, SHOT.words, SHOT.look, t);
  };
  window.opened();
} catch (e) { window.failed(e); }
