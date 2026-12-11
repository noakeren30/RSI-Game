import type { Message } from '../../content/schema';
import { esc } from './overlay';

/** The list of red flags met this session, shown under the game. */
export class FieldGuide {
  private readonly seen = new Map<string, Message>();

  constructor(private readonly el: HTMLElement) {}

  get size(): number {
    return this.seen.size;
  }

  add(msg: Message): void {
    if (!msg.threat || this.seen.has(msg.concept)) return;
    this.seen.set(msg.concept, msg);
    this.el.innerHTML = [...this.seen.values()]
      .map((m) => `<li><b>${esc(m.label)}</b><br>${esc(m.lesson)}</li>`)
      .join('');
  }
}
