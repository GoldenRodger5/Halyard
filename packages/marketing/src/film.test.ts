import { describe, expect, it } from 'vitest';
import { BOARD, CUTS, cameraFor, editDecisionList, filmProps, truthChecks } from './formats/film.js';
import { cameraAt } from '../video/premium/Stage.js';
import { __clearPhysicsCache, __simulate } from '../video/premium/Physics.js';
import { filmFrames, shotStarts, transitionFramesOf } from '../video/premium/types.js';

const props = (cut: 'appstore' | 'wide' = 'appstore') => filmProps(cut, 'footage.mp4');

describe('film truth rules', () => {
  it('pass on the storyboard as written', () => {
    const failed = truthChecks(props()).filter((c) => !c.passed);
    expect(failed).toEqual([]);
  });

  it('fail when the nutrition shot stops calling it an estimate', () => {
    const p = props();
    const n = p.shots.find((s) => s.id === 'nutrition')!;
    n.captions = [{ text: 'Per serving, *exactly.*' }];
    n.notes = [];
    expect(truthChecks(p).find((c) => c.id === 'truth.nutrition_estimate')!.passed).toBe(false);
  });

  it('fail when the original photo loses its source-dish label', () => {
    const p = props();
    p.shots.find((s) => s.id === 'original')!.notes = [];
    expect(truthChecks(p).find((c) => c.id === 'truth.source_labelled')!.passed).toBe(false);
  });

  it('fail when shots are reordered out of recorded order (a second revision passed off as one)', () => {
    const p = props();
    [p.shots[1], p.shots[2]] = [p.shots[2]!, p.shots[1]!];
    expect(truthChecks(p).find((c) => c.id === 'truth.one_take')!.passed).toBe(false);
  });

  it('say the shortened wait on screen, with the real number of seconds cut', () => {
    const p = props();
    const marked = p.shots.filter((s) => s.trim);
    expect(marked).toHaveLength(1);
    // adapting ends at 13.9 + 1.4 = 15.3 s; the next shot starts at 21.0 s: 5.7 s → "6 s".
    expect(marked[0]!.trim).toBe('6 s of the wait cut');
  });

  it('record every source range in the edit decision list', () => {
    const edl = editDecisionList();
    expect(edl.map((e) => e.shot)).toEqual(['original', 'make-it-fit', 'adapting', 'result', 'method', 'nutrition', 'saved']);
    for (const e of edl) expect(e.source_out).toBeGreaterThan(e.source_in);
  });
});

describe('film timing', () => {
  it('fits the App Store 15–30 s window', () => {
    const seconds = filmFrames(props(), transitionFramesOf) / 30;
    expect(seconds).toBeGreaterThanOrEqual(15);
    expect(seconds).toBeLessThanOrEqual(30);
  });

  it('starts each shot one dissolve before the previous one ends', () => {
    const p = props();
    const starts = shotStarts(p, transitionFramesOf);
    expect(starts[0]).toBe(0);
    expect(starts[1]).toBe(p.shots[0]!.frames - 15);
  });
});

describe('camera', () => {
  const base = CUTS.appstore.layout;
  const keys = cameraFor('appstore', [
    { at: 0, focus: [660, 1200], z: [1, 1] },
    { at: 40, dur: 20, focus: [400, 900], z: [1.2, 1.8] },
  ]);

  it('holds before a move, arrives exactly on the key, and holds after', () => {
    expect(cameraAt(10, keys, base).zoom).toBe(1);
    expect(cameraAt(20, keys, base).zoom).toBe(1);
    expect(cameraAt(40, keys, base).zoom).toBeCloseTo(1.2, 6);
    expect(cameraAt(80, keys, base).focus).toEqual([400, 900]);
  });

  it('eases: the first quarter of a move covers less than a quarter of it', () => {
    const z = cameraAt(25, keys, base).zoom; // 5 of 20 frames in
    expect(z - 1).toBeLessThan(0.25 * 0.2);
    expect(z).toBeGreaterThan(1);
  });

  it('keeps the App Store screen inside its resting rectangle (zoom ≤ 1.12)', () => {
    for (const b of BOARD) for (const k of b.keys) expect(k.z[0]).toBeLessThanOrEqual(1.12);
  });
});

describe('physics', () => {
  const items = [
    { label: 'a', w: 200, h: 60, at: 0, x: 300 },
    { label: 'b', w: 260, h: 60, at: 5, x: 420 },
    { label: 'c', w: 180, h: 60, at: 10, x: 360 },
  ];
  const tray = { x: 100, y: 400, w: 600, h: 500 };

  it('is a pure function of the frame: two fresh worlds give identical trajectories', () => {
    __clearPhysicsCache();
    const a = __simulate('k1', items, tray, 90, 30, 11);
    __clearPhysicsCache();
    const b = __simulate('k2', items, tray, 90, 30, 11);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });

  it('settles: bodies come to rest inside the tray', () => {
    __clearPhysicsCache();
    const s = __simulate('k3', items, tray, 150, 30, 11);
    const last = s[150]!;
    const prev = s[145]!;
    for (const [i, b] of last.entries()) {
      expect(b.y).toBeLessThan(tray.y + tray.h);
      expect(b.x).toBeGreaterThan(tray.x);
      expect(b.x).toBeLessThan(tray.x + tray.w);
      expect(Math.abs(b.y - prev[i]!.y)).toBeLessThan(1);
    }
  });
});
