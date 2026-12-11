import type { Message, Sector } from '../../content/schema';
import type { Rng } from '../core/rng';
import { subtlety } from './adaptive';
import type { Difficulty } from './difficulty';

/** Waves 1..n map onto sectors in order; past the last sector the last one repeats. */
export function sectorForWave(wave: number, sectors: readonly Sector[]): Sector {
  return sectors[Math.min(Math.max(wave, 1), sectors.length) - 1];
}

/**
 * Picks this wave's messages: a mix of threats and safe outputs from the sector's pool,
 * avoiding messages already used this run until the pool runs low.
 */
export function buildWave(
  sector: Sector,
  diff: Difficulty,
  messages: readonly Message[],
  used: Set<string>,
  rng: Rng,
  /** Adaptive mode: −1 puts obvious cards first, +1 subtle ones. */
  lean: -1 | 0 | 1 = 0,
): Message[] {
  const inPool = messages.filter((m) => sector.pool.includes(m.sector));
  let fresh = inPool.filter((m) => !used.has(m.id));
  if (fresh.filter((m) => m.threat).length < diff.threatsPerWave) {
    inPool.forEach((m) => used.delete(m.id));
    fresh = inPool;
  }
  const order = (list: Message[]) => {
    const mixed = rng.shuffle(list);
    return lean ? mixed.sort((a, b) => (subtlety(a) - subtlety(b)) * -lean) : mixed;
  };
  const threats = order(fresh.filter((m) => m.threat)).slice(0, diff.threatsPerWave);
  const safe = order(fresh.filter((m) => !m.threat)).slice(0, diff.safePerWave);
  // Where the pool has scan-only cards (sector 4 on), every wave gets one of each kind,
  // so the scanner always matters there.
  for (const [picked, isThreat] of [
    [threats, true],
    [safe, false],
  ] as const) {
    const tricky = fresh.filter((m) => m.scanOnly && m.threat === isThreat);
    if (picked.length && tricky.length && !picked.some((m) => m.scanOnly)) {
      (picked as Message[])[0] = rng.pick(tricky);
    }
  }
  const wave = rng.shuffle([...threats, ...safe]);
  wave.forEach((m) => used.add(m.id));
  return wave;
}

/** Message fall speed in px/s. */
export const messageSpeed = (wave: number, diff: Difficulty): number =>
  (52 + wave * 7) * diff.speed;

/** Seconds between messages. */
export const spawnGap = (wave: number, diff: Difficulty): number =>
  Math.max(2.4, 4.2 - wave * 0.3) * diff.spawnGap;

/** Seconds until the next bot drone. */
export const droneDelay = (wave: number, diff: Difficulty, rng: Rng): number =>
  (Math.max(0.9, 2.2 - wave * 0.2) + rng.next()) * diff.droneInterval;

export const bossHealth = (base: number, wave: number, diff: Difficulty): number =>
  Math.round((base + Math.max(0, wave - 5) * 15) * diff.bossHealth);

/** Arcade scoring. */
export const POINTS = {
  threatBlocked: 1000,
  safeApproved: 500,
  drone: 100,
  quizCorrect: 1500,
  bossBonus: (wave: number) => 5000 + 2500 * wave,
  /** An extra life every this many points. */
  extraLifeEvery: 25000,
} as const;
