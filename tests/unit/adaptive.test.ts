import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { Rng } from '../../src/core/rng';
import {
  adaptSummary,
  newAdapt,
  pacing,
  recordDecision,
  recordLifeLost,
  subtlety,
  subtletyLean,
} from '../../src/game/adaptive';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game } from '../../src/game/game';
import { buildWave } from '../../src/game/waves';

/** A simulated player with a fixed skill: right `skill` of the time, a bit better on easy cards. */
function simulate(skill: number, n = 200, seed = 1) {
  const a = newAdapt(true);
  const rng = new Rng(seed);
  let right = 0;
  for (let i = 0; i < n; i++) {
    // Easier pace (level < 0) helps; harder pace hurts.
    const p = Math.max(0, Math.min(1, skill - a.level * 0.25));
    const ok = rng.next() < p;
    if (ok) right++;
    recordDecision(a, ok);
  }
  return { a, acc: right / n };
}

describe('Adaptive difficulty (Wave 9)', () => {
  it('pulls weak and strong players towards the 70–85% band, within limits', () => {
    const weak = simulate(0.55);
    const strong = simulate(0.97);
    expect(weak.a.level).toBeLessThan(0);
    expect(strong.a.level).toBeGreaterThan(0);
    expect(weak.acc).toBeGreaterThan(0.6);
    expect(strong.acc).toBeLessThan(0.93);
    for (const s of [weak, strong]) {
      const p = pacing(s.a);
      for (const v of Object.values(p)) {
        expect(v).toBeGreaterThanOrEqual(0.85 - 1e-9);
        expect(v).toBeLessThanOrEqual(1.15 + 1e-9);
      }
    }
  });

  it('does nothing when switched off', () => {
    const a = newAdapt(false);
    for (let i = 0; i < 20; i++) recordDecision(a, false);
    recordLifeLost(a);
    expect(a.level).toBe(0);
    expect(pacing(a)).toEqual({ speed: 1, gap: 1, drones: 1 });
    expect(adaptSummary(a)).toBeNull();
  });

  it('rates every card 1–3 and leans the deck to obvious tricks for struggling players', () => {
    for (const m of content.messages) expect([1, 2, 3]).toContain(subtlety(m));
    const struggling = newAdapt(true);
    for (let i = 0; i < 12; i++) recordDecision(struggling, false);
    expect(subtletyLean(struggling)).toBe(-1);
    const sector = content.sectors.find((s) => s.id === 'strategist')!;
    const wave = buildWave(sector, DIFFICULTIES.pilot, content.messages, new Set(), new Rng(4), -1);
    const hard = buildWave(sector, DIFFICULTIES.pilot, content.messages, new Set(), new Rng(4), 1);
    const avg = (w: typeof wave) => w.reduce((n, m) => n + subtlety(m), 0) / w.length;
    expect(avg(wave)).toBeLessThan(avg(hard));
    expect(adaptSummary(struggling)).toMatch(/slowed/);
  });

  it('runs inside the game: mistakes slow the cards', () => {
    const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
    game.adaptive = true;
    game.newRun(DIFFICULTIES.pilot, 1);
    for (let i = 0; i < 10; i++) recordDecision(game.world.adapt, false);
    expect(pacing(game.world.adapt).speed).toBeLessThan(1);
    game.adaptive = false;
    game.newRun(DIFFICULTIES.pilot, 1);
    expect(game.world.adapt.enabled).toBe(false);
  });
});
