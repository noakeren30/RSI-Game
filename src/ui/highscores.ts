import { cleanInitials, cycleChar } from '../game/highscores';
import type { ScoreEntry } from '../storage/save';
import { esc, type Overlay } from './overlay';

const fmt = (n: number) => n.toLocaleString('en-US');
const ORD = ['1ST', '2ND', '3RD', '4TH', '5TH'];

/** Arcade high-score table. The entry at `highlight` (1-based) blinks. */
export function scoreTable(entries: readonly ScoreEntry[], title: string, highlight = 0): string {
  if (!entries.length)
    return `<div class="scores"><p class="scores-title">${esc(title)}</p><p class="scores-empty">No scores yet. Be the first!</p></div>`;
  const rows = entries
    .map(
      (e, i) =>
        `<tr class="${i + 1 === highlight ? 'me' : ''}"><td>${ORD[i] ?? i + 1}</td><td class="num">${fmt(e.score)}</td><td class="ini">${esc(e.initials.replace(/ /g, '·'))}</td><td>${e.wave ? `W${e.wave}` : '–'}</td></tr>`,
    )
    .join('');
  return `<div class="scores"><p class="scores-title">${esc(title)}</p><table><thead><tr><th>Rank</th><th>Score</th><th>Name</th><th>Wave</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/**
 * Arcade initials entry: type letters, or use ▲/▼ to change the current letter and
 * ◀/▶ to move. Enter (or the button) confirms.
 */
export function initialsScreen(
  ov: Overlay,
  opts: { score: number; rank: number; start: string },
  onDone: (initials: string) => void,
): void {
  let chars = cleanInitials(opts.start).split('');
  let slot = 0;
  const box = ov.show(
    `<p class="kicker">Rank ${ORD[opts.rank - 1] ?? opts.rank}</p>
    <h2 class="hot">NEW HI-SCORE!</h2>
    <p class="big-score">${fmt(opts.score)}</p>
    <p>Enter your initials, pilot.</p>
    <div class="initials" role="group" aria-label="Your initials">
      ${[0, 1, 2]
        .map(
          (i) => `<div class="slot" data-i="${i}">
            <button type="button" class="arrow" data-i="${i}" data-d="1" aria-label="Next letter for initial ${i + 1}">▲</button>
            <span class="char" aria-live="polite"></span>
            <button type="button" class="arrow" data-i="${i}" data-d="-1" aria-label="Previous letter for initial ${i + 1}">▼</button>
          </div>`,
        )
        .join('')}
    </div>
    <button id="go" class="start">Enter</button>
    <p class="keys">Type letters · <kbd>▲</kbd><kbd>▼</kbd> change · <kbd>◀</kbd><kbd>▶</kbd> move · <kbd>ENTER</kbd> done</p>`,
    700,
    '#go',
  );
  const draw = () => {
    box.querySelectorAll<HTMLElement>('.slot').forEach((el, i) => {
      el.classList.toggle('on', i === slot);
      el.querySelector('.char')!.textContent = chars[i] === ' ' ? '·' : chars[i];
    });
  };
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    removeEventListener('keydown', onKey, true);
    onDone(chars.join(''));
  };
  const onKey = (e: KeyboardEvent) => {
    if (box.querySelector('#go')?.hasAttribute('disabled')) return;
    // Capture phase: these keys belong to this screen, not to mute/pause/CRT shortcuts.
    e.stopImmediatePropagation();
    const k = e.key;
    if (/^[a-zA-Z0-9]$/.test(k)) {
      chars[slot] = k.toUpperCase();
      slot = Math.min(2, slot + 1);
    } else if (k === 'Backspace') {
      if (chars[slot] === ' ' && slot > 0) slot--;
      chars[slot] = ' ';
    } else if (k === 'ArrowUp') chars[slot] = cycleChar(chars[slot], 1);
    else if (k === 'ArrowDown') chars[slot] = cycleChar(chars[slot], -1);
    else if (k === 'ArrowLeft') slot = Math.max(0, slot - 1);
    else if (k === 'ArrowRight') slot = Math.min(2, slot + 1);
    else if (k === 'Enter') {
      e.preventDefault();
      finish();
      return;
    } else return;
    e.preventDefault();
    draw();
  };
  addEventListener('keydown', onKey, true);
  box.querySelectorAll<HTMLButtonElement>('.arrow').forEach((b) =>
    b.addEventListener('click', () => {
      slot = Number(b.dataset.i);
      chars[slot] = cycleChar(chars[slot], Number(b.dataset.d) as 1 | -1);
      draw();
    }),
  );
  box.querySelectorAll<HTMLElement>('.char').forEach((c, i) =>
    c.addEventListener('click', () => {
      slot = i;
      draw();
    }),
  );
  ov.on('#go', finish);
  chars = chars.map((c) => (c === ' ' ? 'A' : c));
  draw();
}
