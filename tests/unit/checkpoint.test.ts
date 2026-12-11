import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { CHECKPOINT_MAX_AGE, parseCheckpoint } from '../../src/game/checkpoint';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game } from '../../src/game/game';
import { POINTS } from '../../src/game/waves';

describe('Wave checkpoints (Wave 14)', () => {
  const now = 1_800_000_000_000;
  const good = { diff: 'pilot', wave: 3, score: 41000, lives: 2, takeover: 0.25, at: now - 1000 };

  it('accepts a valid checkpoint and rejects bad or stale ones', () => {
    expect(parseCheckpoint(good, now)).toEqual(good);
    expect(parseCheckpoint({ ...good, diff: 'god' }, now)).toBeNull();
    expect(parseCheckpoint({ ...good, wave: 1 }, now)).toBeNull();
    expect(parseCheckpoint({ ...good, lives: 0 }, now)).toBeNull();
    expect(parseCheckpoint({ ...good, takeover: 1 }, now)).toBeNull();
    expect(parseCheckpoint({ ...good, at: now - CHECKPOINT_MAX_AGE - 1 }, now)).toBeNull();
    expect(parseCheckpoint({ ...good, at: now + 5000 }, now)).toBeNull();
    expect(parseCheckpoint('nope', now)).toBeNull();
  });

  it('resumes a run at the saved wave with score, lives and takeover', () => {
    const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
    game.newRun(DIFFICULTIES.pilot, 1, undefined, good);
    const w = game.world;
    expect(w.wave).toBe(3);
    expect(w.score).toBe(41000);
    expect(w.lives).toBe(2);
    expect(w.takeover).toBe(0.25);
    expect(w.nextExtraLife).toBe(2 * POINTS.extraLifeEvery);
    expect(w.sector.id).toBe(content.sectors[2].id);
  });
});
