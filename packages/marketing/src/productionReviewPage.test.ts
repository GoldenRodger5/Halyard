import { expect, it } from 'vitest';
import { productionReviewDetails } from './reviewPage.js';

it('shows an independent final HOLD and human requirements without manufacturing scores or owner consent', () => {
  const html = productionReviewDetails({ reviews: [{ stage: 'final_media', reviewer: 'independent', verdict: 'hold', scope: 'sampled_frames', findings: ['Hands are readable; audio remains unjudged.'] }] });
  expect(html).toContain('Final creative review: HOLD');
  expect(html).toContain('audio remains unjudged');
  expect(html).toContain('concept: unreviewed');
  expect(html).toContain('Human full-speed viewing/listening');
  expect(html).toContain('Owner publication approval is still required');
  expect(html).not.toContain('8.5');
});

it('escapes critique content and leaves historical missing packets unclaimed', () => {
  const html = productionReviewDetails({ reviews: [{ stage: 'concept', reviewer: '<script>bad()</script>', verdict: 'accept', findings: ['<img onerror=bad()>'] }] });
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('<img ');
  expect(html).toContain('&lt;script&gt;');
  expect(html).toContain('Final creative review: UNREVIEWED');
  expect(productionReviewDetails(undefined)).toBe('');
});
