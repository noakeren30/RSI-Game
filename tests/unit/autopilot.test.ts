import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { autopilot } from '../../src/game/autopilot';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game } from '../../src/game/game';

const STEP = 1 / 120;

/** Plays a whole run with the autopilot, auto-continuing every pause, like the attract mode. */
function soak(seed: number, maxSeconds = 600) {
  const game = new Game(content, (text, w) => Math.ceil((text.length * 9) / w), 600, 700);
  game.newRun(DIFFICULTIES.cadet, seed);
  const stats = {
    blocked: 0,
    approved: 0,
    blockedSafe: 0,
    missed: 0,
    hits: 0,
    over: false,
    bosses: 0,
  };
  game.events.on('threatBlocked', () => stats.blocked++);
  game.events.on('safeApproved', () => stats.approved++);
  game.events.on('mistake', (e) =>
    e.kind === 'blockedSafe' ? stats.blockedSafe++ : stats.missed++,
  );
  game.events.on('playerHit', () => stats.hits++);
  game.events.on('gameOver', () => (stats.over = true));
  game.events.on('mistake', (e) => e.gameOver && (stats.over = true));
  game.events.on('bossExploded', () => {
    stats.bosses++;
    game.answerQuiz(true);
    game.startWave();
  });
  for (let t = 0; t < maxSeconds && !stats.over; t += STEP)
    game.update(STEP, autopilot(game.world));
  return { ...stats, wave: game.world.wave };
}

describe('Autopilot (attract mode)', () => {
  it('almost never shoots a safe card, and blocks most threats', () => {
    for (const seed of [1, 2, 3]) {
      const s = soak(seed, 240);
      expect(s.blockedSafe, `seed ${seed}`).toBeLessThanOrEqual(1);
      expect(s.blocked / Math.max(1, s.blocked + s.missed), `seed ${seed}`).toBeGreaterThan(0.8);
    }
  });

  it('beats the first boss on Cadet', () => {
    const s = soak(7, 400);
    expect(s.bosses).toBeGreaterThanOrEqual(1);
  });
});
