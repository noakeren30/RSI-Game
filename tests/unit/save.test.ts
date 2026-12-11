import { describe, expect, it } from 'vitest';
import { defaultSave, loadSave, writeSave } from '../../src/storage/save';

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};

describe('Save data', () => {
  it('round-trips settings, initials and score tables', () => {
    const store = memory();
    const s = defaultSave();
    Object.assign(s, {
      musicVol: 0.4,
      sfxVol: 0,
      shake: false,
      largeText: true,
      autoFire: true,
      trainingDone: true,
      initials: 'NEU',
    });
    s.scores.pilot = [{ initials: 'ACE', score: 9000, wave: 3 }];
    writeSave(s, store);
    expect(loadSave(store)).toEqual(s);
  });

  it('ignores bad values instead of crashing', () => {
    const store = memory();
    store.setItem(
      'firewall-run/v1',
      JSON.stringify({
        musicVol: 7,
        shake: 'yes',
        initials: 'toolong',
        scores: {
          pilot: [
            { initials: 'AB', score: 5, wave: 1 },
            { initials: 'OK1', score: -3, wave: 1 },
            { initials: 'ZZZ', score: 100, wave: 2 },
          ],
        },
      }),
    );
    const s = loadSave(store);
    expect(s.musicVol).toBe(1);
    expect(s.shake).toBe(true);
    expect(s.initials).toBe('AAA');
    expect(s.scores.pilot).toEqual([{ initials: 'ZZZ', score: 100, wave: 2 }]);
  });

  it('reads an old save from before Wave 3', () => {
    const store = memory();
    store.setItem(
      'firewall-run/v1',
      JSON.stringify({
        version: 1,
        muted: true,
        clean: true,
        difficulty: 'ace',
        best: { cadet: 0, pilot: 5000, ace: 0 },
      }),
    );
    const s = loadSave(store);
    expect(s.muted).toBe(true);
    expect(s.best.pilot).toBe(5000);
    expect(s.trainingDone).toBe(false);
    expect(s.scores.ace).toEqual([]);
    expect(s.scores.pilot).toEqual([{ initials: 'YOU', score: 5000, wave: 0 }]);
  });
});

describe('Hangar save data', () => {
  it('round-trips credits, upgrades and cosmetics', () => {
    const store = memory();
    const s = defaultSave();
    s.credits = 120;
    s.upgrades.hull = 1;
    s.owned = ['paint-pink'];
    s.equipped.paint = 'paint-pink';
    writeSave(s, store);
    const back = loadSave(store);
    expect(back.credits).toBe(120);
    expect(back.upgrades.hull).toBe(1);
    expect(back.equipped.paint).toBe('paint-pink');
  });

  it('rejects tampered values', () => {
    const store = memory();
    store.setItem(
      'firewall-run/v1',
      JSON.stringify({
        credits: -5,
        upgrades: { hull: 99, scanner: 'lots' },
        owned: ['made-up', 'trail-cyan'],
        equipped: { paint: 'paint-gold', trail: 'trail-cyan', bezel: 'nope' },
      }),
    );
    const s = loadSave(store);
    expect(s.credits).toBe(0);
    expect(s.upgrades.hull).toBe(2);
    expect(s.upgrades.scanner).toBe(0);
    expect(s.owned).toEqual(['trail-cyan']);
    expect(s.equipped).toEqual({
      paint: 'paint-cyan',
      trail: 'trail-cyan',
      bezel: 'bezel-classic',
    });
  });
});
