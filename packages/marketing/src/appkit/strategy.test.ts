import { describe, expect, it } from 'vitest';
import type { AppKit } from './kit.js';
import { passes, playOut } from './play.js';
import { adjust, checkStrategy, daysFor, planCalendar, planPage, readResults, type AppStrategy, type Piece, type Result } from './strategy.js';

const kit = { name: 'X', url: 'x.app', features: [{ id: 'daily', says: 'A daily climb.', evidence: ['a'] }], voice: { sounds: '', says: [], neverSays: ['genius'] } } as unknown as AppKit;

const piece = (id: string, pillar: string, over: Partial<Piece> = {}): Piece => ({
  id, pillar, form: 'video', ready: true, hook: `Hook ${id}`, features: ['daily'], asks: false, traits: { voice: 'one', opening: id },
  posts: { tiktok: { text: `${id} for tiktok`, hashtags: ['words'] }, instagram: { text: `${id} for instagram`, hashtags: ['words'] } },
  ...over,
});

const plan = (over: Partial<AppStrategy> = {}): AppStrategy => ({
  kit: 'kit.json', position: 'The only one that does this.',
  audience: { who: '', wants: '', doesNow: '', provesIt: '' }, goal: { count: '', why: '' }, before: ['an account'],
  channels: [
    { platform: 'tiktok', job: 'be found', perWeek: 3, forms: ['video'] },
    { platform: 'instagram', job: 'be kept', perWeek: 2, forms: ['video', 'carousel'] },
  ],
  pillars: [
    { id: 'dares', name: 'Dares', gives: 'play', share: 50, why: '' },
    { id: 'past', name: 'Word pasts', gives: 'history', share: 30, why: '' },
    { id: 'proof', name: 'The game', gives: 'proof', share: 20, why: '' },
  ],
  pieces: [piece('d1', 'dares'), piece('d2', 'dares'), piece('p1', 'past'), piece('g1', 'proof', { asks: true })],
  tests: [], byHand: [], beliefs: [{ says: 'short is good', source: 'guess' }],
  ...over,
});

describe('a marketing plan', () => {
  it('passes when everything in it is backed', () => expect(checkStrategy(plan(), kit)).toEqual([]));

  it.each([
    ['shares that do not add up', { pillars: plan().pillars.map((p) => ({ ...p, share: 10 })) }, /add up to 30/],
    ['a feature the app does not have', { pieces: [piece('d1', 'dares', { features: ['coins'] })] }, /claims coins/],
    ['the same caption twice', { pieces: [piece('d1', 'dares', { posts: { tiktok: { text: 'Same.', hashtags: [] }, instagram: { text: 'same. ', hashtags: [] } } })] }, /same words as tiktok/],
    ['a dead link in an Instagram caption', { pieces: [piece('d1', 'dares', { posts: { instagram: { text: 'Go to x.app', hashtags: [] } } })] }, /link does not belong/],
    ['too many hashtags', { pieces: [piece('d1', 'dares', { posts: { tiktok: { text: 'a', hashtags: ['1', '2', '3', '4', '5', '6'] } } })] }, /6 hashtags, the limit is 5/],
    ['a word the app never says', { position: 'For a genius.' }, /never says/],
    ['a belief passed off as fact', { beliefs: [{ says: 'post at 9', source: 'everyone knows' }] }, /does not say it is a guess/],
    ['mostly asking', { pieces: [piece('d1', 'dares', { asks: true }), piece('d2', 'dares')] }, /more than a third/],
    ['a test that changes two things', { pieces: [piece('d1', 'dares'), piece('d2', 'dares', { traits: { voice: 'two', opening: 'd2' } })], tests: [{ asks: 'which voice?', platform: 'tiktok' as const, a: 'd1', b: 'd2' }] }, /exactly one thing/],
  ])('refuses %s', (_, over, says) => expect(checkStrategy(plan(over), kit).join('\n')).toMatch(says));
});

describe('the calendar', () => {
  it('spreads posts over the week', () => {
    expect(daysFor(3)).toEqual([1, 3, 5]);
    expect(daysFor(7, 2)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('never repeats a piece on a channel, never runs one kind twice in a row, and says what is missing', () => {
    const slots = planCalendar(plan(), 3);
    expect(slots).toHaveLength(15);
    for (const platform of ['tiktok', 'instagram']) {
      const here = slots.filter((s) => s.platform === platform);
      const used = here.flatMap((s) => s.piece ?? []);
      expect(new Set(used).size).toBe(used.length);
      here.slice(1).forEach((s, i) => expect(s.pillar).not.toBe(here[i]!.pillar));
    }
    expect(slots.some((s) => s.piece === null)).toBe(true);
    expect(planPage(plan(), kit, slots)).toContain('**to make**');
  });
});

describe('reading results', () => {
  const post = (id: string, finished: number | null, over: Partial<Result> = {}): Result => ({ piece: id, platform: 'tiktok', hoursUp: 72, views: 500, finished, ...over });

  it('doubles what beats the account itself and stops what does not', () => {
    const s = plan({ pieces: [...['a', 'b', 'c'].map((x) => piece(x, 'dares')), ...['e', 'f', 'g'].map((x) => piece(x, 'past')), ...['h', 'i', 'j'].map((x) => piece(x, 'proof'))] });
    const verdicts = readResults(s, [...['a', 'b', 'c'].map((x) => post(x, 0.6)), ...['e', 'f', 'g'].map((x) => post(x, 0.3)), ...['h', 'i', 'j'].map((x) => post(x, 0.1))]);
    expect(verdicts.map((v) => v.say)).toEqual(['double', 'keep', 'stop']);
    expect(adjust(s, verdicts).pillars.map((p) => p.share)).toEqual([77, 23, 0]);
  });

  it('does not mix later-age snapshots into the 72h cohort', () => {
    const s=plan();const verdicts=readResults(s,[post('d1',0.9,{hoursUp:168}),post('d2',0.8,{hoursUp:168}),post('p1',0.7,{hoursUp:168})]);
    expect(verdicts.every(v=>v.say==='too early')).toBe(true);
  });

  it('does not decide from young posts, tiny posts or numbers nobody wrote down', () => {
    const s = plan();
    const verdicts = readResults(s, [post('d1', 0.9, { hoursUp: 5 }), post('d2', 0.9, { views: 12 }), post('p1', null)]);
    expect(verdicts.every((v) => v.say === 'too early')).toBe(true);
    expect(adjust(s, verdicts).pillars).toEqual(s.pillars);
  });
});

describe('a play-along film', () => {
  it('reads letters the way a player would', () => {
    expect(passes('Balloon', { repeated: true })).toBe(true);
    expect(passes('Lantern', { vowels: 2 })).toBe(true);
    expect(passes('Qwerty', { no: 'u' })).toBe(true);
    expect(passes('fox', { atLeast: 6 })).toBe(false);
  });

  it('refuses a wall that does not end with exactly one, or a rule that does nothing', () => {
    expect(playOut(['fox', 'tiger', 'lantern'], [{ atLeast: 5 }, { has: 'l' }])).toEqual({ out: [[0], [1]], last: 2 });
    expect(() => playOut(['fox', 'tiger', 'lantern'], [{ atLeast: 5 }])).toThrow(/2 left/);
    expect(() => playOut(['fox', 'tiger'], [{ atLeast: 2 }])).toThrow(/nothing falls/);
  });
});
