// A photo studio for real-time 3D: one lamp with a name, a soft sky, and a shutter.
//
// Game-style 3D looks cheap for four reasons: hard shadows, no contact where things touch, one flat shine, and edges
// that crawl. A camera has none of them because its shutter stays open. So does this one: every frame is several
// pictures added up, and between them the lamp moves about inside its own soft box, the sky comes from another side,
// the lens shifts a hair and time passes. That gives soft shadows, dark creases, focus, motion blur and clean edges
// together, and the same second always gives the same picture.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** Evenly spread points that look random and never change. */
const spread = (i, base) => { let f = 1, r = 0; for (i += 1; i > 0; i = Math.floor(i / base)) { f /= base; r += f * (i % base); } return r; };
const disc = (i, a = 2, b = 3) => { const r = Math.sqrt(spread(i, a)), t = spread(i, b) * Math.PI * 2; return [r * Math.cos(t), r * Math.sin(t)]; };

/** Values keyed by time. A key is [time, value, how]: ease (the default), out, in, back (arrives with weight), cut. */
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [a, from] = keys[i - 1], [b, to, how = 'ease'] = keys[i];
    if (t >= b) continue;
    let u = (t - a) / (b - a);
    if (how === 'cut') u = 0;
    else if (how === 'in') u = u ** 3;
    else if (how === 'out') u = 1 - (1 - u) ** 3;
    else if (how === 'back') u = 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
    else u = u * u * u * (u * (u * 6 - 15) + 10);
    return from + (to - from) * u;
  }
  return keys.at(-1)[1];
}

/** A shine that is never one value: fine streaks and smudges, as a roughness map. Drawn once, always the same. */
export function wornMap(size = 256, streak = 24) {
  const d = new Uint8Array(size * size * 4);
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const grid = (w, h) => { const g = Array.from({ length: w * h }, rnd); return (x, y) => { const fx = x * w, fy = y * h, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, at = (a, b) => g[(b % h) * w + (a % w)]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }; };
  const smudge = grid(5, 5), grain = grid(streak, 128);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = 255 * (0.62 + 0.24 * smudge(x / size, y / size) + 0.14 * grain(x / size, y / size)), k = (y * size + x) * 4;
    d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
  }
  const m = new THREE.DataTexture(d, size, size);
  m.wrapS = m.wrapT = THREE.RepeatWrapping; m.magFilter = THREE.LinearFilter; m.minFilter = THREE.LinearMipmapLinearFilter; m.generateMipmaps = true; m.needsUpdate = true;
  return m;
}

export class Studio {
  /** `lamp` is where the big soft light stands and how wide it is; `sky` how much light comes from everywhere else. */
  constructor(width, height, { ground, lamp = {}, sky = 1.15, exposure = 1 } = {}) {
    this.canvas = document.createElement('canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = exposure;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, width / height, 0.5, 80);
    const target = () => {
      const r = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace });
      // Three only tone-maps into the page or a headset. We need it here, so that a phone screen can opt out and keep the app's exact colours.
      r.isXRRenderTarget = true;
      return r;
    };
    this.moment = target();
    this.sum = target();
    this.add = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { map: { value: this.moment.texture }, share: { value: 1 } }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D map; uniform float share; varying vec2 at; void main() { gl_FragColor = vec4(texture2D(map, at).rgb * share, share); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false }));
    // A little grain at the end, or a smooth backdrop shows steps once the film is compressed.
    this.print = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { map: { value: this.sum.texture }, seed: { value: 0 } }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D map; uniform float seed; varying vec2 at;
      float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453) - .5; }
      void main() { vec3 c = clamp(texture2D(map, at).rgb, 0., 1.); c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); gl_FragColor = vec4(c + grain(gl_FragCoord.xy) * 1.6 / 255., 1.); }`, depthTest: false, depthWrite: false, toneMapped: false }));

    this.lamp = { x: -5, y: 9, z: 7, wide: 2.6, power: 2.5, ...lamp };
    this.sky = sky;
    const shade = (light, size, soft) => { light.castShadow = true; light.shadow.mapSize.set(size, size); const c = light.shadow.camera; c.left = c.bottom = -9; c.right = c.top = 9; c.near = 1; c.far = 40; light.shadow.bias = -0.0006; light.shadow.normalBias = 0.02; light.shadow.radius = soft; this.scene.add(light, light.target); return light; };
    this.key = shade(new THREE.DirectionalLight('#fff4e6', this.lamp.power), 2048, 2);
    this.dome = shade(new THREE.DirectionalLight('#eef3ff', sky), 1024, 3);
    this.scene.environment = this.#softboxes();
    this.scene.environmentIntensity = 0.55;

    // Floor and wall in one sheet of paper, as in a real studio. Lit by the lamp and the sky only.
    const pos = [], idx = [];
    const sheet = [[0, 14], ...Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI / 2; return [6 - 6 * Math.cos(a), -7 - 6 * Math.sin(a)]; }), [34, -13]];
    for (const [y, z] of sheet) pos.push(-40, y, z, 40, y, z);
    for (let i = 0; i < sheet.length - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    this.paper = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: ground }));
    this.paper.receiveShadow = true;
    this.scene.add(this.paper);
  }

  /** What shiny things see: a dark room with a long window, a strip lamp and a card. Long lights make long, clean highlights. */
  #softboxes() {
    const room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: '#23262b', side: THREE.BackSide })));
    const card = (w, h, x, y, z, light, color = '#ffffff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(light), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    card(7, 16, -15, 7, 5, 9, '#fff3e2');
    card(2, 18, 15, 3, 2, 7, '#e6efff');
    card(14, 5, 2, 17, -3, 4);
    card(12, 3, 0, -16, 8, 0.7);
    const maker = new THREE.PMREMGenerator(this.renderer);
    const map = maker.fromScene(room, 0.015).texture;
    maker.dispose();
    return map;
  }

  /** `pose(time)` moves the scene and returns where the camera stands: { from, at, lens, blur }. */
  shoot(t, pose, { samples = 12, shutter = 0.5 / 30 } = {}) {
    const { renderer, scene, camera, lamp } = this, right = new THREE.Vector3(), up = new THREE.Vector3(), way = new THREE.Vector3();
    renderer.setRenderTarget(this.sum); renderer.setClearColor('#000000', 0); renderer.clear();
    this.add.material.uniforms.share.value = 1 / samples;
    for (let i = 0; i < samples; i++) {
      const p = pose(Math.max(0, t + ((i + 0.5) / samples - 0.5) * shutter));
      const from = new THREE.Vector3(...p.from), at = new THREE.Vector3(...p.at);
      camera.fov = 2 * Math.atan(18 / p.lens) * 180 / Math.PI;
      // Off the middle of the lens, still aimed at what is in focus.
      camera.up.set(0, 1, 0); camera.position.copy(from); camera.lookAt(at); camera.updateMatrixWorld();
      camera.matrixWorld.extractBasis(right, up, way);
      const [lx, ly] = disc(i, 2, 5), blur = p.blur ?? 0.05;
      camera.position.addScaledVector(right, lx * blur).addScaledVector(up, ly * blur); camera.lookAt(at);
      camera.setViewOffset(this.canvas.width, this.canvas.height, spread(i, 2) - 0.5, spread(i, 3) - 0.5, this.canvas.width, this.canvas.height);
      const [kx, ky] = disc(i, 3, 2);
      this.key.position.set(at.x + lamp.x + kx * lamp.wide, lamp.y + ky * lamp.wide, lamp.z - kx * lamp.wide * 0.6);
      this.key.target.position.set(at.x, 1, 0);
      const [dx, dz] = disc(i, 5, 2), high = Math.sqrt(Math.max(0.06, 1 - dx * dx - dz * dz));
      this.dome.position.set(at.x + dx * 14, high * 14, dz * 14 + 2); this.dome.target.position.set(at.x, 0, 0);
      renderer.setRenderTarget(this.moment); renderer.setClearColor('#000000', 1); renderer.clear(); renderer.render(scene, camera);
      renderer.autoClear = false; renderer.setRenderTarget(this.sum); this.add.render(renderer); renderer.autoClear = true;
    }
    this.print.material.uniforms.seed.value = (Math.round(t * 30) % 97) * 0.37;
    renderer.setRenderTarget(null); this.print.render(renderer);
    return this.canvas;
  }
}
