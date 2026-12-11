import { ENEMIES, ENEMY_ORDER, type EnemyKind } from '../game/malware';
import { esc } from './overlay';

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

/** 80s trading cards for every enemy met, saved between visits. Locked ones show "???". */
export function renderEnemyFiles(el: HTMLElement | null, met: readonly string[]): void {
  if (!el) return;
  el.innerHTML = ENEMY_ORDER.map((k: EnemyKind, i) => {
    const e = ENEMIES[k];
    const no = String(i + 1).padStart(3, '0');
    if (!met.includes(k))
      return `<article class="file locked" aria-label="Locked enemy file"><span class="no">#${no}</span><div class="art">?</div><h3>???</h3><p>Meet this enemy in the game to unlock its file.</p></article>`;
    return `<article class="file" style="--c:${hex(e.colour)}">
      <span class="no">#${no}</span>
      <div class="art" aria-hidden="true"></div>
      <h3>${esc(e.name)}</h3>
      <p>${esc(e.blurb)}</p>
      <dl><dt>Speed</dt><dd aria-label="${e.speed} of 5">${stars(e.speed)}</dd><dt>Danger</dt><dd aria-label="${e.danger} of 5">${stars(e.danger)}</dd></dl>
      <p class="lesson"><b>Real world:</b> ${esc(e.lesson)}</p>
    </article>`;
  }).join('');
}
