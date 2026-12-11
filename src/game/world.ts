import type { Gate } from './privacy';
import type { BossDef, Message, Quiz, Sector } from '../../content/schema';
import type { Rng } from '../core/rng';
import type { Difficulty } from './difficulty';
import { newAdapt, type AdaptState } from './adaptive';
import type { Loadout } from './hangar';
import type { Agent, EnemyKind, Popup, Worm } from './malware';
import type { PowerKind } from './powerups';

export interface Bullet {
  x: number;
  y: number;
  /** Power Shot: bigger, and smashes through drones. */
  big?: boolean;
}

/** A falling power-up capsule. */
export interface Capsule {
  x: number;
  y: number;
  kind: PowerKind;
}

/** Active power-ups: seconds left for timed ones, and the one-hit bubble. */
export interface Powers {
  rapid: number;
  power: number;
  hitl: number;
  bubble: boolean;
  /** Wave 17: cards left that will show a source rating. */
  factcheck: number;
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
  /** Wave 12: dangling on the Phisher's hook (seconds left before it's reeled in). */
  hook?: number;
  /** Wave 17: a Fact-Check pickup rated this card's source. */
  rated?: boolean;
}

/** Small sub-agents NEUROTRON spawns. Always hostile. */
export interface Drone {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  spin: number;
  /** Spam-swarm ships are tiny and weak. */
  spam?: boolean;
}

export type ShotKind = 'hook' | 'coin' | 'code';

export interface EnemyShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: ShotKind;
  phase: number;
  /** Wave 12: the Injector's fake shots are harmless; the scanner shows which. */
  fake?: boolean;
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
  /** Wave 12: current stage (0-based), attack warning, playing dead, face, speech. */
  stage: number;
  warn: number;
  fakeDead: number;
  deadHits: number;
  face: 0 | 1;
  cycle: number;
  launches: number;
  say: { text: string; t: number } | null;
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
  capsules: Capsule[];
  worms: Worm[];
  popups: Popup[];
  agents: Agent[];
  /** Ransomware: the gun is locked (seconds left), and the key orb that frees it. */
  gunLock: number;
  keyOrb: { x: number; y: number; t: number } | null;
  /** Enemy kinds met this run. */
  met: EnemyKind[];
  powers: Powers;
  /** Wave 16: the permission gate on screen, time to the next one, and whether a Tracker has tagged you. */
  gate: Gate | null;
  gateTimer: number;
  tagged: boolean;
  trackerTimer: number;
  /** Wave 13: correct card calls in a row, the best this run, and mistakes this wave. */
  combo: number;
  bestCombo: number;
  waveMistakes: number;
  waveCards: number;
  /** Adaptive difficulty state. */
  adapt: AdaptState;
  /** Hangar upgrades for this run. */
  loadout: Loadout;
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
    capsules: [],
    worms: [],
    popups: [],
    agents: [],
    gunLock: 0,
    keyOrb: null,
    met: [],
    powers: { rapid: 0, power: 0, hitl: 0, bubble: false, factcheck: 0 },
    gate: null,
    gateTimer: 0,
    tagged: false,
    trackerTimer: 0,
    combo: 0,
    bestCombo: 0,
    waveMistakes: 0,
    waveCards: 0,
    adapt: newAdapt(false),
    loadout: { extraLives: 0, scanBoost: 1, hitlBonus: 0, startBubble: false },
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
