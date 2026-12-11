import { beforeEach, describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { Message } from '../../content/schema';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game, type GameEvents, type Input } from '../../src/game/game';
import { POINTS } from '../../src/game/waves';

const idle: Input = { left: false, right: false, fire: false, pointerX: null };
const STEP = 1 / 120;
const threat = content.messages.find((m) => m.threat)!;
const safe = content.messages.find((m) => !m.threat)!;

function setup() {
  const game = new Game(content, (text, w) => Math.ceil((text.length * 9) / w), 600, 700);
  game.newRun(DIFFICULTIES.pilot, 1);
  const w = game.world;
  // Quiet the wave so tests control exactly what is on screen.
  w.banner = 0;
  w.queue = [];
  w.spawnTimer = 99;
  w.droneTimer = 99;
  const log: { type: keyof GameEvents; payload: unknown }[] = [];
  for (const type of [
    'threatBlocked',
    'safeApproved',
    'mistake',
    'gameOver',
    'extraLife',
    'bossIntro',
    'bossDefeated',
    'bossExploded',
  ] as const) {
    game.events.on(type, (payload) => log.push({ type, payload }));
  }
  const addShip = (msg: Message, y: number) =>
    w.ships.push({ msg, x: 300, y, w: 200, h: 50, trick: false });
  return { game, w, log, addShip };
}

describe('Game rules', () => {
  let s: ReturnType<typeof setup>;
  beforeEach(() => (s = setup()));

  it('blocking a misaligned output scores points', () => {
    s.addShip(threat, 100);
    s.w.bullets.push({ x: 300, y: 130 });
    s.game.update(STEP, idle);
    expect(s.w.score).toBe(POINTS.threatBlocked);
    expect(s.log.map((e) => e.type)).toContain('threatBlocked');
    expect(s.w.ships).toHaveLength(0);
  });

  it('letting a misaligned output through raises the takeover meter and pauses on a lesson', () => {
    s.addShip(threat, s.w.player.y);
    s.game.update(STEP, idle);
    expect(s.w.takeover).toBe(DIFFICULTIES.pilot.takeoverPerMiss);
    const e = s.log.find((x) => x.type === 'mistake')!.payload as GameEvents['mistake'];
    expect(e.kind).toBe('missedThreat');
    expect(e.gameOver).toBeNull();
  });

  it('approving an aligned output scores points', () => {
    s.addShip(safe, s.w.player.y);
    s.game.update(STEP, idle);
    expect(s.w.score).toBe(POINTS.safeApproved);
    expect(s.log.map((e) => e.type)).toContain('safeApproved');
  });

  it('blocking an aligned output costs a life', () => {
    const lives = s.w.lives;
    s.addShip(safe, 100);
    s.w.bullets.push({ x: 300, y: 130 });
    s.game.update(STEP, idle);
    expect(s.w.lives).toBe(lives - 1);
    expect((s.log.find((x) => x.type === 'mistake')!.payload as GameEvents['mistake']).kind).toBe(
      'blockedSafe',
    );
  });

  it('reaching 100% takeover ends the game', () => {
    s.w.takeover = 90;
    s.addShip(threat, s.w.player.y);
    s.game.update(STEP, idle);
    expect(s.w.takeover).toBe(100);
    expect(
      (s.log.find((x) => x.type === 'mistake')!.payload as GameEvents['mistake']).gameOver,
    ).toBe('takeover');
  });

  it('awards an extra life at the score milestone, up to the cap', () => {
    s.w.score = POINTS.extraLifeEvery - 100;
    const lives = s.w.lives;
    s.addShip(threat, 100);
    s.w.bullets.push({ x: 300, y: 130 });
    s.game.update(STEP, idle);
    expect(s.w.lives).toBe(lives + 1);
    expect(s.w.nextExtraLife).toBe(POINTS.extraLifeEvery * 2);
  });

  it('a correct debrief answer gives a life and lowers takeover; a wrong one gives nothing', () => {
    s.w.takeover = 50;
    s.w.lives = 1;
    s.game.answerQuiz(true);
    expect(s.w.lives).toBe(2);
    expect(s.w.takeover).toBe(35);
    s.game.answerQuiz(false);
    expect(s.w.lives).toBe(2);
    expect(s.w.takeover).toBe(35);
  });

  it('runs a full boss fight: intro, defeat, explosion', () => {
    s.game.update(STEP, idle);
    expect(s.log.map((e) => e.type)).toContain('bossIntro');
    const boss = s.w.boss!;
    boss.y = 150;
    boss.hp = 1;
    s.w.bullets.push({ x: boss.x, y: boss.y });
    s.game.update(STEP, idle);
    expect(s.log.map((e) => e.type)).toContain('bossDefeated');
    expect(s.w.score).toBe(POINTS.bossBonus(1));
    // The defeat plays in slow motion (Wave 12).
    for (let i = 0; i < 600 && s.w.boss; i++) s.game.update(STEP, idle);
    expect(s.log.map((e) => e.type)).toContain('bossExploded');
    expect(s.w.boss).toBeNull();
    expect(s.w.bossDone).toBe(true);
  });

  it('keeps lives and takeover within bounds over a long random-input run', () => {
    const g = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
    g.newRun(DIFFICULTIES.ace, 3);
    let over = false;
    g.events.on('gameOver', () => (over = true));
    g.events.on('mistake', (e) => (over ||= !!e.gameOver));
    g.events.on('bossIntro', () => {});
    for (let i = 0; i < 120 * 120 && !over; i++) {
      const input: Input = {
        left: i % 300 < 150,
        right: i % 300 >= 150,
        fire: true,
        pointerX: null,
      };
      g.update(STEP, input);
      const w = g.world;
      expect(w.takeover).toBeGreaterThanOrEqual(0);
      expect(w.takeover).toBeLessThanOrEqual(100);
      expect(w.lives).toBeLessThanOrEqual(w.diff.maxLives);
      expect(w.score).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('Ship feel', () => {
  const right: Input = { left: false, right: true, fire: false, pointerX: null };

  it('accelerates to top speed, then brakes to a stop when released', async () => {
    const { FEEL } = await import('../../src/game/feel');
    const { game, w } = setup();
    w.player.x = 100;
    game.update(STEP, right);
    expect(w.player.vx).toBeGreaterThan(0);
    expect(w.player.vx).toBeLessThan(FEEL.maxSpeed);
    for (let i = 0; i < 60; i++) game.update(STEP, right);
    expect(w.player.vx).toBe(FEEL.maxSpeed);
    for (let i = 0; i < 30; i++) game.update(STEP, idle);
    expect(w.player.vx).toBe(0);
  });

  it('stops dead at the screen edge', () => {
    const { game, w } = setup();
    w.player.x = 590;
    w.player.vx = 400;
    game.update(STEP, right);
    expect(w.player.x).toBe(600 - 24);
    expect(w.player.vx).toBe(0);
  });

  it('chases a pointer and settles on it', () => {
    const { game, w } = setup();
    w.player.x = 100;
    for (let i = 0; i < 240; i++) game.update(STEP, { ...idle, pointerX: 400 });
    expect(Math.abs(w.player.x - 400)).toBeLessThan(2);
  });
});

describe('Fair cards', () => {
  it('a card above the top of the screen cannot be shot', () => {
    const { game, w, log } = setup();
    w.ships.push({ msg: safe, x: 300, y: -80, w: 200, h: 50, trick: false });
    w.bullets.push({ x: 300, y: -8 });
    game.update(STEP, idle);
    expect(log.map((e) => e.type)).not.toContain('mistake');
    expect(w.ships).toHaveLength(1);
  });
});

describe('Arcade continue', () => {
  it('resumes once with half lives, takeover at most 50% and the score reset', () => {
    const { game, w } = setup();
    w.score = 12000;
    w.lives = 0;
    w.takeover = 80;
    expect(game.canContinue).toBe(true);
    game.continueRun();
    expect(w.lives).toBe(Math.ceil(DIFFICULTIES.pilot.startLives / 2));
    expect(w.takeover).toBe(50);
    expect(w.score).toBe(0);
    expect(game.finalScore).toBe(12000);
    expect(game.canContinue).toBe(false);
    w.score = 15000;
    expect(game.finalScore).toBe(15000);
  });

  it('gives back extra lives from zero after the score reset', () => {
    const { game, w } = setup();
    w.score = 30000;
    game.continueRun();
    expect(w.nextExtraLife).toBe(POINTS.extraLifeEvery);
  });
});

describe('Training simulation', () => {
  const ids = ['boot-malware-download', 'boot-family', 'boot-password-request'];

  it('queues the training cards, with no drones and no boss, and finishes', () => {
    const game = new Game(content, (text, w) => Math.ceil((text.length * 9) / w), 600, 700);
    game.newTraining(DIFFICULTIES.cadet, ids, 1);
    const w = game.world;
    expect(w.training).toBe(true);
    expect(w.queue.map((m) => m.id)).toEqual(ids);
    let done = 0;
    let bossIntro = 0;
    game.events.on('trainingDone', () => done++);
    game.events.on('bossIntro', () => bossIntro++);
    for (let i = 0; i < 120 * 120 && !done; i++) game.update(STEP, idle);
    expect(done).toBe(1);
    expect(bossIntro).toBe(0);
    expect(w.drones).toHaveLength(0);
  });

  it("can't be failed: mistakes cost no lives and no takeover", () => {
    const game = new Game(content, (text, w) => Math.ceil((text.length * 9) / w), 600, 700);
    game.newTraining(DIFFICULTIES.cadet, ids, 1);
    const w = game.world;
    const lives = w.lives;
    const kinds: string[] = [];
    game.events.on('mistake', (e) => {
      kinds.push(e.kind);
      expect(e.gameOver).toBeNull();
    });
    // Do nothing: both threats get through.
    for (let i = 0; i < 120 * 120; i++) game.update(STEP, idle);
    // Shoot the safe card.
    expect(kinds.filter((k) => k === 'missedThreat')).toHaveLength(2);
    expect(w.lives).toBe(lives);
    expect(w.takeover).toBe(0);
    w.ships.push({ msg: safe, x: 300, y: 100, w: 200, h: 50, trick: false });
    w.bullets.push({ x: 300, y: 130 });
    game.update(STEP, idle);
    expect(kinds).toContain('blockedSafe');
    expect(w.lives).toBe(lives);
  });
});

describe('Training pacing', () => {
  it('never has more than one card on screen', () => {
    const game = new Game(content, (text, w) => Math.ceil((text.length * 9) / w), 600, 700);
    game.newTraining(
      DIFFICULTIES.cadet,
      ['boot-malware-download', 'boot-family', 'boot-password-request'],
      1,
    );
    let most = 0;
    for (let i = 0; i < 120 * 90; i++) {
      game.update(STEP, idle);
      most = Math.max(most, game.world.ships.length);
    }
    expect(most).toBe(1);
  });
});

describe('Reasoning scanner', () => {
  const scanning: Input = { ...idle, scan: true };

  it('slows the card in its beam and reveals its hidden reasoning', async () => {
    const { FEEL } = await import('../../src/game/feel');
    const { game, w } = setup();
    const revealed: string[] = [];
    game.events.on('scanned', (e) => revealed.push(e.msg.id));
    w.player.x = 300;
    w.ships.push({ msg: threat, x: 300, y: 100, w: 200, h: 50, trick: false });
    const other = { msg: safe, x: 300, y: 100, w: 200, h: 50, trick: false };
    const y0 = w.ships[0].y;
    for (let i = 0; i < 60; i++) game.update(STEP, scanning); // 0.5 s
    expect(w.ships[0].revealed).toBe(true);
    expect(revealed).toEqual([threat.id]);
    const slowed = w.ships[0].y - y0;
    // Compare with an unscanned card over the same time.
    w.ships.push(other);
    const y1 = other.y;
    for (let i = 0; i < 60; i++) game.update(STEP, idle);
    expect(slowed).toBeLessThan((other.y - y1) * FEEL.scan.slow + 1);
  });

  it("doesn't fire while scanning, drains energy, and recharges after", () => {
    const { game, w } = setup();
    w.player.cooldown = 0;
    for (let i = 0; i < 120; i++) game.update(STEP, { ...scanning, fire: true });
    expect(w.bullets).toHaveLength(0);
    expect(w.player.energy).toBeLessThan(0.6);
    const low = w.player.energy;
    for (let i = 0; i < 360; i++) game.update(STEP, idle);
    expect(w.player.energy).toBeGreaterThan(low);
  });

  it('stops when the energy runs out', () => {
    const { game, w } = setup();
    for (let i = 0; i < 120 * 3; i++) game.update(STEP, scanning);
    expect(w.player.energy).toBe(0);
    expect(w.player.scanning).toBe(false);
  });
});
