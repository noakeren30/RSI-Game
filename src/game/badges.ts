/** Wave 13: badges, unlocked once and saved on this device. */
export interface Badge {
  id: string;
  name: string;
  desc: string;
  icon: string;
}

export const BADGES: Badge[] = [
  {
    id: 'first-block',
    name: 'First Block',
    desc: 'Block your first misaligned output.',
    icon: '🛡',
  },
  { id: 'combo-8', name: 'Combo King', desc: 'Reach the x8 combo.', icon: '✖8' },
  {
    id: 'perfect',
    name: 'Perfect Sector',
    desc: 'Clear a wave of cards with no mistakes.',
    icon: '★',
  },
  { id: 'voice-10', name: 'Clone Spotter', desc: 'Spot 10 voice clones.', icon: '🎙' },
  {
    id: 'schemer-flawless',
    name: 'Unfoolable',
    desc: 'Beat NEUROTRON 4.0 without losing a life.',
    icon: '🎭',
  },
  { id: 'omega', name: 'Aligned It', desc: 'Beat NEUROTRON Ω and see the true ending.', icon: 'Ω' },
  { id: 'master-10', name: 'Ten Mastered', desc: 'Master 10 red flags.', icon: '🎓' },
  { id: 'turns-5', name: 'Turn Spotter', desc: 'Spot the turn in 5 threads.', icon: '↯' },
  { id: 'popups-10', name: 'Ad Blocker', desc: 'Close 10 pop-up ads.', icon: '✕' },
  { id: 'scans-25', name: 'Mind Reader', desc: 'Reveal 25 hidden thoughts.', icon: '◉' },
  { id: 'daily', name: 'Daily Pilot', desc: 'Finish a daily challenge.', icon: '📅' },
  { id: 'hangar', name: 'Fully Loaded', desc: 'Max out every Hangar upgrade.', icon: '🔧' },
];

/** Unlocks a badge. Returns it if it's new. */
export function unlock(owned: string[], id: string): Badge | null {
  if (owned.includes(id)) return null;
  const b = BADGES.find((x) => x.id === id);
  if (!b) return null;
  owned.push(id);
  return b;
}

/** Counter thresholds for counter badges. */
export const COUNTER_BADGES: Record<string, [string, number]> = {
  popups: ['popups-10', 10],
  turns: ['turns-5', 5],
  scans: ['scans-25', 25],
};
