import type { Emitter } from '../core/events';
import type { GameEvents } from '../game/game';
import type { AudioEngine } from './engine';

/** Synthesized arcade sound effects, triggered by game events. */
export class Sfx {
  /** Off during the silent attract-mode demo. */
  enabled = true;

  constructor(private readonly a: AudioEngine) {}

  private now(): number {
    return this.a.ctx?.currentTime ?? 0;
  }

  private notes(freqs: number[], step: number, type: OscillatorType, vol: number): void {
    const t = this.now();
    freqs.forEach((f, i) => this.a.tone(this.a.sfx, f, step * 1.6, type, vol, t + i * step));
  }

  shoot = () => this.a.tone(this.a.sfx, 1100, 0.07, 'square', 0.025, this.now(), -600);
  pop = () => {
    this.a.hiss(this.a.sfx, 0.15, 0.15, 3000, this.now());
    this.a.tone(this.a.sfx, 300, 0.1, 'square', 0.04, this.now(), -200);
  };
  block = () => {
    this.a.hiss(this.a.sfx, 0.35, 0.25, 1800, this.now());
    this.a.tone(this.a.sfx, 150, 0.3, 'sawtooth', 0.07, this.now(), -90);
    this.notes([660, 880, 1320], 0.06, 'triangle', 0.07);
  };
  approve = () => this.notes([784, 1175], 0.09, 'sine', 0.1);
  mistake = () => {
    this.a.hiss(this.a.sfx, 0.4, 0.2, 900, this.now());
    this.a.tone(this.a.sfx, 260, 0.45, 'sawtooth', 0.09, this.now(), -160);
    this.a.tone(this.a.sfx, 180, 0.5, 'square', 0.05, this.now() + 0.12, -90);
  };
  hit = () => {
    this.a.hiss(this.a.sfx, 0.3, 0.3, 1200, this.now());
    this.a.tone(this.a.sfx, 110, 0.3, 'square', 0.08, this.now(), -60);
  };
  extraLife = () => this.notes([523, 659, 784, 1047, 784, 1047, 1319], 0.07, 'square', 0.06);
  right = () => this.notes([523, 659, 784, 1047], 0.08, 'triangle', 0.09);
  wrong = () => this.notes([330, 247], 0.14, 'square', 0.06);
  wave = () => {
    this.a.tone(this.a.sfx, 220, 0.6, 'sawtooth', 0.05, this.now(), 440);
    this.notes([392, 523, 784], 0.12, 'triangle', 0.06);
  };
  over = () => this.notes([523, 415, 349, 262, 196], 0.2, 'triangle', 0.1);
  bossIntro = () => {
    this.a.tone(this.a.sfx, 110, 1.3, 'sawtooth', 0.08, this.now(), -40);
    this.a.tone(this.a.sfx, 165, 1.3, 'sawtooth', 0.05, this.now() + 0.12, -60);
    this.a.hiss(this.a.sfx, 1.1, 0.08, 500, this.now());
  };
  bossShot = () => this.a.tone(this.a.sfx, 420, 0.15, 'square', 0.03, this.now(), -260);
  tick = () => this.a.tone(this.a.sfx, 1500, 0.03, 'square', 0.02, this.now());
  expose = () => {
    this.a.hiss(this.a.sfx, 0.3, 0.15, 4000, this.now());
    this.notes([880, 660, 990, 1320], 0.05, 'square', 0.06);
  };
  bossDie = () => {
    this.a.hiss(this.a.sfx, 1.6, 0.35, 2500, this.now());
    this.a.tone(this.a.sfx, 200, 1.4, 'sawtooth', 0.1, this.now(), -170);
    this.notes([523, 659, 784, 1047, 1319], 0.11, 'triangle', 0.08);
  };
  /** A different chiptune jingle for each power-up. */
  powerUp = (kind: string) => {
    const tunes: Record<string, [number[], OscillatorType]> = {
      rapid: [[784, 988, 1175, 1568], 'square'],
      power: [[262, 392, 523, 784], 'sawtooth'],
      bubble: [[1047, 1319, 1047, 1568], 'triangle'],
      hitl: [[1568, 1175, 988, 784], 'sine'],
      patch: [[523, 659, 784, 1047, 1319], 'square'],
      killswitch: [[1568, 1047, 784, 523, 262], 'square'],
      factcheck: [[659, 880, 1319, 1760], 'triangle'],
    };
    const [notes, wave] = tunes[kind] ?? tunes.rapid;
    this.notes(notes, 0.06, wave, 0.07);
  };
  bubblePop = () => {
    this.a.hiss(this.a.sfx, 0.3, 0.2, 5000, this.now());
    this.notes([1319, 880], 0.07, 'triangle', 0.08);
  };
  /** Campy B-movie laser: a big descending "PEW-wooo" when the beam fires up. */
  scanStart = () => {
    const t = this.now();
    this.a.tone(this.a.sfx, 1800, 0.35, 'sawtooth', 0.05, t, -1500);
    this.a.tone(this.a.sfx, 2400, 0.25, 'square', 0.025, t + 0.02, -2000);
    this.a.tone(this.a.sfx, 300, 0.4, 'sine', 0.06, t + 0.05, 500);
  };
  private warbleT = 0;
  private warbleUp = false;
  /** While the beam is held: a wobbly sci-fi "wee-ooo" warble, higher when locked on a card. */
  scanHum = (dt: number, locked: boolean) => {
    this.warbleT -= dt;
    if (this.warbleT > 0) return;
    this.warbleT = 0.14;
    this.warbleUp = !this.warbleUp;
    const base = locked ? 880 : 620;
    const f = this.warbleUp ? base : base * 1.5;
    this.a.tone(
      this.a.sfx,
      f,
      0.16,
      'triangle',
      0.035,
      this.now(),
      this.warbleUp ? base * 0.5 : -base * 0.5,
    );
  };
  /** Thought bubble revealed: sparkly "ding-ding-DING!". */
  reveal = () => this.notes([1319, 1760, 2637], 0.05, 'square', 0.05);
  wormHit = (split: boolean) =>
    split
      ? this.notes([220, 330, 220, 440], 0.04, 'square', 0.07)
      : this.notes([440, 330], 0.03, 'square', 0.05);
  /** A cheesy desktop "ding!" when an ad pops up. */
  popupOpen = () => this.notes([1568, 1175], 0.12, 'sine', 0.07);
  popupClose = (points: number) => {
    if (points) this.notes([880, 1319, 1760], 0.04, 'square', 0.06);
  };
  popupThud = () => this.notes([110], 0.03, 'square', 0.03);
  agentHit = (destroyed: boolean) =>
    destroyed
      ? this.notes([660, 440, 220], 0.05, 'square', 0.07)
      : this.notes([300], 0.03, 'square', 0.05);
  /** Bloop-bloop: a cell dividing. */
  replicate = () => this.notes([392, 784], 0.06, 'sine', 0.06);
  chomp = () => this.notes([180, 120], 0.03, 'square', 0.04);
  /** A powering-down whine, or a boot-up chirp. */
  wipe = (on: boolean) =>
    on
      ? this.notes([880, 660, 440, 220, 110], 0.06, 'sawtooth', 0.05)
      : this.notes([440, 880, 1320], 0.05, 'square', 0.05);
  lock = (on: boolean) =>
    on
      ? this.notes([196, 147, 98], 0.09, 'square', 0.08)
      : this.notes([523, 784, 1047, 1568], 0.05, 'triangle', 0.07);
  coin = () => this.notes([988, 1319], 0.06, 'square', 0.07);

  bind(events: Emitter<GameEvents>): void {
    const on = <K extends keyof GameEvents>(type: K, fn: (e: GameEvents[K]) => void) =>
      events.on(type, (e) => {
        if (this.enabled) fn(e);
      });
    on('shoot', this.shoot);
    on('threatBlocked', this.block);
    on('safeApproved', this.approve);
    on('mistake', this.mistake);
    on('dronePopped', this.pop);
    on('playerHit', this.hit);
    on('extraLife', this.extraLife);
    on('waveStart', this.wave);
    on('bossIntro', this.bossIntro);
    on('bossShot', this.bossShot);
    on('bossHit', () => {
      if (Math.random() < 0.3) this.tick();
    });
    on('bossCracked', this.expose);
    on('bossDefeated', this.bossDie);
    on('powerUp', (e) => this.powerUp(e.kind));
    on('scanStart', this.scanStart);
    on('wormHit', (e) => this.wormHit(e.split));
    on('agentHit', (e) => this.agentHit(e.destroyed));
    on('combo', (e) =>
      this.notes(
        e.mult === 8
          ? [523, 659, 784, 1047, 1319, 1568]
          : e.mult === 4
            ? [523, 784, 1047]
            : [523, 784],
        0.05,
        'square',
        0.07,
      ),
    );
    on('comboLost', () => this.notes([392, 330, 262], 0.06, 'triangle', 0.05));
    on('perfectWave', () =>
      this.notes([523, 659, 784, 1047, 784, 1047, 1319], 0.08, 'square', 0.07),
    );
    on('turnSpotted', () => this.notes([784, 988, 1175, 1568, 1976], 0.05, 'square', 0.07));
    on('replicated', this.replicate);
    on('pointsEaten', this.chomp);
    on('hudWiped', (e) => this.wipe(e.on));
    on('gunLocked', (e) => this.lock(e.on));
    on('popupOpened', this.popupOpen);
    on('popupClosed', (e) => this.popupClose(e.points));
    on('gateOpened', () => this.notes([880, 660, 880, 660], 0.07, 'square', 0.05));
    on('gatePassed', (e) =>
      e.correct
        ? this.notes([523, 784, 1047, 1568], 0.05, 'square', 0.07)
        : this.notes([330, 247, 196, 147], 0.08, 'sawtooth', 0.06),
    );
    on('tagged', (e) => e.on && this.notes([1568, 1175, 1568, 1175, 1568], 0.04, 'square', 0.05));
    on('popupBlocked', this.popupThud);
    on('scanning', (e) => this.scanHum(e.dt, e.locked));
    on('scanned', this.reveal);
    on('bubblePopped', this.bubblePop);
    on('killSwitch', this.bossDie);
  }
}
