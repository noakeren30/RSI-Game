import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { BADGES, COUNTER_BADGES, unlock } from '../../src/game/badges';
import { multiplier } from '../../src/game/combo';
import { dailySeed, dateKey } from '../../src/game/daily';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game, type Input } from '../../src/game/game';
import { POINTS } from '../../src/game/waves';

const STEP = 1 / 120;
const idle: Input = { left: false, right: false, fire: false, pointerX: null };

describe('Combos, perfect sectors, daily challenge and badges (Wave 13)', () => {
  it('multiplier steps x2, x4, x8', () => {
    expect([0, 2, 3, 6, 7, 11, 12, 40].map(multiplier)).toEqual([1, 1, 2, 2, 4, 4, 8, 8]);
  });

  it('correct calls build the combo; a mistake resets it', () => {
    const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
    game.newRun(DIFFICULTIES.pilot, 1);
    const w = game.world;
    w.banner = 0;
    w.spawnTimer = 99;
    const threat = content.messages.find((m) => m.threat && !m.thread)!;
    const safe = content.messages.find((m) => !m.threat && !m.thread)!;
    const pts: number[] = [];
    game.events.on('threatBlocked', (e) => pts.push(e.points));
    for (let i = 0; i < 4; i++) {
      w.queue = [safe];
      w.ships = [{ msg: threat, x: 300, y: 200, w: 200, h: 50, trick: false }];
      w.bullets = [{ x: 300, y: 230 }];
      game.update(STEP, idle);
    }
    expect(pts).toEqual([1000, 1000, 2000, 2000]);
    expect(w.combo).toBe(4);
    w.ships = [{ msg: safe, x: 300, y: 200, w: 200, h: 50, trick: false }];
    w.bullets = [{ x: 300, y: 230 }];
    game.update(STEP, idle);
    expect(w.combo).toBe(0);
    expect(w.bestCombo).toBe(4);
  });

  it('PERFECT SECTOR pays out for a mistake-free wave of 5+ cards', () => {
    const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
    game.newRun(DIFFICULTIES.pilot, 1);
    const w = game.world;
    let bonus = 0;
    game.events.on('perfectWave', (e) => (bonus = e.points));
    w.queue = [];
    w.ships = [];
    w.banner = 0;
    w.waveCards = 6;
    game.update(STEP, idle);
    expect(bonus).toBe(POINTS.perfectSector);
  });

  it('daily seed is the same all day and differs between days', () => {
    expect(dateKey(new Date(2026, 11, 11, 8))).toBe('2026-12-11');
    expect(dailySeed('2026-12-11')).toBe(dailySeed('2026-12-11'));
    expect(dailySeed('2026-12-11')).not.toBe(dailySeed('2026-12-12'));
  });

  it('badges unlock once, and counter badges have thresholds', () => {
    const owned: string[] = [];
    expect(unlock(owned, 'perfect')?.name).toBe('Perfect Sector');
    expect(unlock(owned, 'perfect')).toBeNull();
    expect(unlock(owned, 'nope')).toBeNull();
    for (const [id] of Object.values(COUNTER_BADGES))
      expect(BADGES.some((b) => b.id === id)).toBe(true);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
  });
});
