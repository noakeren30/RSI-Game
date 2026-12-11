import { DIFFICULTY_ORDER, isDifficultyId, type DifficultyId } from '../game/difficulty';

/** Everything kept between visits. Stays on this device only. */
export interface SaveData {
  version: 1;
  muted: boolean;
  /** Clean screen: CRT effects and screen shake off. */
  clean: boolean;
  difficulty: DifficultyId;
  best: Record<DifficultyId, number>;
  /** 0–1 volume multipliers. */
  musicVol: number;
  sfxVol: number;
  shake: boolean;
  largeText: boolean;
  /** Fire all the time without holding a button. */
  autoFire: boolean;
  /** The first-run TRAINING SIMULATION has been finished or skipped. */
  trainingDone: boolean;
  /** Last initials entered, offered again next time. */
  initials: string;
  /** Top scores per difficulty, best first. */
  scores: Record<DifficultyId, ScoreEntry[]>;
}

export interface ScoreEntry {
  initials: string;
  score: number;
  wave: number;
}

const KEY = 'firewall-run/v1';

export const defaultSave = (): SaveData => ({
  version: 1,
  muted: false,
  clean: false,
  difficulty: 'pilot',
  best: { cadet: 0, pilot: 0, ace: 0 },
  musicVol: 1,
  sfxVol: 1,
  shake: true,
  largeText: false,
  autoFire: false,
  trainingDone: false,
  initials: 'AAA',
  scores: { cadet: [], pilot: [], ace: [] },
});

const vol = (v: unknown) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : null);
const isInitials = (v: unknown): v is string => typeof v === 'string' && /^[A-Z0-9 ]{3}$/.test(v);

function parseScores(v: unknown): ScoreEntry[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(
      (e): e is ScoreEntry =>
        !!e &&
        isInitials(e.initials) &&
        Number.isInteger(e.score) &&
        e.score >= 0 &&
        Number.isInteger(e.wave) &&
        e.wave >= 0,
    )
    .map(({ initials, score, wave }) => ({ initials, score, wave }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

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
      data.musicVol = vol(parsed.musicVol) ?? data.musicVol;
      data.sfxVol = vol(parsed.sfxVol) ?? data.sfxVol;
      for (const k of ['shake', 'largeText', 'autoFire', 'trainingDone'] as const) {
        if (typeof parsed[k] === 'boolean') data[k] = parsed[k];
      }
      if (isInitials(parsed.initials)) data.initials = parsed.initials;
      for (const d of DIFFICULTY_ORDER) {
        const v = parsed.best?.[d];
        if (typeof v === 'number' && v >= 0) data.best[d] = v;
        data.scores[d] = parseScores(parsed.scores?.[d]);
        // Saves from before the table existed: keep the old hi-score as a "YOU" entry.
        if (!data.scores[d].length && data.best[d] > 0)
          data.scores[d] = [{ initials: 'YOU', score: data.best[d], wave: 0 }];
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
