import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, DIFFICULTY_ORDER, isDifficultyId } from '../../src/game/difficulty';

describe('difficulty', () => {
  const [cadet, pilot, ace] = DIFFICULTY_ORDER.map((id) => DIFFICULTIES[id]);

  it('gets strictly harder from Cadet to Pilot to Ace', () => {
    for (const [easy, hard] of [
      [cadet, pilot],
      [pilot, ace],
    ]) {
      expect(hard.startLives).toBeLessThan(easy.startLives);
      expect(hard.takeoverPerMiss).toBeGreaterThan(easy.takeoverPerMiss);
      expect(hard.speed).toBeGreaterThan(easy.speed);
      expect(hard.spawnGap).toBeLessThan(easy.spawnGap);
      expect(hard.bossHealth).toBeGreaterThan(easy.bossHealth);
      expect(hard.threatsPerWave).toBeGreaterThan(easy.threatsPerWave);
    }
  });

  it('never starts above the life cap', () => {
    for (const d of Object.values(DIFFICULTIES))
      expect(d.startLives).toBeLessThanOrEqual(d.maxLives);
  });

  it('recognises valid ids only', () => {
    expect(isDifficultyId('ace')).toBe(true);
    expect(isDifficultyId('godmode')).toBe(false);
    expect(isDifficultyId(3)).toBe(false);
  });
});
