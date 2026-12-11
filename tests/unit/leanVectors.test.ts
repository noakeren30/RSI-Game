import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, type DifficultyId } from '../../src/game/difficulty';
import {
  bite,
  gainScore,
  gateTakeover,
  isOver,
  missTakeover,
  quizReward,
} from '../../src/game/rules';
import { POINTS } from '../../src/game/waves';

/**
 * Wave 21: replays the test vectors exported by the Lean model (`proofs/Vectors.lean`)
 * against the real TypeScript rules, so the shipped code must agree with the proven model.
 * Make them with `cd proofs && lake exe vectors > vectors/rules.json`.
 */
interface Step {
  event: { ev: string; n?: number };
  after: { score: number; lives: number; takeoverTenths: number; next: number; over: boolean };
}
interface Vectors {
  games: { diff: DifficultyId; seed: number; steps: Step[] }[];
}

const files = import.meta.glob<Vectors>('../../proofs/vectors/*.json', {
  eager: true,
  import: 'default',
});
const games = Object.values(files).flatMap((f) => f.games);

describe('Lean test vectors (Wave 21)', () => {
  it.skipIf(games.length > 0)('no vectors yet: run `lake exe vectors` in proofs/', () => {});

  for (const g of games)
    it(`${g.diff}, seed ${g.seed}: TypeScript matches the Lean model`, () => {
      const d = DIFFICULTIES[g.diff];
      const E: number = POINTS.extraLifeEvery;
      let s = { score: 0, lives: d.startLives, nextExtraLife: E, takeover: 0, over: false };
      g.steps.forEach((step, i) => {
        if (!s.over) {
          const { ev, n = 0 } = step.event;
          if (ev === 'correct') s = { ...s, ...gainScore(s, n, d.maxLives, E) };
          else if (ev === 'missedThreat') s.takeover = missTakeover(s.takeover, d.takeoverPerMiss);
          else if (ev === 'blockedSafe' || ev === 'hit') s.lives -= 1;
          else if (ev === 'wrongGate') s.takeover = gateTakeover(s.takeover, d.takeoverPerMiss);
          else if (ev === 'bite') s.score = bite(s.score, n);
          else if (ev === 'quizRight') {
            s = { ...s, ...quizReward(s.lives, s.takeover, d.maxLives) };
            s = { ...s, ...gainScore(s, POINTS.quizCorrect, d.maxLives, E) };
          }
          s.over = isOver(s.lives, s.takeover);
        }
        const got = {
          score: s.score,
          lives: s.lives,
          takeoverTenths: Math.round(s.takeover * 10),
          next: s.nextExtraLife,
          over: s.over,
        };
        expect(got, `step ${i}: ${JSON.stringify(step.event)}`).toEqual(step.after);
      });
    });
});
