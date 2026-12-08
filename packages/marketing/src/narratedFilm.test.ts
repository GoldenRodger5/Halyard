import { describe, expect, it } from 'vitest';
import { HALF_EGG_BEATS } from '../video/PipEgg.js';
import { COURT_BEATS } from '../video/TomatoCourt.js';
import { PILOT_BEATS } from '../video/PipPilot.js';
import { HALF_EGG_STORYBOARD, PILOT_STORYBOARD } from '../video/sets/pipDirection.js';
import { kf } from '../video/PipStage.js';
import { COURT_SPEC, COURT_SCRIPT, courtFoley } from './formats/tomatoCourt.js';
import { HALF_EGG_SPEC, HALF_EGG_SCRIPT, halfEggFoley } from './formats/pipEgg.js';
import { PILOT_SPEC, PILOT_SCRIPT, pilotFoley } from './formats/pipPilot.js';
import { FPS } from './studio.js';
import { BERRY_SOURCES, BERRY_SCRIPT } from './formats/foodPuzzle.js';
import { REST_SCRIPT } from './formats/pipRest.js';

const specs = [
  { name: 'half egg', spec: HALF_EGG_SPEC, script: HALF_EGG_SCRIPT, beats: HALF_EGG_BEATS, foley: halfEggFoley },
  { name: 'tomato court', spec: COURT_SPEC, script: COURT_SCRIPT, beats: COURT_BEATS, foley: courtFoley },
  { name: 'pilot', spec: PILOT_SPEC, script: PILOT_SCRIPT, beats: PILOT_BEATS, foley: pilotFoley },
] as const;
const fakeBeats = (script: ReadonlyArray<{ id: string; minSeconds: number }>) => { let at = 0; return script.map((l) => { const frames = Math.round(l.minSeconds * FPS); const b = { id: l.id, from: at, frames, caption: l.id }; at += frames; return b; }); };

describe('2026-12-08 narrated films', () => {
  for (const { name, spec, script, beats, foley } of specs) {
    it(`${name}: script order equals the animation beats, with no dashes anywhere the reader sees`, () => {
      expect(script.map((l) => l.id)).toEqual([...beats]);
      expect(script.length).toBeGreaterThanOrEqual(7);
      const visible = [...script.map((l) => l.text), spec.postText, ...spec.visibleCopy];
      expect(visible.filter((t) => /[–—]/.test(t))).toEqual([]);
    });
    it(`${name}: foley cues land inside the film`, () => {
      const beatsOut = fakeBeats(script);
      const total = beatsOut.reduce((n, b) => n + b.frames, 0) / FPS;
      const cues = foley(beatsOut);
      expect(cues.length).toBeGreaterThan(20);
      expect(cues.filter((c) => !(Number.isFinite(c.at) && c.at >= 0 && c.at < total))).toEqual([]);
    });
  }
  it('the pilot is a pilot: nonpromotional, 65 to 90 s, and every beat cuts at least once', () => {
    expect(PILOT_SPEC.band).toEqual({ minSeconds: 65, maxSeconds: 90 });
    expect(PILOT_SPEC.commercial).toBeUndefined();
    expect(PILOT_SPEC.sources).toEqual([]);
    expect(fakeBeats(PILOT_SCRIPT).reduce((n, b) => n + b.frames, 0) / FPS).toBeGreaterThan(65);
    // The cold open is one continuous held take on the giant cookie; every other beat cuts.
    for (const id of PILOT_BEATS.filter((b) => b !== 'cold')) expect(PILOT_STORYBOARD[id]?.length, id).toBeGreaterThanOrEqual(2);
    expect(PILOT_STORYBOARD.cold?.length).toBe(1);
    for (const id of HALF_EGG_BEATS) expect(HALF_EGG_STORYBOARD[id]?.length, id).toBeGreaterThanOrEqual(2);
  });
  it('the tomato film cites two fetched sources and states their limits', () => {
    expect(COURT_SPEC.sources.map((s) => s.id)).toEqual(['nixHeddenLoc', 'nixHeddenCornell']);
    expect(COURT_SPEC.sources.every((s) => s.url.startsWith('https://') && s.quote.length > 40)).toBe(true);
    expect(COURT_SPEC.uncertainty).toContain('same opinion');
  });
  it('review fixes 2026-12-08: wording that the reviewer flagged stays fixed', () => {
    expect(PILOT_SCRIPT[0]!.id).toBe('cold');
    expect(PILOT_SCRIPT.map((l) => l.id)).not.toContain('go');
    expect(COURT_SCRIPT.find((l) => l.id === 'botany')!.text).not.toMatch(/court agreed/i);
    expect(COURT_SCRIPT.find((l) => l.id === 'botany')!.text).toMatch(/accepted/);
    expect(HALF_EGG_SCRIPT.find((l) => l.id === 'weigh')!.text).toMatch(/without the shell/);
    expect(HALF_EGG_SPEC.postText).toMatch(/without the shell/);
    expect(REST_SCRIPT.find((l) => l.id === 'takeaway')!.text).toMatch(/thermometer/);
    expect(BERRY_SOURCES.map((s) => s.id)).toContain('leewardBotany');
    expect(BERRY_SCRIPT.find((l) => l.id === 'clue1')!.text).toMatch(/ovary/);
  });
  it('kf eases between keys and holds both ends', () => {
    expect(kf(-5, [[0, 10], [10, 20]])).toBe(10);
    expect(kf(99, [[0, 10], [10, 20], [20, 5]])).toBe(5);
    expect(kf(10, [[0, 10], [10, 20], [20, 5]])).toBe(20);
    expect(kf(5, [[0, 0], [10, 100]])).toBeCloseTo(50, 0);
  });
});
