import { describe, expect, it } from 'vitest';
import { BEAT_FRAMES, BOWL, CARD, CUP, EVENTS, FPS, FULL_MARK, HANDLE, TIP_PEAK, buildPourBeat, streamFor, tiltForCapacity } from './pourBeat.js';
import { capacityFraction } from './pour.js';

const beat = buildPourBeat();
const at = (t: number) => beat[Math.round(t * FPS)]!;

describe('the half-a-cup beat', () => {
  it('is 288 frames at 30 fps and the events are in story order', () => {
    expect(BEAT_FRAMES).toBe(288);
    expect(beat).toHaveLength(288);
    const order = [EVENTS.confidentLift, EVENTS.tiltStart, EVENTS.notice, EVENTS.cardIn, EVENTS.cardOut, EVENTS.freezeEnd, EVENTS.lungeStart, EVENTS.caught, EVENTS.settled, EVENTS.glanceCard, EVENTS.turnToCamera, EVENTS.deadpan, EVENTS.blink, EVENTS.drip];
    expect(order.every((v, i) => i === 0 || v > order[i - 1]!)).toBe(true);
    expect(EVENTS.drip).toBeLessThan(9.6);
  });
  it('the tip peak is the tilt at which the cup can hold only 56 per cent', () => {
    expect(capacityFraction(CUP, TIP_PEAK)).toBeCloseTo(0.56, 2);
    expect(tiltForCapacity(0.78) * (180 / Math.PI)).toBeCloseTo(26.2, 0);
  });
  it('nothing leaves the cup before the tip, then it loses liquid only; it ends holding 56 per cent and has poured 22', () => {
    expect(beat.slice(0, Math.round(EVENTS.tip * FPS)).every((f) => f.cup.held === FULL_MARK && f.flow === 0)).toBe(true);
    expect(beat.every((f, i) => i === 0 || f.cup.held <= beat[i - 1]!.cup.held + 1e-12)).toBe(true);
    const last = beat[beat.length - 1]!;
    expect(last.cup.held).toBeCloseTo(0.56, 2);
    expect(last.spilledTotal).toBeCloseTo(0.22, 2);
    expect(Math.max(...beat.map((f) => f.flow))).toBeGreaterThan(0.4);
  });
  it('every stream lands inside the bowl (to within the rim)', () => {
    const streams = beat.map((f) => streamFor(f)).filter((s): s is NonNullable<typeof s> => s !== null);
    expect(streams.length).toBeGreaterThan(20); expect(streams.length).toBeLessThan(60);
    for (const s of streams) { expect(s.landing[0]).toBeGreaterThan(BOWL.x - BOWL.radius); expect(s.landing[0]).toBeLessThan(BOWL.x + BOWL.radius + 0.005); /* at the tip peak the stream skims the rim, 3 mm past it */ }
  });
  it('the hand never lets go of the handle: the handle point of the cup is the right hand on every frame', () => {
    for (const f of beat) {
      const c = Math.cos(f.cup.tilt), s = Math.sin(f.cup.tilt);
      expect(f.cup.base[0] + HANDLE[0] * c + HANDLE[1] * s).toBeCloseTo(f.handR[0], 9);
      expect(f.cup.base[1] - HANDLE[0] * s + HANDLE[1] * c).toBeCloseTo(f.handR[1], 9);
    }
  });
  it('Pip looks at the recipe card when he notices, and at the camera at the end', () => {
    const g = at(EVENTS.cardIn + 0.2).gaze;
    expect(Math.hypot(g[0] - CARD[0], g[1] - CARD[1], g[2] - CARD[2])).toBeLessThan(0.02);
    const end = beat[beat.length - 1]!;
    const cam = end.camera;
    const az = (cam.azimuthDeg * Math.PI) / 180, el = (cam.elevationDeg * Math.PI) / 180;
    const camPos = [cam.target[0] + cam.radius * Math.sin(az) * Math.cos(el), cam.target[1] + cam.radius * Math.sin(el), cam.target[2] - cam.radius * Math.cos(az) * Math.cos(el)];
    expect(Math.hypot(end.gaze[0] - camPos[0]!, end.gaze[1] - camPos[1]!, end.gaze[2] - camPos[2]!)).toBeLessThan(1e-9);
  });
  it('Pip freezes: between the notice and the tip his body barely moves while the eyes stay wide', () => {
    const a = at(EVENTS.cardOut), b = at(EVENTS.freezeEnd - 0.05);
    expect(Math.abs(a.pip.x - b.pip.x)).toBeLessThan(1e-9);
    expect(Math.abs(a.pip.lean - b.pip.lean)).toBeLessThan(1e-9);
    expect(a.pip.eyeOpen).toBeGreaterThan(1.1);
  });
  it('the lunge carries Pip toward the bowl and he walks back to his mark', () => {
    expect(at(EVENTS.caught).pip.x).toBeGreaterThan(at(EVENTS.lungeStart - 0.1).pip.x + 0.06);
    expect(at(9).pip.x).toBeCloseTo(-0.06, 3);
  });
});
