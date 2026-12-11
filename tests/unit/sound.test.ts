import { describe, expect, it } from 'vitest';
import { bossSong, noteFreq, sectorSong, SONGS } from '../../src/audio/music';
import { speakable, spellWave } from '../../src/audio/voice';
import { content } from '../../content';
import { DIFFICULTIES } from '../../src/game/difficulty';
import { Game } from '../../src/game/game';

describe('Soundtrack and voice (Wave 15)', () => {
  it('every song is 4 bars: 64 lead steps, 4 chords, 16-step drums, valid notes', () => {
    for (const [name, song] of Object.entries(SONGS)) {
      const lead = song.lead.trim().split(/\s+/);
      expect(lead.length, name).toBe(64);
      for (const t of lead) if (t !== '.') expect(noteFreq(t), `${name} ${t}`).toBeGreaterThan(0);
      expect(song.chords.length, name).toBe(4);
      for (const c of song.chords) for (const n of c) expect(noteFreq(n)).toBeGreaterThan(0);
      expect(song.drums.length, name).toBe(16);
      expect(song.drums, name).toMatch(/^[kshxS.]{16}$/);
    }
  });

  it('each sector and NEUROTRON Ω get their own theme', () => {
    const themes = content.sectors.map((s) => sectorSong(s.id));
    expect(new Set(themes).size).toBe(content.sectors.length);
    expect(sectorSong('nowhere')).toBe('sector');
    expect(bossSong('neurotron-omega')).toBe('omega');
    expect(bossSong('neurotron-1')).toBe('boss');
  });

  it('read-aloud skips links and emoji, and the announcer spells wave numbers', () => {
    expect(speakable('Claim at http://prize-win.biz/now 🎁 today!')).toBe('Claim at a link today!');
    expect(speakable('Go to free-gemz.co/claim now')).toBe('Go to a link now');
    expect(spellWave(3)).toBe('THREE');
    expect(spellWave(12)).toBe('12');
  });

  it('read-aloud pace slows message cards, not enemies', () => {
    const moved = (pace: number) => {
      const game = new Game(content, (t, w) => Math.ceil((t.length * 9) / w), 600, 700);
      game.cardPace = pace;
      game.newRun(DIFFICULTIES.cadet, 1);
      const w = game.world;
      w.banner = 0;
      w.spawnTimer = 99;
      w.droneTimer = 99;
      w.queue = [content.messages[0]];
      const msg = content.messages.find((m) => !m.threat && !m.thread)!;
      w.ships = [{ msg, x: 300, y: 100, w: 200, h: 50, trick: false }];
      game.update(0.5, { left: false, right: false, fire: false, pointerX: null });
      return w.ships[0].y - 100;
    };
    expect(moved(0.8) / moved(1)).toBeCloseTo(0.8, 5);
  });
});
