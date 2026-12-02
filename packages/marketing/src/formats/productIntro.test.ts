import { describe, expect, it } from 'vitest';
import { PRODUCT_INTRO_SCRIPT, validateProductIntroSources } from './productIntro.js';
import { narrationTimeline } from '../localNarration.js';

describe('short product introduction evidence', () => {
  it('keeps the meaningful proof beats inside the 15–25-second brief', () => {
    const timeline = narrationTimeline(PRODUCT_INTRO_SCRIPT, [2.2, 3.1, 2.8, 3.0, 3.0], { minSeconds: 15, maxSeconds: 25 });
    expect(timeline.frames / 30).toBeGreaterThanOrEqual(15); expect(timeline.frames / 30).toBeLessThanOrEqual(25);
  });
  it('refuses mixed recipe identity and relabeling a web fixture as native', () => {
    const source = { native: false, kind: 'actual-web-fixture', recipe: 'Crispy Gluten-Free Chicken Parmesan', sourceHead: 'fixture-source', limitations: ['Provisional fixture.'], captures: [{ id: 3, file: 'cook.png', sha256: 'a'.repeat(64) }, { id: 4, file: 'source.png', sha256: 'b'.repeat(64) }] };
    expect(() => validateProductIntroSources(source)).not.toThrow();
    expect(() => validateProductIntroSources({ ...source, native: true })).toThrow(/same-recipe web/);
    expect(() => validateProductIntroSources({ ...source, recipe: 'Different recipe' })).toThrow(/same-recipe/);
  });
});
