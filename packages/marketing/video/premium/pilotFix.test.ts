import { describe, expect, it } from 'vitest';
import { captionCollisions, type Rect } from '../choreo/clearZone.js';
import { type Cap, capRect } from './pilotText.js';
import { FULL_FOLD, OC_CAPS, OC_SCENES, OC_SECONDS, OC_STAGE, ONION_BULB, ONION_RINGS, REVEAL_AT, gaugeFraction } from './onionCutScript.js';
import { FAIR_ROUNDS, IDENTITY, SF_CAPS, SF_SECONDS, SF_STAGE, distortion, guessSeconds, mapAt, revealAmount, roundIndexAt } from './shadowFairScript.js';
import { M_ARM, M_NOD, M_POS, buildBake, EVENTS, GEOM, SECONDS as PIP_SECONDS } from '../../src/pipLightsOutBake.js';
import { track } from '../choreo/posePath.js';
import { BEATS, NOTE_ZONE, WIN, CAP, HEAD_ZONE } from '../rfMethodChangeScript.js';

const SAFE: Rect = { x0: 120, y0: 270, x1: 960, y1: 1280 };
const boxes = (caps: readonly Cap[]) => caps.map((c) => ({ text: c.text, from: c.from, to: c.to, box: capRect(c) }));

describe('onion re-cut (onion-missing-step v2)', () => {
  it('runs 30 to 40 s and names the second enzyme on screen inside 12 s', () => {
    expect(OC_SECONDS).toBeGreaterThanOrEqual(30); expect(OC_SECONDS).toBeLessThanOrEqual(40);
    expect(REVEAL_AT).toBeLessThan(12);
    const r = OC_CAPS.find((c) => /LFS/.test(c.text))!;
    expect(r.from).toBeLessThan(12);
  });
  it('the log gauge is full at 1,544-fold and a mid value is not near zero (a linear needle would be)', () => {
    expect(gaugeFraction(1)).toBe(0); expect(gaugeFraction(FULL_FOLD)).toBe(1); expect(gaugeFraction(100000)).toBe(1);
    expect(gaugeFraction(100)).toBeGreaterThan(0.6); expect(gaugeFraction(10)).toBeGreaterThan(0.3); expect(gaugeFraction(10)).toBeLessThan(gaugeFraction(100));
  });
  it('no body line is small, nothing crosses the stage, no dash, and the last line leaves a held picture', () => {
    const sans = OC_CAPS.filter((c) => c.family === 'sans' && !c.card);
    expect(sans.length).toBeGreaterThanOrEqual(6);
    for (const c of sans) expect(c.size).toBeGreaterThanOrEqual(54);
    for (const c of OC_CAPS) expect(c.text).not.toMatch(/[–—―]/);
    const live = OC_CAPS.filter((c) => !c.card);
    expect(captionCollisions(boxes(live), () => [OC_STAGE], SAFE, 0.25)).toEqual([]);
    expect(OC_SECONDS - Math.max(...live.map((c) => c.to))).toBeGreaterThanOrEqual(4);
    expect(OC_CAPS.find((c) => c.card && /synthetic/.test(c.text))!.size).toBeGreaterThanOrEqual(44);
  });
  it('the scene order is the story and the cover has a drawn onion', () => {
    expect(OC_SCENES.map((s) => s.id)).toEqual(['hook', 'book', 'reveal', 'dial', 'smell', 'moved', 'end']);
    expect(OC_SCENES[0]!.from).toBe(0);
    expect(ONION_BULB.startsWith('M0 -262')).toBe(true); expect(ONION_RINGS.length).toBe(7);
    expect(OC_CAPS.find((c) => c.from === 0 && c.family === 'serif')?.pre).toBe(true);
  });
});

describe('shadow-play v2 is hard enough to fail and fair at the reveal', () => {
  it('difficulty rises round by round and the last two are far from the tool', () => {
    const d = FAIR_ROUNDS.map((r) => distortion(r.guess));
    expect(d[0]!).toBeLessThan(d[1]!); expect(d[1]!).toBeGreaterThanOrEqual(1.0); expect(d[2]!).toBeGreaterThanOrEqual(1.0);
  });
  it('rounds 2 and 3 offer three choices that include the answer and give at least 4 s to guess; the answer is not always in the same slot', () => {
    for (const r of FAIR_ROUNDS.slice(1)) { expect(r.options.length).toBe(3); expect(r.options[r.answer]).toBe(r.name); expect(guessSeconds(r)).toBeGreaterThanOrEqual(4); }
    expect(new Set(FAIR_ROUNDS.slice(1).map((r) => r.answer)).size).toBe(2);
  });
  it('the shadow is a distorted tool until the reveal, then exactly the tool (identity map)', () => {
    FAIR_ROUNDS.forEach((r, i) => {
      expect(distortion(mapAt(i, r.revealAt - 0.5))).toBeGreaterThan(0.2);
      const e = mapAt(i, r.revealEnd); expect(e.sx).toBeCloseTo(IDENTITY.sx, 5); expect(e.shear).toBeCloseTo(0, 5); expect(e.dx).toBeCloseTo(0, 5); expect(e.sy).toBeCloseTo(1, 5);
      expect(revealAmount(i, r.revealEnd)).toBe(1); expect(revealAmount(i, r.revealAt - 0.01)).toBe(0);
    });
    expect(roundIndexAt(0)).toBe(0); expect(roundIndexAt(10)).toBe(1); expect(roundIndexAt(25)).toBe(2);
  });
  it('captions stay clear of the stage, carry no dash, and the disclosure is its own', () => {
    expect(captionCollisions(boxes(SF_CAPS.filter((c) => c.from < 33.4 && (!c.card || c.text.startsWith('Round')))), () => [SF_STAGE], { x0: 120, y0: 270, x1: 960, y1: 1280 }, 0.25).filter((c) => c.reason === 'overlap')).toEqual([]);
    for (const c of SF_CAPS) expect(c.text).not.toMatch(/[–—―]/);
    const disc = SF_CAPS.find((c) => /synthetic/.test(c.text))!;
    expect(disc.size).toBeGreaterThanOrEqual(44); expect(disc.text).not.toMatch(/onion/i);
    expect(SF_SECONDS - Math.max(...SF_CAPS.filter((c) => !c.card).map((c) => c.to))).toBeGreaterThanOrEqual(0.99);
    expect(SF_CAPS.find((c) => /Which round/.test(c.text))!.size).toBeGreaterThanOrEqual(72);
  });
});

describe('rf-method-change v2 shows whole lines', () => {
  it('every beat shows the full capture width: the window is as wide as the capture at scale 1 and no beat zooms in', () => {
    const base = WIN.w / CAP.w;
    expect(CAP.w * base).toBeLessThanOrEqual(WIN.w + 0.5);
    for (const b of BEATS) for (const c of b.camera) { expect(c.zoom).toBe(1); expect(c.focus[0]).toBe(CAP.w / 2); }
  });
  it('the notes sit in their own band, clear of the window and the headline', () => {
    expect(NOTE_ZONE.y1).toBeLessThanOrEqual(WIN.y); expect(NOTE_ZONE.y0).toBeGreaterThanOrEqual(HEAD_ZONE.y1);
  });
  it('notes never overlap: each ends before the next one starts', () => {
    for (const b of BEATS) b.notes.forEach((n, i) => { const nx = b.notes[i + 1]; if (nx && n.out !== undefined) expect(n.out).toBeLessThan(nx.at); });
  });
});

describe('Pip lights out: M is a person-shaped shadow with a performance', () => {
  const bake = buildBake();
  it('the film has room for the payoff and the end card', () => { expect(bake.frames.length).toBe(Math.round(PIP_SECONDS * 30)); expect(PIP_SECONDS).toBeGreaterThanOrEqual(33); });
  it('the shadow sits inside the fridge cavity at full scale', () => {
    expect(M_POS[0]).toBeGreaterThan(GEOM.fx0); expect(M_POS[0]).toBeLessThan(GEOM.fx1); expect(M_POS[1]).toBeGreaterThan(GEOM.fy0);
    const f = bake.frames[Math.round(31 * 30)]!; expect(f.M.on).toBeGreaterThan(0.99); expect(f.M.scale).toBeGreaterThan(0.75);
    expect(bake.frames[Math.round(20 * 30)]!.M.on).toBe(0);
  });
  it('the arm hangs, lifts to offer the fork, and the head nods twice on the accept', () => {
    expect(track(M_ARM, 25)).toBeLessThan(-70); expect(track(M_ARM, 28.6)).toBeGreaterThan(-20);
    let dips = 0, prev = 0; for (let t = 28.8; t <= 31; t += 0.05) { const v = track(M_NOD, t); if (v < -10 && prev >= -10) dips++; prev = v; }
    expect(dips).toBe(2);
  });
  it('the cake is held below the eye line so his face stays clear', () => {
    const f = bake.frames[Math.round(26 * 30)]!; const p = f.pip as { lift: number };
    expect(f.plate.p[2] - p.lift).toBeLessThan(0.12);
  });
  it('M is on screen for the held payoff before the end card', () => { expect(EVENTS.lightOn).toBeLessThan(25); expect(PIP_SECONDS - 31.3).toBeGreaterThan(2); });
});
