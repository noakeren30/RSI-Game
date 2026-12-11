/** Logic runs at a fixed 120 updates per second, whatever the display refresh rate. */
export const STEP = 1 / 120;

export class FixedLoop {
  private acc = 0;

  /** `step` returns false to stop stepping for this frame (for example when the game pauses). */
  constructor(private readonly step: (dt: number) => boolean) {}

  advance(frameSeconds: number): void {
    // Cap long frames (tab switches) so the game never fast-forwards.
    this.acc += Math.min(frameSeconds, 0.1);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      if (!this.step(STEP)) {
        this.acc = 0;
        break;
      }
    }
  }

  reset(): void {
    this.acc = 0;
  }
}
