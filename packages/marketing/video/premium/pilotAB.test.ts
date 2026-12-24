import { describe, expect, it } from 'vitest';
import { captionCollisions, insideRect, type Rect } from '../choreo/clearZone.js';
import { deadHolds } from '../choreo/holds.js';
import { A_CAPS, A_SCENES, A_SECONDS, A_STAGE } from './onionScript.js';
import { B_CAPS, B_SECONDS, PAN_WINDOWS, ROUNDS, cameraAt, lightAt, litAmount, shadowPoint, stageAt } from './shadowScript.js';
import { type Cap, capRect, lastCaptionEnd, wrapLines } from './pilotText.js';

const SAFE: Rect = { x0: 120, y0: 270, x1: 900, y1: 1250 };
const boxes = (caps: readonly Cap[]) => caps.map((c) => ({ text: c.text, from: c.from, to: c.to, box: capRect(c) }));

describe('captions sit in clear zones', () => {
  it('piece A: every caption is inside the safe box and never enters the graphic stage', () => {
    expect(A_CAPS.length).toBeGreaterThanOrEqual(20);
    expect(captionCollisions(boxes(A_CAPS), () => [A_STAGE], SAFE, 0.25)).toEqual([]);
  });
  it('piece B: every caption is inside the safe box and never enters the shadow stage', () => {
    expect(B_CAPS.length).toBeGreaterThanOrEqual(8);
    expect(captionCollisions(boxes(B_CAPS), (t) => [stageAt(t)], SAFE, 0.25)).toEqual([]);
  });
  it('the sweep can fail: a caption dropped into the stage is caught, one outside the safe box is caught', () => {
    const into = boxes([{ ...A_CAPS[2]!, y: 700 }]);
    expect(captionCollisions(into, () => [A_STAGE], SAFE).some((c) => c.reason === 'overlap')).toBe(true);
    const out = boxes([{ ...A_CAPS[2]!, x: 40 }]);
    expect(captionCollisions(out, () => [], SAFE).some((c) => c.reason === 'outside-safe')).toBe(true);
  });
  it('the estimator wraps: a long line breaks into several and a short one stays on one', () => {
    expect(wrapLines('Who builds the tears?', 132, 'serif', 768).length).toBeGreaterThanOrEqual(2);
    expect(wrapLines('Hi', 46, 'sans', 768)).toEqual(['Hi']);
    expect(insideRect({ x0: 130, y0: 300, x1: 500, y1: 400 }, SAFE)).toBe(true);
  });
});

describe('copy rules', () => {
  it('no em or en dash appears in anything a viewer reads', () => {
    for (const c of [...A_CAPS, ...B_CAPS]) expect(c.text).not.toMatch(/[–—―]/);
  });
  it('the last caption is followed by at least a second of picture', () => {
    expect(A_SECONDS - lastCaptionEnd(A_CAPS)).toBeGreaterThanOrEqual(1.0);
    expect(B_SECONDS - lastCaptionEnd(B_CAPS)).toBeGreaterThanOrEqual(1.0);
  });
  it('frame 0 is a finished picture: a title caption is fully in at its first frame', () => {
    expect(A_CAPS.find((c) => c.from === 0)?.pre).toBe(true);
    expect(B_CAPS.find((c) => c.from === 0)?.pre).toBe(true);
  });
  it('piece A has at least six distinct settings and the story beats in order', () => {
    expect(new Set(A_SCENES.map((s) => s.id)).size).toBeGreaterThanOrEqual(6);
    expect(A_SCENES.map((s) => s.id)).toEqual(['rings', 'chain', 'tube', 'paper', 'dial', 'twist', 'close']);
    for (let i = 1; i < A_SCENES.length; i++) expect(A_SCENES[i]!.from).toBeLessThan(A_SCENES[i - 1]!.to);
  });
  it('piece A states the honest ending: more sulfur compounds, and taste tests still awaiting approval', () => {
    const copy = A_CAPS.map((c) => c.text).join(' ');
    expect(copy).toMatch(/more sulfur compounds/);
    expect(copy).toMatch(/taste tests were still awaiting approval/);
    expect(copy).not.toMatch(/century|tip|trick/i);
  });
});

describe('shadow geometry', () => {
  it('the shadow lengthens as the light drops and collapses overhead', () => {
    const len = (e: number) => Math.hypot(shadowPoint(0, 400, 90, e, 0).x, shadowPoint(0, 400, 90, e, 0).y - 1040);
    expect(len(25)).toBeGreaterThan(len(40));
    expect(len(40)).toBeGreaterThan(len(60));
    expect(len(88)).toBeLessThan(15);
  });
  it('the shadow turns with the light: the tip moves from one side of the base to the other', () => {
    expect(shadowPoint(0, 400, 60, 30, 540).x).toBeGreaterThan(540);
    expect(shadowPoint(0, 400, 90, 30, 540).x).toBeCloseTo(540, 5);
    expect(shadowPoint(0, 400, 120, 30, 540).x).toBeLessThan(540);
  });
  it('three rounds, easy to hard, and the last two open on a macro of the texture clue', () => {
    expect(ROUNDS.map((r) => r.id)).toEqual(['whisk', 'spoon', 'grater']);
    expect(ROUNDS.filter((r) => r.macro).length).toBeGreaterThanOrEqual(2);
    for (const r of ROUNDS) { if (r.macro) expect(r.macro[1] - r.macro[0]).toBeCloseTo(1, 5); }
  });
  it('each round gives a guess beat of about 1.2 s in which the light is still moving, then lifts overhead', () => {
    for (let i = 0; i < ROUNDS.length; i++) {
      const r = ROUNDS[i]!;
      const a = lightAt(i, r.sweepEnd - 1.2), b = lightAt(i, r.sweepEnd);
      expect(Math.abs(b.phi - a.phi) + Math.abs(b.e - a.e)).toBeGreaterThan(3);
      expect(litAmount(i, r.sweepEnd - 0.01)).toBe(0);
      expect(litAmount(i, r.revealEnd)).toBe(1);
      expect(lightAt(i, r.revealEnd).e).toBeGreaterThan(85);
    }
  });
  it('no dead hold longer than 1.2 s in the camera and the light together, frame by frame', () => {
    const frames: number[][] = [];
    for (let f = 0; f < B_SECONDS * 30; f++) {
      const t = f / 30, c = cameraAt(t);
      const row = [c.fx, c.fy, c.scale * 100];
      ROUNDS.forEach((_, i) => { const l = lightAt(i, t); row.push(l.phi * 3, l.e * 3, litAmount(i, t) * 100); });
      frames.push(row);
    }
    expect(deadHolds(frames, 30, 1.2, 0.35)).toEqual([]);
  });
  it('the camera pans between rounds and returns to the wide shot', () => {
    expect(cameraAt(0).fx).toBeCloseTo(ROUNDS[0]!.x0, 5);
    expect(cameraAt(PAN_WINDOWS[1]![1] + 3).fx).toBeCloseTo(ROUNDS[2]!.x0, 0);
    expect(cameraAt(ROUNDS[1]!.macro![0]).scale).toBeGreaterThan(3);
    expect(cameraAt(ROUNDS[1]!.macro![1] + 1.2).scale).toBeLessThan(1.6);
  });
});
