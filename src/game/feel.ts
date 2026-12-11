/**
 * Control and weapon "feel" tuning. Kept in one place so playtests can tweak it.
 * Speeds are px/s, accelerations px/s², times in seconds.
 */
export const FEEL = {
  /** Keyboard top speed. */
  maxSpeed: 430,
  /** How fast the ship reaches top speed (about 0.13 s). */
  accel: 3300,
  /** Extra braking when reversing or letting go, so the ship stops crisply. */
  brake: 4200,
  /** Pointer/touch: the ship chases the finger, faster the further away it is. */
  pointerGain: 12,
  pointerMaxSpeed: 620,
  bulletSpeed: 760,
  fireCooldown: 0.2,
  doubleShotCooldown: 0.13,
  /** Seconds the whole simulation freezes on big hits (hit-stop). */
  hitStop: {
    threatBlocked: 0.05,
    bossCracked: 0.08,
    playerHit: 0.1,
    bossDefeated: 0.2,
  },
} as const;
