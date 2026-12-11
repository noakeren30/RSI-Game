/**
 * Wave 14: gamepad support (standard mapping).
 * Stick or d-pad flies, A or RT fires, X, LB or LT scans, Start pauses, A presses the
 * main button on menus. Read once per frame; nothing is sent anywhere.
 */
export interface PadState {
  left: boolean;
  right: boolean;
  fire: boolean;
  scan: boolean;
  /** B: hold to slow time (when that option is on). */
  slow: boolean;
  /** Pressed this frame (edges), for menus and pause. */
  startPressed: boolean;
  aPressed: boolean;
  connected: boolean;
}

const DEAD = 0.35;
const EMPTY: PadState = {
  left: false,
  right: false,
  fire: false,
  scan: false,
  slow: false,
  startPressed: false,
  aPressed: false,
  connected: false,
};

export class Pad {
  private prevA = false;
  private prevStart = false;

  poll(): PadState {
    const pads =
      typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const p = [...pads].find((x): x is Gamepad => !!x && x.connected);
    if (!p) {
      this.prevA = this.prevStart = false;
      return EMPTY;
    }
    const b = (i: number) => !!p.buttons[i]?.pressed;
    const x = p.axes[0] ?? 0;
    const a = b(0);
    const start = b(9);
    const s: PadState = {
      left: x < -DEAD || b(14),
      right: x > DEAD || b(15),
      fire: a || b(7),
      scan: b(2) || b(4) || b(6),
      slow: b(1),
      aPressed: a && !this.prevA,
      startPressed: start && !this.prevStart,
      connected: true,
    };
    this.prevA = a;
    this.prevStart = start;
    return s;
  }
}

/** Short rumble on phones that support it. Off when screen shake is off. */
export function buzz(pattern: number | number[], enabled: boolean): void {
  if (!enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
  // Browsers refuse vibration (and log a warning) until the player has tapped the page.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* Some browsers block vibration without a tap first. */
  }
}
