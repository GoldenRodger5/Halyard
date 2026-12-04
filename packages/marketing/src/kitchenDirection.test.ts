import { describe, expect, it } from 'vitest';
import { directKitchenShot, EGG_DIRECTION, GARLIC_DIRECTION } from '../video/sets/pipDirection.js';
import { kitchenCamera } from '../video/sets/KitchenSet.js';

describe('shared Pip shot direction', () => {
  it('puts the selected world subject at the protected screen anchor for both episodes', () => {
    for (const direction of [...Object.values(EGG_DIRECTION), ...Object.values(GARLIC_DIRECTION)]) {
      const shot = directKitchenShot(direction);
      const project = (x: number, y: number) => [510 + (x - shot.x) * shot.zoom, shot.screenY + (y - shot.y) * shot.zoom];
      expect(project(...direction.focus)).toEqual([510, direction.screenY ?? 760]);
      // The contact plane stays above caption start (1310px), even in the detail lens.
      expect(project(direction.focus[0], 1050)[1]).toBeLessThan(1310);
    }
    expect(new Set(Object.values(GARLIC_DIRECTION).map(d => d.shot)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(Object.values(EGG_DIRECTION).map(d => d.shot)).size).toBeGreaterThanOrEqual(3);
  });
  it('follows physical action without changing lens, and refuses unproducible directions', () => {
    const shot = directKitchenShot(EGG_DIRECTION.dodge!, -100);
    expect(shot.y).toBe(700);
    expect(shot.zoom).toBe(directKitchenShot(EGG_DIRECTION.dodge!).zoom);
    expect(() => directKitchenShot({ shot: 'unknown' as never, focus: [0, 0] })).toThrow(/known/);
    expect(() => directKitchenShot({ shot: 'reaction', focus: [Number.NaN, 0] })).toThrow(/finite/);
    expect(() => kitchenCamera({ zoom: 0, x: 0, y: 0, screenY: 0 })).toThrow(/positive/);
  });
});
