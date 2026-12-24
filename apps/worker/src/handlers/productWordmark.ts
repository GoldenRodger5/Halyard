/**
 * §521 follow-up. A video render is signed with the PRODUCT's wordmark, and a render with no product
 * has none to give. Remotion compositions declare `wordmark: 'recipefix'` in `defaultProps` as sample
 * data, so omitting the prop does not leave the foot of the frame empty: it signs the video
 * RecipeFix. A render that reaches here without a product therefore fails instead of picking a brand.
 */
export function requireProductWordmark(wordmark: string | undefined, renderId: string): string {
  const mark = wordmark?.trim();
  if (!mark) {
    throw new Error(`render ${renderId} has no product, so it has no wordmark; refusing to let the composition's sample wordmark sign it`);
  }
  return mark;
}
