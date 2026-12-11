import type { Rng } from '../core/rng';
import type { DifficultyId } from './difficulty';

/**
 * Power-ups that destroyed drones sometimes drop (Wave 5). Power Shot replaces the
 * plan's Spread Shot: the ship always fires a single bullet.
 */
export type PowerKind =
  'rapid' | 'power' | 'bubble' | 'hitl' | 'patch' | 'killswitch' | 'factcheck';

export interface PowerInfo {
  name: string;
  /** One line shown when picked up. Kill Switch and Human-in-the-Loop are real AI-safety ideas. */
  tagline: string;
  /** Seconds it lasts; 0 = instant or until used. */
  seconds: number;
  colour: number;
}

export const POWERS: Record<PowerKind, PowerInfo> = {
  rapid: { name: 'RAPID FIRE', tagline: 'Fire twice as fast', seconds: 8, colour: 0xf9c80e },
  power: {
    name: 'POWER SHOT',
    tagline: 'Big shots smash through drones',
    seconds: 8,
    colour: 0xff6c11,
  },
  bubble: { name: 'FIREWALL BUBBLE', tagline: 'Blocks one hit', seconds: 0, colour: 0x05d9e8 },
  hitl: {
    name: 'HUMAN IN THE LOOP',
    tagline: 'Time slows: a human checks before the AI acts',
    seconds: 5,
    colour: 0x7dff6a,
  },
  patch: { name: 'PATCH KIT', tagline: '+1 life', seconds: 0, colour: 0xff2a6d },
  killswitch: {
    name: 'KILL SWITCH',
    tagline: 'Every drone shut down at once',
    seconds: 0,
    colour: 0xffffff,
  },
  factcheck: {
    name: 'FACT-CHECK',
    tagline: 'The next 3 cards show a source rating',
    seconds: 0,
    colour: 0x00ffa3,
  },
};
/** Wave 17: how many cards one Fact-Check pickup rates. */
export const FACTCHECK_CARDS = 3;

export const POWER_ORDER: PowerKind[] = [
  'rapid',
  'power',
  'bubble',
  'hitl',
  'patch',
  'killswitch',
  'factcheck',
];

/** Chance that a destroyed drone drops a capsule. */
export const DROP_CHANCE: Record<DifficultyId, number> = { cadet: 0.24, pilot: 0.17, ace: 0.12 };

/** Relative drop weights. Patch Kit and Kill Switch are rare; Cadet gets more Human-in-the-Loop. */
export function dropWeights(diff: DifficultyId): Record<PowerKind, number> {
  return {
    rapid: 5,
    power: 5,
    bubble: 4,
    hitl: diff === 'cadet' ? 8 : 4,
    patch: 1,
    killswitch: 1,
    factcheck: diff === 'cadet' ? 4 : 3,
  };
}

/** Picks a capsule for a destroyed drone, or null for no drop. */
export function rollDrop(diff: DifficultyId, rng: Rng): PowerKind | null {
  if (!rng.chance(DROP_CHANCE[diff])) return null;
  const weights = dropWeights(diff);
  const total = POWER_ORDER.reduce((n, k) => n + weights[k], 0);
  let r = rng.next() * total;
  for (const k of POWER_ORDER) {
    r -= weights[k];
    if (r < 0) return k;
  }
  return 'rapid';
}

/** Time-slow factor for enemies while Human-in-the-Loop runs. */
export const HITL_SLOW = 0.45;
