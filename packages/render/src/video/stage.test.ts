/** §582. Every ground is legible for every brand, and scenes do not repeat one. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_BRAND, type BrandTokens } from '../brand.js';
import { contrastRatio } from './captionStyle.js';
import { fitType, groundsForScenes, linesAt, advanceFor, stageGrounds } from './stage.js';

const BRANDS: Record<string, BrandTokens> = {
  light: DEFAULT_BRAND,
  dark: { ...DEFAULT_BRAND, primary: '#E8B04B', background: '#101014', ink: '#F4F1EA', accent: '#5B7FFF' },
  pale: { ...DEFAULT_BRAND, primary: '#FFE066', background: '#FFFFFF', ink: '#333333', accent: '#C8F7DC' },
  functional: {
    ...DEFAULT_BRAND,
    primary: 'hsl(18, 51%, 53%)',
    background: 'rgb(250, 248, 243)',
    ink: 'hsl(18, 14%, 15%)',
    accent: 'rgb(92 122 94)',
  },
  midtone: { ...DEFAULT_BRAND, primary: '#808080', background: '#9A9A9A', ink: '#5A5A5A', accent: '#777777' },
};

describe('stage grounds', () => {
  it.each(Object.entries(BRANDS))('holds contrast on every ground for a %s brand', (_, brand) => {
    for (const g of Object.values(stageGrounds(brand))) {
      expect(contrastRatio(g.fg, g.bg), `${g.id} type`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(g.soft, g.bg), `${g.id} labels`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(g.waiting, g.bg), `${g.id} waiting words`).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(g.mark, g.bg), `${g.id} marks`).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps the brand colours whichever way they are written', () => {
    const hex = stageGrounds(DEFAULT_BRAND);
    const css = stageGrounds(BRANDS.functional!);
    for (const id of ['primary', 'accent', 'tint'] as const) {
      expect(contrastRatio(css[id].bg, hex[id].bg), id).toBeLessThan(1.05);
    }
  });

  it('never puts two scenes running on the same ground', () => {
    const roles = ['hook', 'setup', 'detail', 'detail', 'detail', 'turn', 'payoff', 'close'];
    for (const seed of ['a', 'bread', 'A tomato went to court', '']) {
      const out = groundsForScenes(roles, seed);
      out.slice(1).forEach((g, i) => expect(g, `${seed} scene ${i + 1}`).not.toBe(out[i]));
    }
  });

  it('opens different pieces on different grounds, and the same piece on the same one', () => {
    const opens = ['one', 'two', 'three', 'four', 'five', 'six'].map((t) => groundsForScenes(['hook'], t)[0]);
    expect(new Set(opens).size).toBeGreaterThan(1);
    expect(groundsForScenes(['hook', 'turn'], 'x')).toEqual(groundsForScenes(['hook', 'turn'], 'x'));
  });
});

describe('fitType', () => {
  const box = { width: 876, height: 700 };
  it.each([
    'Salt.',
    'A tomato went to the Supreme Court.',
    'After 1 hour, about 25 percent of it is still in the pan, and that is the number most cooks never hear.',
    'Internationalization matters',
  ])('fits "%s" in its box', (text) => {
    const size = fitType(text, box, { max: 216, family: 'Inter' });
    expect(linesAt(text, size, box.width, advanceFor('Inter')) * size).toBeLessThanOrEqual(box.height);
  });

  it('sets a short line larger than a long one', () => {
    const at = (t: string) => fitType(t, box, { max: 216, family: 'Inter' });
    expect(at('Lost a measuring spoon?')).toBeGreaterThan(at('word '.repeat(30)));
  });
});
