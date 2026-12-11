/** DOM overlay shown over the game for menus and cards. */
export const esc = (s: string): string =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

export class Overlay {
  constructor(
    private readonly root: HTMLElement,
    private readonly box: HTMLElement,
  ) {}

  /**
   * Shows content. Buttons stay disabled for `lockMs`, so a held fire key or a tap
   * from gameplay can't skip a lesson by accident.
   */
  show(html: string, lockMs = 700, focus = 'button'): HTMLElement {
    this.root.hidden = false;
    this.box.innerHTML = html;
    this.box.scrollTop = 0;
    // Wave 14: a quick CRT wipe between screens.
    this.box.classList.remove('wipe');
    void this.box.offsetWidth;
    this.box.classList.add('wipe');
    const buttons = [...this.box.querySelectorAll('button')];
    if (lockMs > 0) buttons.forEach((b) => (b.disabled = true));
    setTimeout(() => {
      buttons.forEach((b) => (b.disabled = false));
      this.box.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    }, lockMs);
    return this.box;
  }

  hide(): void {
    this.root.hidden = true;
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  on(selector: string, fn: (el: HTMLElement) => void): void {
    this.box.querySelectorAll<HTMLElement>(selector).forEach((el) => (el.onclick = () => fn(el)));
  }
}
