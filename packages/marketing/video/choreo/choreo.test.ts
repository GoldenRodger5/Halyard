import { describe, expect, it } from 'vitest';
import { anticipatedMove, blendPose, ease, onSteps, springStep, track } from './posePath.js';
import { impactSquash, squashStretch, stretchAlongVelocity } from './squash.js';
import { blurRadiusPx, focusPull, orbitCamera, parallaxShift, project, type Camera } from './cameraRig.js';
import { castOffset, contactShadow } from './contactShadow.js';
import { isSmearFrame, smearGhosts } from './smear.js';
import { slamScale, typeReveal } from './kineticType.js';
import { capacityFraction, levelForFill, liquidCrossSection, lipLevel, polygonArea, spillStep, streamPoints, streamWidth, volumeBelow } from './pour.js';

const cup = { radius: 1, height: 2 };
const flat: Camera = { pos: [0, 0, 0], yawDeg: 0, pitchDeg: 0, fovDeg: 90, width: 600, height: 1000 };

describe('posePath', () => {
  it('named curves hit their ends and the hold is a step', () => {
    expect([ease('linear', 0), ease('linear', 1), ease('in', 0.5), ease('out', 0.5), ease('inOut', 0.5)]).toEqual([0, 1, 0.125, 0.875, 0.5]);
    expect([ease('hold', 0.99), ease('hold', 1)]).toEqual([0, 1]);
    expect(ease('back', 0.5)).toBeCloseTo(1 + 2.70158 * -0.125 + 1.70158 * 0.25, 6);
  });
  it('track interpolates between keys, holds the ends and honours a hold key', () => {
    const keys = [{ t: 0, v: 10 }, { t: 10, v: 20, ease: 'linear' as const }, { t: 20, v: 40, ease: 'hold' as const }];
    expect([track(keys, -5), track(keys, 5), track(keys, 10), track(keys, 19.9), track(keys, 20), track(keys, 99)]).toEqual([10, 15, 20, 20, 40, 40]);
    expect(() => track([], 0)).toThrow();
    expect(() => track([{ t: 5, v: 0 }, { t: 1, v: 1 }], 7)).toThrow();
  });
  it('anticipatedMove winds up away from the target, strikes it, overshoots and rests on it', () => {
    expect(anticipatedMove(0, 0, 10)).toBe(0);
    expect(anticipatedMove(0.3, 0, 10)).toBeCloseTo(-1.8, 9);
    expect(anticipatedMove(0.55, 0, 10)).toBeCloseTo(10, 9);
    expect(anticipatedMove(0.55 + 0.45 * 0.4, 0, 10)).toBeCloseTo(11.2, 9);
    expect(anticipatedMove(1, 0, 10)).toBeCloseTo(10, 9);
    expect(anticipatedMove(0.1, 0, 10)).toBeLessThan(0);
    expect(() => anticipatedMove(0.5, 0, 1, { windup: 0.6, strike: 0.5 })).toThrow();
  });
  it('springStep starts at 0, overshoots, and settles at 1', () => {
    expect(springStep(-1, 0.5, 10)).toBe(0);
    expect(springStep(0.2, 0.5, 10)).toBeCloseTo(0.8494256, 6);
    expect(springStep(1.0, 0.5, 10)).toBeCloseTo(1.0021701, 6);
    expect(() => springStep(1, 1.2, 10)).toThrow();
  });
  it('blendPose mixes shared channels and leaves the rest', () => {
    expect(blendPose({ lean: 0, squash: 0.2, look: 1 }, { lean: 10, squash: -0.2 }, 0.25)).toEqual({ lean: 2.5, squash: 0.1, look: 1 });
  });
  it('onSteps holds a drawing for the step length', () => {
    expect([0, 1, 2, 3, 4, 5].map((f) => onSteps(f, 2))).toEqual([0, 0, 2, 2, 4, 4]);
    expect(() => onSteps(3, 0)).toThrow();
  });
});

describe('squash', () => {
  it('squashStretch keeps area', () => {
    expect(squashStretch(0.25)).toEqual({ sx: 0.8, sy: 1.25 });
    expect(squashStretch(-0.5)).toEqual({ sx: 2, sy: 0.5 });
    expect(() => squashStretch(-0.99)).toThrow();
  });
  it('stretchAlongVelocity grows with speed and caps', () => {
    const slow = stretchAlongVelocity(1, 0, 0.1), fast = stretchAlongVelocity(0, 10, 0.1, 0.45);
    expect(slow.along).toBeCloseTo(1.1, 9);
    expect(fast.along).toBeCloseTo(1.45, 9);
    expect(fast.across).toBeCloseTo(1 / 1.45, 9);
    expect(fast.angle).toBeCloseTo(Math.PI / 2, 9);
  });
  it('impactSquash starts squashed, crosses zero a quarter period later and rebounds', () => {
    expect(impactSquash(-1, 0.3, 2, 1)).toBe(0);
    expect(impactSquash(0, 0.3, 2, 1)).toBeCloseTo(-0.3, 9);
    expect(impactSquash(0.25, 0.3, 2, 1)).toBeCloseTo(0, 9);
    expect(impactSquash(0.5, 0.3, 2, 1)).toBeCloseTo(0.3 * Math.exp(-1), 9);
  });
});

describe('cameraRig', () => {
  it('projects the axis to the frame centre and an offset by focal length over depth', () => {
    expect(project([0, 0, 5], flat)).toMatchObject({ x: 300, y: 500, depth: 5 });
    const p = project([0.5, 0.25, 1], flat);
    expect(p.x).toBeCloseTo(550, 9);
    expect(p.y).toBeCloseTo(375, 9);
    expect(p.scale).toBeCloseTo(500, 9);
  });
  it('reports a point behind the camera as negative depth', () => {
    expect(project([0, 0, -2], flat).depth).toBe(-2);
  });
  it('orbit at azimuth 90 sits on +x, looks back at the target, and projects the target to the centre', () => {
    const cam = orbitCamera([0, 0, 0], 2, 90, 0, 60, 1080, 1920);
    expect(cam.pos[0]).toBeCloseTo(2, 9); expect(cam.pos[2]).toBeCloseTo(0, 9);
    const c = project([0, 0, 0], cam);
    expect(c.x).toBeCloseTo(540, 6); expect(c.y).toBeCloseTo(960, 6); expect(c.depth).toBeCloseTo(2, 9);
    const high = orbitCamera([0, 0.1, 0], 1, 30, 20, 40, 1080, 1920);
    const t = project([0, 0.1, 0], high);
    expect(t.x).toBeCloseTo(540, 6); expect(t.y).toBeCloseTo(960, 6);
  });
  it('parallax: the focal layer moves with the camera, a layer twice as far moves half as much', () => {
    expect(parallaxShift(40, 3, 3)).toBe(40);
    expect(parallaxShift(40, 6, 3)).toBe(20);
    expect(() => parallaxShift(1, 0, 3)).toThrow();
  });
  it('blur is zero at the focus plane and grows with distance from it', () => {
    expect(blurRadiusPx(2, 2, 10)).toBe(0);
    expect(blurRadiusPx(2, 1, 10)).toBe(5);
    expect(blurRadiusPx(1, 2, 10)).toBe(10);
  });
  it('focusPull eases between two distances', () => {
    expect([focusPull(-1, 1, 3), focusPull(0.5, 1, 3), focusPull(2, 1, 3)]).toEqual([1, 2, 3]);
  });
});

describe('contactShadow', () => {
  it('is tight and dark at rest, wide and light when lifted', () => {
    expect(contactShadow(1, 0)).toMatchObject({ rx: 1, ry: 0.3, opacity: 0.42 });
    const up = contactShadow(1, 0.5);
    expect(up.rx).toBeCloseTo(2.25, 9); expect(up.ry).toBeCloseTo(0.675, 9); expect(up.opacity).toBeCloseTo(0.12352941, 6);
    expect(contactShadow(1, -3).rx).toBe(1);
  });
  it('castOffset throws the shadow a height-over-tan(elevation) away', () => {
    const o = castOffset(1, 0, 45);
    expect(o.dx).toBeCloseTo(1, 9); expect(o.dz).toBeCloseTo(0, 9);
  });
});

describe('smear', () => {
  it('draws nothing for a slow move and fading ghosts for a fast one', () => {
    expect(smearGhosts({ x: 0, y: 0 }, { x: 1, y: 0 }, 2, 5)).toEqual([]);
    const g = smearGhosts({ x: 0, y: 0 }, { x: 30, y: 0 }, 2, 5);
    expect(g.map((q) => q.x)).toEqual([20, 10]);
    expect(g[0]!.opacity).toBeCloseTo(0.55 * (2 / 3), 9);
    expect(g[1]!.stretch).toBeCloseTo(1 + 0.25 * (2 / 3), 9);
  });
  it('only the fastest frames of a move are smear frames', () => {
    expect([isSmearFrame(6, 10), isSmearFrame(5.9, 10), isSmearFrame(1, 0)]).toEqual([true, false, false]);
  });
});

describe('kineticType', () => {
  it('staggers characters: later glyphs have not started, earlier ones are in', () => {
    const g = typeReveal('AB', 0.1, { stagger: 0.1, rise: 40, zeta: 0.55, omega: 18 });
    expect(g[0]!.char).toBe('A');
    expect(g[1]).toMatchObject({ char: 'B', opacity: 0, dy: 40, scale: 0.6 });
    expect(g[0]!.opacity).toBe(1);
    expect(g[0]!.dy).toBeCloseTo(40 * (1 - 0.730792), 4);
  });
  it('slamScale lands on 1 from above', () => {
    expect(slamScale(-1, 1.9)).toBe(1.9);
    expect(slamScale(0, 1.9)).toBeCloseTo(1.9, 9);
    expect(slamScale(3, 1.9)).toBeCloseTo(1, 3);
  });
});

describe('pour', () => {
  it('an upright cup holds all of it and the level is the fill fraction of its height', () => {
    expect(capacityFraction(cup, 0)).toBeCloseTo(1, 6);
    expect(levelForFill(cup, 0, 0.25)).toBeCloseTo(0.5, 2);
    expect(volumeBelow(cup, 0, 1)).toBeCloseTo(0.5, 6);
    expect(lipLevel(cup, 0)).toBe(2);
  });
  it('tilted until the plane meets the base centre, the cup holds 1 - (R/h) tan(tilt)', () => {
    expect(capacityFraction(cup, Math.atan(0.5))).toBeCloseTo(0.75, 2);
    expect(capacityFraction(cup, Math.atan(0.25))).toBeCloseTo(0.875, 2);
  });
  it('capacity falls as the tilt grows, and a spill step only ever loses liquid', () => {
    expect(capacityFraction(cup, 0.2)).toBeGreaterThan(capacityFraction(cup, 0.6));
    expect(spillStep(cup, 0, 1)).toEqual({ held: 1, spilled: 0 });
    const s = spillStep(cup, Math.atan(0.5), 1);
    expect(s.held).toBeCloseTo(0.75, 2); expect(s.spilled).toBeCloseTo(0.25, 2);
    expect(spillStep(cup, Math.atan(0.5), 0.5)).toEqual({ held: 0.5, spilled: 0 });
  });
  it('cross-section area at tilt 0 is width times level, and a clipped section is smaller than the rectangle', () => {
    expect(polygonArea(liquidCrossSection(cup, 0, 1))).toBeCloseTo(2, 9);
    expect(polygonArea(liquidCrossSection(cup, 0, 5))).toBeCloseTo(4, 9);
    expect(polygonArea(liquidCrossSection(cup, 0, -1))).toBe(0);
    expect(polygonArea(liquidCrossSection(cup, Math.atan(0.5), 2 * Math.cos(Math.atan(0.5)) - Math.sin(Math.atan(0.5))))).toBeCloseTo(3, 6);
  });
  it('a stream leaving a lip at height 1 with no vertical speed lands after sqrt(2h/g)', () => {
    const s = streamPoints([0, 1, 0], [1, 0, 0], 0, 4, 10);
    expect(s.flight).toBeCloseTo(0.4472136, 6);
    expect(s.landing[0]).toBeCloseTo(0.4472136, 6);
    expect(s.landing[1]).toBeCloseTo(0, 9);
    expect(s.points).toHaveLength(5);
    expect(s.points[2]![1]).toBeCloseTo(1 - (10 * 0.2236068 ** 2) / 2, 6);
    expect(streamPoints([0, -1, 0], [1, 0, 0], 0, 4).flight).toBe(0);
  });
  it('stream width runs from a thread to a rope and thins on the way down', () => {
    expect(streamWidth(0, 0)).toBeCloseTo(0.004, 9);
    expect(streamWidth(1, 0)).toBeCloseTo(0.016, 9);
    expect(streamWidth(1, 1)).toBeCloseTo(0.016 * 0.65, 9);
    expect(streamWidth(5, 0)).toBeCloseTo(0.016, 9);
  });
});
