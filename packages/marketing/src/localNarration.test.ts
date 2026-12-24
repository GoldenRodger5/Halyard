import { describe, expect, it } from 'vitest';
import { captionProbeOffsets } from './studio.js';
import { coverCaption, FINAL_HOLD_SECONDS, finalBlock, lastCaptionEndSeconds, narrationTimeline } from './localNarration.js';

describe('local narration stage', () => {
  it('keeps measured speech intact for both a short film and a long story', () => {
    const short = narrationTimeline([{ id: 'proof', text: 'Actual proof.', minSeconds: 15 }], [16], { minSeconds: 15, maxSeconds: 25 });
    expect(short.frames / 30).toBeGreaterThan(16.3);
    const long = narrationTimeline([{ id: 'question', text: 'Question.', minSeconds: 35 }, { id: 'answer', text: 'Answer.', minSeconds: 35 }], [25, 28], { minSeconds: 65, maxSeconds: 90 });
    expect(long.frames / 30).toBe(70);
    expect(long.beats[1]!.from).toBe(long.beats[0]!.frames);
  });
  it('refuses duplicate beat identities, missing speech and stories outside their duration band', () => {
    expect(() => narrationTimeline([{ id: 'a', text: 'A', minSeconds: 1 }, { id: 'a', text: 'B', minSeconds: 1 }], [1, 1], { minSeconds: 1, maxSeconds: 5 })).toThrow(/unique/);
    expect(() => narrationTimeline([{ id: 'a', text: 'A', minSeconds: 1 }], [], { minSeconds: 1, maxSeconds: 5 })).toThrow(/positive/);
    expect(() => narrationTimeline([{ id: 'a', text: 'A', minSeconds: 1 }], [35], { minSeconds: 15, maxSeconds: 25 })).toThrow(/outside/);
  });
  it('keeps at least one second of picture after the last spoken word and reports when the last caption ends', () => {
    const script = [{ id: 'a', text: 'A.', minSeconds: 2 }, { id: 'b', text: 'B.', minSeconds: 2 }];
    const t = narrationTimeline(script, [1, 3], { minSeconds: 5, maxSeconds: 20 });
    const last = t.beats[1]!;
    const speechEnd = last.from / 30 + 0.3 + 3;
    expect(t.frames / 30 - speechEnd).toBeGreaterThanOrEqual(1.0);
    expect(FINAL_HOLD_SECONDS).toBeGreaterThanOrEqual(1.0);
    // the first beat keeps its ordinary 0.85 s lead-out; only the film's end carries the long hold
    expect(t.beats[0]!.frames).toBe(60);
    const narration = { beats: t.beats, voices: [{ seconds: 1 }, { seconds: 3 }], captions: [{ end: 55 }, { end: Math.round((speechEnd + 0.1) * 30) }] };
    expect(lastCaptionEndSeconds(narration)).toBeCloseTo(speechEnd + 0.1, 1);
    expect(t.frames / 30 - lastCaptionEndSeconds(narration)).toBeGreaterThanOrEqual(1.0);
    // speech running past its last cue still counts as the end
    expect(lastCaptionEndSeconds({ ...narration, captions: [{ end: 10 }] })).toBeCloseTo(speechEnd, 1);
    expect(finalBlock('/x/out.mp4', narration, t.frames)).toEqual({ file: '/x/out.mp4', durationSeconds: Math.round(t.frames / 30 * 100) / 100, lastCaptionEnd: lastCaptionEndSeconds(narration) });
    expect(finalBlock(undefined, narration, t.frames)).toBeUndefined();
  });
  it('puts the first caption on frame 0 and leaves the others alone', () => {
    const cues = [{ start: 9, end: 40, text: 'a' }, { start: 41, end: 80, text: 'b' }];
    const out = coverCaption(cues);
    expect(out.map((c) => c.start)).toEqual([0, 41]);
    expect(cues[0]!.start).toBe(9);
    expect(coverCaption([])).toEqual([]);
  });
  it('probes a caption at three frames so one missed highlighted word does not fail a readable caption', () => {
    expect(captionProbeOffsets(40)).toEqual([12, 2, 36]);
    expect(captionProbeOffsets(8)).toEqual([4, 2, 4].filter((v, i, a) => a.indexOf(v) === i));
    expect(captionProbeOffsets(1)).toEqual([0]);
  });
});
