import type { Input } from '../game/game';

/** Keyboard plus press-and-drag pointer input, mapped to the game's Input shape. */
export class InputState implements Input {
  left = false;
  right = false;
  fire = false;
  pointerX: number | null = null;
  /** Hold S, Shift or the on-screen SCAN button. */
  scan = false;
  /** Wave 18: hold Z (or the SLOW button) to slow time, when that option is on. */
  slow = false;
  enabled = false;

  constructor(
    private readonly surface: HTMLElement,
    private readonly gameWidth: () => number,
  ) {
    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('blur', () => this.clear());
    surface.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      this.pointerX = this.toGameX(e.clientX);
      surface.setPointerCapture(e.pointerId);
    });
    surface.addEventListener('pointermove', (e) => {
      if (this.pointerX !== null) this.pointerX = this.toGameX(e.clientX);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) {
      surface.addEventListener(type, () => (this.pointerX = null));
    }
  }

  clear(): void {
    this.left = this.right = this.fire = this.scan = this.slow = false;
    this.pointerX = null;
  }

  private toGameX(clientX: number): number {
    const r = this.surface.getBoundingClientRect();
    return (clientX - r.left) * (this.gameWidth() / r.width);
  }

  private key(e: KeyboardEvent, down: boolean): void {
    if (!this.enabled) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) e.preventDefault();
    if (k === 'ArrowLeft' || k === 'a') this.left = down;
    if (k === 'ArrowRight' || k === 'd') this.right = down;
    if (k === ' ') this.fire = down;
    if (k === 's' || k === 'Shift') this.scan = down;
    if (k === 'z') this.slow = down;
  }
}
