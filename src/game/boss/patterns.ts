import type { BossDef } from '../../../content/schema';
import type { Boss, World } from '../world';
import { bossRadii } from './boss';

type Pattern = BossDef['pattern'];

/** Fires one attack and returns the seconds until the next one. */
export function fireAttack(boss: Boss, pattern: Pattern, world: World): number {
  const [, ry] = bossRadii(world.W);
  const late = world.wave > 5 ? 1.1 : 1;
  const v = late * world.diff.bossShotSpeed;
  let delay: number;

  switch (pattern) {
    case 'hook':
      world.shots.push({
        x: boss.x,
        y: boss.y + ry + 30,
        vx: 0,
        vy: 240 * v,
        kind: 'hook',
        phase: 0,
      });
      delay = 1.3;
      break;
    case 'spread':
      for (let i = -2; i <= 2; i++) {
        const a = Math.PI / 2 + i * 0.3;
        world.shots.push({
          x: boss.x,
          y: boss.y + ry,
          vx: Math.cos(a) * 190 * v,
          vy: Math.sin(a) * 190 * v,
          kind: 'coin',
          phase: 0,
        });
      }
      delay = 1.9;
      break;
    case 'aimed': {
      const dx = world.player.x - boss.x;
      const dy = world.player.y - boss.y;
      const d = Math.hypot(dx, dy) || 1;
      world.shots.push({
        x: boss.x,
        y: boss.y + ry,
        vx: (dx / d) * 240 * v,
        vy: (dy / d) * 240 * v,
        kind: 'code',
        phase: world.rng.range(0, 6),
      });
      delay = 1.15;
      break;
    }
    case 'hydra': {
      const cycle: Pattern[] = ['hook', 'spread', 'aimed'];
      fireAttack(boss, cycle[boss.phase++ % cycle.length], world);
      delay = 1.0;
      break;
    }
  }
  return (delay / late) * world.diff.bossAttackInterval;
}
