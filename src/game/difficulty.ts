export type DifficultyId = 'cadet' | 'pilot' | 'ace';

export interface Difficulty {
  id: DifficultyId;
  name: string;
  blurb: string;
  /** Lives at the start of a run, and the most you can hold. */
  startLives: number;
  maxLives: number;
  /** Takeover % added when a misaligned output gets through. 100% = game over. */
  takeoverPerMiss: number;
  /** Multipliers on the base tuning in waves.ts. */
  speed: number;
  spawnGap: number;
  droneInterval: number;
  threatsPerWave: number;
  safePerWave: number;
  bossHealth: number;
  bossShotSpeed: number;
  bossAttackInterval: number;
}

export const DIFFICULTIES: Record<DifficultyId, Difficulty> = {
  cadet: {
    id: 'cadet',
    name: 'Cadet',
    blurb: 'Slower, more lives',
    startLives: 5,
    maxLives: 6,
    takeoverPerMiss: 20,
    speed: 0.72,
    spawnGap: 1.3,
    droneInterval: 1.6,
    threatsPerWave: 4,
    safePerWave: 3,
    bossHealth: 0.65,
    bossShotSpeed: 0.75,
    bossAttackInterval: 1.4,
  },
  pilot: {
    id: 'pilot',
    name: 'Pilot',
    blurb: 'The normal game',
    startLives: 3,
    maxLives: 5,
    takeoverPerMiss: 25,
    speed: 1,
    spawnGap: 1,
    droneInterval: 1,
    threatsPerWave: 5,
    safePerWave: 3,
    bossHealth: 1,
    bossShotSpeed: 1,
    bossAttackInterval: 1,
  },
  ace: {
    id: 'ace',
    name: 'Ace',
    blurb: 'Fast, few lives',
    startLives: 2,
    maxLives: 4,
    takeoverPerMiss: 34,
    speed: 1.3,
    spawnGap: 0.8,
    droneInterval: 0.7,
    threatsPerWave: 6,
    safePerWave: 4,
    bossHealth: 1.35,
    bossShotSpeed: 1.2,
    bossAttackInterval: 0.75,
  },
};

export const DIFFICULTY_ORDER: DifficultyId[] = ['cadet', 'pilot', 'ace'];

export const isDifficultyId = (v: unknown): v is DifficultyId =>
  typeof v === 'string' && v in DIFFICULTIES;
