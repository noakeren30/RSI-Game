import { describe, expect, it } from 'vitest';
import { bossSong, noteFreq, sectorSong, SONGS } from '../../src/audio/music';
import { speakable, spellWave } from '../../src/audio/voice';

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
    const themes = [1, 2, 3, 4, 5].map(sectorSong);
    expect(new Set(themes).size).toBe(5);
    expect(sectorSong(9)).toBe(themes[4]);
    expect(bossSong('neurotron-omega')).toBe('omega');
    expect(bossSong('neurotron-1')).toBe('boss');
  });

  it('read-aloud skips links and emoji, and the announcer spells wave numbers', () => {
    expect(speakable('Claim at http://prize-win.biz/now 🎁 today!')).toBe('Claim at a link today!');
    expect(speakable('Go to free-gemz.co/claim now')).toBe('Go to a link now');
    expect(spellWave(3)).toBe('THREE');
    expect(spellWave(12)).toBe('12');
  });
});
