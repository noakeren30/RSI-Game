import { describe, expect, it } from 'vitest';
import {
  cleanInitials,
  cycleChar,
  insertScore,
  qualifies,
  TABLE_SIZE,
} from '../../src/game/highscores';

const e = (score: number, initials = 'AAA') => ({ initials, score, wave: 1 });

describe('High-score table', () => {
  it('qualifies while the table has room, then only above the lowest score', () => {
    expect(qualifies([], 10)).toBe(true);
    expect(qualifies([], 0)).toBe(false);
    const full = [500, 400, 300, 200, 100].map((s) => e(s));
    expect(qualifies(full, 100)).toBe(false);
    expect(qualifies(full, 101)).toBe(true);
  });

  it('inserts best first, keeps ties in arrival order and trims to size', () => {
    let t = [500, 300, 100].map((s) => e(s));
    let r = insertScore(t, e(300, 'NEW'));
    expect(r.rank).toBe(3);
    expect(r.table.map((x) => x.initials)).toEqual(['AAA', 'AAA', 'NEW', 'AAA']);
    t = [500, 400, 300, 200, 100].map((s) => e(s));
    r = insertScore(t, e(450, 'TOP'));
    expect(r.rank).toBe(2);
    expect(r.table).toHaveLength(TABLE_SIZE);
    expect(r.table.at(-1)!.score).toBe(200);
    expect(insertScore(t, e(50)).rank).toBe(0);
  });

  it('cycles and cleans initials', () => {
    expect(cycleChar('A', -1)).toBe(' ');
    expect(cycleChar('Z', 1)).toBe('0');
    expect(cleanInitials('b!')).toBe('B  ');
    expect(cleanInitials('neutron')).toBe('NEU');
  });
});
