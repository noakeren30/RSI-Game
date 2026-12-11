import type { DifficultyId } from './difficulty';

/**
 * Wave 19: class codes. A short code like "K7Q-M2XA" holds a whole class run's settings,
 * so everyone who types it gets the same run. No accounts, no server: it's all in the code.
 */
export interface ClassRun {
  /** 0–65535: seeds the run, so every card and enemy comes in the same order. */
  seed: number;
  /** Bit i = content sector i is in the run (up to 8 sectors). */
  sectors: number;
  diff: DifficultyId;
  /** Combo multiplier on or off. */
  combos: boolean;
  /** Countdown timers (the CONTINUE? countdown) on or off. */
  timers: boolean;
}

const DIFFS: DifficultyId[] = ['cadet', 'pilot', 'ace'];
// Crockford-style alphabet: no I, L, O or U, so codes are easy to read out loud.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Scrambles the settings bits with the seed, so codes look varied (not all "00…"). */
function mask(seed: number): number {
  let h = Math.imul(seed ^ 0x5bd1, 0x2c1b3c6d) >>> 0;
  h ^= h >>> 13;
  return (h & 0x3fff) << 16;
}

function checksum(n: number): number {
  let c = 7;
  for (let i = 0; i < 6; i++) c = (c * 31 + ((n >>> (i * 5)) & 31)) % 32;
  return c;
}

export function encodeClassRun(r: ClassRun): string {
  const n =
    (r.seed & 0xffff) |
    ((r.sectors & 0xff) << 16) |
    (DIFFS.indexOf(r.diff) << 24) |
    ((r.combos ? 1 : 0) << 26) |
    ((r.timers ? 1 : 0) << 27);
  const n2 = (n ^ mask(r.seed & 0xffff)) >>> 0;
  let s = '';
  for (let i = 5; i >= 0; i--) s += ALPHABET[(n2 >>> (i * 5)) & 31];
  s += ALPHABET[checksum(n2)];
  return `${s.slice(0, 3)}-${s.slice(3)}`;
}

/** Reads a typed code (any case, dashes and spaces ignored). Null if it isn't valid. */
export function decodeClassRun(code: string): ClassRun | null {
  const clean = code.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (!/^[0-9A-Z]{7}$/.test(clean)) return null;
  let n = 0;
  for (let i = 0; i < 6; i++) {
    const v = ALPHABET.indexOf(clean[i]);
    if (v < 0) return null;
    n = n * 32 + v;
  }
  if (ALPHABET[checksum(n)] !== clean[6]) return null;
  n = (n ^ mask(n & 0xffff)) >>> 0;
  const diff = DIFFS[(n >>> 24) & 3];
  const sectors = (n >>> 16) & 0xff;
  if (!diff || !sectors || n >>> 28) return null;
  return {
    seed: n & 0xffff,
    sectors,
    diff,
    combos: !!((n >>> 26) & 1),
    timers: !!((n >>> 27) & 1),
  };
}

/** Sector indices in a mask. */
export function sectorIndices(mask: number): number[] {
  return [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => mask & (1 << i));
}
