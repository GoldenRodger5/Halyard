/**
 * A drawn film (`flat/pip/*.js`) as a performance and nothing else. The film runs on a canvas that
 * draws nothing, and every actor, prop and cloud it asks for is written down with its place, so the
 * same acting, to the same voices, can be staged in three dimensions.
 */
/** A canvas that only remembers where its origin went. */
function blank() {
  let m = new DOMMatrix(); const stack = [], own = { get m() { return m; }, reset() { m = new DOMMatrix(); stack.length = 0; }, save() { stack.push(m); }, restore() { m = stack.pop() ?? new DOMMatrix(); }, translate(x, y) { m = m.translate(x, y); }, rotate(a) { m = m.rotate(a * 57.29578); }, scale(x, y = x) { m = m.scale(x, y); }, measureText: (s) => ({ width: String(s).length * 40 }), setTransform() {}, createLinearGradient: () => ({ addColorStop() {} }) };
  return new Proxy(own, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
}
/** Runs rig + look + film; returns `act(i, t, q)`: everything shot i asks for at time t, in drawn pixels. */
export function perform(rig, look, film, T, names = []) {
  const G = blank(), win = {}; let log = [], shown = null;
  const rec = (k, o) => { const m = G.m; log.push({ k, x0: m.e, y0: m.f, k0: Math.hypot(m.a, m.b), flip: m.a < 0 ? -1 : 1, ...o }); };
  const src = [rig.replace(/^const G = .*$/m, ''), look.replace('window.LOOK =', 'const LOOK = window.LOOK ='), film,
    'actor = function (who, t, keys, opt = {}) { const p = { ...pose(t, keys), ...opt }; p.sq += hit(t, who, 0.10); p.ly += hit(t, who, 0.6); p.bh += 1.2 * Math.max(0, hit(t, who, 0.8)); p.rot += 0.012 * Math.sin(t * 5 + who.length); p.lh = [p.lh[0], p.lh[1] + hit(t, who, 0.11)]; p.rh = [p.rh[0], p.rh[1] + hit(t, who, 0.11)]; REC.rec("actor", { who, p }); return body(who, p); };',
    'camera = function (z, x, y, draw) { REC.cam({ z, x, y }); draw(); };',
    ...names.map((n) => `${n} = function (...a) { REC.rec("${n}", { a }); };`),
    'for (const n of ["set", "knife", "slice", "burst", "flash"]) LOOK[n] = (...a) => REC.rec(n, { a });',
    'return { L, over, S, play, mix, ease, snap, spring, clamp, rnd, KIND, eval: (s) => eval(s) };'].join('\n;');
  const api = new Function('T', 'window', 'document', 'G', 'REC', src)(T, win, { querySelector: () => ({ getContext: () => G }) }, G, { rec, cam: (c) => { shown = c; } });
  const cut = win.CUT, end = win.END;
  return { ...api, cut, end, act(i, t) { G.reset(); log = []; shown = null; const b = cut[i + 1] ?? end; win.SHOTS[i](Math.max(t, cut[i] - 0.15), Math.min(1.15, Math.max(-0.1, (t - cut[i]) / (b - cut[i])))); return { log, cam: shown }; } };
}
