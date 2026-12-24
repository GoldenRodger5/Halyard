/**
 * What every flat (2D) style shares: a clock, easing, lips that follow the voice.
 * A film page loads its timing file, then this, then its style, then draws.
 *
 *   window.TIMING = { end, lines: [{ at, dur, who, words, mouth }] }   // mouth: 24 values a second
 */
/* exported W, H, clamp, lerp, ease, back, track, rng, held, voice, L, wordAt, blink, settle, turn */
const W = 1080, H = 1920, FPS = 30;
const L = window.TIMING.lines;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const back = (t, a, b, s = 1.9) => { const k = clamp((t - a) / (b - a)) - 1; return 1 + (s + 1) * k ** 3 + s * k * k; };
/** track(t, [time, value], [time, value, 'back' | 'in' | 'cut'], ...) */
function track(t, ...keys) {
  let [at, v] = keys[0];
  if (t <= at) return v;
  for (const [b, w, how] of keys.slice(1)) {
    if (t < b) return how === 'cut' ? v : lerp(v, w, how === 'back' ? back(t, at, b) : how === 'in' ? clamp((t - at) / (b - at)) ** 2.4 : ease(t, at, b));
    [at, v] = [b, w];
  }
  return v;
}
/** The same numbers every time for the same seed, so any frame can be drawn alone. */
function rng(seed) {
  let s = (Math.imul(seed + 11, 2654435761) >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
/** Hand-made films hold each picture. `held(t, 12)` is the clock at twelve pictures a second. */
const held = (t, rate) => Math.floor(t * rate + 1e-6) / rate;
/** How open a speaker's mouth is, 0 to 1. */
function voice(t, who) {
  for (const l of L) if (l.who === who && t >= l.at && t < l.at + l.dur) return l.mouth[Math.min(l.mouth.length - 1, Math.floor((t - l.at) * 24))] || 0;
  return 0;
}
/** The line being said and which word of it has been reached. */
function wordAt(t, tail = 0.25) {
  // Gone by the time the picture cuts to whoever speaks next
  const l = L.findLast((x, i) => t >= x.at - 0.03 && t < Math.min(x.at + x.dur + tail, (L[i + 1]?.at ?? Infinity) - 0.13));
  return l && { line: l, n: l.words.filter((w) => t >= w.at - 0.04).length };
}
const blink = (t, ...at) => at.some((a) => Math.abs(t - a) < 0.075);
const settle = (t, at, speed = 26, damp = 7) => (t < at ? 0 : Math.exp(-damp * (t - at)) * Math.sin(speed * (t - at)));
const turn = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
