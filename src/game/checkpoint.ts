import type { DifficultyId } from './difficulty';

/** Wave 14: a checkpoint at the start of each wave, so a closed tab can resume. */
export interface Checkpoint {
  diff: DifficultyId;
  wave: number;
  score: number;
  lives: number;
  /** Takeover meter, 0–100 (below 100, or the run would be over). */
  takeover: number;
  /** When it was saved (ms). Checkpoints older than a week are dropped. */
  at: number;
}

export const CHECKPOINT_MAX_AGE = 7 * 24 * 3600 * 1000;

export function parseCheckpoint(v: unknown, now: number = Date.now()): Checkpoint | null {
  if (!v || typeof v !== 'object') return null;
  const c = v as Record<string, unknown>;
  const int = (x: unknown, lo: number, hi: number) =>
    typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi;
  if (!['cadet', 'pilot', 'ace'].includes(c.diff as string)) return null;
  if (!int(c.wave, 2, 999) || !int(c.score, 0, 1e9) || !int(c.lives, 1, 9)) return null;
  if (typeof c.takeover !== 'number' || !(c.takeover >= 0 && c.takeover < 100)) return null;
  if (!int(c.at, 0, now) || now - (c.at as number) > CHECKPOINT_MAX_AGE) return null;
  return c as unknown as Checkpoint;
}
