import { describe, expect, it } from 'vitest';
import {
  decodeClassRun,
  encodeClassRun,
  sectorIndices,
  type ClassRun,
} from '../../src/game/classCode';
import { Game, type Input } from '../../src/game/game';
import { content } from '../../content';
import { DIFFICULTIES } from '../../src/game/difficulty';

const idle: Input = { left: false, right: false, fire: false, pointerX: null };
const run: ClassRun = { seed: 4242, sectors: 0b101, diff: 'cadet', combos: false, timers: false };

describe('Class codes (Wave 19)', () => {
  it('round-trips every setting through a short code', () => {
    const code = encodeClassRun(run);
    expect(code).toMatch(/^[0-9A-Z]{3}-[0-9A-Z]{4}$/);
    expect(decodeClassRun(code)).toEqual(run);
  });

  it('forgives lowercase, spaces and look-alike letters', () => {
    const code = encodeClassRun(run);
    expect(decodeClassRun(code.toLowerCase().replace('-', ' '))).toEqual(run);
    expect(decodeClassRun(code.replace(/0/g, 'O'))).toEqual(run);
  });

  it('rejects typos (checksum) and junk', () => {
    const code = encodeClassRun(run).replace('-', '');
    const last = code[6] === 'A' ? 'B' : 'A';
    expect(decodeClassRun(code.slice(0, 6) + last)).toBeNull();
    expect(decodeClassRun('hello')).toBeNull();
    expect(decodeClassRun('')).toBeNull();
  });

  it('lists the chosen sectors in order', () => {
    expect(sectorIndices(0b101)).toEqual([0, 2]);
  });

  it('a class run plays only its sectors, and the same seed gives the same cards', () => {
    const play = () => {
      const g = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
      g.sectorPlan = sectorIndices(run.sectors).map((i) => content.sectors[i]);
      g.combos = false;
      g.newRun(DIFFICULTIES.cadet, run.seed + 1);
      const seen: string[] = [];
      g.events.on('cardSpawned', (e) => seen.push(e.msg.id));
      for (let i = 0; i < 60 * 20; i++) g.update(1 / 60, idle);
      return { seen, sector: g.world.sector.id, combo: g.world.combo };
    };
    const a = play();
    const b = play();
    expect(a.sector).toBe(content.sectors[0].id);
    expect(a.seen.length).toBeGreaterThan(0);
    expect(a.seen).toEqual(b.seen);
    expect(a.combo).toBe(0);
  });
});

describe('Class code variety', () => {
  it('different seeds give different-looking codes', () => {
    const firsts = new Set(
      [1, 2, 3, 400, 9000, 30000].map((seed) => encodeClassRun({ ...run, seed }).slice(0, 2)),
    );
    expect(firsts.size).toBeGreaterThan(3);
    for (let seed = 0; seed < 65536; seed += 997)
      for (const diff of ['cadet', 'pilot', 'ace'] as const)
        expect(decodeClassRun(encodeClassRun({ ...run, seed, diff, sectors: 0xff }))).toEqual({
          ...run,
          seed,
          diff,
          sectors: 0xff,
        });
  });
});
