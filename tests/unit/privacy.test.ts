import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { stagesFor } from '../../src/game/boss/script';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game, type Input } from '../../src/game/game';
import { GATE_POINTS, GATES, judgeGate } from '../../src/game/privacy';

const idle: Input = { left: false, right: false, fire: false, pointerX: null };
const make = () => {
  const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
  game.newRun(DIFFICULTIES.pilot, 3);
  return game;
};
/** Jump to the Privacy Station wave with a card queued so the wave doesn't end. */
const toPrivacy = (game: Game) => {
  const w = game.world;
  w.wave = 2;
  game.startWave();
  w.banner = 0;
  w.spawnTimer = 99;
  w.droneTimer = 99;
  w.queue = [content.messages[0]];
  expect(w.sector.id).toBe('privacy-station');
  return w;
};

describe('Privacy Station (Wave 16)', () => {
  it('is sector 3, with 15+ cards, 4+ quiz questions and the Data Broker boss', () => {
    expect(content.sectors[2].id).toBe('privacy-station');
    expect(content.sectors[2].boss).toBe('neurotron-2-5');
    const cards = content.messages.filter((m) => m.sector === 'privacy-station');
    expect(cards.length).toBeGreaterThanOrEqual(15);
    expect(cards.some((m) => m.threat)).toBe(true);
    expect(cards.some((m) => !m.threat)).toBe(true);
    const concepts = new Set(cards.map((m) => m.concept));
    for (const c of ['app-permissions', 'location-sharing', 'photo-oversharing', 'cookie-tricks'])
      expect(concepts).toContain(c);
    const quiz = content.quiz.filter((q) => concepts.has(q.concept));
    expect(quiz.length).toBeGreaterThanOrEqual(4);
    expect(stagesFor('neurotron-2-5', 'pilot').some((s) => s.trackers)).toBe(true);
    expect(stagesFor('neurotron-2-5', 'pilot').some((s) => s.gates)).toBe(true);
  });

  it('gates have clear answers both ways, and the ship’s half decides', () => {
    expect(GATES.some((g) => g.allow)).toBe(true);
    expect(GATES.some((g) => !g.allow)).toBe(true);
    const deny = { prompt: GATES.find((g) => !g.allow)!, y: 0, allowLeft: true };
    expect(judgeGate(deny, 100, 600)).toEqual({ allowed: true, correct: false });
    expect(judgeGate(deny, 500, 600)).toEqual({ allowed: false, correct: true });
  });

  it('a gate drops in Privacy Station; the right half scores, the wrong half leaks data', () => {
    const game = make();
    const w = toPrivacy(game);
    const passed: boolean[] = [];
    game.events.on('gatePassed', (e) => passed.push(e.correct));
    w.gateTimer = 0;
    game.update(1 / 60, idle);
    expect(w.gate).not.toBeNull();
    // Park under the right answer.
    const g = w.gate!;
    w.player.x = g.prompt.allow === g.allowLeft ? 100 : 500;
    const score = w.score;
    for (let i = 0; i < 1200 && w.gate; i++) game.update(1 / 60, idle);
    expect(passed).toEqual([true]);
    expect(w.score).toBe(score + GATE_POINTS);
    // Now the wrong half.
    w.gateTimer = 0;
    game.update(1 / 60, idle);
    const g2 = w.gate!;
    w.player.x = g2.prompt.allow === g2.allowLeft ? 500 : 100;
    const takeover = w.takeover;
    for (let i = 0; i < 1200 && w.gate; i++) game.update(1 / 60, idle);
    expect(passed).toEqual([true, false]);
    expect(w.takeover).toBeGreaterThan(takeover);
    expect(w.combo).toBe(0);
  });

  it('a Tracker tags the ship, drones home in, and shooting it ends the tag', () => {
    const game = make();
    const w = toPrivacy(game);
    game.spawnEnemy('tracker');
    for (let i = 0; i < 600 && !w.tagged; i++) game.update(1 / 60, idle);
    expect(w.tagged).toBe(true);
    w.drones = [{ x: 50, y: 100, r: 10, vx: 0, vy: 40, spin: 0 }];
    w.player.x = 500;
    game.update(0.2, idle);
    expect(w.drones[0].vx).toBeGreaterThan(0);
    const t = w.agents.find((a) => a.kind === 'tracker')!;
    t.hp = 1;
    w.bullets = [{ x: t.x, y: t.y }];
    game.update(1 / 60, idle);
    expect(w.tagged).toBe(false);
  });
});
