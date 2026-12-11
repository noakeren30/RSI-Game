import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { autopilot } from '../../src/game/autopilot';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../../src/game/difficulty';
import { Game } from '../../src/game/game';

/**
 * Wave 20 bug bash: long autopilot runs through every sector on every difficulty, checking
 * that the world never breaks (NaN, meters out of range, runaway entity counts, ships off
 * screen) and collecting per-sector numbers for the balance pass.
 */
const STEP = 1 / 60;

function soak(diff: (typeof DIFFICULTY_ORDER)[number], seed: number, seconds: number) {
  const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
  game.newRun(DIFFICULTIES[diff], seed);
  const problems: string[] = [];
  const sectors = new Map<string, { hits: number; mistakes: number; seconds: number }>();
  const cur = () => {
    const id = game.world.sector.id;
    if (!sectors.has(id)) sectors.set(id, { hits: 0, mistakes: 0, seconds: 0 });
    return sectors.get(id)!;
  };
  let over = false;
  game.events.on('playerHit', () => cur().hits++);
  game.events.on('mistake', () => cur().mistakes++);
  game.events.on('gameOver', () => (over = true));
  game.events.on('bossExploded', () => {
    game.answerQuiz(true);
    game.startWave();
  });
  for (let t = 0; t < seconds && !over; t += STEP) {
    game.update(STEP, autopilot(game.world));
    cur().seconds += STEP;
    const w = game.world;
    // A forgiving pilot so the soak reaches every sector: lives never run out.
    if (w.lives < 2) w.lives = 3;
    if (w.takeover > 80) w.takeover = 40;
    const bad = (what: string) =>
      problems.length < 5 && problems.push(`${what} at ${t.toFixed(1)}s`);
    if (!Number.isFinite(w.score) || !Number.isFinite(w.takeover)) bad('non-finite score/takeover');
    if (w.takeover < 0 || w.takeover > 100) bad(`takeover ${w.takeover}`);
    if (w.ships.length > 8) bad(`${w.ships.length} cards on screen`);
    if (w.bullets.length > 40) bad(`${w.bullets.length} bullets`);
    if (w.agents.length > 20 || w.drones.length > 30 || w.shots.length > 80)
      bad(
        `runaway enemies (wave ${w.wave}: ${w.agents.length} agents [${[...new Set(w.agents.map((a) => a.kind))].join(',')}], ${w.drones.length} drones, ${w.shots.length} shots, boss ${!!w.boss})`,
      );
    for (const s of w.ships) if (!Number.isFinite(s.x) || !Number.isFinite(s.y)) bad('NaN card');
    if (w.boss && !Number.isFinite(w.boss.x)) bad('NaN boss');
  }
  return { problems, sectors, wave: game.world.wave };
}

describe('Bug bash soak (Wave 20)', () => {
  for (const diff of DIFFICULTY_ORDER)
    it(`${diff}: ${content.sectors.length} sectors without breaking`, () => {
      const r = soak(diff, 2026, 1500);
      for (const [id, s] of r.sectors)
        console.info(
          `balance · ${diff} · ${id}: ${s.seconds.toFixed(0)} s, ${s.hits} hits, ${s.mistakes} mistakes`,
        );
      expect(r.problems).toEqual([]);
      expect(r.wave).toBeGreaterThanOrEqual(content.sectors.length);
    }, 60_000);
});
