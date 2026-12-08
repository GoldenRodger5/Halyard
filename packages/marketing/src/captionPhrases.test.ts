import { expect, it } from 'vitest';
import { captionCues, type TimedWord } from './makeShort.js';
const timed = (text: string): TimedWord[] => text.split(' ').map((word, i) => ({ word, start: i * 0.2, end: (i + 1) * 0.2 }));
it('keeps the rack instruction and its qualifier together in the roomy product profile', () => {
  const cues = captionCues(timed('A second rack and sheet, if needed.'), 30, { natural: true, maxWords: 8, maxChars: 80, commaBreak: false });
  expect(cues.map((cue) => cue.text)).toEqual(['A second rack and sheet, if needed.']);
  expect(cues[0]!.start).toBe(0);
  expect(cues[0]!.end).toBe(42);
});
it('balances a short tail without inventing word timing', () => {
  const cues = captionCues(timed('The recipe said half an egg.'), 30, { natural: true, maxWords: 6, maxChars: 80, fits: (text) => text.length <= 22 });
  expect(cues.map((cue) => cue.text)).toEqual(['The recipe said', 'half an egg.']);
  expect(cues[0]!.end).toBe(18);
  expect(cues[1]!.start).toBe(18);
});
