/** Typesetting for recipe text that is shown large in a serif face.
 *
 * Instrument Serif has a very narrow word space, so "1 1/2 cups" rendered as "11/2 cups" and a viewer read eleven-halves
 * (the 2026-12-08 independent review, finding F92c4486b: 11/2 became 2 1/4). The fix is made here, at the source, for every
 * composition that shows a quantity: a mixed number is written with its unicode vulgar fraction ("1 1/2" becomes "1½"), and
 * the few fractions that have no glyph in the face keep their digits behind a wide en space, never a plain one.
 * Plain fractions ("1/2 cup") and dates ("12/4") are left exactly as written.
 */
const GLYPH: Record<string, string> = { '1/2': '½', '1/4': '¼', '3/4': '¾' };
export const WIDE_SPACE = ' ';

export function typesetFractions(text: string): string {
  return text.replace(/(?<![\d/.])(\d+) ([1-9])\/([1-9])(?![\d/])/g, (_all, whole: string, num: string, den: string) => {
    const glyph = GLYPH[`${num}/${den}`];
    return glyph ? `${whole}${glyph}` : `${whole}${WIDE_SPACE}${num}/${den}`;
  });
}
