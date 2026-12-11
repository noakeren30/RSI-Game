/** 80s neon palette shared by the WebGL renderer. CSS mirrors it in app.css. */
export const PAL = {
  night: 0x0d0221,
  dusk: 0x2b0b4f,
  floor: 0x12042b,
  magenta: 0xff2a6d,
  cyan: 0x05d9e8,
  yellow: 0xf9c80e,
  purple: 0xb14aed,
  orange: 0xff6c11,
  ink: 0xd1f7ff,
  dim: 0x8a7fb0,
  panel: 0x1a0b3d,
  white: 0xffffff,
} as const;

export const FONT_PIXEL = '"Press Start 2P", monospace';
export const FONT_TERMINAL = 'VT323, monospace';

export const hex = (css: string): number => parseInt(css.replace('#', ''), 16);

/** Mixes two colours; t = 0 gives a, t = 1 gives b. */
export function mix(a: number, b: number, t: number): number {
  const ch = (c: number, s: number) => (c >> s) & 255;
  const m = (s: number) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * t) << s;
  return m(16) | m(8) | m(0);
}

/**
 * Wave 18: colours that carry meaning (good/bad call, allow/deny, reliable/unreliable).
 * Text and icons always say it too, so colour is never the only signal. The colour-blind
 * option swaps green/pink for blue/orange, which most colour-blind players can tell apart.
 */
export const MEANING = { good: 0x39ff14, bad: 0xff2a6d };
export function setColourBlind(on: boolean): void {
  MEANING.good = on ? 0x3fa9ff : 0x39ff14;
  MEANING.bad = on ? 0xff9f1c : 0xff2a6d;
}
