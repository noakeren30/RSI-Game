import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { Rng } from '../../src/core/rng';
import { bestResponse, channelOf, CHANNELS, rateResponse } from '../../src/game/channels';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game, type Input } from '../../src/game/game';
import { buildWave } from '../../src/game/waves';

const STEP = 1 / 120;
const idle: Input = { left: false, right: false, fire: false, pointerX: null };

describe('Channels and threads (Wave 10)', () => {
  it('every card has a channel, and all seven channels are used', () => {
    const used = new Set(content.messages.map(channelOf));
    for (const c of Object.keys(CHANNELS)) expect(used, c).toContain(c);
  });

  it('threads start harmless, then turn, and play in order inside a wave', () => {
    const threads = new Set(content.messages.filter((m) => m.thread).map((m) => m.thread));
    expect(threads.size).toBeGreaterThanOrEqual(6);
    let seenThread = 0;
    for (let seed = 1; seed <= 30; seed++) {
      for (const sector of content.sectors.slice(0, 4)) {
        const wave = buildWave(
          sector,
          DIFFICULTIES.pilot,
          content.messages,
          new Set(),
          new Rng(seed),
        );
        const t = wave.filter((m) => m.thread);
        if (!t.length) continue;
        seenThread++;
        const start = wave.indexOf(t[0]);
        t.forEach((m, i) => {
          expect(m.step).toBe(i + 1);
          expect(wave[start + i]).toBe(m);
        });
        expect(wave.filter((m) => m.threat)).toHaveLength(DIFFICULTIES.pilot.threatsPerWave);
      }
    }
    expect(seenThread).toBeGreaterThan(20);
  });

  it('blocking the exact card where a thread turns earns a bonus', () => {
    const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
    game.newRun(DIFFICULTIES.pilot, 1);
    const w = game.world;
    w.banner = 0;
    w.queue = [content.messages[0]];
    w.spawnTimer = 99;
    const turn = content.messages.find((m) => m.id === 'th-vault-3')!;
    w.ships.push({ msg: turn, x: 300, y: 200, w: 200, h: 60, trick: false });
    let bonus = 0;
    game.events.on('turnSpotted', (e) => (bonus = e.points));
    w.bullets.push({ x: 300, y: 230 });
    game.update(STEP, idle);
    expect(bonus).toBe(500);
  });

  it('response choices: report is best by default, ignore is never right', () => {
    const m = content.messages.find((x) => x.threat)!;
    expect(bestResponse(m)).toBe('report');
    expect(rateResponse(m, 'report')).toBe('best');
    expect(rateResponse(m, 'block')).toBe('ok');
    expect(rateResponse(m, 'ignore')).toBe('bad');
  });

  it('choices only pause the game with Human-in-the-Loop, in training or on Cadet', () => {
    const count = (diff: keyof typeof DIFFICULTIES, hitl: boolean) => {
      const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
      game.newRun(DIFFICULTIES[diff], 2);
      const w = game.world;
      let n = 0;
      game.events.on('choice', () => n++);
      for (let i = 0; i < 40; i++) {
        w.banner = 0;
        w.queue = [content.messages[0]];
        w.spawnTimer = 99;
        if (hitl) w.powers.hitl = 5;
        const threat = content.messages.find((m) => m.threat && !m.thread)!;
        w.ships = [{ msg: threat, x: 300, y: 200, w: 200, h: 60, trick: false }];
        w.bullets = [{ x: 300, y: 230 }];
        game.update(STEP, idle);
      }
      return n;
    };
    expect(count('pilot', false)).toBe(0);
    expect(count('ace', false)).toBe(0);
    expect(count('pilot', true)).toBe(40);
    expect(count('cadet', false)).toBeGreaterThan(5);
  });
});
