import type { BossDef } from '../../../content/schema';
import type { Boss } from '../world';

/** Boss body radii scale with screen width so it fits on phones. */
export function bossRadii(W: number): [number, number] {
  const rx = Math.min(80, W * 0.2);
  return [rx, rx * 0.5];
}

/** Resting height of the boss. Leaves room for its health bar and name above it. */
export const BOSS_REST_Y = 150;

export function createBoss(def: BossDef, health: number, W: number): Boss {
  return {
    def,
    hp: health,
    max: health,
    x: W / 2,
    y: -120,
    t: 0,
    attackTimer: 2.2,
    cardTimer: 3.5,
    exposed: 0,
    flash: 0,
    dying: 0,
    phase: 0,
    bonus: 0,
    stage: 0,
    warn: 0,
    fakeDead: 0,
    deadHits: 0,
    face: 0,
    cycle: 0,
    launches: 0,
    say: null,
  };
}
