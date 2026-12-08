import { describe, expect, it } from 'vitest';
import { limbHand, twoBoneIK } from './twoBoneIK.js';
import { deadHolds } from './holds.js';
import { captionCollisions, firstClearBand, insideRect, rectsOverlap } from './clearZone.js';
import { bounceDrop } from './drop.js';
import { twoBoneIK3 } from './twoBoneIK3.js';

describe('twoBoneIK', () => {
  it('a target at full stretch straightens the limb along the line', () => {
    const p = twoBoneIK([0, 0], [2, 0], 1, 1);
    expect(p.rootDeg).toBeCloseTo(0, 6); expect(p.jointDeg).toBeCloseTo(0, 6);
    expect(p.hand[0]).toBeCloseTo(2, 6); expect(p.hand[1]).toBeCloseTo(0, 6); expect(p.reached).toBe(true);
  });
  it('equal bones reaching (1,1) fold a right angle: root points along +x, the joint bends 90 degrees to the counter-clockwise side', () => {
    const p = twoBoneIK([0, 0], [1, 1], 1, 1, 1);
    expect(p.rootDeg).toBeCloseTo(0, 6); expect(p.jointDeg).toBeCloseTo(90, 6);
    expect(p.hand[0]).toBeCloseTo(1, 6); expect(p.hand[1]).toBeCloseTo(1, 6);
    const q = twoBoneIK([0, 0], [1, 1], 1, 1, -1);
    expect(q.rootDeg).toBeCloseTo(90, 6); expect(q.jointDeg).toBeCloseTo(-90, 6);
  });
  it('a 3-4-5 reach with bones 3 and 4 lands exactly on the target and forward kinematics agrees', () => {
    const p = twoBoneIK([1, 1], [1 + 5 * Math.cos(Math.PI / 6), 1 + 5 * Math.sin(Math.PI / 6)], 3, 4, 1);
    const h = limbHand([1, 1], p.rootDeg, p.jointDeg, 3, 4);
    expect(h[0]).toBeCloseTo(1 + 5 * Math.cos(Math.PI / 6), 6); expect(h[1]).toBeCloseTo(1 + 5 * Math.sin(Math.PI / 6), 6);
    expect(p.jointDeg).toBeCloseTo(90, 6); // 3-4-5 triangle: the angle between the bones is a right angle
  });
  it('an unreachable target is clamped to full stretch and reported', () => {
    const p = twoBoneIK([0, 0], [0, 10], 1, 1);
    expect(p.reached).toBe(false); expect(p.hand[0]).toBeCloseTo(0, 6); expect(p.hand[1]).toBeCloseTo(2, 6); expect(p.rootDeg).toBeCloseTo(90, 6);
  });
  it('rejects a zero-length bone', () => { expect(() => twoBoneIK([0, 0], [1, 0], 0, 1)).toThrow(); });
});

describe('deadHolds', () => {
  const still = (n: number, v: number) => Array.from({ length: n }, () => [v, 0]);
  it('reports a still stretch longer than the budget and not a shorter one', () => {
    const frames = [...still(10, 0), [5, 0], ...still(40, 5)]; // 10 frames still, a jump, 41 frames still (the jump frame starts the second hold)
    const holds = deadHolds(frames, 30, 1.2, 0.01);
    expect(holds).toEqual([{ startFrame: 10, endFrame: 50, seconds: 41 / 30 }]);
  });
  it('treats movement beyond epsilon as the end of a hold and sub-epsilon drift as still', () => {
    const drift = Array.from({ length: 60 }, (_, i) => [i * 0.001]);
    expect(deadHolds(drift, 30, 1.2, 0.1)).toHaveLength(1);
    expect(deadHolds(drift, 30, 1.2, 0.01)).toHaveLength(0);
  });
  it('an empty table has no holds and bad arguments throw', () => {
    expect(deadHolds([], 30, 1, 0)).toEqual([]);
  });
  it('a hold exactly as long as the budget is allowed, one frame longer is not, and bad arguments throw', () => {
    const still = (n: number) => [...Array.from({ length: n }, () => [0]), [5]];
    expect(deadHolds(still(30), 30, 1, 0.01)).toEqual([]);
    expect(deadHolds(still(31), 30, 1, 0.01)).toHaveLength(1);
    expect(() => deadHolds([[0]], 0, 1, 0)).toThrow();
  });
});

describe('clearZone', () => {
  const a = { x0: 0, y0: 0, x1: 10, y1: 10 };
  it('overlap needs shared area, touching edges do not count', () => {
    expect(rectsOverlap(a, { x0: 5, y0: 5, x1: 15, y1: 15 })).toBe(true);
    expect(rectsOverlap(a, { x0: 10, y0: 0, x1: 20, y1: 10 })).toBe(false);
    expect(insideRect({ x0: 1, y0: 1, x1: 9, y1: 9 }, a)).toBe(true);
    expect(insideRect({ x0: 1, y0: 1, x1: 11, y1: 9 }, a)).toBe(false);
  });
  it('captionCollisions samples on the grid and names the reason', () => {
    const safe = { x0: 0, y0: 0, x1: 100, y1: 100 };
    const obstacle = (t: number) => (t >= 1 ? [{ x0: 40, y0: 40, x1: 60, y1: 60 }] : []);
    const caps = [{ text: 'a', from: 0, to: 2, box: { x0: 45, y0: 45, x1: 55, y1: 55 } }, { text: 'b', from: 0, to: 1, box: { x0: 90, y0: 90, x1: 110, y1: 95 } }];
    expect(captionCollisions(caps, obstacle, safe, 0.5)).toEqual([
      { text: 'a', t: 1, reason: 'overlap' }, { text: 'a', t: 1.5, reason: 'overlap' },
      { text: 'b', t: 0, reason: 'outside-safe' }, { text: 'b', t: 0.5, reason: 'outside-safe' },
    ]);
  });
  it('firstClearBand takes the first band that stays clear over the whole window, null when none does', () => {
    const obstacle = (t: number) => [{ x0: 0, y0: 0, x1: 100, y1: 10 + 10 * t }];
    const bands = [{ x0: 0, y0: 0, x1: 100, y1: 30 }, { x0: 0, y0: 50, x1: 100, y1: 80 }];
    expect(firstClearBand(bands, obstacle, 0, 1)).toEqual(bands[1]);
    expect(firstClearBand(bands, obstacle, 0, 5)).toBeNull();
  });
});

describe('bounceDrop', () => {
  it('free fall: 4.9 m in one second from rest, 0 at ground', () => {
    expect(bounceDrop(1, 4.905, 9.81, 0.5)).toBeCloseTo(0, 9);
    expect(bounceDrop(0.5, 4.905, 9.81, 0.5)).toBeCloseTo(4.905 - 0.5 * 9.81 * 0.25, 9);
    expect(bounceDrop(-1, 3, 9.81, 0.5)).toBe(3);
  });
  it('first bounce rises to restitution squared times the drop height and comes down after twice the rebound time', () => {
    // fall time 1 s from 4.905 m; rebound speed 9.81 * 0.5; peak height v^2 / 2g = 1.22625 at t = 1 + 0.5
    expect(bounceDrop(1.5, 4.905, 9.81, 0.5)).toBeCloseTo(1.22625, 6);
    expect(bounceDrop(2, 4.905, 9.81, 0.5)).toBeCloseTo(0, 9);
  });
  it('rejects restitution of 1 or more', () => { expect(() => bounceDrop(1, 1, 9.81, 1)).toThrow(); });
});

describe('twoBoneIK3', () => {
  it('equal bones reaching (1,0,1) from the origin with the pole along +z put the joint at (0,0,1)... mirrored: pole +x puts it at (1,0,0)', () => {
    const a = twoBoneIK3([0, 0, 0], [1, 0, 1], [1, 0, 0], 1, 1);
    expect(a.joint[0]).toBeCloseTo(1, 6); expect(a.joint[1]).toBeCloseTo(0, 6); expect(a.joint[2]).toBeCloseTo(0, 6);
    const b = twoBoneIK3([0, 0, 0], [1, 0, 1], [0, 0, 1], 1, 1);
    expect(b.joint[0]).toBeCloseTo(0, 6); expect(b.joint[2]).toBeCloseTo(1, 6);
    expect(a.hand).toEqual([1, 0, 1]); expect(a.reached).toBe(true);
  });
  it('the joint is exactly l1 from the root and l2 from the hand', () => {
    const r = twoBoneIK3([0.1, 0.2, 0.3], [0.9, 0.5, 0.8], [0.2, -1, 0], 0.7, 0.6);
    expect(Math.hypot(r.joint[0] - 0.1, r.joint[1] - 0.2, r.joint[2] - 0.3)).toBeCloseTo(0.7, 9);
    expect(Math.hypot(r.joint[0] - r.hand[0], r.joint[1] - r.hand[1], r.joint[2] - r.hand[2])).toBeCloseTo(0.6, 9);
  });
  it('an out-of-reach target stretches the limb straight and reports it', () => {
    const r = twoBoneIK3([0, 0, 0], [0, 0, 10], [1, 0, 0], 1, 1);
    expect(r.reached).toBe(false); expect(r.hand[2]).toBeCloseTo(2, 9); expect(r.joint[0]).toBeCloseTo(0, 6); expect(r.joint[2]).toBeCloseTo(1, 6);
  });
});
