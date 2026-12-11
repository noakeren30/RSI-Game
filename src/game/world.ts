import type { BossDef, Message, Quiz, Sector } from '../../content/schema';
import type { Rng } from '../core/rng';
import type { Difficulty } from './difficulty';

export interface Bullet {
  x: number;
  y: number;
}

/** A message card riding a saucer. x is the centre, y the top of the card. */
export interface MessageShip {
  msg: Message;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Launched by a boss: blocking a threat card cracks the boss's armour. */
  trick: boolean;
  /** Seconds the scanner beam has spent on this card. */
  scanTime?: number;
  /** The scanner has revealed this card's hidden reasoning. */
  revealed?: boolean;
}

/** Small sub-agents NEUROTRON spawns. Always hostile. */
export interface Drone {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  spin: number;
}

export type ShotKind = 'hook' | 'coin' | 'code';

export interface EnemyShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: ShotKind;
  phase: number;
}

export interface Boss {
  def: BossDef;
  hp: number;
  max: number;
  x: number;
  y: number;
  t: number;
  attackTimer: number;
  cardTimer: number;
  /** Seconds of cracked armour left (double damage). */
  exposed: number;
  flash: number;
  /** Seconds of the death explosion left; > 0 means defeated. */
  dying: number;
  /** Cycles attack patterns for the hydra. */
  phase: number;
  bonus: number;
}

export interface Player {
  x: number;
  y: number;
  /** Horizontal velocity, for eased movement and banking. */
  vx: number;
  cooldown: number;
  /** Seconds of invulnerability after a hit. */
  invulnerable: number;
  /** Scanner energy, 0–1. */
  energy: number;
  /** The scanner beam is on this step. */
  scanning: boolean;
  /** Seconds until the scanner starts recharging. */
  rechargeDelay: number;
}

export interface World {
  diff: Difficulty;
  rng: Rng;
  W: number;
  H: number;
  time: number;
  score: number;
  nextExtraLife: number;
  lives: number;
  /** 0–100. At 100 NEUROTRON takes over the world. */
  takeover: number;
  wave: number;
  sector: Sector;
  player: Player;
  bullets: Bullet[];
  ships: MessageShip[];
  drones: Drone[];
  shots: EnemyShot[];
  boss: Boss | null;
  /** The card under the scanner beam this step, if any. */
  scanTarget: MessageShip | null;
  bossDone: boolean;
  queue: Message[];
  spawnTimer: number;
  droneTimer: number;
  /** Seconds left on the "WAVE n" banner. Nothing spawns while it shows. */
  banner: number;
  used: Set<string>;
  /** The first-run TRAINING SIMULATION: slow cards, no drones, no boss, mistakes cost nothing. */
  training: boolean;
  /** Used the one arcade continue this run. */
  continued: boolean;
  /** Score from before the continue; it still counts for the hi-score table. */
  carriedScore: number;
  quizDeck: Quiz[];
}

export function createWorld(
  diff: Difficulty,
  W: number,
  H: number,
  rng: Rng,
  firstSector: Sector,
  quiz: readonly Quiz[],
  extraLifeEvery: number,
): World {
  return {
    diff,
    rng,
    W,
    H,
    time: 0,
    score: 0,
    nextExtraLife: extraLifeEvery,
    lives: diff.startLives,
    takeover: 0,
    wave: 0,
    sector: firstSector,
    player: {
      x: W / 2,
      y: H - 60,
      vx: 0,
      cooldown: 0,
      invulnerable: 0,
      energy: 1,
      scanning: false,
      rechargeDelay: 0,
    },
    bullets: [],
    ships: [],
    drones: [],
    shots: [],
    boss: null,
    scanTarget: null,
    bossDone: false,
    queue: [],
    spawnTimer: 1,
    droneTimer: 2,
    banner: 0,
    used: new Set(),
    continued: false,
    training: false,
    carriedScore: 0,
    quizDeck: rng.shuffle([...quiz]),
  };
}

/** Removes one item from an array in place, if present. */
export function remove<T>(items: T[], item: T): void {
  const i = items.indexOf(item);
  if (i >= 0) items.splice(i, 1);
}
