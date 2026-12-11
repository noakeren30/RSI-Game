import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { Rng } from '../../src/core/rng';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { level, parseMastery, priority, record, type Mastery } from '../../src/game/mastery';
import { buildWave } from '../../src/game/waves';

describe('Mastery and spaced repetition (Wave 11)', () => {
  it('moves a concept from new to seen, practise and mastered', () => {
    const m: Mastery = {};
    expect(level(m.phishing)).toBe('new');
    expect(record(m, 'phishing', true, 1)).toBe(true);
    expect(level(m.phishing)).toBe('seen');
    record(m, 'phishing', false, 1);
    expect(level(m.phishing)).toBe('practise');
    for (let i = 0; i < 3; i++) record(m, 'phishing', true, 2);
    expect(level(m.phishing)).toBe('mastered');
    expect(record(m, 'phishing', true, 2)).toBe(false);
  });

  it('puts missed concepts first and mastered ones last in the next wave', () => {
    const sector = content.sectors[0];
    const pool = content.messages.filter(
      (x) => sector.pool.includes(x.sector) && x.threat && !x.thread,
    );
    const missed = pool[0].concept;
    const mastered = pool[1].concept;
    const m: Mastery = {};
    record(m, missed, false, 1);
    for (let i = 0; i < 3; i++) record(m, mastered, true, 1);
    let missedIn = 0;
    let masteredIn = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const wave = buildWave(
        sector,
        DIFFICULTIES.pilot,
        content.messages,
        new Set(),
        new Rng(seed),
        0,
        (x) => priority(m, x, 2),
      );
      if (wave.some((x) => x.concept === missed)) missedIn++;
      if (wave.some((x) => x.concept === mastered)) masteredIn++;
    }
    expect(missedIn).toBe(40);
    expect(masteredIn).toBeLessThan(missedIn);
  });

  it('brings mastered concepts back for a refresher after a few runs', () => {
    const m: Mastery = {};
    const msg = content.messages[0];
    for (let i = 0; i < 3; i++) record(m, msg.concept, true, 1);
    expect(priority(m, msg, 2)).toBeGreaterThan(priority(m, msg, 6));
  });

  it('a learner who learns from lessons repeats far fewer mistakes in run 2', () => {
    // Simulated learner: 50% wrong on a concept until they've read its lesson, 10% after.
    const m: Mastery = {};
    const lessonRead = new Set<string>();
    const rng = new Rng(9);
    const sector = content.sectors[1];
    const run = (n: number) => {
      let repeats = 0;
      for (let wave = 0; wave < 3; wave++) {
        const deck = buildWave(
          sector,
          DIFFICULTIES.pilot,
          content.messages,
          new Set(),
          rng,
          0,
          (x) => priority(m, x, n),
        );
        for (const card of deck) {
          const wrongChance = lessonRead.has(card.concept) ? 0.1 : 0.5;
          const wrong = rng.next() < wrongChance;
          if (wrong && (m[card.concept]?.wrong ?? 0) > 0) repeats++;
          record(m, card.concept, !wrong, n);
          if (wrong) lessonRead.add(card.concept);
        }
      }
      return repeats;
    };
    const first = run(1);
    const second = run(2);
    expect(second).toBeLessThanOrEqual(Math.max(1, first / 2) + 2);
  });

  it('parses saved mastery safely', () => {
    const m = parseMastery({
      phishing: { seen: 3, right: 2, wrong: 1, streak: 0, lastRun: 4 },
      'BAD KEY': { seen: 1, right: 1, wrong: 0, streak: 1, lastRun: 1 },
      deepfake: { seen: -1 },
    });
    expect(Object.keys(m)).toEqual(['phishing']);
    expect(parseMastery('nope')).toEqual({});
  });
});
