import {
  COSMETICS,
  nextCost,
  UPGRADE_ORDER,
  UPGRADES,
  type CosmeticSlot,
  type Levels,
  type UpgradeId,
} from '../game/hangar';
import { esc, type Overlay } from './overlay';

export interface HangarState {
  credits: number;
  upgrades: Levels;
  owned: string[];
  equipped: Record<CosmeticSlot, string>;
}

export interface HangarActions {
  buyUpgrade(id: UpgradeId): boolean;
  buyCosmetic(id: string): boolean;
  equip(id: string): void;
  back(): void;
}

const SLOT_NAMES: Record<CosmeticSlot, string> = {
  paint: 'Paint job',
  trail: 'Flame trail',
  bezel: 'Cabinet bezel',
};
const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

/** The Hangar screen: spend Compute Credits on capped upgrades and cosmetics. */
export function hangarScreen(ov: Overlay, st: HangarState, act: HangarActions, lockMs = 400): void {
  const paint = COSMETICS.find((c) => c.id === st.equipped.paint)?.colour ?? 0x05d9e8;
  const trail = COSMETICS.find((c) => c.id === st.equipped.trail)?.colour ?? 0xff2a6d;

  const upgrades = UPGRADE_ORDER.map((id) => {
    const u = UPGRADES[id];
    const lvl = st.upgrades[id];
    const cost = nextCost(id, lvl);
    const pips = u.costs.map((_, i) => `<i class="pip${i < lvl ? ' on' : ''}"></i>`).join('');
    const btn =
      cost === null
        ? '<span class="maxed">MAX</span>'
        : `<button class="buy" data-up="${id}" ${st.credits < cost ? 'aria-disabled="true"' : ''}>${cost} ¢</button>`;
    return `<li><div><strong>${esc(u.name)}</strong> <span class="pips" aria-label="Level ${lvl} of ${u.costs.length}">${pips}</span><small>${esc(u.perLevel)}</small></div>${btn}</li>`;
  }).join('');

  const cosmetics = (Object.keys(SLOT_NAMES) as CosmeticSlot[])
    .map((slot) => {
      const items = COSMETICS.filter((c) => c.slot === slot)
        .map((c) => {
          const owned = c.cost === 0 || st.owned.includes(c.id);
          const on = st.equipped[slot] === c.id;
          const swatch =
            c.colour !== undefined
              ? `<span class="swatch" style="background:${hex(c.colour)}"></span>`
              : `<span class="swatch bezel-${c.id}"></span>`;
          const label = on ? 'On' : owned ? 'Use' : `${c.cost} ¢`;
          const attr = owned ? `data-eq="${c.id}"` : `data-cos="${c.id}"`;
          const dis = !owned && st.credits < c.cost ? 'aria-disabled="true"' : '';
          return `<button class="cos${on ? ' on' : ''}" ${attr} ${dis} aria-pressed="${on}">${swatch}<span>${esc(c.name)}</span><em>${label}</em></button>`;
        })
        .join('');
      return `<h3 class="hh">${SLOT_NAMES[slot]}</h3><div class="cosrow">${items}</div>`;
    })
    .join('');

  ov.show(
    `<p class="kicker">Oversight Corps hangar</p>
    <h2>Hangar</h2>
    <canvas id="hangar-ship" width="220" height="150" aria-label="Your ship"></canvas>
    <p class="credits">Compute Credits: <strong>${st.credits} ¢</strong></p>
    <p class="hint">Earn credits every run. Upgrades are capped, so skill still wins.</p>
    <h3 class="hh">Upgrades</h3>
    <ul class="upgrades">${upgrades}</ul>
    ${cosmetics}
    <button id="hangar-back" class="start">Back</button>`,
    lockMs,
    '#hangar-back',
  );

  const refresh = () => hangarScreen(ov, st, act, 0);
  ov.on('[data-up]', (el) => {
    if (act.buyUpgrade(el.dataset.up as UpgradeId)) refresh();
  });
  ov.on('[data-cos]', (el) => {
    if (act.buyCosmetic(el.dataset.cos!)) refresh();
  });
  ov.on('[data-eq]', (el) => {
    act.equip(el.dataset.eq!);
    refresh();
  });
  ov.on('#hangar-back', () => {
    stopSpin();
    act.back();
  });
  spinShip(document.getElementById('hangar-ship') as HTMLCanvasElement | null, paint, trail);
}

// ------------------------------------------------------------ spinning wireframe ship

// A low-poly delta-wing fighter: nose, wing tips, tail, top fin, belly.
// prettier-ignore
const V: [number, number, number][] = [
  [0, 0, 1.4], [-1.1, 0, -0.6], [1.1, 0, -0.6], [0, 0, -0.9],
  [0, 0.45, -0.5], [0, -0.2, -0.3], [-0.35, 0, -0.75], [0.35, 0, -0.75],
];
// prettier-ignore
const E: [number, number][] = [
  [0, 1], [0, 2], [1, 3], [2, 3], [0, 4], [3, 4], [1, 4], [2, 4],
  [0, 5], [1, 5], [2, 5], [3, 5], [6, 7],
];
let raf = 0;
function stopSpin(): void {
  cancelAnimationFrame(raf);
  raf = 0;
}

function spinShip(cv: HTMLCanvasElement | null, paint: number, trail: number): void {
  stopSpin();
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw = (ms: number) => {
    if (!cv.isConnected) return stopSpin();
    const a = still ? 0.7 : ms / 1400;
    const tilt = 0.45;
    const { width: W, height: H } = cv;
    ctx.clearRect(0, 0, W, H);
    // Retro floor grid.
    ctx.strokeStyle = 'rgba(177,74,237,0.35)';
    ctx.lineWidth = 1;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 12, H * 0.78);
      ctx.lineTo(W / 2 + i * 40, H);
      ctx.stroke();
    }
    const pts = V.map(([x, y, z]) => {
      const rx = x * Math.cos(a) - z * Math.sin(a);
      const rz = x * Math.sin(a) + z * Math.cos(a);
      const ry = y * Math.cos(tilt) - rz * Math.sin(tilt);
      const d = 3.2 + y * Math.sin(tilt) + rz * Math.cos(tilt);
      return [W / 2 + (rx / d) * 190, H * 0.48 - (ry / d) * 190] as const;
    });
    ctx.shadowColor = hex(paint);
    ctx.shadowBlur = 10;
    ctx.strokeStyle = hex(paint);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [i, j] of E) {
      ctx.moveTo(...pts[i]);
      ctx.lineTo(...pts[j]);
    }
    ctx.stroke();
    // Engine flame at the tail.
    ctx.shadowColor = hex(trail);
    ctx.fillStyle = hex(trail);
    ctx.beginPath();
    ctx.arc(...pts[3], 4 + Math.sin(ms / 60) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (!still) raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
}
