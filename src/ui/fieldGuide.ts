import type { Message } from '../../content/schema';
import { level, type Mastery, type MasteryLevel } from '../game/mastery';
import { esc } from './overlay';

const SECTOR_NAMES: Record<string, string> = {
  'boot-sequence': 'Boot Sequence: everyday cyber safety',
  'social-engine': 'Social Engine: scams and fakes',
  'privacy-station': 'Privacy Station: permissions and your data',
  'social-signal': 'Social Signal: fake accounts, bullying and hoaxes',
  'truth-engine': 'Truth Engine: AI mistakes, sources and fakes',
  'agent-mode': 'Agent Mode: AI agents and their tools',
  strategist: 'Strategist: alignment failures',
};
const BADGE: Record<MasteryLevel, string> = {
  new: '',
  seen: '<span class="badge seen" title="Seen">SEEN</span>',
  practise: '<span class="badge practise" title="Practise this one">PRACTISE</span>',
  mastered: '<span class="badge mastered" title="Mastered: 3 right in a row">★ MASTERED</span>',
};

/**
 * Wave 11 field guide: every red flag you've met, saved between visits, grouped by
 * sector, with mastery badges, search and a printable view.
 */
export class FieldGuide {
  /** One representative red-flag card per concept. */
  private readonly flags = new Map<string, Message>();
  private mastery: Mastery = {};
  private query = '';

  constructor(
    private readonly el: HTMLElement,
    messages: readonly Message[],
    search: HTMLInputElement | null,
    print: HTMLElement | null,
  ) {
    for (const m of messages)
      if (m.threat && !this.flags.has(m.concept)) this.flags.set(m.concept, m);
    search?.addEventListener('input', () => {
      this.query = search.value.trim().toLowerCase();
      this.render();
    });
    print?.addEventListener('click', () => {
      document.body.classList.add('print-guide');
      window.print();
      setTimeout(() => document.body.classList.remove('print-guide'), 500);
    });
  }

  /** Red flags met so far. */
  get size(): number {
    return [...this.flags.keys()].filter((c) => level(this.mastery[c]) !== 'new').length;
  }

  label(concept: string): string {
    return this.flags.get(concept)?.label ?? concept;
  }

  update(mastery: Mastery): void {
    this.mastery = mastery;
    this.render();
  }

  private render(): void {
    const met = [...this.flags.entries()].filter(([c]) => level(this.mastery[c]) !== 'new');
    if (!met.length) {
      this.el.innerHTML = '<p class="empty">Red flags you meet in the game are saved here.</p>';
      return;
    }
    const q = this.query;
    const shown = met.filter(
      ([, m]) => !q || `${m.label} ${m.lesson} ${m.concept}`.toLowerCase().includes(q),
    );
    const groups = new Map<string, [string, Message][]>();
    for (const e of shown) groups.set(e[1].sector, [...(groups.get(e[1].sector) ?? []), e]);
    const mastered = met.filter(([c]) => level(this.mastery[c]) === 'mastered').length;
    this.el.innerHTML =
      `<p class="guide-stats">${met.length} of ${this.flags.size} red flags found · ${mastered} mastered</p>` +
      (shown.length
        ? [...groups.entries()]
            .map(
              ([sector, items]) =>
                `<h3 class="guide-cat">${esc(SECTOR_NAMES[sector] ?? sector)}</h3><ul class="guide-list">${items
                  .map(
                    ([c, m]) =>
                      `<li><b>${esc(m.label)}</b> ${BADGE[level(this.mastery[c])]}<br>${esc(m.lesson)}</li>`,
                  )
                  .join('')}</ul>`,
            )
            .join('')
        : `<p class="empty">No red flags match “${esc(q)}”.</p>`);
  }
}
