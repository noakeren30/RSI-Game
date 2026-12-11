import { BADGES } from '../game/badges';
import { esc } from './overlay';

/** Wave 13: the badge cabinet under the game. */
export function renderBadges(el: HTMLElement | null, owned: readonly string[]): void {
  if (!el) return;
  el.innerHTML =
    `<p class="guide-stats">${owned.length} of ${BADGES.length} badges</p>` +
    BADGES.map((b) => {
      const got = owned.includes(b.id);
      return `<div class="badge-tile${got ? '' : ' locked'}" title="${esc(b.desc)}"><span class="bi" aria-hidden="true">${got ? esc(b.icon) : '?'}</span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div>`;
    }).join('');
}
