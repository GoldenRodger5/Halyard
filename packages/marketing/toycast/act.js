/**
 * The acting pass. A story says where somebody looks and holds their hands; this makes a body get there.
 * Eyes go first, then the head in an arc, then the shoulders; hands swing past and settle; hair arrives last.
 * It also blinks, breathes, nods on loud words and lets the eyes wander. Nothing here needs a story's help.
 *
 * Each picture is still a function of the time alone: before one is drawn, the last second of the shot is played
 * through quickly with nothing rendered (`play` in stage.js), so any picture can be made on any machine.
 */
export const now = { mode: 'still', tick: 0, epoch: 0, dt: 1 / 60, t: 0 };
const noise = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** How fast each part gets there [swings a second, damping]. Below 1 it goes a little too far and comes back. */
const WAY = {
  lookX: [11, 1], lookY: [11, 1], shut: [9, 1], squint: [6, 0.9], tilt: [6, 0.9], brow: [5.5, 0.6], frown: [5.5, 0.7], cock: [5, 0.6], smile: [6, 0.85], wide: [9, 0.9], side: [5, 0.85],
  yaw: [3.1, 0.66], pitch: [3.3, 0.62], roll: [2.4, 0.55], lift: [3, 0.6], turn: [2.2, 0.72], lean: [2.0, 0.62], bow: [2.2, 0.65], bob: [4.5, 0.6], hop: [8, 0.7], wave: [4, 0.45], wave2: [4, 0.45],
  hl: [3.7, 0.62], hr: [3.7, 0.62], sl: [3.2, 0.5], sr: [3.2, 0.5], bl: [3, 0.8], br: [3, 0.8], fl: [5, 0.7], fr: [5, 0.7], armL: [3.3, 0.55], armR: [3.3, 0.55],
};
/** One step of a spring, solved exactly enough for any step up to a thirtieth of a second. */
function step(s, want, [hz, damp], dt) { const w = 2 * Math.PI * hz, n = Math.max(1, Math.ceil(dt * w / 0.35)), h = dt / n; for (let i = 0; i < n; i++) { s.v = (s.v + h * w * w * (want - s.x)) / (1 + 2 * damp * w * h + h * h * w * w); s.x += h * s.v; } return s.x; }

let born = 0;
/**
 * Give `self.pose` the acting pass. `rest` is every number a pose may leave out, `apply` puts a full pose on the body.
 * In a pose: `raw: 1` skips it all (a machine, a photograph), `crisp: 1` lets hands follow exactly (a clap on a beat),
 * `calm: 0..1` how much the small life shows (0 holds still, for a stare).
 */
export function acted(self, rest, apply) {
  const id = ++born; let st = null, back = null, tick = -1, epoch = -1;
  self.soft = []; // things that hang on the head: { at: a group, hz, damp, k }
  self.pose = (p) => {
    const want = { ...rest, calm: 1, ...p };
    if (now.mode === 'still' || want.raw) { apply({ ...want, swing: [0, 0, 0] }); return self; }
    if (epoch !== now.epoch || !st) { st = null; epoch = now.epoch; tick = -1; }
    if (tick === now.tick) st = back && structuredClone(back); else back = st && structuredClone(st); // posed twice in one moment: the last one counts
    tick = now.tick; const dt = now.dt, t = now.t;
    if (!st) { st = { c: {}, blink: -9, was: want.yaw, loud: want.open, slow: want.open, nod: { x: 0, v: 0 }, hair: self.soft.map(() => ({ a: { x: 0, v: 0 }, b: { x: 0, v: 0 } })), pv: 0, yv: 0 }; for (const k in want) if (k in WAY) st.c[k] = Array.isArray(want[k]) ? want[k].map((x) => ({ x, v: 0 })) : { x: want[k] ?? 0, v: 0 }; }
    // Eyes wander: a new small place every half second or so, there in two pictures
    const slot = Math.floor(t / 0.55 + noise(id) * 9), held = slot + (noise(slot + id * 31) < 0.35 ? -1 : 0), dart = 0.10 * want.calm; want.lookX += (noise(held + id * 7) - 0.5) * 2 * dart; want.lookY = (want.lookY ?? 0) + (noise(held + id * 13) - 0.5) * dart;
    // A head never hangs quite still
    want.yaw = (want.yaw ?? 0) + want.calm * 0.020 * Math.sin(t * 0.9 + id * 2.1); want.pitch = (want.pitch ?? 0) + want.calm * 0.014 * Math.sin(t * 1.27 + id); want.roll = (want.roll ?? 0) + want.calm * 0.016 * Math.sin(t * 0.71 + id * 3.3);
    const out = { ...want };
    for (const k in want) if (k in WAY) { st.c[k] ??= Array.isArray(want[k]) ? want[k].map((x) => ({ x, v: 0 })) : { x: want[k] ?? 0, v: 0 }; const w = want.crisp && (k === 'hl' || k === 'hr') ? [16, 1] : WAY[k]; out[k] = Array.isArray(want[k]) ? want[k].map((x, i) => step(st.c[k][i], x, w, dt)) : step(st.c[k], want[k] ?? 0, w, dt); }
    // A turn dips and rolls, so the nose draws an arc and not a line
    const yv = (st.c.yaw?.v ?? 0) + (st.c.turn?.v ?? 0) * 0.5, pv = st.c.pitch?.v ?? 0; out.pitch -= Math.min(0.10, Math.abs(yv) * 0.030); out.roll += clamp(yv * -0.022, -0.09, 0.09);
    // Loud words push the head
    st.loud += (want.open - st.loud) * Math.min(1, dt * 16); st.slow += (want.open - st.slow) * Math.min(1, dt * 2.2); const beat = step(st.nod, (st.loud - st.slow) * (want.beat ?? 1), [3.4, 0.6], dt); out.pitch -= beat * 0.17; out.brow += Math.max(0, beat) * 0.55;
    if ('bob' in out) out.bob += 0.0045 * want.calm * Math.sin(t * 2.1 + id * 1.7);
    // Blinks: on a fast turn, and otherwise now and then. Two pictures to shut, one shut, four to open
    if (Math.abs(yv) > 1.5 && t - st.blink > 0.9) st.blink = t; const gap = 2.7, n = Math.floor(t / gap + noise(id + 40)), own = (n - noise(id + 40) + 0.15 + 0.7 * noise(n * 3 + id)) * gap;
    for (const at of [st.blink, noise(n * 5 + id) < 0.85 ? own : -9]) { const q = t - at; if (q >= 0 && q < 0.30 && want.calm > 0) out.shut = Math.max(out.shut, q < 0.07 ? q / 0.07 : q < 0.13 ? 1 : 1 - ((q - 0.13) / 0.17) ** 0.7); }
    // Lids go with the eyes, and a real smile lifts the lower ones
    if ('squint' in out) { out.shut = clamp(out.shut - out.lookY * 0.18, 0, 1.08); out.squint = clamp(Math.max(out.squint, Math.max(0, out.smile - 0.35) * 0.62), 0, 1); }
    // What hangs on the head is left behind and swings
    const yaMax = 60, ya = clamp((yv - st.yv) / dt, -yaMax, yaMax), pa = clamp((pv - st.pv) / dt, -yaMax, yaMax); st.yv = yv; st.pv = pv;
    self.soft.forEach((q, i) => { const h = st.hair[i]; step(h.a, -pa * 0.0040 * (q.k ?? 1), [q.hz ?? 2.6, q.damp ?? 0.2], dt); step(h.b, ya * 0.0040 * (q.k ?? 1), [q.hz ?? 2.6, q.damp ?? 0.2], dt); });
    if (now.mode === 'show') { self.soft.forEach((q, i) => { q.at.rotation.set((q.x ?? 0) + st.hair[i].a.x, q.y ?? 0, (q.z ?? 0) + st.hair[i].b.x); }); out.vl = st.c.hl?.map?.((q) => q.v); out.vr = st.c.hr?.map?.((q) => q.v); out.vhop = st.c.hop?.v ?? 0; apply(out); }
    return self;
  };
  return self;
}
