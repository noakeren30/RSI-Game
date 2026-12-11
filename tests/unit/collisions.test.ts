import { describe, expect, it } from 'vitest';
import { circlesOverlap, pointInEllipse, pointInRect } from '../../src/game/collisions';

describe('collisions', () => {
  const r = { x: 10, y: 10, w: 100, h: 50 };

  it('pointInRect handles inside, outside, edges and padding', () => {
    expect(pointInRect(50, 30, r)).toBe(true);
    expect(pointInRect(10, 10, r)).toBe(true);
    expect(pointInRect(5, 30, r)).toBe(false);
    expect(pointInRect(5, 30, r, 6)).toBe(true);
  });

  it('pointInEllipse respects both radii', () => {
    expect(pointInEllipse(0, 0, 0, 0, 80, 40)).toBe(true);
    expect(pointInEllipse(70, 0, 0, 0, 80, 40)).toBe(true);
    expect(pointInEllipse(0, 45, 0, 0, 80, 40)).toBe(false);
  });

  it('circlesOverlap uses the sum of radii', () => {
    expect(circlesOverlap(0, 0, 5, 9, 0, 5)).toBe(true);
    expect(circlesOverlap(0, 0, 5, 11, 0, 5)).toBe(false);
  });
});
