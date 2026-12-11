import type { Message } from '../../content/schema';

/**
 * Wave 11: concept mastery saved between runs, with spaced repetition. A concept is
 * "mastered" after 3 right calls in a row; a wrong call puts it back to "practise".
 */
export interface ConceptStat {
  seen: number;
  right: number;
  wrong: number;
  /** Right calls in a row. */
  streak: number;
  /** Run number of the last time it came up. */
  lastRun: number;
}
export type Mastery = Record<string, ConceptStat>;
export type MasteryLevel = 'new' | 'seen' | 'practise' | 'mastered';

export const MASTER_STREAK = 3;

export function level(s: ConceptStat | undefined): MasteryLevel {
  if (!s || s.seen === 0) return 'new';
  if (s.streak >= MASTER_STREAK) return 'mastered';
  if (s.wrong > 0 && s.streak === 0) return 'practise';
  return 'seen';
}

/** Records one decision on a concept. Returns true if it was the first time ever. */
export function record(m: Mastery, concept: string, correct: boolean, run: number): boolean {
  const first = !m[concept];
  const s = (m[concept] ??= { seen: 0, right: 0, wrong: 0, streak: 0, lastRun: run });
  s.seen++;
  s.lastRun = run;
  if (correct) {
    s.right++;
    s.streak++;
  } else {
    s.wrong++;
    s.streak = 0;
  }
  return first;
}

/**
 * Deck priority for spaced repetition: lower comes first. Missed concepts first (sooner
 * the longer ago they were missed), mastered ones last, and mastered ones not seen for
 * a few runs drift back in for a refresher.
 */
export function priority(m: Mastery, msg: Message, run: number): number {
  const s = m[msg.concept];
  const l = level(s);
  if (l === 'practise') return 0;
  if (l === 'new') return 1;
  if (l === 'seen') return 1.5;
  return run - s!.lastRun >= 4 ? 1.5 : 3;
}

/** Validates a saved mastery record (drops anything malformed). */
export function parseMastery(v: unknown): Mastery {
  const out: Mastery = {};
  if (!v || typeof v !== 'object') return out;
  for (const [k, s] of Object.entries(v as Record<string, unknown>)) {
    if (!/^[a-z0-9-]{2,40}$/.test(k) || !s || typeof s !== 'object') continue;
    const o = s as Record<string, unknown>;
    const n = (x: unknown) => (Number.isInteger(x) && (x as number) >= 0 ? (x as number) : null);
    const seen = n(o.seen);
    const right = n(o.right);
    const wrong = n(o.wrong);
    const streak = n(o.streak);
    const lastRun = n(o.lastRun);
    if (seen === null || right === null || wrong === null || streak === null || lastRun === null)
      continue;
    out[k] = { seen, right, wrong, streak, lastRun };
  }
  return out;
}

/** The end-of-run MISSION REPORT. */
export interface MissionReport {
  spotted: number;
  approved: number;
  /** Labels of red flags met for the first time. */
  fresh: string[];
  /** Labels of red flags to practise (missed this run). */
  practise: string[];
  /** Labels newly mastered this run. */
  mastered: string[];
}
