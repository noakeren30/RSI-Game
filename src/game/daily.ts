/**
 * Wave 13: the daily challenge. Everyone gets the same seeded run each day, always on
 * Pilot, with adaptive mode, spaced repetition and Hangar upgrades off. Scores stay local.
 */
export function dateKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** A stable 32-bit seed from the date (FNV-1a). */
export function dailySeed(key: string = dateKey()): number {
  let h = 0x811c9dc5;
  for (const c of `firewall-daily:${key}`) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h || 1;
}
