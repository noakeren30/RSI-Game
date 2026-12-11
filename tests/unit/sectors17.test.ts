import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { stagesFor } from '../../src/game/boss/script';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game, type Input } from '../../src/game/game';
import { FACTCHECK_CARDS } from '../../src/game/powerups';

const idle: Input = { left: false, right: false, fire: false, pointerX: null };
const make = () => {
  const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
  game.newRun(DIFFICULTIES.pilot, 5);
  return game;
};

describe('Social Signal and Truth Engine (Wave 17)', () => {
  it('both sectors have 15+ cards (threats and safe) and 5+ debrief questions', () => {
    for (const id of ['social-signal', 'truth-engine'] as const) {
      const cards = content.messages.filter((m) => m.sector === id);
      expect(cards.length, id).toBeGreaterThanOrEqual(15);
      expect(cards.filter((m) => m.threat).length, id).toBeGreaterThanOrEqual(6);
      expect(cards.filter((m) => !m.threat).length, id).toBeGreaterThanOrEqual(6);
      const concepts = new Set(cards.map((m) => m.concept));
      expect(content.quiz.filter((q) => concepts.has(q.concept)).length, id).toBeGreaterThanOrEqual(
        5,
      );
    }
    const ids = content.sectors.map((s) => s.id);
    expect(ids.indexOf('social-signal')).toBe(ids.indexOf('privacy-station') + 1);
    expect(ids.indexOf('truth-engine')).toBe(ids.indexOf('agent-mode') + 1);
    expect(ids.at(-1)).toBe('singularity');
  });

  it('bullying cards teach block, report, tell', () => {
    const lessons = content.messages
      .filter((m) => m.concept === 'cyberbullying' || m.concept === 'block-report-tell')
      .map((m) => m.lesson.toLowerCase())
      .join(' ');
    for (const word of ['block', 'report', 'tell']) expect(lessons).toContain(word);
  });

  it('a Fact-Check pickup rates the next 3 cards', () => {
    const game = make();
    const w = game.world;
    w.banner = 0;
    w.spawnTimer = 0;
    w.droneTimer = 99;
    game.collect('factcheck');
    expect(w.powers.factcheck).toBe(FACTCHECK_CARDS);
    w.queue = content.messages.slice(0, 5);
    const rated: boolean[] = [];
    for (let i = 0; i < 5; i++) {
      w.spawnTimer = 0;
      w.ships = [];
      game.update(1 / 60, idle);
      rated.push(!!w.ships[0]?.rated);
    }
    expect(rated).toEqual([true, true, true, false, false]);
  });

  it('Viral Hoaxes copy themselves; hitting the Hoax Hive debunks them all', () => {
    const game = make();
    const w = game.world;
    expect(stagesFor('neurotron-2-7', 'pilot').some((s) => s.hoaxes)).toBe(true);
    w.wave = 3;
    game.startWave();
    expect(w.sector.id).toBe('social-signal');
    game.debugBossNow();
    game.update(1 / 60, idle); // boss intro
    const b = w.boss!;
    expect(b.def.id).toBe('neurotron-2-7');
    b.stage = 1;
    let debunked = 0;
    game.events.on('debunked', (e) => (debunked = e.count));
    game.spawnEnemy('hoax');
    for (let i = 0; i < 60 * 6; i++) {
      w.ships = [];
      w.shots = [];
      w.lives = 5;
      game.update(1 / 60, idle);
    }
    const before = w.agents.filter((a) => a.kind === 'hoax').length;
    expect(before).toBeGreaterThan(1);
    w.bullets = [{ x: b.x, y: b.y }];
    game.update(1 / 60, idle);
    expect(debunked).toBeGreaterThanOrEqual(before);
    expect(w.agents.filter((a) => a.kind === 'hoax').length).toBe(0);
  });

  it('the Confabulator rains claims two at a time', () => {
    const stages = stagesFor('neurotron-3-5', 'pilot');
    expect(stages.every((s) => s.claims)).toBe(true);
  });
});
