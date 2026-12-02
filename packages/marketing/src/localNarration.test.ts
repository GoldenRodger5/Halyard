import { describe, expect, it } from 'vitest';
import { narrationTimeline } from './localNarration.js';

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
});
