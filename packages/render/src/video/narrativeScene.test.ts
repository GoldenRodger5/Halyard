/**
 * §582. The narrative draws the direction it is given, and never moves a beat.
 *
 * `motion` and `opening` were written onto every beat by the worker and read by
 * nothing for months. These hold the rules a still frame cannot show.
 */
import { describe, expect, it } from 'vitest';
import { cameraFor, NARRATIVE_TREATMENTS, planScenes, type NarrativeBeat } from './narrative.js';
import { SAFE, sceneLayout, type BeatMotion } from './narrativeScene.js';
import { revealGroundFor } from './quiz.js';
import { GROUND_IDS } from './stage.js';

const motion = (over: Partial<BeatMotion> = {}): BeatMotion => ({
  entrance: 'rise',
  camera: 'still',
  transitionOut: 'crossfade',
  entranceSeconds: 0.2,
  cameraAmount: 1.1,
  direction: { x: 0, y: 1 },
  ...over,
});
const beat = (over: Partial<NarrativeBeat> = {}): NarrativeBeat => ({ role: 'detail', text: 'A line.', seconds: 3, ...over });
const plan = (beats: NarrativeBeat[]) =>
  planScenes({ beats, before: [], fallbackPicture: false, fps: 30, width: 1080, height: 1920 });

describe('planScenes', () => {
  it('starts every beat on the frame its narration was placed against', () => {
    const beats = [beat({ motion: motion() }), beat({ seconds: 2.13, motion: motion() }), beat({ seconds: 4.4 })];
    const cut = plan(beats.map(({ motion: _, ...b }) => b));
    expect(plan(beats).map((s) => s.from)).toEqual(cut.map((s) => s.from));
    expect(plan(beats).map((s) => s.from)).toEqual([0, 90, 154]);
  });

  it('uses the transition the motion director chose, and holds the old scene under it', () => {
    const [first, second, last] = plan([
      beat({ motion: motion({ transitionOut: 'push_through' }) }),
      beat({ motion: motion({ transitionOut: 'cut' }) }),
      beat(),
    ]);
    expect(second!.arrives).toBe('push_through');
    expect(second!.direction).toEqual({ x: 0, y: 1 });
    expect(first!.overlap).toBeGreaterThan(0);
    expect(last!.arrives).toBe('cut');
    expect(second!.overlap).toBe(0);
  });

  it('keeps one frame for a sentence that spans two beats', () => {
    const [, a, b] = plan([
      beat({ role: 'hook', photographGroup: 0, motion: motion() }),
      beat({ role: 'setup', photographGroup: 1, motion: motion() }),
      beat({ role: 'setup', photographGroup: 1 }),
    ]);
    expect(b!.continues).toBe(true);
    expect(b!.arrives).toBe('cut');
    expect(b!.ground).toBe(a!.ground);
    expect(b!.startedFrames).toBe(90);
    expect(b!.pictureFrames).toBe(180);
  });
});

it('does not move the photograph in the middle of a sentence', () => {
  const pictured = { backgroundDataUri: 'data:,', photographGroup: 0 };
  for (const before of [[], ['statement'], ['statement', 'anchored', 'split_rule']] as const) {
    const [a, b] = planScenes({
      beats: [beat({ ...pictured, kicker: 'Before' }), beat(pictured)],
      before: [...before],
      fallbackPicture: false,
      fps: 30,
      width: 1080,
      height: 1920,
    });
    expect(b!.layout.picture).toEqual(a!.layout.picture);
    expect(b!.layout.bigKicker).toBe(false);
  }
});

describe('cameraFor', () => {
  it('lets the screenplay win over the motion director', () => {
    expect(cameraFor('hold', motion({ camera: 'push' }))).toEqual(cameraFor('hold'));
  });
  it('draws a push, a pull and a hold differently', () => {
    const shapes = (['push', 'pull', 'pan', 'still'] as const).map((camera) => JSON.stringify(cameraFor(undefined, motion({ camera }))));
    expect(new Set(shapes).size).toBe(4);
  });
});

describe('sceneLayout', () => {
  it('keeps type where no platform draws, in every treatment', () => {
    for (const treatment of NARRATIVE_TREATMENTS) {
      for (const picture of [true, false]) {
        for (const device of [true, false]) {
          for (const kicker of [true, false]) {
            const { text } = sceneLayout({ treatment, picture, device, kicker, frame: { width: 1080, height: 1920 } });
            expect(text.y).toBeGreaterThanOrEqual(SAFE.top);
            expect(text.y + text.height).toBeLessThanOrEqual(1920 - SAFE.bottom);
            expect(text.x + text.width).toBeLessThanOrEqual(1080 - SAFE.right);
            expect(text.height, `${treatment} ${picture}`).toBeGreaterThan(400);
          }
        }
      }
    }
  });
});

it('always reveals a quiz answer on a different ground from its question', () => {
  for (const id of GROUND_IDS) for (const i of [0, 1]) expect(revealGroundFor(id, i)).not.toBe(id);
});
