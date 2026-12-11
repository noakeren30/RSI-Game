import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { FEEL } from '../../src/game/feel';
import { Game } from '../../src/game/game';
import {
  buyUpgrade,
  creditsForRun,
  loadoutFor,
  nextGoal,
  NO_UPGRADES,
  UPGRADE_ORDER,
  UPGRADES,
} from '../../src/game/hangar';
import { POWERS } from '../../src/game/powerups';

describe('Hangar economy', () => {
  it('earns credits from score, bosses and waves', () => {
    expect(creditsForRun(25500, 2, 3)).toBe(25 + 10 + 3);
    expect(creditsForRun(0, 0, 0)).toBe(0);
  });

  it('buys levels up to the cap, never below zero credits', () => {
    let state = { credits: 1000, levels: { ...NO_UPGRADES } };
    for (const id of UPGRADE_ORDER) {
      for (let i = 0; i < 10; i++) state = buyUpgrade(id, state.credits, state.levels) ?? state;
      expect(state.levels[id]).toBe(UPGRADES[id].costs.length);
    }
    expect(state.credits).toBeGreaterThanOrEqual(0);
    expect(buyUpgrade('hull', 10, NO_UPGRADES)).toBeNull();
  });

  it('a full upgrade set takes about 10–15 decent runs', () => {
    const total = UPGRADE_ORDER.reduce(
      (n, id) => n + UPGRADES[id].costs.reduce((a, b) => a + b, 0),
      0,
    );
    const decentRun = creditsForRun(25000, 1, 3); // a solid Pilot run
    const runs = total / decentRun;
    expect(runs).toBeGreaterThanOrEqual(10);
    expect(runs).toBeLessThanOrEqual(15);
  });

  it('names the next thing to save for', () => {
    expect(nextGoal(NO_UPGRADES, [])!.cost).toBe(30);
    const maxed = { hull: 2, scanner: 3, hitl: 2, start: 1 };
    expect(nextGoal(maxed, [])!.name).toBe('Ice flame');
  });
});

describe('Loadout in a run', () => {
  it('applies extra lives (capped), scanner boost, longer slow time and a launch bubble', () => {
    const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
    const lo = loadoutFor({ hull: 2, scanner: 3, hitl: 2, start: 1 });
    game.newRun(DIFFICULTIES.pilot, 1, lo);
    const w = game.world;
    expect(w.lives).toBe(Math.min(DIFFICULTIES.pilot.maxLives, DIFFICULTIES.pilot.startLives + 2));
    expect(w.powers.bubble).toBe(true);
    game.collect('hitl');
    expect(w.powers.hitl).toBeCloseTo(POWERS.hitl.seconds + 3);
    expect(w.loadout.scanBoost).toBeCloseTo(1.6);
    expect(FEEL.scan.range * w.loadout.scanBoost).toBeGreaterThan(FEEL.scan.range);
  });
});
