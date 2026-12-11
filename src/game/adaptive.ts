import type { Message } from '../../content/schema';

/**
 * Wave 9: adaptive difficulty. Keeps players in the 70–85% accuracy band by nudging
 * pace and card subtlety, always within ±15% of the chosen mode.
 */
export const TARGET = { low: 0.7, high: 0.85 };
const WINDOW = 10;
const STEP = 0.12;
const LIMIT = 1;
/** How far each lever moves at the limits (fractions of the mode's own values). */
const SPAN = 0.15;

export interface AdaptState {
  enabled: boolean;
  /** −1 (easing off) … +1 (pushing harder). */
  level: number;
  recent: boolean[];
  /** Lowest and highest level reached, for the end-of-run note. */
  min: number;
  max: number;
}

export const newAdapt = (enabled: boolean): AdaptState => ({
  enabled,
  level: 0,
  recent: [],
  min: 0,
  max: 0,
});

export function rollingAccuracy(a: AdaptState): number | null {
  if (a.recent.length < 4) return null;
  return a.recent.filter(Boolean).length / a.recent.length;
}

function nudge(a: AdaptState, by: number): void {
  a.level = Math.max(-LIMIT, Math.min(LIMIT, a.level + by));
  a.min = Math.min(a.min, a.level);
  a.max = Math.max(a.max, a.level);
}

/** A card decision: right (blocked a threat, let a safe one pass) or wrong. */
export function recordDecision(a: AdaptState, correct: boolean): void {
  if (!a.enabled) return;
  a.recent.push(correct);
  if (a.recent.length > WINDOW) a.recent.shift();
  const acc = rollingAccuracy(a);
  if (acc === null) return;
  if (acc < TARGET.low) nudge(a, -STEP);
  else if (acc > TARGET.high) nudge(a, STEP);
}

/** Losing a life to an enemy also eases things a little. */
export function recordLifeLost(a: AdaptState): void {
  if (a.enabled) nudge(a, -STEP / 2);
}

/** Multipliers applied on top of the mode's pacing. */
export function pacing(a: AdaptState): { speed: number; gap: number; drones: number } {
  const l = a.enabled ? a.level : 0;
  return { speed: 1 + l * SPAN, gap: 1 - l * SPAN, drones: 1 - l * SPAN };
}

/** Card subtlety, 1 (obvious) to 3 (needs the scanner or a careful read). */
export function subtlety(m: Message): 1 | 2 | 3 {
  if (m.subtlety) return m.subtlety;
  if (m.scanOnly) return 3;
  if (m.sector === 'strategist' || m.sector === 'agent-mode' || m.sector === 'truth-engine')
    return 2;
  return 1;
}

/** Which subtlety the deck should lean towards: −1 obvious first, +1 subtle first, 0 no lean. */
export function subtletyLean(a: AdaptState): -1 | 0 | 1 {
  if (!a.enabled) return 0;
  return a.level <= -0.3 ? -1 : a.level >= 0.3 ? 1 : 0;
}

/** One line for the end-of-run screen: what the game tuned. */
export function adaptSummary(a: AdaptState): string | null {
  if (!a.enabled) return null;
  const pct = (l: number) => Math.round(Math.abs(l) * SPAN * 100);
  if (a.min <= -0.3 && a.max >= 0.3)
    return `Adaptive mode eased off by up to ${pct(a.min)}% when things got tough, and pushed up to ${pct(a.max)}% harder when you were on a roll.`;
  if (a.min <= -0.3)
    return `Adaptive mode slowed things by up to ${pct(a.min)}% and showed clearer tricks first.`;
  if (a.max >= 0.3)
    return `Adaptive mode sped things up by up to ${pct(a.max)}% and sent sneakier cards. You're good at this!`;
  return 'Adaptive mode kept the normal pace: you were right in the sweet spot.';
}
