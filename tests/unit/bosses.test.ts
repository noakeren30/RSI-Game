import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { stageAt, stagesFor, LINES, HOOK_TIME, PLAY_DEAD_TIME } from '../../src/game/boss/script';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game, type Input } from '../../src/game/game';

const STEP = 1 / 120;
const idle: Input = { left: false, right: false, fire: false, pointerX: null };
const run = (g: Game, secs: number) => {
  for (let t = 0; t < secs; t += STEP) g.update(STEP, idle);
};

function bossFight(id: string, diff: keyof typeof DIFFICULTIES = 'pilot') {
  const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
  game.newRun(DIFFICULTIES[diff], 3);
  const w = game.world;
  const sector = content.sectors.find((s) => s.boss === id)!;
  w.wave = content.sectors.indexOf(sector) + 1;
  w.sector = sector;
  w.queue = [];
  w.ships = [];
  w.banner = 0;
  game.debugBossNow();
  game.update(STEP, idle);
  const b = w.boss!;
  b.y = 150;
  return { game, w, b };
}

describe('Boss rework (Wave 12)', () => {
  it('every boss has 3 phases and villain lines; Cadet skips phase 3', () => {
    for (const b of content.bosses) {
      expect(stagesFor(b.id, 'pilot')).toHaveLength(3);
      expect(stagesFor(b.id, 'cadet')).toHaveLength(2);
      expect(LINES[b.id].phases.length).toBeGreaterThanOrEqual(2);
    }
    expect(stageAt(1, 3)).toBe(0);
    expect(stageAt(0.5, 3)).toBe(1);
    expect(stageAt(0.1, 3)).toBe(2);
    expect(stageAt(0.1, 2)).toBe(1);
  });

  it('changes phase as health drops, speaks, and warns before attacks', () => {
    const { game, w, b } = bossFight('neurotron-1');
    const log: string[] = [];
    for (const t of ['bossPhase', 'bossSay', 'bossWarn', 'bossShot'] as const)
      game.events.on(t, () => log.push(t));
    run(game, 4);
    expect(log.indexOf('bossWarn')).toBeLessThan(log.indexOf('bossShot'));
    w.bullets.push({ x: b.x, y: b.y });
    b.hp = Math.round(b.max * 0.6);
    game.update(STEP, idle);
    expect(b.stage).toBe(1);
    expect(log).toContain('bossPhase');
  });

  it('Phisher: a hooked card is reeled in unless you cut the line', () => {
    const { game, w, b } = bossFight('neurotron-1');
    b.stage = 1;
    const phish = content.messages.find((m) => m.threat && m.sector === 'boot-sequence')!;
    w.ships = [{ msg: phish, x: b.x, y: 260, w: 200, h: 50, trick: true, hook: HOOK_TIME }];
    let missed = 0;
    game.events.on('mistake', (e) => e.kind === 'missedThreat' && missed++);
    run(game, 1);
    expect(w.ships[0].hook).toBeLessThan(HOOK_TIME);
    // Cut the line, between the boss and the card.
    const s = w.ships[0];
    w.bullets.push({ x: s.x, y: s.y - 10 });
    let blocked = 0;
    game.events.on('threatBlocked', () => blocked++);
    game.update(STEP, idle);
    expect(blocked).toBe(1);
    // Left alone, a phish gets reeled in: a miss.
    w.ships = [{ msg: phish, x: b.x, y: 260, w: 200, h: 50, trick: true, hook: 0.2 }];
    run(game, 0.5);
    expect(missed).toBe(1);
  });

  it('Injector: fake shots are harmless', () => {
    const { game, w } = bossFight('neurotron-3');
    const lives = w.lives;
    w.shots = [{ x: w.player.x, y: w.player.y, vx: 0, vy: 0, kind: 'code', phase: 0, fake: true }];
    game.update(STEP, idle);
    expect(w.lives).toBe(lives);
  });

  it('Schemer: plays dead; keep hitting it or it reboots and heals', () => {
    const { game, w, b } = bossFight('neurotron-4');
    let fooled: boolean | null = null;
    game.events.on('playDead', (e) => !e.on && (fooled = e.fooled));
    b.hp = Math.round(b.max * 0.6) + 1;
    w.bullets.push({ x: b.x, y: b.y });
    game.update(STEP, idle);
    expect(b.fakeDead).toBeGreaterThan(0);
    const hp = b.hp;
    run(game, PLAY_DEAD_TIME + 0.2);
    expect(fooled).toBe(true);
    expect(b.hp).toBeGreaterThan(hp);
  });

  it('defeat plays in slow motion', () => {
    const { game, w, b } = bossFight('neurotron-2');
    b.hp = 1;
    w.bullets.push({ x: b.x, y: b.y });
    game.update(STEP, idle);
    expect(b.dying).toBeGreaterThan(0);
    const before = b.dying;
    game.update(STEP, idle);
    expect(before - b.dying).toBeCloseTo(STEP * 0.35, 5);
  });
});
