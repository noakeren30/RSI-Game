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
  /** Wave 11 spaced repetition: lower comes first (missed concepts before mastered ones). */
  priority?: (m: Message) => number,
): Message[] {
  const inPool = messages.filter((m) => sector.pool.includes(m.sector));
  const plain = inPool.filter((m) => !m.thread);
  let fresh = plain.filter((m) => !used.has(m.id));
  if (fresh.filter((m) => m.threat).length < diff.threatsPerWave) {
    inPool.forEach((m) => used.delete(m.id));
    fresh = plain;
  }
  // Wave 10: often one escalating thread, played in order, in place of some random cards.
  const threadCards = inPool.filter((m) => m.thread);
  const open = [...new Set(threadCards.map((m) => m.thread!))].filter(
    (t) => !threadCards.some((m) => m.thread === t && used.has(m.id)),
  );
  const chosen = open.length && rng.next() < 0.65 ? rng.pick(open) : null;
  const thread = chosen
    ? threadCards.filter((m) => m.thread === chosen).sort((a, b) => a.step! - b.step!)
    : [];
  const nThreats = Math.max(0, diff.threatsPerWave - thread.filter((m) => m.threat).length);
  const nSafe = Math.max(0, diff.safePerWave - thread.filter((m) => !m.threat).length);
  const order = (list: Message[]) => {
    const mixed = rng.shuffle(list);
    return mixed.sort(
      (a, b) =>
        (priority ? priority(a) - priority(b) : 0) ||
        (lean ? (subtlety(a) - subtlety(b)) * -lean : 0),
    );
  };
  const threats = order(fresh.filter((m) => m.threat)).slice(0, nThreats);
  const safe = order(fresh.filter((m) => !m.threat)).slice(0, nSafe);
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
  if (thread.length) wave.splice(Math.floor(rng.next() * (wave.length + 1)), 0, ...thread);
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
  /** Wave 13: a wave of cards with no mistakes. */
  perfectSector: 5000,
  bossBonus: (wave: number) => 5000 + 2500 * wave,
  /** An extra life every this many points. */
  extraLifeEvery: 25000,
} as const;
