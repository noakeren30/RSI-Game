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
  /** The reasoning scanner (Wave 4). Energy is 0–1. */
  scan: {
    /** Energy used per second while the beam is on (a full bar lasts 2 s). */
    drain: 0.5,
    /** Energy regained per second once the beam is off... */
    recharge: 0.2,
    /** ...after this many seconds. */
    rechargeDelay: 0.6,
    /** Seconds of beam on a card to reveal its hidden reasoning. */
    revealTime: 0.35,
    /** Scanned cards fall at this fraction of their speed. */
    slow: 0.3,
    /** How far up the beam reaches, in px. Upgradable in Wave 6. */
    range: 560,
  },
  /** Seconds the whole simulation freezes on big hits (hit-stop). */
  hitStop: {
    threatBlocked: 0.05,
    bossCracked: 0.08,
    playerHit: 0.1,
    bossDefeated: 0.2,
  },
} as const;
