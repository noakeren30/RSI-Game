import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game, type Input } from '../../src/game/game';
import { SessionRecorder } from '../../src/playtest/recorder';
import { runStats, sessionReport } from '../../src/playtest/report';

const STEP = 1 / 120;
const idle: Input = { left: false, right: false, fire: false, pointerX: null };

function setup() {
  const game = new Game(content, (text, w) => Math.ceil((text.length * 9) / w), 600, 700);
  const rec = new SessionRecorder();
  rec.bind(game.events, () => game.world.time);
  game.newRun(DIFFICULTIES.pilot, 1);
  rec.startRun('pilot');
  const w = game.world;
  w.banner = 0;
  w.queue = [];
  w.spawnTimer = 99;
  w.droneTimer = 99;
  return { game, rec, w };
}

describe('Session recorder', () => {
  it('counts shots, hits, blocks and decision time', () => {
    const { game, rec, w } = setup();
    const threat = content.messages.find((m) => m.threat)!;
    game.events.emit('cardSpawned', { msg: threat, trick: false });
    w.ships.push({ msg: threat, x: 300, y: 100, w: 200, h: 50, trick: false });
    for (let i = 0; i < 120; i++) game.update(STEP, idle); // one second passes
    w.player.x = 300;
    w.player.cooldown = 0;
    for (let i = 0; i < 60 && w.ships.length; i++) game.update(STEP, { ...idle, fire: true });
    const r = rec.current!;
    expect(r.threatsBlocked).toBe(1);
    expect(r.shots).toBeGreaterThanOrEqual(1);
    expect(r.decisionTimes[0]).toBeGreaterThan(1);
    expect(runStats(r).blockRate).toBe(1);
  });

  it('records nothing while disabled (attract mode)', () => {
    const { rec } = setup();
    rec.endRun('quit');
    rec.enabled = false;
    rec.startRun('pilot');
    expect(rec.current).toBeNull();
    expect(rec.session.runs).toHaveLength(1);
  });

  it('writes a Markdown report and valid JSON', () => {
    const { rec } = setup();
    rec.quiz(true);
    rec.progress(95, 2, 4000);
    rec.endRun('takeover');
    const md = sessionReport(rec.session);
    expect(md).toContain('| 1 | pilot | 95 s | 2 | 4000 |');
    expect(md).toContain('takeover');
    expect(JSON.parse(rec.toJSON()).runs[0].quizRight).toBe(1);
  });
});
