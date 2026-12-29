import { beforeEach, describe, expect, it } from 'vitest';

// The acting pass is plain JavaScript for the browser, with nothing imported.
// @ts-expect-error no types on purpose
import { acted, now } from '../toycast/act.js';

type Pose = Record<string, number | number[]>;
const rest = { lookX: 0, lookY: 0, shut: 0.2, squint: 0, brow: 0, open: 0, smile: 0.2, yaw: 0, pitch: 0, roll: 0, bob: 0, turn: 0, hr: [0.36, 0.6, 0.1] };

/** Plays a shot the way stage.js does and gives back what the body was told at each sixtieth. */
function play(pose: (t: number) => Pose, until: number, from = 0): Pose[] {
  const seen: Pose[] = [], self: { pose?: (p: Pose) => void; soft?: unknown[] } = {};
  acted(self, rest, (p: Pose) => seen.push(structuredClone(p)));
  now.epoch++;
  for (let i = 0; i <= Math.round((until - from) * 60); i++) {
    Object.assign(now, { t: from + i / 60, dt: 1 / 60, tick: now.tick + 1, mode: 'show' });
    self.pose!(pose(from + i / 60));
  }
  now.mode = 'still';
  return seen;
}
const reached = (seen: Pose[], key: string, at: number) => seen.findIndex((p) => (p[key] as number) >= at);

describe('the acting pass', () => {
  beforeEach(() => Object.assign(now, { mode: 'still' }));
  const turn = (t: number): Pose => ({ calm: 0, yaw: t > 0.2 ? 0.6 : 0, lookX: t > 0.2 ? 0.8 : 0 });

  it('moves the eyes before the head, and lets the head go past and settle', () => {
    const seen = play(turn, 2), yaw = seen.map((p) => p.yaw as number);
    expect(reached(seen, 'lookX', 0.4)).toBeLessThan(reached(seen, 'yaw', 0.3));
    expect(Math.max(...yaw)).toBeGreaterThan(0.61);
    expect(Math.max(...yaw)).toBeLessThan(0.72);
    expect(yaw.at(-1)).toBeCloseTo(0.6, 2);
  });

  it('dips the head in the middle of a turn', () => {
    expect(Math.min(...play(turn, 1).map((p) => p.pitch as number))).toBeLessThan(-0.03);
  });

  it('blinks on a fast turn, and never during a stare', () => {
    expect(Math.max(...play((t) => ({ ...turn(t), calm: 1 }), 1).map((p) => p.shut as number))).toBeGreaterThan(0.95);
    expect(Math.max(...play(() => ({ calm: 0 }), 12).map((p) => p.shut as number))).toBeLessThan(0.3);
  });

  it('keeps listeners alive and every number finite', () => {
    const seen = play((t) => ({ open: Math.abs(Math.sin(t * 9)), hr: [Math.sin(t * 7), 1, 0.3] }), 8);
    expect(new Set(seen.map((p) => (p.lookX as number).toFixed(2))).size).toBeGreaterThan(5);
    for (const p of seen) for (const v of Object.values(p).flat()) if (v !== undefined) expect(Number.isFinite(v)).toBe(true);
  });

  it('uses only the last of two poses given in one moment', () => {
    const seen: Pose[] = [], self: { pose?: (p: Pose) => void } = {};
    acted(self, rest, (p: Pose) => seen.push(p));
    now.epoch++;
    for (let i = 0; i < 90; i++) {
      Object.assign(now, { t: i / 60, dt: 1 / 60, tick: now.tick + 1, mode: 'show' });
      self.pose!({ calm: 0, yaw: -0.8 });
      self.pose!({ calm: 0, yaw: 0.5 });
    }
    expect(seen.at(-1)!.yaw as number).toBeCloseTo(0.5, 2);
  });

  it('changes nothing when a pose asks for no acting', () => {
    expect(play(() => ({ raw: 1, yaw: 0.37 }), 0.2).every((p) => p.yaw === 0.37)).toBe(true);
  });
});
