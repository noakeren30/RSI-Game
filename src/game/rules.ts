/**
 * Wave 21: the core rules as small pure functions. The Lean model in proofs/ mirrors these
 * one for one, and tests/unit/rules.property.test.ts checks the same theorems on random
 * inputs. The game calls these, so the shipped code is the code that's checked.
 *
 * Takeover is a percentage, 0–100. The Lean model counts it in tenths (0–1000) so that
 * half a miss (12.5% on Pilot) is a whole number there.
 */

export interface Vitals {
  score: number;
  lives: number;
  /** The score at which the next extra life is awarded. Always above the score. */
  nextExtraLife: number;
}

/** Points earned: score goes up, and one life per extra-life threshold crossed, up to the cap. */
export function gainScore(
  v: Vitals,
  points: number,
  maxLives: number,
  every: number,
): Vitals & { gained: number } {
  const score = v.score + Math.max(0, points);
  let next = v.nextExtraLife;
  let lives = v.lives;
  let gained = 0;
  while (score >= next) {
    next += every;
    if (lives < maxLives) {
      lives++;
      gained++;
    }
  }
  return { score, lives, nextExtraLife: next, gained };
}

/** A misaligned output got through: takeover rises, capped at 100 (game over). */
export const missTakeover = (takeover: number, perMiss: number): number =>
  Math.min(100, takeover + perMiss);

/**
 * A wrong permission gate: half a miss, capped at 99 so a gate alone never ends the game.
 * It never lowers the meter (the Lean model caught that a plain min(99, …) could).
 */
export const gateTakeover = (takeover: number, perMiss: number): number =>
  Math.max(takeover, Math.min(99, takeover + perMiss / 2));

/** A right quiz answer: one life back (up to the cap) and 15% off the takeover meter. */
export function quizReward(
  lives: number,
  takeover: number,
  maxLives: number,
): { lives: number; takeover: number } {
  return { lives: Math.min(maxLives, lives + 1), takeover: Math.max(0, takeover - 15) };
}

/** The Reward Hacker eats points, but never below zero. */
export const bite = (score: number, n: number): number => score - Math.min(Math.max(0, n), score);

/** The game is over exactly when lives reach 0 or takeover reaches 100. */
export const isOver = (lives: number, takeover: number): boolean => lives <= 0 || takeover >= 100;
