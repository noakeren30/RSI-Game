import { DIFFICULTY_ORDER, isDifficultyId, type DifficultyId } from '../game/difficulty';

/** Everything kept between visits. Stays on this device only. */
export interface SaveData {
  version: 1;
  muted: boolean;
  /** Clean screen: CRT effects and screen shake off. */
  clean: boolean;
  difficulty: DifficultyId;
  best: Record<DifficultyId, number>;
}

const KEY = 'firewall-run/v1';

export const defaultSave = (): SaveData => ({
  version: 1,
  muted: false,
  clean: false,
  difficulty: 'pilot',
  best: { cadet: 0, pilot: 0, ace: 0 },
});

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** localStorage can be missing or throw (private mode, sandboxed frames). */
function storage(): StorageLike | null {
  try {
    const s = window.localStorage;
    s.getItem(KEY);
    return s;
  } catch {
    return null;
  }
}

export function loadSave(store: StorageLike | null = storage()): SaveData {
  const data = defaultSave();
  if (!store) return data;
  try {
    const raw = store.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (typeof parsed.muted === 'boolean') data.muted = parsed.muted;
      if (typeof parsed.clean === 'boolean') data.clean = parsed.clean;
      if (isDifficultyId(parsed.difficulty)) data.difficulty = parsed.difficulty;
      for (const d of DIFFICULTY_ORDER) {
        const v = parsed.best?.[d];
        if (typeof v === 'number' && v >= 0) data.best[d] = v;
      }
    }
  } catch {
    // Corrupt save: start fresh rather than crash.
  }
  return data;
}

export function writeSave(data: SaveData, store: StorageLike | null = storage()): void {
  try {
    store?.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked: the game still works, it just won't remember.
  }
}
