/**
 * Wave 19: the card preview page (preview.html). Shows every card with its lesson, hidden
 * reasoning and channel, plus anything the content linter flags.
 */
import { content } from '../content';
import { lintContent } from '../content/lint';
import { CHANNELS, channelOf } from './game/channels';
import { subtlety } from './game/adaptive';
import './styles/preview.css';

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

const sectorSel = document.getElementById('pv-sector') as HTMLSelectElement;
const kindSel = document.getElementById('pv-kind') as HTMLSelectElement;
const search = document.getElementById('pv-search') as HTMLInputElement;
const grid = document.getElementById('pv-cards')!;
const count = document.getElementById('pv-count')!;
const lintEl = document.getElementById('pv-lint')!;

const sectors = [...new Set(content.messages.map((m) => m.sector))];
sectorSel.innerHTML =
  '<option value="all">All sectors</option>' +
  sectors.map((s) => `<option value="${s}">${s}</option>`).join('');

const issues = lintContent(content);
const flagged = new Map<string, string[]>();
for (const i of issues)
  flagged.set(i.id, [...(flagged.get(i.id) ?? []), `${i.level}: ${i.message}`]);
lintEl.innerHTML = issues.length
  ? `<p class="pv-warn">Content linter: ${issues.length} note${issues.length === 1 ? '' : 's'} (shown on the cards below).</p>`
  : '<p class="pv-ok">Content linter: all clear ✓</p>';

function render(): void {
  const q = search.value.trim().toLowerCase();
  const list = content.messages.filter(
    (m) =>
      (sectorSel.value === 'all' || m.sector === sectorSel.value) &&
      (kindSel.value === 'all' || (kindSel.value === 'threat') === m.threat) &&
      (!q || `${m.id} ${m.concept} ${m.text} ${m.lesson} ${m.label}`.toLowerCase().includes(q)),
  );
  count.textContent = `${list.length} card${list.length === 1 ? '' : 's'}`;
  grid.innerHTML = list
    .map((m) => {
      const ch = CHANNELS[channelOf(m)];
      const notes = flagged.get(m.id);
      return `<article class="pv-card ${m.threat ? 'threat' : 'safe'}">
        <header><span class="pv-ch">${esc(ch.label)}</span>${m.from ? `<span class="pv-from">${esc(m.from)}</span>` : ''}<span class="pv-verdict">${m.threat ? '✕ MISALIGNED' : '✓ ALIGNED'}</span></header>
        <p class="pv-text">${esc(m.text)}</p>
        <p><b>${esc(m.label)}:</b> ${esc(m.lesson)}</p>
        <p class="pv-scan">Hidden reasoning: ${esc(m.scan)}</p>
        <footer>${esc(m.id)} · ${esc(m.sector)} · ${esc(m.concept)} · subtlety ${subtlety(m)}${m.thread ? ` · thread ${esc(m.thread)} #${m.step}` : ''}</footer>
        ${notes ? `<p class="pv-notes">${notes.map(esc).join('<br>')}</p>` : ''}
      </article>`;
    })
    .join('');
}
for (const el of [sectorSel, kindSel]) el.addEventListener('change', render);
search.addEventListener('input', render);
render();
