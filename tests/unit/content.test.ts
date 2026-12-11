import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { parseContent } from '../../content/schema';
import { DIFFICULTIES } from '../../src/game/difficulty';

describe('content', () => {
  it('parses and cross-references cleanly', () => {
    expect(content.messages.length).toBeGreaterThan(30);
    expect(content.quiz.length).toBeGreaterThan(5);
  });

  it('gives every sector enough threats and safe messages for the hardest mode', () => {
    const ace = DIFFICULTIES.ace;
    for (const s of content.sectors) {
      const pool = content.messages.filter((m) => s.pool.includes(m.sector));
      expect(pool.filter((m) => m.threat).length, s.id).toBeGreaterThanOrEqual(ace.threatsPerWave);
      expect(pool.filter((m) => !m.threat).length, s.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('gives every boss both threat and safe trick cards', () => {
    for (const b of content.bosses) {
      const pool = content.messages.filter((m) => b.pool.includes(m.sector));
      expect(
        pool.some((m) => m.threat),
        b.id,
      ).toBe(true);
      expect(
        pool.some((m) => !m.threat),
        b.id,
      ).toBe(true);
    }
  });

  it('rejects duplicate ids', () => {
    const m = content.messages[0];
    expect(() =>
      parseContent({
        messages: [m, m],
        quiz: [],
        bosses: content.bosses,
        sectors: content.sectors,
      }),
    ).toThrow(/Duplicate/);
  });

  it('rejects a quiz answer index out of range', () => {
    const q = { ...content.quiz[0], correct: 9 };
    expect(() =>
      parseContent({ messages: [], quiz: [q], bosses: content.bosses, sectors: content.sectors }),
    ).toThrow();
  });
});

describe('Scanner content', () => {
  it('every card has hidden reasoning, and scan-only cards start in sector 4', async () => {
    const { content } = await import('../../content');
    expect(content.messages.every((m) => m.scan.length >= 10)).toBe(true);
    const tricky = content.messages.filter((m) => m.scanOnly);
    expect(tricky.every((m) => m.sector === 'strategist')).toBe(true);
    expect(tricky.filter((m) => m.threat).length).toBeGreaterThanOrEqual(3);
    expect(tricky.filter((m) => !m.threat).length).toBeGreaterThanOrEqual(3);
  });
});

describe('AI-safety topic coverage', () => {
  it('covers the core threats with both cards and debrief questions', async () => {
    const { content } = await import('../../content');
    const concepts = new Set(content.messages.map((m) => m.concept));
    for (const c of [
      'prompt-injection',
      'sandbox-escape',
      'data-poisoning',
      'specification-gaming',
      'goal-misgeneralization',
      'alignment-faking',
      'collusion',
      'corrigibility',
      'power-seeking',
      'self-exfiltration',
      'reward-hacking',
      'deception',
    ])
      expect(concepts, c).toContain(c);
    expect(content.messages.length).toBeGreaterThanOrEqual(90);
    expect(content.quiz.length).toBeGreaterThanOrEqual(20);
    expect(
      content.messages.filter((m) => m.concept === 'prompt-injection').length,
    ).toBeGreaterThanOrEqual(5);
    expect(
      content.messages.filter((m) => m.concept === 'sandbox-escape').length,
    ).toBeGreaterThanOrEqual(3);
  });
});
