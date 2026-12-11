import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { Rng } from '../../src/core/rng';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { FEEL } from '../../src/game/feel';
import { Game, type Input } from '../../src/game/game';
import { DROP_CHANCE, POWER_ORDER, rollDrop } from '../../src/game/powerups';

const STEP = 1 / 120;
const idle: Input = { left: false, right: false, fire: false, pointerX: null };

function setup(diff = DIFFICULTIES.pilot) {
  const game = new Game(content, (text, w) => Math.ceil((text.length * 9) / w), 600, 700);
  game.newRun(diff, 1);
  const w = game.world;
  w.banner = 0;
  w.queue = [];
  w.spawnTimer = 99;
  w.droneTimer = 99;
  return { game, w };
}

describe('Power-up drops', () => {
  it('drop at the difficulty rate, every kind can drop, Cadet gets more Human-in-the-Loop', () => {
    const count = (d: 'cadet' | 'pilot' | 'ace') => {
      const rng = new Rng(42);
      const n: Record<string, number> = {};
      let drops = 0;
      for (let i = 0; i < 20000; i++) {
        const k = rollDrop(d, rng);
        if (k) {
          drops++;
          n[k] = (n[k] ?? 0) + 1;
        }
      }
      return { rate: drops / 20000, n, drops };
    };
    const cadet = count('cadet');
    const ace = count('ace');
    expect(Math.abs(cadet.rate - DROP_CHANCE.cadet)).toBeLessThan(0.01);
    expect(Math.abs(ace.rate - DROP_CHANCE.ace)).toBeLessThan(0.01);
    for (const k of POWER_ORDER) expect(cadet.n[k]).toBeGreaterThan(0);
    expect(cadet.n.hitl / cadet.drops).toBeGreaterThan(ace.n.hitl / ace.drops);
    expect(cadet.n.patch).toBeLessThan(cadet.n.rapid / 3);
  });

  it('capsules fall and are caught by the ship', () => {
    const { game, w } = setup();
    const got: string[] = [];
    game.events.on('powerUp', (e) => got.push(e.kind));
    w.capsules.push({ x: w.player.x, y: w.player.y - 100, kind: 'rapid' });
    for (let i = 0; i < 240; i++) game.update(STEP, idle);
    expect(got).toEqual(['rapid']);
    expect(w.powers.rapid).toBeGreaterThan(0);
  });
});

describe('Power-up effects', () => {
  it('Rapid Fire halves the cooldown and runs out', () => {
    const { game, w } = setup();
    game.collect('rapid');
    w.player.cooldown = 0;
    game.update(STEP, { ...idle, fire: true });
    expect(w.player.cooldown).toBeCloseTo(FEEL.fireCooldown * 0.5 - 0, 1);
    for (let i = 0; i < 120 * 9; i++) game.update(STEP, idle);
    expect(w.powers.rapid).toBe(0);
  });

  it('Power Shot is still one bullet, and smashes through drones', () => {
    const { game, w } = setup();
    game.collect('power');
    w.player.cooldown = 0;
    game.update(STEP, { ...idle, fire: true });
    expect(w.bullets).toHaveLength(1);
    expect(w.bullets[0].big).toBe(true);
    w.bullets = [{ x: 300, y: 300, big: true }];
    w.drones.push(
      { x: 300, y: 296, r: 10, vx: 0, vy: 0, spin: 0 },
      { x: 300, y: 240, r: 10, vx: 0, vy: 0, spin: 0 },
    );
    for (let i = 0; i < 20; i++) game.update(STEP, idle);
    expect(w.drones).toHaveLength(0);
  });

  it('Firewall Bubble blocks exactly one hit', () => {
    const { game, w } = setup();
    game.collect('bubble');
    const lives = w.lives;
    w.drones.push({ x: w.player.x, y: w.player.y, r: 10, vx: 0, vy: 0, spin: 0 });
    game.update(STEP, idle);
    expect(w.lives).toBe(lives);
    expect(w.powers.bubble).toBe(false);
    w.player.invulnerable = 0;
    w.drones.push({ x: w.player.x, y: w.player.y, r: 10, vx: 0, vy: 0, spin: 0 });
    game.update(STEP, idle);
    expect(w.lives).toBe(lives - 1);
  });

  it('Human-in-the-Loop slows cards, but not the ship', () => {
    const a = setup();
    const b = setup();
    const msg = content.messages[0];
    for (const s of [a, b]) s.w.ships.push({ msg, x: 300, y: 100, w: 200, h: 50, trick: false });
    b.game.collect('hitl');
    for (let i = 0; i < 120; i++) {
      a.game.update(STEP, { ...idle, right: true });
      b.game.update(STEP, { ...idle, right: true });
    }
    expect(b.w.ships[0].y - 100).toBeLessThan((a.w.ships[0].y - 100) * 0.5);
    expect(b.w.player.x).toBeCloseTo(a.w.player.x, 5);
  });

  it('Patch Kit adds a life up to the cap; Kill Switch clears drones and shots', () => {
    const { game, w } = setup();
    w.lives = 1;
    game.collect('patch');
    expect(w.lives).toBe(2);
    w.lives = w.diff.maxLives;
    game.collect('patch');
    expect(w.lives).toBe(w.diff.maxLives);
    w.drones.push(
      { x: 100, y: 100, r: 10, vx: 0, vy: 0, spin: 0 },
      { x: 200, y: 100, r: 10, vx: 0, vy: 0, spin: 0 },
    );
    w.shots.push({ x: 1, y: 1, vx: 0, vy: 0, kind: 'hook', phase: 0 });
    let count = -1;
    game.events.on('killSwitch', (e) => (count = e.count));
    game.collect('killswitch');
    expect(count).toBe(2);
    expect(w.drones.filter((d) => d.y === 100)).toHaveLength(0);
    expect(w.shots).toHaveLength(0);
  });
});
