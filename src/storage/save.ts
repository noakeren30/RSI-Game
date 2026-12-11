import { DIFFICULTY_ORDER, isDifficultyId, type DifficultyId } from '../game/difficulty';
import { ENEMY_ORDER } from '../game/malware';
import { parseMastery, type Mastery } from '../game/mastery';
import { BADGES } from '../game/badges';
import { parseCheckpoint, type Checkpoint } from '../game/checkpoint';
import {
  COSMETICS,
  DEFAULT_EQUIPPED,
  NO_UPGRADES,
  UPGRADE_ORDER,
  UPGRADES,
  type CosmeticSlot,
  type Levels,
} from '../game/hangar';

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
  /** Adaptive difficulty (Wave 9). */
  adaptive: boolean;
  /** The first-run TRAINING SIMULATION has been finished or skipped. */
  trainingDone: boolean;
  /** Last initials entered, offered again next time. */
  initials: string;
  /** Top scores per difficulty, best first. */
  scores: Record<DifficultyId, ScoreEntry[]>;
  /** Hangar: Compute Credits, upgrade levels, cosmetics bought and worn. */
  credits: number;
  upgrades: Levels;
  owned: string[];
  equipped: Record<CosmeticSlot, string>;
  /** Enemy kinds met, for the Enemy files. */
  bestiary: string[];
  /** Wave 11: concept mastery, and how many runs have been started. */
  mastery: Mastery;
  runs: number;
  /** Wave 12: seen the true ending. */
  endingSeen: boolean;
  /** Wave 13: badges, counters for counter badges, and today's daily best. */
  badges: string[];
  counters: Record<string, number>;
  daily: { date: string; best: number } | null;
  /** Wave 18: accessibility and performance options. */
  lowEnd: boolean;
  colourBlind: boolean;
  captions: boolean;
  holdSlow: boolean;
  /** Wave 15: the announcer voice and read-aloud. */
  announcer: boolean;
  readAloud: boolean;
  /** Wave 14: resume point at the start of the last wave reached. */
  checkpoint: Checkpoint | null;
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
  adaptive: true,
  trainingDone: false,
  initials: 'AAA',
  scores: { cadet: [], pilot: [], ace: [] },
  credits: 0,
  upgrades: { ...NO_UPGRADES },
  owned: [],
  equipped: { ...DEFAULT_EQUIPPED },
  bestiary: [],
  mastery: {},
  runs: 0,
  endingSeen: false,
  badges: [],
  counters: {},
  daily: null,
  checkpoint: null,
  announcer: true,
  readAloud: false,
  lowEnd: false,
  colourBlind: false,
  captions: false,
  holdSlow: false,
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
      for (const k of [
        'shake',
        'largeText',
        'autoFire',
        'trainingDone',
        'adaptive',
        'endingSeen',
        'announcer',
        'readAloud',
        'lowEnd',
        'colourBlind',
        'captions',
        'holdSlow',
      ] as const) {
        if (typeof parsed[k] === 'boolean') data[k] = parsed[k];
      }
      if (isInitials(parsed.initials)) data.initials = parsed.initials;
      if (Number.isInteger(parsed.credits) && parsed.credits! >= 0) data.credits = parsed.credits!;
      for (const id of UPGRADE_ORDER) {
        const v = parsed.upgrades?.[id];
        if (Number.isInteger(v) && v! >= 0)
          data.upgrades[id] = Math.min(v!, UPGRADES[id].costs.length);
      }
      data.mastery = parseMastery(parsed.mastery);
      if (Array.isArray(parsed.badges))
        data.badges = [
          ...new Set(parsed.badges.filter((b): b is string => BADGES.some((x) => x.id === b))),
        ];
      if (parsed.counters && typeof parsed.counters === 'object')
        for (const [k, v] of Object.entries(parsed.counters))
          if (/^[a-z]{2,20}$/.test(k) && Number.isInteger(v) && (v as number) >= 0)
            data.counters[k] = v as number;
      data.checkpoint = parseCheckpoint(parsed.checkpoint);
      const d = parsed.daily;
      if (
        d &&
        typeof d.date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(d.date) &&
        Number.isInteger(d.best) &&
        d.best >= 0
      )
        data.daily = { date: d.date, best: d.best };
      if (Number.isInteger(parsed.runs) && parsed.runs! >= 0) data.runs = parsed.runs!;
      if (Array.isArray(parsed.bestiary))
        data.bestiary = [
          ...new Set(
            parsed.bestiary.filter((k): k is string => (ENEMY_ORDER as string[]).includes(k)),
          ),
        ];
      const known = new Set(COSMETICS.map((c) => c.id));
      if (Array.isArray(parsed.owned))
        data.owned = [...new Set(parsed.owned.filter((id): id is string => known.has(id)))];
      for (const slot of Object.keys(DEFAULT_EQUIPPED) as CosmeticSlot[]) {
        const id = parsed.equipped?.[slot];
        const c = COSMETICS.find((x) => x.id === id && x.slot === slot);
        if (c && (c.cost === 0 || data.owned.includes(c.id))) data.equipped[slot] = c.id;
      }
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
