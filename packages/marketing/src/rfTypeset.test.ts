import { describe, expect, it } from 'vitest';
import { WIDE_SPACE, typesetFractions, typesetQuantities } from '../video/rfTypeset.js';

describe('typesetFractions: a mixed number must never run its whole part into its fraction', () => {
  it('writes a mixed number with a unicode fraction', () => {
    expect(typesetFractions('1 1/2 cups panko breadcrumbs')).toBe('1½ cups panko breadcrumbs');
    expect(typesetFractions('2 1/4 cups gluten-free panko')).toBe('2¼ cups gluten-free panko');
    expect(typesetFractions('3 3/4 tsp kosher salt')).toBe('3¾ tsp kosher salt');
  });
  it('keeps digits behind a wide space when the face has no glyph, so "1 1/3" can never read "11/3"', () => {
    const out = typesetFractions('1 1/3 cups low-fat cottage cheese');
    expect(out).toBe(`1${WIDE_SPACE}1/3 cups low-fat cottage cheese`);
    expect(out).not.toMatch(/\d\d\/\d/);
    expect(out).not.toContain('11/3');
  });
  it('types every mixed number in a line', () => {
    expect(typesetFractions('1 1/2 cups flour and 2 1/4 cups milk')).toBe('1½ cups flour and 2¼ cups milk');
  });
  it('leaves plain fractions, whole numbers and dates exactly as written', () => {
    expect(typesetFractions('1/2 cup all-purpose flour')).toBe('1/2 cup all-purpose flour');
    expect(typesetFractions('4 chicken breast cutlets')).toBe('4 chicken breast cutlets');
    expect(typesetFractions('Sun 12/4 and 2 12/4')).toBe('Sun 12/4 and 2 12/4');
  });
  it('is idempotent on text it already typeset', () => {
    const once = typesetFractions('1 1/2 cups and 1 1/3 cups');
    expect(typesetFractions(once)).toBe(once);
  });
});

describe('typesetQuantities: every quantity in a list reads the same way', () => {
  it('sets bare, mixed and already-set fractions as glyphs, closing the space in "3 ¾"', () => {
    expect(typesetQuantities('1/2 English cucumber')).toBe('½ English cucumber');
    expect(typesetQuantities('1/4 red onion')).toBe('¼ red onion');
    expect(typesetQuantities('1/2 teaspoon chili flakes')).toBe('½ teaspoon chili flakes');
    expect(typesetQuantities('1/4 cup water')).toBe('¼ cup water');
    expect(typesetQuantities('1 1/2 cups cherry tomatoes, halved')).toBe('1½ cups cherry tomatoes, halved');
    expect(typesetQuantities('3 ¾ tsp kosher salt')).toBe('3¾ tsp kosher salt');
    expect(typesetQuantities('¾ tsp black pepper')).toBe('¾ tsp black pepper');
    expect(typesetQuantities('3/4 cup milk')).toBe('¾ cup milk');
  });
  it('leaves words, whole numbers, unglyphed fractions and dates alone', () => {
    expect(typesetQuantities('Pinch of kosher salt')).toBe('Pinch of kosher salt');
    expect(typesetQuantities('1 (15-oz) can black beans, drained and rinsed')).toBe('1 (15-oz) can black beans, drained and rinsed');
    expect(typesetQuantities('1/3 cup oil')).toBe('1/3 cup oil');
    expect(typesetQuantities('Sun 12/4 and 2 12/4')).toBe('Sun 12/4 and 2 12/4');
    expect(typesetQuantities('10 tbsp olive oil')).toBe('10 tbsp olive oil');
  });
});
