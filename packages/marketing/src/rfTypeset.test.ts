import { describe, expect, it } from 'vitest';
import { WIDE_SPACE, typesetFractions } from '../video/rfTypeset.js';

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
