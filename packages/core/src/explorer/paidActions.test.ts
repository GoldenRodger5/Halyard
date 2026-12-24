import { describe, expect, it } from 'vitest';
import { paidActionSteps, paidReplayAllowed, type ExplorerStep } from './safety.js';

/** Built by a factory so no test depends on another having left it untouched. */
const adaptFlow = (): ExplorerStep[] => [
  { name: 'open the adapter', action: 'goto', value: 'https://recipefix.app/adapt' },
  { name: 'paste a recipe', action: 'fill', selector: 'textarea', value: 'two eggs, flour' },
  { name: 'adapt it', action: 'click', target: 'Adapt this recipe' },
  { name: 'the swapped badge appears', action: 'expectText', target: 'Swapped' },
];

describe('paidActionSteps', () => {
  it('finds the click that adapts a recipe, by name and index', () => {
    const found = paidActionSteps(adaptFlow());
    expect(found).toHaveLength(1);
    expect(found[0]!.stepIndex).toBe(2);
    expect(found[0]!.stepName).toBe('adapt it');
  });

  it('finds each of the paid verbs', () => {
    for (const label of ['Generate', 'Regenerate', 'Rewrite', 'Refine', 'Rescale', 'Make it vegan']) {
      const found = paidActionSteps([{ name: 'go', action: 'click', target: label }]);
      expect(found, label).toHaveLength(1);
    }
  });

  it('treats a bare Enter on a paid page as a submission', () => {
    const found = paidActionSteps([
      { name: 'open', action: 'goto', value: 'https://recipefix.app/adapt' },
      { name: 'submit', action: 'press', value: 'Enter' },
    ]);
    expect(found).toHaveLength(1);
    expect(found[0]!.stepIndex).toBe(1);
  });

  it('does not flag a read: navigation, expectations and unrelated clicks', () => {
    const found = paidActionSteps([
      { name: 'open', action: 'goto', value: 'https://recipefix.app/adapt' },
      { name: 'the page says adapt', action: 'expectText', target: 'Adapt' },
      { name: 'open the pantry', action: 'click', target: 'Pantry' },
      { name: 'the adapter is visible', action: 'expectVisible', target: 'Adapt this recipe' },
    ]);
    expect(found).toEqual([]);
  });

  it('does not flag Enter on a page that is free to submit', () => {
    const found = paidActionSteps([
      { name: 'open', action: 'goto', value: 'https://recipefix.app/discover' },
      { name: 'search', action: 'press', value: 'Enter' },
    ]);
    expect(found).toEqual([]);
  });

  it('does not match a longer word (adapter, adaptation)', () => {
    const found = paidActionSteps([
      { name: 'open the adapter docs', action: 'click', target: 'Adaptation notes' },
    ]);
    expect(found).toEqual([]);
  });
});

describe('paidReplayAllowed', () => {
  it('is off when unset', () => {
    expect(paidReplayAllowed({})).toBe(false);
  });

  it('is off for anything but "on"', () => {
    for (const value of ['', 'off', 'true', '1', 'yes', 'enabled']) {
      expect(paidReplayAllowed({ HALYARD_VERIFY_PAID_ACTIONS: value }), value).toBe(false);
    }
  });

  it('is on only for "on", ignoring case and padding', () => {
    expect(paidReplayAllowed({ HALYARD_VERIFY_PAID_ACTIONS: 'on' })).toBe(true);
    expect(paidReplayAllowed({ HALYARD_VERIFY_PAID_ACTIONS: ' ON ' })).toBe(true);
  });
});
