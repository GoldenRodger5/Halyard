import { describe, expect, it } from 'vitest';
import { checkTwoSlide, type TwoSlideContent } from './twoSlide.js';
const content: TwoSlideContent = { material: 'paper', series: 'Small jobs', hook: 'Half of a third?', reveal: 'One sixth.', useful: 'Use a level measure.', visual: { prompt: ['1/3 × 1/2'], answer: ['1/6'] }, connection: { label: 'Example product', action: 'Try another amount', destination: 'https://example.com/tool', relevance: 'The tool halves real quantities.' } };
describe('two-slide prompt and useful reveal', () => {
 it('accepts a relevant product connection with a real owning destination', () => expect(checkTwoSlide(content, 'https://example.com')).toEqual([]));
 it('holds missing product relevance', () => expect(checkTwoSlide({ ...content, connection: { ...content.connection, relevance: '' } })).toContain('relevance is required'));
 it('holds foreign product destinations', () => expect(checkTwoSlide(content, 'https://foreign.test').join()).toContain('owning HTTPS'));
 it('requires usable visual content for both slides', () => expect(checkTwoSlide({ ...content, visual: { prompt: [], answer: [] } }).join()).toContain('visual lines'));
});
