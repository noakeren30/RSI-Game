/**
 * The Hangar (Wave 6): Compute Credits earned per run buy capped ship upgrades and
 * cosmetics. Caps keep skill ahead of grinding; a full upgrade set is ~450 credits,
 * about 12–13 decent runs.
 */
export type UpgradeId = 'hull' | 'scanner' | 'hitl' | 'start';

export interface UpgradeDef {
  name: string;
  /** What each level gives. */
  perLevel: string;
  /** Cost of each level, in order. Its length is the cap. */
  costs: number[];
}

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  hull: { name: 'Reinforced hull', perLevel: '+1 starting life', costs: [40, 80] },
  scanner: { name: 'Scanner array', perLevel: '+20% scan range and recharge', costs: [30, 60, 90] },
  hitl: { name: 'Human-in-the-Loop', perLevel: '+1.5 s of slow time', costs: [30, 60] },
  start: { name: 'Launch bubble', perLevel: 'Start every run with a Firewall Bubble', costs: [60] },
};
export const UPGRADE_ORDER: UpgradeId[] = ['hull', 'scanner', 'hitl', 'start'];

export type CosmeticSlot = 'paint' | 'trail' | 'bezel';
export interface Cosmetic {
  id: string;
  slot: CosmeticSlot;
  name: string;
  cost: number;
  /** Paint and trail colours. */
  colour?: number;
}

export const COSMETICS: Cosmetic[] = [
  { id: 'paint-cyan', slot: 'paint', name: 'Factory cyan', cost: 0, colour: 0x05d9e8 },
  { id: 'paint-pink', slot: 'paint', name: 'Hot pink', cost: 25, colour: 0xff2a6d },
  { id: 'paint-gold', slot: 'paint', name: 'Arcade gold', cost: 35, colour: 0xf9c80e },
  { id: 'paint-green', slot: 'paint', name: 'Terminal green', cost: 35, colour: 0x7dff6a },
  { id: 'trail-magenta', slot: 'trail', name: 'Magenta flame', cost: 0, colour: 0xff2a6d },
  { id: 'trail-cyan', slot: 'trail', name: 'Ice flame', cost: 20, colour: 0x05d9e8 },
  { id: 'trail-gold', slot: 'trail', name: 'Solar flame', cost: 20, colour: 0xf9c80e },
  { id: 'trail-purple', slot: 'trail', name: 'Ultraviolet', cost: 30, colour: 0xb14aed },
  { id: 'bezel-classic', slot: 'bezel', name: 'Classic cabinet', cost: 0 },
  { id: 'bezel-chrome', slot: 'bezel', name: 'Chrome', cost: 30 },
  { id: 'bezel-wood', slot: 'bezel', name: 'Wood-grain', cost: 30 },
  { id: 'bezel-sunset', slot: 'bezel', name: 'Sunset neon', cost: 40 },
];
export const DEFAULT_EQUIPPED: Record<CosmeticSlot, string> = {
  paint: 'paint-cyan',
  trail: 'trail-magenta',
  bezel: 'bezel-classic',
};

export type Levels = Record<UpgradeId, number>;
export const NO_UPGRADES: Levels = { hull: 0, scanner: 0, hitl: 0, start: 0 };

/** Credits for one finished run. */
export function creditsForRun(score: number, bosses: number, wave: number): number {
  return Math.floor(Math.max(0, score) / 1000) + bosses * 5 + Math.max(0, wave);
}

/** Cost of the next level, or null at the cap. */
export function nextCost(id: UpgradeId, level: number): number | null {
  return UPGRADES[id].costs[level] ?? null;
}

/** Buys one level if affordable. Returns the new credits and levels, or null. */
export function buyUpgrade(
  id: UpgradeId,
  credits: number,
  levels: Levels,
): { credits: number; levels: Levels } | null {
  const cost = nextCost(id, levels[id]);
  if (cost === null || credits < cost) return null;
  return { credits: credits - cost, levels: { ...levels, [id]: levels[id] + 1 } };
}

/** What a run starts with, from upgrade levels. Used by Game.newRun. */
export interface Loadout {
  extraLives: number;
  scanBoost: number;
  hitlBonus: number;
  startBubble: boolean;
}
export const BASE_LOADOUT: Loadout = {
  extraLives: 0,
  scanBoost: 1,
  hitlBonus: 0,
  startBubble: false,
};

export function loadoutFor(levels: Levels): Loadout {
  return {
    extraLives: levels.hull,
    scanBoost: 1 + 0.2 * levels.scanner,
    hitlBonus: 1.5 * levels.hitl,
    startBubble: levels.start > 0,
  };
}

/** The cheapest thing still to buy (upgrades first), for "next up" hints. */
export function nextGoal(
  levels: Levels,
  owned: readonly string[],
): { name: string; cost: number } | null {
  const ups = UPGRADE_ORDER.map((id) => ({
    name: `${UPGRADES[id].name} ${'I'.repeat(levels[id] + 1)}`,
    cost: nextCost(id, levels[id]),
  }))
    .filter((u): u is { name: string; cost: number } => u.cost !== null)
    .sort((a, b) => a.cost - b.cost);
  if (ups.length) return ups[0];
  const cos = COSMETICS.filter((c) => c.cost > 0 && !owned.includes(c.id)).sort(
    (a, b) => a.cost - b.cost,
  );
  return cos.length ? { name: cos[0].name, cost: cos[0].cost } : null;
}
