import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { FEEL } from '../../src/game/feel';
import { Game, type Input } from '../../src/game/game';
import { LOCK_MAX, LOCK_SLOWDOWN, MAX_REPLICATORS, REPLICATE_EVERY } from '../../src/game/malware';

const STEP = 1 / 120;
const idle: Input = { left: false, right: false, fire: false, pointerX: null };
const run = (game: Game, secs: number, input = idle) => {
  for (let t = 0; t < secs; t += STEP) game.update(STEP, input);
};

function setup() {
  const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
  game.newRun(DIFFICULTIES.pilot, 5);
  const w = game.world;
  w.banner = 0;
  w.queue = [content.messages[0]];
  w.spawnTimer = 999;
  w.droneTimer = 999;
  w.lives = 5;
  return { game, w };
}

describe('Misaligned agents (Wave 8)', () => {
  it('only appear from wave 3, never in training', () => {
    const { game, w } = setup();
    expect(w.wave).toBe(1);
    const t = new Game(content, (s, x) => Math.ceil((s.length * 9) / x), 600, 700);
    t.newTraining(DIFFICULTIES.cadet, ['boot-family']);
    expect(t.world.agents).toHaveLength(0);
    game.spawnEnemy('replicator');
    expect(w.agents[0].kind).toBe('replicator');
  });

  it('Self-Replicator copies itself every few seconds, up to a cap', () => {
    const { game, w } = setup();
    game.spawnEnemy('replicator');
    w.agents[0].y = 100;
    w.agents[0].vy = 0;
    let copies = 0;
    game.events.on('replicated', () => copies++);
    run(game, REPLICATE_EVERY + 0.1);
    expect(copies).toBe(1);
    for (const a of w.agents) a.vy = 0;
    run(game, REPLICATE_EVERY * 6);
    expect(w.agents.length).toBeLessThanOrEqual(MAX_REPLICATORS);
    expect(w.agents.length).toBeGreaterThan(2);
  });

  it('Reward Hacker flies to the score and eats points until shot', () => {
    const { game, w } = setup();
    w.score = 5000;
    game.spawnEnemy('hacker');
    run(game, 4);
    expect(w.agents[0].arrived).toBe(true);
    expect(w.score).toBeLessThan(5000);
    const a = w.agents[0];
    w.bullets.push({ x: a.x, y: a.y }, { x: a.x, y: a.y + 30 });
    run(game, 0.3);
    expect(w.agents).toHaveLength(0);
  });

  it('Log Wiper blacks out the HUD until it is shot', () => {
    const { game, w } = setup();
    const changes: boolean[] = [];
    game.events.on('hudWiped', (e) => changes.push(e.on));
    game.spawnEnemy('wiper');
    run(game, 8);
    expect(game.hudWiped).toBe(true);
    const a = w.agents[0];
    w.bullets.push({ x: a.x, y: a.y }, { x: a.x, y: a.y + 30 });
    run(game, 0.3);
    expect(game.hudWiped).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  it('Ransomware Lock jams the gun until you shoot the key orb (or the backup restores it)', () => {
    const { game, w } = setup();
    const lives = w.lives;
    game.spawnEnemy('ransom');
    run(game, 6);
    expect(w.gunLock).toBeGreaterThan(0);
    expect(w.lives).toBe(lives);
    w.player.cooldown = 0;
    game.update(STEP, { ...idle, fire: true });
    expect(w.player.cooldown).toBeCloseTo(FEEL.fireCooldown * LOCK_SLOWDOWN - STEP, 1);
    let freed = false;
    game.events.on('gunLocked', (e) => (freed = !e.on && e.byKey));
    const k = w.keyOrb!;
    game.update(STEP, idle);
    w.bullets.push({ x: k.x, y: k.y });
    game.update(STEP, idle);
    expect(freed).toBe(true);
    expect(w.gunLock).toBe(0);
    // Without the key, the lock gives up on its own.
    w.player.x = 300;
    game.spawnEnemy('ransom');
    run(game, 6);
    expect(w.gunLock).toBeGreaterThan(0);
    w.bullets = [];
    run(game, LOCK_MAX + 0.5);
    expect(w.gunLock).toBe(0);
  });

  it('Kill Switch clears agents and every status effect', () => {
    const { game, w } = setup();
    game.spawnEnemy('wiper');
    run(game, 8);
    game.spawnEnemy('ransom');
    run(game, 6);
    game.collect('killswitch');
    expect(w.agents).toHaveLength(0);
    expect(game.hudWiped).toBe(false);
    expect(w.gunLock).toBe(0);
  });
});
