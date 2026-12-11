import type { ScoreEntry } from '../storage/save';

/** How many scores each difficulty's table keeps. */
export const TABLE_SIZE = 5;

/** True when a score earns a place on the table. */
export function qualifies(table: readonly ScoreEntry[], score: number): boolean {
  if (score <= 0) return false;
  return table.length < TABLE_SIZE || score > table[table.length - 1].score;
}

/**
 * Adds an entry, best first, trimmed to TABLE_SIZE. Ties go below existing scores,
 * as in the arcades: first to get there keeps the higher place.
 * Returns the new table and the entry's rank (1-based), or 0 if it didn't place.
 */
export function insertScore(
  table: readonly ScoreEntry[],
  entry: ScoreEntry,
): { table: ScoreEntry[]; rank: number } {
  const i = table.findIndex((e) => entry.score > e.score);
  const at = i === -1 ? table.length : i;
  const next = [...table.slice(0, at), entry, ...table.slice(at)].slice(0, TABLE_SIZE);
  return { table: next, rank: at < TABLE_SIZE ? at + 1 : 0 };
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';

/** Cycles a character through A–Z, 0–9 and space (for the ▲/▼ controls). */
export function cycleChar(c: string, dir: 1 | -1): string {
  const i = Math.max(0, CHARS.indexOf(c));
  return CHARS[(i + dir + CHARS.length) % CHARS.length];
}

/** Cleans typed initials to exactly 3 allowed characters. */
export function cleanInitials(s: string): string {
  return (s.toUpperCase().replace(/[^A-Z0-9 ]/g, '') + '   ').slice(0, 3);
}
