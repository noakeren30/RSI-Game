import type { Emitter } from '../core/events';
import type { GameEvents, GameOverReason } from '../game/game';

/**
 * Local playtest recorder. Keeps numbers for every run since the page loaded, in
 * memory only: nothing is saved or sent anywhere. A tester can copy it as JSON.
 */
export interface RunRecord {
  difficulty: string;
  startedAt: string;
  seconds: number;
  wave: number;
  score: number;
  shots: number;
  /** Bullets that hit something: cards (right or wrong), drones, bosses. */
  hits: number;
  threatsBlocked: number;
  threatsMissed: number;
  safeApproved: number;
  safeBlocked: number;
  /** Seconds from each threat card appearing to the player blocking it. */
  decisionTimes: number[];
  livesLost: { drone: number; boss: number; blockedSafe: number };
  bossesBeaten: number;
  /** Cards whose hidden reasoning the player revealed with the scanner. */
  scans: number;
  /** Scan-only cards: was each one scanned, and was the call right? */
  tricky: { id: string; scanned: boolean; correct: boolean }[];
  /** Power-ups caught, by kind, and capsules that fell uncaught. */
  powerUps: Record<string, number>;
  capsulesMissed: number;
  /** Arcade continues used (0 or 1). */
  continues: number;
  quizRight: number;
  quizWrong: number;
  /** Seconds spent reading each lesson card. */
  lessonSeconds: number[];
  /** Message ids of the mistakes, in order. */
  mistakes: { id: string; kind: 'blockedSafe' | 'missedThreat' }[];
  endedBy: GameOverReason | 'quit' | 'complete' | null;
}

export interface Session {
  version: 1;
  build: string;
  startedAt: string;
  runs: RunRecord[];
  fps: { min: number; avg: number } | null;
}

export class SessionRecorder {
  readonly session: Session = {
    version: 1,
    build: import.meta.env.MODE,
    startedAt: new Date().toISOString(),
    runs: [],
    fps: null,
  };
  private run: RunRecord | null = null;
  private time = () => 0;
  private spawnedAt = new Map<string, number>();
  private scannedIds = new Set<string>();
  private lessonStart = 0;
  private fpsSamples: number[] = [];
  /** Set false during the attract-mode demo, so the bot's play isn't recorded. */
  enabled = true;

  bind(events: Emitter<GameEvents>, time: () => number): void {
    this.time = time;
    const on = <K extends keyof GameEvents>(
      type: K,
      fn: (e: GameEvents[K], r: RunRecord) => void,
    ) =>
      events.on(type, (e) => {
        if (this.enabled && this.run) fn(e, this.run);
      });
    on('shoot', (_, r) => r.shots++);
    on('cardSpawned', (e) => this.spawnedAt.set(e.msg.id, this.time()));
    on('threatBlocked', (e, r) => {
      r.hits++;
      r.threatsBlocked++;
      const t0 = this.spawnedAt.get(e.msg.id);
      if (t0 !== undefined) r.decisionTimes.push(round(this.time() - t0));
    });
    on('safeApproved', (_, r) => r.safeApproved++);
    on('mistake', (e, r) => {
      r.mistakes.push({ id: e.msg.id, kind: e.kind });
      if (e.kind === 'blockedSafe') {
        r.hits++;
        r.safeBlocked++;
        r.livesLost.blockedSafe++;
      } else r.threatsMissed++;
    });
    on('dronePopped', (_, r) => r.hits++);
    on('bossHit', (_, r) => r.hits++);
    on('playerHit', (e, r) => r.livesLost[e.cause]++);
    on('bossExploded', (_, r) => r.bossesBeaten++);
    on('powerUp', (e, r) => (r.powerUps[e.kind] = (r.powerUps[e.kind] ?? 0) + 1));
    on('capsuleMissed', (_, r) => r.capsulesMissed++);
    on('scanned', (e, r) => {
      r.scans++;
      this.scannedIds.add(e.msg.id);
    });
    const tricky = (msg: { id: string; scanOnly?: boolean }, correct: boolean, r: RunRecord) => {
      if (msg.scanOnly)
        r.tricky.push({ id: msg.id, scanned: this.scannedIds.has(msg.id), correct });
      this.scannedIds.delete(msg.id);
    };
    on('threatBlocked', (e, r) => tricky(e.msg, true, r));
    on('safeApproved', (e, r) => tricky(e.msg, true, r));
    on('mistake', (e, r) => tricky(e.msg, false, r));
  }

  startRun(difficulty: string): void {
    if (!this.enabled) return;
    this.endRun('quit');
    this.spawnedAt.clear();
    this.run = {
      difficulty,
      startedAt: new Date().toISOString(),
      seconds: 0,
      wave: 1,
      score: 0,
      shots: 0,
      hits: 0,
      threatsBlocked: 0,
      threatsMissed: 0,
      safeApproved: 0,
      safeBlocked: 0,
      decisionTimes: [],
      livesLost: { drone: 0, boss: 0, blockedSafe: 0 },
      bossesBeaten: 0,
      continues: 0,
      powerUps: {},
      capsulesMissed: 0,
      scans: 0,
      tricky: [],
      quizRight: 0,
      quizWrong: 0,
      lessonSeconds: [],
      mistakes: [],
      endedBy: null,
    };
    this.session.runs.push(this.run);
  }

  /** Keeps the live numbers (time, wave, score) up to date. */
  progress(seconds: number, wave: number, score: number): void {
    if (!this.run) return;
    this.run.seconds = round(seconds);
    this.run.wave = wave;
    this.run.score = score;
  }

  continued(): void {
    if (this.run) this.run.continues++;
  }

  quiz(correct: boolean): void {
    if (!this.run) return;
    if (correct) this.run.quizRight++;
    else this.run.quizWrong++;
  }

  lessonShown(): void {
    this.lessonStart = performance.now();
  }

  lessonClosed(): void {
    if (this.run) this.run.lessonSeconds.push(round((performance.now() - this.lessonStart) / 1000));
  }

  endRun(reason: GameOverReason | 'quit' | 'complete'): void {
    if (this.run && !this.run.endedBy) this.run.endedBy = reason;
    this.run = null;
  }

  sampleFps(fps: number): void {
    if (!this.enabled || !this.run) return;
    this.fpsSamples.push(fps);
    if (this.fpsSamples.length > 600) this.fpsSamples.shift();
    const avg = this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length;
    this.session.fps = { min: Math.round(Math.min(...this.fpsSamples)), avg: Math.round(avg) };
  }

  get current(): RunRecord | null {
    return this.run;
  }

  toJSON(): string {
    return JSON.stringify(this.session, null, 2);
  }
}

const round = (n: number) => Math.round(n * 100) / 100;
