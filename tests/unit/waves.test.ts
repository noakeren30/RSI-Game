import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { Rng } from '../../src/core/rng';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { buildWave, messageSpeed, sectorForWave, spawnGap } from '../../src/game/waves';

describe('waves', () => {
  it('maps waves to sectors and repeats the last one', () => {
    const s = content.sectors;
    expect(sectorForWave(1, s).id).toBe(s[0].id);
    expect(sectorForWave(s.length, s).id).toBe(s[s.length - 1].id);
    expect(sectorForWave(s.length + 7, s).id).toBe(s[s.length - 1].id);
  });

  for (const diff of Object.values(DIFFICULTIES)) {
    it(`builds ${diff.name} waves with the right mix, from the sector pool, without repeats`, () => {
      const used = new Set<string>();
      const rng = new Rng(42);
      for (let wave = 1; wave <= 8; wave++) {
        const sector = sectorForWave(wave, content.sectors);
        const msgs = buildWave(sector, diff, content.messages, used, rng);
        expect(msgs.filter((m) => m.threat).length).toBe(diff.threatsPerWave);
        expect(msgs.filter((m) => !m.threat).length).toBeLessThanOrEqual(diff.safePerWave);
        expect(new Set(msgs.map((m) => m.id)).size).toBe(msgs.length);
        for (const m of msgs) expect(sector.pool).toContain(m.sector);
      }
    });
  }

  it('is deterministic for a given seed', () => {
    const run = () =>
      buildWave(
        content.sectors[0],
        DIFFICULTIES.pilot,
        content.messages,
        new Set(),
        new Rng(7),
      ).map((m) => m.id);
    expect(run()).toEqual(run());
  });

  it('speeds up and tightens gaps as waves rise', () => {
    const d = DIFFICULTIES.pilot;
    expect(messageSpeed(5, d)).toBeGreaterThan(messageSpeed(1, d));
    expect(spawnGap(5, d)).toBeLessThan(spawnGap(1, d));
    expect(spawnGap(50, d)).toBeGreaterThan(0);
  });
});

describe('Scan-only cards', () => {
  it('appear in every wave from sector 4, at least one threat and one safe', async () => {
    const { content } = await import('../../content');
    const { DIFFICULTIES } = await import('../../src/game/difficulty');
    const { Rng } = await import('../../src/core/rng');
    const { buildWave } = await import('../../src/game/waves');
    const strategist = content.sectors.find((s) => s.id === 'strategist')!;
    const boot = content.sectors[0];
    for (let seed = 1; seed <= 20; seed++) {
      const wave = buildWave(
        strategist,
        DIFFICULTIES.pilot,
        content.messages,
        new Set(),
        new Rng(seed),
      );
      expect(wave.filter((m) => m.scanOnly && m.threat).length).toBeGreaterThanOrEqual(1);
      expect(wave.filter((m) => m.scanOnly && !m.threat).length).toBeGreaterThanOrEqual(1);
      expect(new Set(wave.map((m) => m.id)).size).toBe(wave.length);
      const early = buildWave(boot, DIFFICULTIES.pilot, content.messages, new Set(), new Rng(seed));
      expect(early.some((m) => m.scanOnly)).toBe(false);
    }
  });
});
