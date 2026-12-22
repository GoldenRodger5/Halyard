/** §583. A device restates the line or it is not drawn. */
import { describe, expect, it } from 'vitest';
import { deviceFor, percentAt } from './device.js';

describe('deviceFor', () => {
  it('draws a share only when the line says it is a share of something', () => {
    expect(deviceFor({ text: 'About 25 percent of it is still in the pan.' })).toEqual({
      kind: 'percent',
      label: '25%',
      fill: 0.25,
    });
    expect(deviceFor({ text: 'Sales rose 40% last year' })).toEqual({ kind: 'percent', label: '40%', fill: null });
  });

  it.each([
    ['a range', 'Between 10 to 25 percent of it stays'],
    ['a dashed range', 'About 10 – 25 percent of it remains'],
    ['a tight range', 'About 10-25% of it remains'],
    ['two figures', 'From 40% of cooks to 60% of cooks'],
    ['time', 'Rest it for 2 hours'],
    ['a fraction', 'Use 1/2 cups of milk'],
    ['a decimal', 'Add 2.5 eggs'],
    ['money', 'It costs $3 dollars'],
    ['a year used as a name', 'The 1980s changed bread'],
    ['no figure', 'It is served at dinner, not as dessert.'],
  ])('draws nothing for %s', (_, text) => {
    expect(deviceFor({ text })).toBeNull();
  });

  it('reads a year and a count', () => {
    expect(deviceFor({ text: 'In 1893 the Court agreed.' })).toEqual({ kind: 'year', label: '1893' });
    expect(deviceFor({ text: '3 teaspoons make 1 tablespoon.' })).toEqual({ kind: 'count', label: '3', count: 3 });
  });

  it('crosses out a myth and nothing else', () => {
    expect(deviceFor({ text: 'Searing seals in juice.', kicker: 'Myth' })).toEqual({ kind: 'strike' });
    expect(deviceFor({ text: 'It does cook off slowly.', kicker: 'Partly true' })).toBeNull();
  });
});

describe('percentAt', () => {
  it.each(['25%', '25.75%', '0.04%'])('lands on exactly %s', (label) => {
    expect(percentAt(label, 1)).toBe(label);
    expect(percentAt(label, 0.5)).toHaveLength(label.length);
  });
});
