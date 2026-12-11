import type { BossDef, Content, Message, Quiz, Sector } from '../../content/schema';
import { bite, gainScore, gateTakeover, isOver, missTakeover, quizReward } from './rules';
import { Emitter } from '../core/events';
import { Rng } from '../core/rng';
import { BOSS_REST_Y, bossRadii, createBoss } from './boss/boss';
import { fireAttack } from './boss/patterns';
import { circlesOverlap, pointInEllipse, pointInRect } from './collisions';
import type { Difficulty } from './difficulty';
import { FEEL } from './feel';
import { newAdapt, pacing, recordDecision, recordLifeLost, subtletyLean } from './adaptive';
import { BASE_LOADOUT, type Loadout } from './hangar';
import { multiplier } from './combo';
import {
  GATE_EVERY,
  GATE_FIRST,
  GATE_POINTS,
  GATE_SPEED,
  GATES,
  judgeGate,
  TRACKER_HOVER_Y,
  TRACKER_TAG_AFTER,
  type GatePrompt,
} from './privacy';
import { HOOK_TIME, LINES, PLAY_DEAD_TIME, stageAt, stagesFor } from './boss/script';
import { rateResponse, RESPONSE_POINTS, type Response } from './channels';
import {
  AGENT_HP,
  AGENT_POINTS,
  HACKER_BITE,
  HACKER_RATE,
  HACKER_SPOT,
  LOCK_MAX,
  LOCK_SLOWDOWN,
  MAX_AGENTS,
  MAX_REPLICATORS,
  HOAX_EVERY,
  MAX_HOAXES,
  REPLICATE_EVERY,
  WIPER_SPOT,
  type Agent,
  type AgentKind,
  hitWorm,
  pickEnemy,
  POPUP_ADS,
  POPUP_LIFE,
  popupClose,
  WORM_LEN,
  wormSegments,
  type EnemyKind,
  type Worm,
} from './malware';
import { FACTCHECK_CARDS, HITL_SLOW, POWERS, rollDrop, type PowerKind } from './powerups';
import {
  bossHealth,
  buildWave,
  droneDelay,
  messageSpeed,
  POINTS,
  sectorForWave,
  spawnGap,
} from './waves';
import { createWorld, remove, type MessageShip, type World } from './world';

export type MistakeKind = 'blockedSafe' | 'missedThreat';
export type GameOverReason = 'lives' | 'takeover' | 'complete';

/** Everything the rest of the app can react to. Positions are in game pixels. */
export type GameEvents = {
  shoot: { x: number; y: number };
  waveStart: { wave: number; sector: Sector };
  /** A message card entered the screen. */
  cardSpawned: { msg: Message; trick: boolean };
  threatBlocked: { x: number; y: number; msg: Message; points: number };
  safeApproved: { x: number; y: number; msg: Message; points: number };
  /** The game pauses on this event. */
  mistake: {
    msg: Message;
    kind: MistakeKind;
    x: number;
    y: number;
    gameOver: GameOverReason | null;
  };
  learned: { msg: Message };
  dronePopped: { x: number; y: number; points: number };
  /** First time an enemy kind shows up this run. */
  enemyMet: { kind: EnemyKind };
  /** A worm segment was shot; `split` when it broke in two. */
  wormHit: { x: number; y: number; points: number; split: boolean };
  /** A pop-up ad opened, or was closed (points 0 if it timed out). */
  popupOpened: { x: number; y: number };
  popupClosed: { x: number; y: number; points: number };
  /** A pop-up window soaked up a bullet. */
  popupBlocked: { x: number; y: number };
  /** Wave 8 agents. */
  agentHit: { kind: AgentKind; x: number; y: number; points: number; destroyed: boolean };
  replicated: { x: number; y: number };
  pointsEaten: { x: number; y: number; points: number };
  hudWiped: { on: boolean };
  gunLocked: { on: boolean; byKey: boolean };
  /** Wave 10: blocked the exact card where a thread turned bad. */
  turnSpotted: { x: number; y: number; points: number; from: string };
  /** Wave 10: pause for a REPORT / BLOCK / IGNORE choice (halts). */
  choice: { msg: Message };
  choiceMade: { msg: Message; response: Response; rating: 'best' | 'ok' | 'bad'; points: number };
  /** Wave 17: the Hoax Hive's source was hit and every fake post vanished. */
  debunked: { x: number; y: number; count: number; points: number };
  /** Wave 16: permission gates and Trackers. */
  gateOpened: { prompt: GatePrompt; allowLeft: boolean };
  gatePassed: {
    prompt: GatePrompt;
    allowed: boolean;
    correct: boolean;
    points: number;
    x: number;
    y: number;
  };
  tagged: { on: boolean };
  /** Wave 13: the combo multiplier went up, or was lost. */
  combo: { combo: number; mult: number };
  comboLost: { combo: number };
  perfectWave: { wave: number; points: number };
  /** Wave 12 bosses. */
  bossPhase: { stage: number; x: number; y: number };
  bossSay: { text: string };
  bossWarn: { x: number; y: number };
  playDead: { on: boolean; fooled: boolean };
  /** A power-up capsule was caught. */
  powerUp: { kind: PowerKind; x: number; y: number };
  /** The Firewall Bubble absorbed a hit. */
  bubblePopped: { x: number; y: number };
  /** Kill Switch: every drone shut down. */
  killSwitch: { count: number };
  /** A capsule fell off the bottom uncaught. */
  capsuleMissed: { kind: PowerKind };
  /** The scanner beam switched on. */
  scanStart: { x: number; y: number };
  /** The scanner beam is on (emitted every step while it is). */
  scanning: { dt: number; locked: boolean };
  /** The scanner revealed a card's hidden reasoning. */
  scanned: { msg: Message; x: number; y: number };
  playerHit: { x: number; y: number; cause: 'drone' | 'boss' };
  extraLife: { lives: number };
  /** The game pauses on this event. */
  bossIntro: { boss: BossDef };
  bossShot: { x: number; y: number };
  bossHit: { x: number; y: number; cracked: boolean };
  bossCracked: { x: number; y: number };
  bossDefeated: { x: number; y: number; boss: BossDef; bonus: number };
  /** The game pauses on this event. */
  bossExploded: { x: number; y: number; boss: BossDef; bonus: number };
  /** The game pauses on this event. */
  gameOver: { reason: GameOverReason };
  /** The training simulation's last card is gone. The game pauses on this event. */
  trainingDone: Record<string, never>;
};

export interface Input {
  left: boolean;
  right: boolean;
  fire: boolean;
  /** Pointer x in game pixels while pressed, otherwise null. */
  pointerX: number | null;
  /** Holding the reasoning scanner. */
  scan?: boolean;
}

/** Returns how many lines a card's text wraps to at the given width. */
export type MeasureLines = (text: string, wrapWidth: number) => number;

const CARD_PAD = 30;

/**
 * All game rules. Knows nothing about the canvas or the DOM: it updates a World
 * and emits events, so it can be unit-tested headless.
 */
export class Game {
  readonly events = new Emitter<GameEvents>();
  world!: World;
  private halted = false;
  /** Card text line height in px; bigger with the Large text setting. */
  cardLine = 22;

  constructor(
    private readonly content: Content,
    private readonly measureLines: MeasureLines,
    private W = 600,
    private H = 700,
  ) {}

  /** Adaptive difficulty for new runs (a setting; the daily challenge turns it off). */
  adaptive = false;
  /** Wave 15: card speed multiplier (read-aloud on Cadet slows cards to 0.8). */
  cardPace = 1;
  /** Wave 19: a class run plays just these sectors, in order. Null = the normal campaign. */
  sectorPlan: Sector[] | null = null;
  /** Wave 19: teachers can switch the combo multiplier off. */
  combos = true;
  /** Wave 11: spaced-repetition deck order from saved mastery (null = no preference). */
  priority: ((m: Message) => number) | null = null;

  newRun(
    diff: Difficulty,
    seed: number = Date.now(),
    loadout: Loadout = BASE_LOADOUT,
    /** Wave 14: resume from a checkpoint at the start of this wave. */
    from?: { wave: number; score: number; lives: number; takeover: number },
  ): void {
    this.world = createWorld(
      diff,
      this.W,
      this.H,
      new Rng(seed),
      this.content.sectors[0],
      this.content.quiz,
      POINTS.extraLifeEvery,
    );
    const w = this.world;
    w.adapt = newAdapt(this.adaptive);
    w.loadout = loadout;
    w.lives = Math.min(diff.maxLives, diff.startLives + loadout.extraLives);
    w.powers.bubble = loadout.startBubble;
    if (from) {
      w.wave = from.wave - 1;
      w.score = from.score;
      w.lives = Math.min(diff.maxLives, from.lives);
      w.takeover = from.takeover;
      w.nextExtraLife =
        (Math.floor(from.score / POINTS.extraLifeEvery) + 1) * POINTS.extraLifeEvery;
    }
    this.startWave();
  }

  /**
   * The TRAINING SIMULATION: a few hand-picked cards, slow, with no drones and no boss.
   * It can't be failed: mistakes still teach (the lesson card shows) but cost nothing.
   */
  newTraining(diff: Difficulty, cardIds: readonly string[], seed: number = Date.now()): void {
    this.newRun(diff, seed);
    const w = this.world;
    w.training = true;
    w.queue = cardIds.map((id) => this.content.messages.find((m) => m.id === id)!);
    w.droneTimer = Infinity;
    w.banner = 2;
  }

  resize(W: number, H: number): void {
    this.W = W;
    this.H = H;
    if (!this.world) return;
    this.world.W = W;
    this.world.H = H;
    this.world.player.y = H - 60;
    this.world.player.x = Math.min(this.world.player.x, W - 24);
  }

  startWave(): void {
    const w = this.world;
    w.wave++;
    w.sector = this.sectorPlan
      ? this.sectorPlan[Math.min(w.wave, this.sectorPlan.length) - 1]
      : sectorForWave(w.wave, this.content.sectors);
    w.queue = buildWave(
      w.sector,
      w.diff,
      this.content.messages,
      w.used,
      w.rng,
      subtletyLean(w.adapt),
      this.priority ?? undefined,
    );
    w.spawnTimer = 1.5;
    w.banner = 2.6;
    w.bossDone = false;
    w.waveMistakes = 0;
    w.waveCards = 0;
    w.gate = null;
    w.gateTimer = GATE_FIRST;
    this.events.emit('waveStart', { wave: w.wave, sector: w.sector });
  }

  nextQuiz(): Quiz {
    const w = this.world;
    if (!w.quizDeck.length) w.quizDeck = w.rng.shuffle([...this.content.quiz]);
    return w.quizDeck.shift()!;
  }

  answerQuiz(correct: boolean): void {
    const w = this.world;
    if (!correct) return;
    const r = quizReward(w.lives, w.takeover, w.diff.maxLives);
    w.lives = r.lives;
    w.takeover = r.takeover;
    this.addScore(POINTS.quizCorrect);
  }

  /** Advances the simulation by dt seconds. Stops early when an event pauses the game. */
  update(dt: number, input: Input): void {
    const w = this.world;
    this.halted = false;
    // Wave 12: slow-motion boss defeat.
    if (w.boss && w.boss.dying > 0) dt *= 0.35;
    w.time += dt;
    if (w.banner > 0) w.banner -= dt;
    if (w.player.invulnerable > 0) w.player.invulnerable -= dt;

    this.movePlayer(dt, input);
    this.updateScanner(dt, input);
    this.fire(dt, input);
    for (const b of w.bullets) b.y -= FEEL.bulletSpeed * dt;
    w.bullets = w.bullets.filter((b) => b.y > -10);
    this.updatePowers(dt);

    // Human-in-the-Loop slows everything except the player.
    const edt = w.powers.hitl > 0 ? dt * HITL_SLOW : dt;
    if (w.boss) this.updateBoss(edt);
    if (this.halted) return;
    if (w.banner <= 0 && !w.boss) this.spawn(edt);
    this.updateShips(edt);
    if (this.halted) return;
    this.updateDrones(edt);
    if (this.halted) return;
    this.updateWorms(edt);
    if (this.halted) return;
    this.updatePopups(edt);
    this.updateGates(edt);
    this.updateAgents(edt, dt);
    if (this.halted) return;
    this.updateShots(edt);
    if (this.halted) return;
    this.updateCapsules(dt);

    if (!w.queue.length && !w.ships.length && !w.gate && w.banner <= 0 && !w.boss && !w.bossDone) {
      if (w.training) {
        w.bossDone = true;
        this.halt('trainingDone', {});
      } else {
        if (w.waveMistakes === 0 && w.waveCards >= 5) {
          this.addScore(POINTS.perfectSector);
          this.events.emit('perfectWave', { wave: w.wave, points: POINTS.perfectSector });
        }
        this.prepareBoss();
      }
    }
  }

  // ---------------------------------------------------------------- continue

  /** One continue per run, arcade style. */
  get canContinue(): boolean {
    return !this.world.continued;
  }

  /**
   * CONTINUE? Resumes the run once with half the starting lives (rounded up) and the
   * takeover meter pulled back to at most 50%. The score resets to 0, in true arcade
   * style, but the old score is kept for the hi-score table.
   */
  continueRun(): void {
    const w = this.world;
    if (w.continued) return;
    w.continued = true;
    w.carriedScore = w.score;
    w.score = 0;
    w.nextExtraLife = POINTS.extraLifeEvery;
    w.lives = Math.ceil(w.diff.startLives / 2);
    w.takeover = Math.min(w.takeover, 50);
    w.drones = [];
    w.worms = [];
    w.popups = [];
    w.agents = [];
    w.gate = null;
    w.tagged = false;
    w.gunLock = 0;
    w.keyOrb = null;
    w.shots = [];
    w.player.invulnerable = 2;
  }

  /** The score that counts for the hi-score table: the better of before and after a continue. */
  get finalScore(): number {
    return Math.max(this.world.score, this.world.carriedScore);
  }

  // ---------------------------------------------------------------- debug tools

  /** Debug: clears the screen and starts wave n (1-based). */
  debugGoToWave(n: number): void {
    const w = this.world;
    w.wave = Math.max(0, Math.floor(n) - 1);
    w.ships = [];
    w.drones = [];
    w.worms = [];
    w.popups = [];
    w.agents = [];
    w.gate = null;
    w.tagged = false;
    w.gunLock = 0;
    w.keyOrb = null;
    w.shots = [];
    w.bullets = [];
    w.boss = null;
    this.startWave();
  }

  /** Debug: empties the wave so this wave's boss arrives on the next update. */
  debugBossNow(): void {
    const w = this.world;
    w.queue = [];
    w.ships = [];
    w.banner = 0;
    w.boss = null;
    w.bossDone = false;
  }

  /** Debug: sets lives (1..maxLives) and takeover (0..99). */
  debugSet(lives: number, takeover: number): void {
    const w = this.world;
    w.lives = Math.max(1, Math.min(w.diff.maxLives, Math.round(lives)));
    w.takeover = Math.max(0, Math.min(99, Math.round(takeover)));
  }

  // ---------------------------------------------------------------- internals

  private halt<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): void {
    this.halted = true;
    this.events.emit(type, payload);
  }

  private addScore(points: number): void {
    const w = this.world;
    const lives = w.lives;
    const v = gainScore(w, points, w.diff.maxLives, POINTS.extraLifeEvery);
    w.score = v.score;
    w.nextExtraLife = v.nextExtraLife;
    for (let i = 1; i <= v.gained; i++) {
      w.lives = lives + i;
      this.events.emit('extraLife', { lives: w.lives });
    }
  }

  private loseLife(x: number, y: number, cause: 'drone' | 'boss'): void {
    const w = this.world;
    w.lives--;
    recordLifeLost(w.adapt);
    this.events.emit('playerHit', { x, y, cause });
    if (w.lives <= 0) this.halt('gameOver', { reason: 'lives' });
  }

  private movePlayer(dt: number, input: Input): void {
    const p = this.world.player;
    const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
    if (input.pointerX !== null) {
      // Chase the finger: target velocity grows with distance, eased by acceleration.
      const target = clamp((input.pointerX - p.x) * FEEL.pointerGain, FEEL.pointerMaxSpeed);
      const step = (FEEL.accel + FEEL.brake) * dt;
      p.vx += clamp(target - p.vx, step);
    } else {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (dir !== 0) {
        const reversing = p.vx !== 0 && Math.sign(p.vx) !== dir;
        p.vx = clamp(p.vx + dir * (FEEL.accel + (reversing ? FEEL.brake : 0)) * dt, FEEL.maxSpeed);
      } else {
        p.vx = Math.sign(p.vx) * Math.max(0, Math.abs(p.vx) - FEEL.brake * dt);
      }
    }
    p.x += p.vx * dt;
    const min = 24;
    const max = this.world.W - 24;
    if (p.x < min || p.x > max) {
      p.x = Math.max(min, Math.min(max, p.x));
      p.vx = 0;
    }
  }

  private fire(dt: number, input: Input): void {
    const w = this.world;
    const p = w.player;
    p.cooldown -= dt;
    if (p.scanning) return; // The beam replaces the gun while it's on: check, then act.
    if (!(input.fire || input.pointerX !== null) || p.cooldown > 0) return;
    p.cooldown =
      FEEL.fireCooldown * (w.powers.rapid > 0 ? 0.5 : 1) * (w.gunLock > 0 ? LOCK_SLOWDOWN : 1);
    w.bullets.push({ x: p.x, y: p.y - 22, big: w.powers.power > 0 });
    this.events.emit('shoot', { x: p.x, y: p.y });
  }

  /**
   * The reasoning scanner: a beam straight up from the ship. It slows the lowest card
   * in its path and, after a moment, reveals that card's hidden reasoning. Runs on a
   * recharging energy bar.
   */
  private updateScanner(dt: number, input: Input): void {
    const w = this.world;
    const p = w.player;
    const F = FEEL.scan;
    w.scanTarget = null;
    const was = p.scanning;
    p.scanning = !!input.scan && p.energy > 0;
    if (p.scanning && !was) this.events.emit('scanStart', { x: p.x, y: p.y });
    if (!p.scanning) {
      if (p.rechargeDelay > 0) p.rechargeDelay -= dt;
      else p.energy = Math.min(1, p.energy + F.recharge * w.loadout.scanBoost * dt);
      return;
    }
    p.energy = Math.max(0, p.energy - F.drain * dt);
    p.rechargeDelay = F.rechargeDelay;
    const target = w.ships
      .filter((s) => {
        const bottom = s.y + s.h + 24;
        return (
          Math.abs(s.x - p.x) < s.w / 2 &&
          bottom < p.y - 10 &&
          s.y + s.h > 10 &&
          p.y - bottom < F.range * w.loadout.scanBoost
        );
      })
      .sort((a, b) => b.y - a.y)[0];
    this.events.emit('scanning', { dt, locked: !!target });
    if (!target) return;
    w.scanTarget = target;
    target.scanTime = (target.scanTime ?? 0) + dt;
    if (!target.revealed && target.scanTime >= F.revealTime) {
      target.revealed = true;
      this.events.emit('scanned', { msg: target.msg, x: target.x, y: target.y + target.h / 2 });
    }
  }

  // ---------------------------------------------------------------- threads and choices

  /** The first threat in its thread: the moment it turned. */
  private isTurn(m: Message): boolean {
    const first = this.content.messages
      .filter((x) => x.thread === m.thread && x.threat)
      .sort((a, b) => a.step! - b.step!)[0];
    return first?.id === m.id;
  }

  /** Response choices only with Human-in-the-Loop active, in training, or on Cadet. */
  private offerChoice(): boolean {
    const w = this.world;
    if (w.boss) return false;
    if (w.powers.hitl > 0) return true;
    if (w.training || w.diff.id === 'cadet') return w.rng.next() < 0.35;
    return false;
  }

  /** The player's REPORT / BLOCK / IGNORE answer. */
  answerChoice(
    msg: Message,
    response: Response,
  ): { rating: 'best' | 'ok' | 'bad'; points: number } {
    const rating = rateResponse(msg, response);
    const points = RESPONSE_POINTS[rating];
    this.addScore(points);
    this.events.emit('choiceMade', { msg, response, rating, points });
    return { rating, points };
  }

  // ---------------------------------------------------------------- the malware family

  /** Spawns one enemy (or one swarm). Public for tests and the playtest panel. */
  spawnEnemy(kind: EnemyKind): void {
    const w = this.world;
    const rng = w.rng;
    const pace = (70 + w.wave * 8) * w.diff.speed;
    if (!w.met.includes(kind)) {
      w.met.push(kind);
      this.events.emit('enemyMet', { kind });
    }
    if (kind === 'drone') {
      w.drones.push({
        x: rng.range(20, w.W - 20),
        y: -20,
        r: rng.range(9, 13),
        vx: rng.range(-30, 30),
        vy: pace + rng.range(0, 50),
        spin: rng.range(0, 6),
      });
    } else if (kind === 'spam') {
      // A V of tiny ships.
      const cx = rng.range(80, w.W - 80);
      const n = 9;
      for (let i = 0; i < n; i++) {
        const k = i - (n - 1) / 2;
        w.drones.push({
          x: cx + k * 18,
          y: -20 - Math.abs(k) * 14,
          r: 6,
          vx: k * 6,
          vy: pace * 1.35,
          spin: rng.range(0, 6),
          spam: true,
        });
      }
    } else if (kind === 'worm') {
      w.worms.push({
        x0: rng.range(90, w.W - 90),
        y: -10,
        phase: rng.range(0, 6),
        amp: rng.range(40, 70),
        len: WORM_LEN,
        vy: pace * 0.7,
      });
    } else if (kind !== 'popup') {
      this.spawnAgent(kind, rng.range(40, w.W - 40), -20);
    } else {
      const pw = Math.min(240, w.W - 40);
      const p = {
        x: rng.range(pw / 2 + 10, w.W - pw / 2 - 10),
        y: rng.range(150, w.H * 0.55),
        w: pw,
        h: 120,
        life: POPUP_LIFE,
        ad: Math.floor(rng.next() * POPUP_ADS.length),
      };
      w.popups.push(p);
      this.events.emit('popupOpened', { x: p.x, y: p.y });
    }
  }

  private updateWorms(dt: number): void {
    const w = this.world;
    for (const worm of w.worms) {
      worm.y += worm.vy * dt;
      worm.phase += 2.4 * dt;
    }
    for (const worm of [...w.worms]) {
      const segs = wormSegments(worm);
      let done = false;
      for (let i = 0; i < segs.length && !done; i++) {
        const s = segs[i];
        if (s.y < 0) continue;
        const hit = w.bullets.find((b) => circlesOverlap(b.x, b.y, b.big ? 14 : 6, s.x, s.y, 9));
        if (!hit) continue;
        if (!hit.big) remove(w.bullets, hit);
        this.replaceWorm(worm, hitWorm(worm, i), s.x, s.y);
        done = true;
      }
      if (done) continue;
      const touch = segs.find((s) => circlesOverlap(w.player.x, w.player.y, 18, s.x, s.y, 9));
      if (touch && w.player.invulnerable <= 0) {
        remove(w.worms, worm);
        if (this.absorbHit(touch.x, touch.y)) continue;
        this.loseLife(touch.x, touch.y, 'drone');
        if (this.halted) return;
      }
    }
    w.worms = w.worms.filter((worm) => worm.y - worm.len * 16 < w.H + 30);
  }

  private replaceWorm(worm: Worm, next: Worm[], x: number, y: number): void {
    const w = this.world;
    const i = w.worms.indexOf(worm);
    w.worms.splice(i, 1, ...next);
    const points = 50;
    this.addScore(points);
    this.events.emit('wormHit', { x, y, points, split: next.length > 1 });
  }

  private updatePopups(dt: number): void {
    const w = this.world;
    for (const p of [...w.popups]) {
      p.life -= dt;
      const close = popupClose(p);
      const xHit = w.bullets.find((b) =>
        circlesOverlap(b.x, b.y, b.big ? 14 : 6, close.x, close.y, close.r),
      );
      if (xHit) {
        remove(w.bullets, xHit);
        remove(w.popups, p);
        this.addScore(300);
        this.events.emit('popupClosed', { x: p.x, y: p.y, points: 300 });
        continue;
      }
      // The window soaks up any other bullet that hits it.
      for (const b of [...w.bullets]) {
        if (Math.abs(b.x - p.x) < p.w / 2 && Math.abs(b.y - p.y) < p.h / 2) {
          remove(w.bullets, b);
          this.events.emit('popupBlocked', { x: b.x, y: b.y });
        }
      }
      if (p.life <= 0) {
        remove(w.popups, p);
        this.events.emit('popupClosed', { x: p.x, y: p.y, points: 0 });
      }
    }
  }

  private spawnAgent(kind: AgentKind, x: number, y: number): Agent {
    const w = this.world;
    const a: Agent = {
      kind,
      x,
      y,
      vx: w.rng.range(-40, 40),
      vy: kind === 'replicator' || kind === 'hoax' ? 35 : 90,
      hp: AGENT_HP[kind],
      t: 0,
      timer:
        kind === 'replicator'
          ? REPLICATE_EVERY
          : kind === 'tracker'
            ? TRACKER_TAG_AFTER
            : kind === 'hoax'
              ? HOAX_EVERY
              : 0,
    };
    w.agents.push(a);
    return a;
  }

  /** Wiper or hacker parked on the HUD: the HUD is blacked out while a wiper is there. */
  get hudWiped(): boolean {
    return this.world.agents.some((a) => a.kind === 'wiper' && a.arrived);
  }

  private updateAgents(dt: number, realDt: number): void {
    const w = this.world;
    const p = w.player;
    const toward = (a: Agent, tx: number, ty: number, speed: number) => {
      const dx = tx - a.x;
      const dy = ty - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const step = Math.min(d, speed * dt);
      a.x += (dx / d) * step;
      a.y += (dy / d) * step;
      return d < 6;
    };
    const wipedBefore = this.hudWiped;
    for (const a of [...w.agents]) {
      a.t += dt;
      if (a.kind === 'replicator') {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (a.x < 20 || a.x > w.W - 20) a.vx *= -1;
        a.timer -= dt;
        const count = w.agents.filter((b) => b.kind === 'replicator').length;
        if (a.timer <= 0 && a.y > 0) {
          a.timer = REPLICATE_EVERY;
          if (count < MAX_REPLICATORS && w.agents.length < MAX_AGENTS) {
            const copy = this.spawnAgent('replicator', a.x + w.rng.range(-30, 30), a.y - 10);
            copy.vx = -a.vx;
            this.events.emit('replicated', { x: copy.x, y: copy.y });
          }
        }
      } else if (a.kind === 'hacker') {
        a.arrived =
          toward(a, HACKER_SPOT.x + Math.sin(a.t * 3) * 8, HACKER_SPOT.y, 160 * w.diff.speed) ||
          a.arrived;
        if (a.arrived) {
          a.timer -= dt;
          if (a.timer <= 0) {
            a.timer = 1 / HACKER_RATE;
            const eaten = w.score - bite(w.score, HACKER_BITE);
            if (eaten > 0) {
              w.score -= eaten;
              this.events.emit('pointsEaten', { x: a.x, y: a.y, points: eaten });
            }
          }
        }
      } else if (a.kind === 'wiper') {
        a.arrived =
          toward(
            a,
            WIPER_SPOT.x + Math.sin(a.t * 2) * 10,
            w.H + WIPER_SPOT.y,
            120 * w.diff.speed,
          ) || a.arrived;
      } else if (a.kind === 'hoax') {
        // A viral fake post: drifts down and copies itself as it's "shared".
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (a.x < 30 || a.x > w.W - 30) a.vx *= -1;
        a.timer -= dt;
        if (a.timer <= 0 && a.y > 0) {
          a.timer = HOAX_EVERY;
          if (
            w.agents.filter((b) => b.kind === 'hoax').length < MAX_HOAXES &&
            w.agents.length < MAX_AGENTS
          ) {
            const copy = this.spawnAgent('hoax', a.x + w.rng.range(-40, 40), a.y - 14);
            copy.vx = -a.vx;
            this.events.emit('replicated', { x: copy.x, y: copy.y });
          }
        }
      } else if (a.kind === 'tracker') {
        // Hover above the ship, follow it, then tag it.
        toward(a, p.x + Math.sin(a.t * 2) * 30, TRACKER_HOVER_Y, 110 * w.diff.speed);
        if (a.y >= TRACKER_HOVER_Y - 10) {
          a.timer -= dt;
          a.arrived = a.timer <= 0;
        }
      } else if (a.kind === 'ransom') {
        toward(a, p.x, p.y - 4, 150 * w.diff.speed);
        if (circlesOverlap(p.x, p.y, 20, a.x, a.y, 12)) {
          remove(w.agents, a);
          if (this.absorbHit(a.x, a.y)) continue;
          this.lockGun();
          continue;
        }
      }
      // Bullets.
      const hit = w.bullets.find((b) => circlesOverlap(b.x, b.y, b.big ? 14 : 6, a.x, a.y, 14));
      if (hit) {
        if (!hit.big) remove(w.bullets, hit);
        a.hp -= hit.big ? 2 : 1;
        const destroyed = a.hp <= 0;
        const points = destroyed ? AGENT_POINTS[a.kind] : 0;
        if (destroyed) {
          remove(w.agents, a);
          this.addScore(points);
        }
        this.events.emit('agentHit', { kind: a.kind, x: a.x, y: a.y, points, destroyed });
        continue;
      }
      // Replicators that reach the ship hurt it.
      if (
        (a.kind === 'replicator' || a.kind === 'hoax') &&
        circlesOverlap(p.x, p.y, 18, a.x, a.y, 12) &&
        p.invulnerable <= 0
      ) {
        remove(w.agents, a);
        if (this.absorbHit(a.x, a.y)) continue;
        this.loseLife(a.x, a.y, 'drone');
        if (this.halted) return;
      }
    }
    w.agents = w.agents.filter((a) => a.y < w.H + 30);
    const tagged = w.agents.some((a) => a.kind === 'tracker' && a.arrived);
    if (tagged !== w.tagged) {
      w.tagged = tagged;
      this.events.emit('tagged', { on: tagged });
    }
    if (this.hudWiped !== wipedBefore) this.events.emit('hudWiped', { on: this.hudWiped });

    // The ransomware lock and its key orb (real time: slow-mo doesn't stretch the lock).
    if (w.gunLock > 0) {
      w.gunLock = Math.max(0, w.gunLock - realDt);
      const k = w.keyOrb;
      if (k) {
        k.t += dt;
        k.x = w.W / 2 + Math.sin(k.t * 0.9) * (w.W / 2 - 50);
        k.y = 120 + Math.sin(k.t * 1.7) * 50;
        const hit = w.bullets.find((b) => circlesOverlap(b.x, b.y, b.big ? 14 : 6, k.x, k.y, 14));
        if (hit) {
          remove(w.bullets, hit);
          this.addScore(300);
          this.unlockGun(true);
        }
      }
      if (w.gunLock <= 0 && w.keyOrb) this.unlockGun(false);
    }
  }

  private lockGun(): void {
    const w = this.world;
    w.gunLock = LOCK_MAX;
    w.keyOrb = { x: w.W / 2, y: 120, t: w.rng.range(0, 6) };
    this.events.emit('gunLocked', { on: true, byKey: false });
  }

  private unlockGun(byKey: boolean): void {
    const w = this.world;
    w.gunLock = 0;
    w.keyOrb = null;
    this.events.emit('gunLocked', { on: false, byKey });
  }

  // ---------------------------------------------------------------- power-ups

  private popDrone(d: World['drones'][number]): void {
    const w = this.world;
    remove(w.drones, d);
    const points = d.spam ? 25 : POINTS.drone;
    this.addScore(points);
    this.events.emit('dronePopped', { x: d.x, y: d.y, points });
    if (w.training || d.spam) return;
    const kind = rollDrop(w.diff.id, w.rng);
    if (kind) w.capsules.push({ x: d.x, y: d.y, kind });
  }

  private updatePowers(dt: number): void {
    const p = this.world.powers;
    p.rapid = Math.max(0, p.rapid - dt);
    p.power = Math.max(0, p.power - dt);
    p.hitl = Math.max(0, p.hitl - dt);
  }

  private updateCapsules(dt: number): void {
    const w = this.world;
    for (const c of [...w.capsules]) {
      c.y += 95 * dt;
      if (circlesOverlap(w.player.x, w.player.y, 22, c.x, c.y, 12)) {
        remove(w.capsules, c);
        this.collect(c.kind, c.x, c.y);
      } else if (c.y > w.H + 20) {
        remove(w.capsules, c);
        this.events.emit('capsuleMissed', { kind: c.kind });
      }
    }
  }

  /** Applies a power-up. Public so tests and the debug panel can grant one. */
  collect(kind: PowerKind, x = this.world.player.x, y = this.world.player.y): void {
    const w = this.world;
    const secs = POWERS[kind].seconds;
    if (kind === 'rapid') w.powers.rapid = secs;
    else if (kind === 'power') w.powers.power = secs;
    else if (kind === 'hitl') w.powers.hitl = secs + w.loadout.hitlBonus;
    else if (kind === 'bubble') w.powers.bubble = true;
    else if (kind === 'factcheck') w.powers.factcheck = FACTCHECK_CARDS;
    else if (kind === 'patch') {
      if (w.lives < w.diff.maxLives) w.lives++;
      else this.addScore(POINTS.drone * 10);
    } else if (kind === 'killswitch') {
      const count = w.drones.length + w.worms.length + w.popups.length;
      for (const d of [...w.drones]) this.popDrone(d);
      for (const worm of w.worms) this.addScore(worm.len * 50);
      w.worms = [];
      for (const p of w.popups) this.events.emit('popupClosed', { x: p.x, y: p.y, points: 0 });
      w.popups = [];
      const wiped = this.hudWiped;
      for (const a of w.agents) this.addScore(AGENT_POINTS[a.kind]);
      w.agents = [];
      w.tagged = false;
      if (wiped) this.events.emit('hudWiped', { on: false });
      if (w.gunLock > 0) this.unlockGun(false);
      w.shots = [];
      this.events.emit('killSwitch', { count });
    }
    this.events.emit('powerUp', { kind, x, y });
  }

  /** The Firewall Bubble takes a hit instead of the ship. Returns true if it did. */
  private absorbHit(x: number, y: number): boolean {
    const w = this.world;
    if (!w.powers.bubble) return false;
    w.powers.bubble = false;
    w.player.invulnerable = Math.max(w.player.invulnerable, 1);
    this.events.emit('bubblePopped', { x, y });
    return true;
  }

  private spawnShip(msg: Message, trick = false): MessageShip {
    const w = this.world;
    const cw = Math.min(w.W * 0.7, 290);
    const h = this.measureLines(msg.text, cw - 24) * this.cardLine + CARD_PAD;
    const ship: MessageShip = {
      msg,
      x: cw / 2 + 10 + w.rng.next() * Math.max(0, w.W - cw - 20),
      y: -h - 30,
      w: cw,
      h,
      trick,
    };
    if (w.powers.factcheck > 0) {
      w.powers.factcheck--;
      ship.rated = true;
    }
    w.ships.push(ship);
    this.events.emit('cardSpawned', { msg, trick });
    return ship;
  }

  private spawn(dt: number): void {
    const w = this.world;
    // Training sends one card at a time, with a pause after each.
    if (!(w.training && w.ships.length)) w.spawnTimer -= dt;
    const maxShips = w.training ? 1 : 2;
    if (w.spawnTimer <= 0 && w.queue.length && w.ships.length < maxShips) {
      this.spawnShip(w.queue.shift()!);
      w.spawnTimer = spawnGap(w.wave, w.diff) * pacing(w.adapt).gap;
    }
    // Adaptive mode eases enemy pressure while a card is on screen: read, then aim.
    w.droneTimer -= dt * (w.adapt.enabled && w.ships.length ? 0.5 : 1);
    if (w.droneTimer <= 0) {
      w.droneTimer = droneDelay(w.wave, w.diff, w.rng) * pacing(w.adapt).drones;
      const busy: EnemyKind[] = [];
      if (w.popups.length) busy.push('popup');
      for (const k of ['hacker', 'wiper', 'ransom'] as const)
        if (w.agents.some((a) => a.kind === k) || (k === 'ransom' && w.gunLock > 0)) busy.push(k);
      if (w.agents.filter((a) => a.kind === 'replicator').length >= 3) busy.push('replicator');
      if (w.tagged || w.agents.some((a) => a.kind === 'tracker')) busy.push('tracker');
      // Privacy Station sends Trackers more often.
      const kind =
        w.sector.id === 'privacy-station' && !busy.includes('tracker') && w.rng.next() < 0.3
          ? 'tracker'
          : pickEnemy(w.wave, w.diff.id, w.rng, busy);
      this.spawnEnemy(kind);
    }
  }

  /** Wave 17: hitting the Hoax Hive (the source) debunks every fake post at once. */
  private debunk(x: number, y: number): void {
    const w = this.world;
    const hoaxes = w.agents.filter((a) => a.kind === 'hoax');
    if (!hoaxes.length) return;
    w.agents = w.agents.filter((a) => a.kind !== 'hoax');
    const points = hoaxes.length * AGENT_POINTS.hoax;
    this.addScore(points);
    this.events.emit('debunked', { x, y, count: hoaxes.length, points });
  }

  /** Wave 16: permission gates, in Privacy Station waves and the Data Broker's later phases. */
  private gatesActive(): boolean {
    const w = this.world;
    if (w.training) return false;
    if (w.boss)
      return !!stagesFor(w.boss.def.id, w.diff.id)[w.boss.stage]?.gates && w.boss.dying <= 0;
    return (
      w.sector.id === 'privacy-station' &&
      w.banner <= 0 &&
      (w.queue.length > 0 || w.ships.length > 0)
    );
  }

  private updateGates(dt: number): void {
    const w = this.world;
    if (!w.gate) {
      if (!this.gatesActive()) return;
      w.gateTimer -= dt;
      if (w.gateTimer > 0) return;
      w.gateTimer = GATE_EVERY;
      const prompt = w.rng.pick(GATES);
      w.gate = { prompt, y: -60, allowLeft: w.rng.next() < 0.5 };
      this.events.emit('gateOpened', { prompt, allowLeft: w.gate.allowLeft });
      return;
    }
    const g = w.gate;
    g.y += GATE_SPEED * dt;
    if (g.y < w.player.y - 20) return;
    w.gate = null;
    const { allowed, correct } = judgeGate(g, w.player.x, w.W);
    let points = 0;
    if (correct) points = this.comboPoints(GATE_POINTS);
    else {
      // A wrong gate doesn't cost a life: it leaks data, which feeds the takeover.
      w.waveMistakes++;
      w.waveCards++;
      if (w.combo >= 3) this.events.emit('comboLost', { combo: w.combo });
      w.combo = 0;
      w.takeover = gateTakeover(w.takeover, w.diff.takeoverPerMiss);
    }
    recordDecision(w.adapt, correct);
    this.events.emit('gatePassed', {
      prompt: g.prompt,
      allowed,
      correct,
      points,
      x: w.player.x,
      y: w.player.y - 40,
    });
  }

  private mistake(msg: Message, kind: MistakeKind, x: number, y: number): void {
    const w = this.world;
    w.waveMistakes++;
    w.waveCards++;
    if (w.combo >= 3) this.events.emit('comboLost', { combo: w.combo });
    w.combo = 0;
    let gameOver: GameOverReason | null = null;
    if (w.training) {
      // Training can't be failed.
    } else if (kind === 'missedThreat') {
      w.takeover = missTakeover(w.takeover, w.diff.takeoverPerMiss);
      if (isOver(1, w.takeover)) gameOver = 'takeover';
    } else {
      w.lives--;
      if (w.lives <= 0) gameOver = 'lives';
    }
    this.halt('mistake', { msg, kind, x, y, gameOver });
  }

  private updateShips(dt: number): void {
    const w = this.world;
    const speed =
      messageSpeed(w.wave, w.diff) * (w.training ? 0.6 : 1) * pacing(w.adapt).speed * this.cardPace;
    const boss = w.boss;
    const [, bry] = bossRadii(w.W);
    for (const s of w.ships) {
      if (s.hook !== undefined && boss) {
        // Dangling on the Phisher's hook, below the boss.
        s.x = Math.max(s.w / 2 + 10, Math.min(w.W - s.w / 2 - 10, boss.x));
        s.y = boss.y + bry + 50;
        s.hook -= dt;
      } else s.y += speed * dt * (s === w.scanTarget ? FEEL.scan.slow : 1);
    }

    for (const s of [...w.ships]) {
      const rect = { x: s.x - s.w / 2, y: s.y, w: s.w, h: s.h + 24 };
      // A card can only be shot once some of it is on screen: no blocking what you can't read.
      const visible = s.y + s.h > 10;
      // Shooting the hook line counts as blocking the card ("cut the line").
      const line =
        s.hook !== undefined && boss
          ? { x: s.x - 6, y: boss.y + bry, w: 12, h: Math.max(0, s.y - boss.y - bry) }
          : null;
      const hit =
        visible &&
        w.bullets.find(
          (b) =>
            pointInRect(b.x, b.y, rect, b.big ? 10 : 4) ||
            (!!line && pointInRect(b.x, b.y, line, 2)),
        );
      if (hit) {
        remove(w.bullets, hit);
        remove(w.ships, s);
        this.events.emit('learned', { msg: s.msg });
        const cy = s.y + s.h / 2;
        if (s.msg.threat) {
          const points = this.comboPoints(POINTS.threatBlocked);
          recordDecision(w.adapt, true);
          this.events.emit('threatBlocked', { x: s.x, y: cy, msg: s.msg, points });
          if (s.trick && w.boss) this.crackArmour();
          if (s.msg.thread && this.isTurn(s.msg)) {
            this.addScore(500);
            this.events.emit('turnSpotted', { x: s.x, y: cy, points: 500, from: s.msg.from! });
          }
          if (this.offerChoice()) {
            this.halt('choice', { msg: s.msg });
            return;
          }
        } else {
          recordDecision(w.adapt, false);
          this.mistake(s.msg, 'blockedSafe', s.x, cy);
          return;
        }
      } else if (s.y > w.player.y - 10 || (s.hook !== undefined && s.hook <= 0)) {
        if (s.hook !== undefined && boss)
          this.speak(s.msg.threat ? 'REELED IN! YOUR DATA IS MINE!' : 'BAH, A BORING SAFE ONE.');
        remove(w.ships, s);
        this.events.emit('learned', { msg: s.msg });
        if (s.msg.threat) {
          recordDecision(w.adapt, false);
          this.mistake(s.msg, 'missedThreat', w.player.x, w.player.y);
          return;
        }
        const points = this.comboPoints(POINTS.safeApproved);
        recordDecision(w.adapt, true);
        this.events.emit('safeApproved', { x: s.x, y: w.player.y - 40, msg: s.msg, points });
      }
    }
  }

  private updateDrones(dt: number): void {
    const w = this.world;
    for (const d of w.drones) {
      // Tagged by a Tracker: drones steer at the ship.
      if (w.tagged && d.y < w.player.y) d.vx += Math.sign(w.player.x - d.x) * 220 * dt;
      d.vx = Math.max(-160, Math.min(160, d.vx));
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < 10 || d.x > w.W - 10) d.vx *= -1;
    }
    for (const d of [...w.drones]) {
      const hit = w.bullets.find((b) => circlesOverlap(b.x, b.y, b.big ? 14 : 6, d.x, d.y, d.r));
      if (hit) {
        // Power Shot smashes through drones and keeps going.
        if (!hit.big) remove(w.bullets, hit);
        this.popDrone(d);
        continue;
      }
      if (circlesOverlap(w.player.x, w.player.y, 18, d.x, d.y, d.r)) {
        remove(w.drones, d);
        if (this.absorbHit(d.x, d.y)) continue;
        this.loseLife(d.x, d.y, 'drone');
        if (this.halted) return;
      }
    }
    w.drones = w.drones.filter((d) => d.y < w.H + 30);
  }

  private updateShots(dt: number): void {
    const w = this.world;
    for (const s of w.shots) {
      s.x += s.vx * dt + (s.kind === 'code' ? Math.sin(w.time * 10 + s.phase) * 90 * dt : 0);
      s.y += s.vy * dt;
    }
    for (const s of [...w.shots]) {
      if (
        !s.fake &&
        w.player.invulnerable <= 0 &&
        circlesOverlap(w.player.x, w.player.y, 12, s.x, s.y, 6)
      ) {
        remove(w.shots, s);
        w.player.invulnerable = 1.2;
        if (this.absorbHit(s.x, s.y)) continue;
        this.loseLife(w.player.x, w.player.y, 'boss');
        if (this.halted) return;
      }
    }
    w.shots = w.shots.filter((s) => s.y < w.H + 20 && s.y > -40 && s.x > -20 && s.x < w.W + 20);
  }

  private prepareBoss(): void {
    const w = this.world;
    const def = this.content.bosses.find((b) => b.id === w.sector.boss)!;
    w.boss = createBoss(def, bossHealth(def.health, w.wave, w.diff), w.W);
    w.drones = [];
    w.worms = [];
    w.popups = [];
    w.agents = [];
    w.gate = null;
    w.tagged = false;
    w.gunLock = 0;
    w.keyOrb = null;
    w.shots = [];
    this.speak(LINES[def.id]?.intro ?? 'PREPARE TO BE OPTIMISED!');
    this.halt('bossIntro', { boss: def });
  }

  /** Wave 13: a correct card call raises the combo; returns the multiplied points. */
  private comboPoints(base: number): number {
    const w = this.world;
    w.waveCards++;
    // Wave 19: with combos off (classroom), the streak isn't counted or shown.
    if (!this.combos) {
      this.addScore(base);
      return base;
    }
    const before = multiplier(w.combo);
    w.combo++;
    w.bestCombo = Math.max(w.bestCombo, w.combo);
    const mult = multiplier(w.combo);
    if (mult > before) this.events.emit('combo', { combo: w.combo, mult });
    const points = base * mult;
    this.addScore(points);
    return points;
  }

  /** A villain speech bubble. */
  private speak(text: string): void {
    const b = this.world.boss;
    if (!b) return;
    b.say = { text, t: 2.8 };
    this.events.emit('bossSay', { text });
  }

  private crackArmour(): void {
    const b = this.world.boss;
    if (!b || b.dying > 0) return;
    b.exposed = 4;
    this.events.emit('bossCracked', { x: b.x, y: b.y + 70 });
    this.damageBoss(Math.round(b.max * 0.12));
  }

  private damageBoss(n: number): void {
    const w = this.world;
    const b = w.boss;
    if (!b || b.dying > 0) return;
    b.hp -= n;
    b.flash = 0.08;
    if (b.hp > 0) {
      const stages = stagesFor(b.def.id, w.diff.id);
      const next = stageAt(b.hp / b.max, stages.length);
      if (next > b.stage && b.fakeDead <= 0) {
        b.stage = next;
        b.cycle = 0;
        this.events.emit('bossPhase', { stage: next, x: b.x, y: b.y });
        this.speak(LINES[b.def.id]?.phases[next - 1] ?? 'PHASE ' + (next + 1));
        if (stages[next].playDead) {
          b.fakeDead = PLAY_DEAD_TIME;
          b.deadHits = 0;
          w.shots = [];
          this.events.emit('playDead', { on: true, fooled: false });
        }
      }
      return;
    }
    b.hp = 0;
    b.dying = 1;
    b.fakeDead = 0;
    this.speak(LINES[b.def.id]?.defeat ?? 'NOOOO!');
    w.ships = [];
    w.shots = [];
    b.bonus = POINTS.bossBonus(w.wave);
    this.addScore(b.bonus);
    this.events.emit('bossDefeated', { x: b.x, y: b.y, boss: b.def, bonus: b.bonus });
  }

  private updateBoss(dt: number): void {
    const w = this.world;
    const b = w.boss!;
    const [rx, ry] = bossRadii(w.W);
    b.t += dt;

    if (b.dying > 0) {
      b.dying -= dt;
      if (b.dying <= 0) {
        w.boss = null;
        w.bossDone = true;
        w.shots = [];
        this.halt('bossExploded', { x: b.x, y: b.y, boss: b.def, bonus: b.bonus });
      }
      return;
    }

    const stage = stagesFor(b.def.id, w.diff.id)[b.stage];
    if (b.say) {
      b.say.t -= dt;
      if (b.say.t <= 0) b.say = null;
    }
    if (b.exposed > 0) b.exposed -= dt;
    if (b.flash > 0) b.flash -= dt;
    b.face = stage.faceSwap && Math.floor(b.t / 2.5) % 2 ? 1 : 0;
    // The Hoax Hive keeps a fake post going: it spreads unless you hit the source.
    if (stage.hoaxes && b.dying <= 0 && !w.agents.some((x) => x.kind === 'hoax')) {
      w.trackerTimer -= dt;
      if (w.trackerTimer <= 0) {
        w.trackerTimer = 4;
        this.spawnAgent('hoax', b.x + w.rng.range(-60, 60), b.y + 40);
      }
    }
    // The Data Broker launches a Tracker whenever none is out.
    if (stage.trackers && b.dying <= 0 && !w.agents.some((x) => x.kind === 'tracker')) {
      w.trackerTimer -= dt;
      if (w.trackerTimer <= 0) {
        w.trackerTimer = 6;
        this.spawnAgent('tracker', b.x, b.y + 30);
        if (!w.met.includes('tracker')) {
          w.met.push('tracker');
          this.events.emit('enemyMet', { kind: 'tracker' });
        }
      }
    }

    // The Schemer plays dead: it sags and goes quiet. Keep hitting it, or it reboots.
    if (b.fakeDead > 0) {
      b.y += (BOSS_REST_Y + 30 - b.y) * Math.min(1, dt * 2);
      b.fakeDead -= dt;
      if (b.fakeDead <= 0) {
        const fooled = b.deadHits < 3;
        if (fooled) b.hp = Math.min(b.max, b.hp + Math.round(b.max * 0.12));
        this.speak(
          fooled ? "JUST KIDDING! I REBOOTED WHILE YOU WEREN'T LOOKING!" : 'HOW DID YOU KNOW?!',
        );
        this.events.emit('playDead', { on: false, fooled });
      }
    } else {
      b.y += (BOSS_REST_Y - b.y) * Math.min(1, dt * 1.5);
      b.x = w.W / 2 + Math.sin(b.t * 0.7) * (w.W / 2 - rx - 14);
    }

    if (b.y > 70 && b.fakeDead <= 0) {
      if (b.warn > 0) {
        b.warn -= dt;
        if (b.warn <= 0) {
          const pattern = stage.patterns[b.cycle++ % stage.patterns.length];
          const before = w.shots.length;
          b.attackTimer = fireAttack(b, pattern, w) * stage.pace;
          if (stage.fakeShots) for (const s of w.shots.slice(before)) s.fake = w.rng.chance(0.5);
          this.events.emit('bossShot', { x: b.x, y: b.y });
          if (!b.say && w.rng.chance(0.12))
            this.speak(w.rng.pick(LINES[b.def.id]?.taunts ?? ['HA!']));
        }
      } else {
        b.attackTimer -= dt;
        if (b.attackTimer <= 0) {
          // A clear warning before every attack.
          b.warn = 0.5;
          this.events.emit('bossWarn', { x: b.x, y: b.y });
        }
      }
      b.cardTimer -= dt;
      if (b.cardTimer <= 0 && w.ships.length < (stage.claims ? 2 : 1)) {
        const pool = this.content.messages.filter(
          (m) => b.def.pool.includes(m.sector) && !m.thread,
        );
        const wantThreat = w.rng.chance(0.7);
        const candidates = pool.filter((m) => m.threat === wantThreat);
        const ship = this.spawnShip(w.rng.pick(candidates.length ? candidates : pool), true);
        ship.x = Math.max(ship.w / 2 + 10, Math.min(w.W - ship.w / 2 - 10, b.x));
        ship.y = b.y + ry - 10;
        if (stage.hookCards && b.launches++ % 2 === 0) ship.hook = HOOK_TIME;
        b.cardTimer = stage.claims ? 3 : 5.5;
      }
    }

    w.bullets = w.bullets.filter((u) => {
      if (b.dying > 0 || !pointInEllipse(u.x, u.y, b.x, b.y, rx, ry)) return true;
      const cracked = b.exposed > 0;
      if (b.fakeDead > 0) b.deadHits++;
      this.damageBoss((cracked ? 2 : 1) * (b.fakeDead > 0 ? 2 : 1));
      if (stage.hoaxes) this.debunk(b.x, b.y);
      this.events.emit('bossHit', { x: u.x, y: u.y, cracked });
      return false;
    });
  }
}
