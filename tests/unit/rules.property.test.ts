import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { Rng } from '../../src/core/rng';
import { DIFFICULTIES, DIFFICULTY_ORDER, type Difficulty } from '../../src/game/difficulty';
import {
  bite,
  gainScore,
  gateTakeover,
  isOver,
  missTakeover,
  quizReward,
} from '../../src/game/rules';
import { buildWave, POINTS } from '../../src/game/waves';

/**
 * Wave 21: the theorems in proofs/FirewallRun/Rules.lean, checked on random inputs against
 * the real TypeScript rules (a seeded generator, so any failure can be replayed).
 */
const RUNS = 3000;
const E = POINTS.extraLifeEvery;

type Ev = 'correct' | 'miss' | 'wrongSafe' | 'hit' | 'gate' | 'bite' | 'quiz';
const EVENTS: Ev[] = ['correct', 'miss', 'wrongSafe', 'hit', 'gate', 'bite', 'quiz'];

/** Plays random events the way the game does, stopping at game over. */
function randomRun(d: Difficulty, rng: Rng, steps: number) {
  let s: { score: number; lives: number; nextExtraLife: number; takeover: number; over: boolean } =
    { score: 0, lives: d.startLives, nextExtraLife: E, takeover: 0, over: false };
  const trace: (typeof s & { ev: Ev; before: typeof s })[] = [];
  for (let i = 0; i < steps && !s.over; i++) {
    const ev = rng.pick(EVENTS);
    const before = { ...s };
    if (ev === 'correct') s = { ...s, ...gainScore(s, rng.int(9000), d.maxLives, E) };
    if (ev === 'miss') s.takeover = missTakeover(s.takeover, d.takeoverPerMiss);
    if (ev === 'wrongSafe' || ev === 'hit') s.lives -= 1;
    if (ev === 'gate') s.takeover = gateTakeover(s.takeover, d.takeoverPerMiss);
    if (ev === 'bite') s.score = bite(s.score, rng.int(400));
    if (ev === 'quiz') s = { ...s, ...quizReward(s.lives, s.takeover, d.maxLives) };
    s.over = isOver(s.lives, s.takeover);
    trace.push({ ...s, ev, before });
  }
  return trace;
}

describe('Rules: theorems on random inputs (Wave 21)', () => {
  for (const id of DIFFICULTY_ORDER) {
    const d = DIFFICULTIES[id];
    it(`${id}: bounds hold in every reachable state`, () => {
      const rng = new Rng(11);
      for (let r = 0; r < RUNS / 10; r++)
        for (const s of randomRun(d, rng, 200)) {
          expect(s.lives).toBeGreaterThanOrEqual(0);
          expect(s.lives).toBeLessThanOrEqual(d.maxLives);
          expect(s.takeover).toBeGreaterThanOrEqual(0);
          expect(s.takeover).toBeLessThanOrEqual(100);
          expect(s.score).toBeGreaterThanOrEqual(0);
          expect(s.score).toBeLessThan(s.nextExtraLife);
        }
    });

    it(`${id}: game over exactly when lives hit 0 or takeover hits 100`, () => {
      const rng = new Rng(12);
      for (let r = 0; r < RUNS / 10; r++)
        for (const s of randomRun(d, rng, 200))
          expect(s.over).toBe(s.lives === 0 || s.takeover === 100);
    });

    it(`${id}: fair mistakes: only wrong calls and hits cost lives or add takeover`, () => {
      const rng = new Rng(13);
      for (let r = 0; r < RUNS / 10; r++)
        for (const s of randomRun(d, rng, 200)) {
          if (s.lives < s.before.lives) expect(['wrongSafe', 'hit']).toContain(s.ev);
          if (s.takeover > s.before.takeover) expect(['miss', 'gate']).toContain(s.ev);
          if (s.ev === 'correct' || s.ev === 'quiz') {
            expect(s.lives).toBeGreaterThanOrEqual(s.before.lives);
            expect(s.takeover).toBeLessThanOrEqual(s.before.takeover);
          }
          // A wrong gate never ends the game and never lowers the meter.
          if (s.ev === 'gate') {
            expect(s.takeover).toBeGreaterThanOrEqual(s.before.takeover);
            expect(s.over).toBe(false);
          }
        }
    });
  }

  it('earned points never lower the score; a bite never goes below zero', () => {
    const rng = new Rng(14);
    for (let i = 0; i < RUNS; i++) {
      const score = rng.int(200000);
      const v = { score, lives: 1 + rng.int(5), nextExtraLife: (Math.floor(score / E) + 1) * E };
      expect(gainScore(v, rng.int(50000), 6, E).score).toBeGreaterThanOrEqual(score);
      expect(bite(score, rng.int(1000))).toBeGreaterThanOrEqual(0);
    }
  });

  it('extra lives: one per threshold crossed, never above the cap, never twice', () => {
    const rng = new Rng(15);
    for (let i = 0; i < RUNS; i++) {
      const max = 3 + rng.int(4);
      const lives = 1 + rng.int(max);
      const score = rng.int(300000);
      const next = (Math.floor(score / E) + 1) * E;
      const pts = rng.int(120000);
      const v = gainScore({ score, lives, nextExtraLife: next }, pts, max, E);
      const crossed = Math.floor((score + pts) / E) - Math.floor(score / E);
      expect(v.gained).toBe(Math.min(crossed, max - lives));
      expect(v.lives).toBe(Math.min(max, lives + crossed));
      expect(v.nextExtraLife).toBe(next + crossed * E);
      // Losing points (a bite) and earning them back doesn't pay out the same threshold again.
      const bitten = bite(v.score, rng.int(30000));
      const again = gainScore({ ...v, score: bitten }, v.score - bitten, max, E);
      expect(again.gained).toBe(0);
    }
  });

  it('difficulty ordering: Cadet ≤ Pilot ≤ Ace on every tuning value', () => {
    const [c, p, a] = DIFFICULTY_ORDER.map((id) => DIFFICULTIES[id]);
    // Higher is harder:
    for (const k of [
      'takeoverPerMiss',
      'speed',
      'threatsPerWave',
      'safePerWave',
      'bossHealth',
      'bossShotSpeed',
    ] as const) {
      expect(c[k], k).toBeLessThanOrEqual(p[k]);
      expect(p[k], k).toBeLessThanOrEqual(a[k]);
    }
    // Lower is harder:
    for (const k of [
      'startLives',
      'maxLives',
      'spawnGap',
      'droneInterval',
      'bossAttackInterval',
    ] as const) {
      expect(c[k], k).toBeGreaterThanOrEqual(p[k]);
      expect(p[k], k).toBeGreaterThanOrEqual(a[k]);
    }
  });

  it('wave building: no duplicates, only the sector pool, the right number of threats', () => {
    const rng = new Rng(16);
    for (let i = 0; i < 400; i++) {
      const sector = rng.pick(content.sectors);
      const d = DIFFICULTIES[rng.pick(DIFFICULTY_ORDER)];
      const used = new Set<string>();
      for (let w = 0; w < 4; w++) {
        const wave = buildWave(sector, d, content.messages, used, rng);
        wave.forEach((m) => used.add(m.id));
        const ids = wave.map((m) => m.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const m of wave) expect(sector.pool).toContain(m.sector);
        const threats = wave.filter((m) => m.threat).length;
        const poolThreats = content.messages.filter(
          (m) => m.threat && sector.pool.includes(m.sector),
        ).length;
        if (poolThreats >= d.threatsPerWave) expect(threats).toBe(d.threatsPerWave);
      }
    }
  });
});
