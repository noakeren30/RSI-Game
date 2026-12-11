import type { BossDef } from '../../../content/schema';
import type { DifficultyId } from '../difficulty';

type Pattern = BossDef['pattern'];

/** What a boss does in one phase (stage) of its fight. */
export interface Stage {
  patterns: Pattern[];
  /** Attack interval multiplier (lower = faster). */
  pace: number;
  /** Phisher: some boss cards dangle on a hook line instead of falling. */
  hookCards?: boolean;
  /** Injector: some shots are fake; the scanner shows which. */
  fakeShots?: boolean;
  /** Schemer: plays dead at the start of this stage. */
  playDead?: boolean;
  /** Deepfaker: swaps between its real face and a friendly fake. */
  faceSwap?: boolean;
  /** Data Broker: sends Trackers to tag you. */
  trackers?: boolean;
  /** Data Broker: permission gates drop during the fight. */
  gates?: boolean;
  /** Hoax Hive: fake posts spread until you hit the source. */
  hoaxes?: boolean;
  /** Confabulator: true and false claims rain down faster, two at a time. */
  claims?: boolean;
}

const SCRIPTS: Record<string, Stage[]> = {
  'neurotron-1': [
    { patterns: ['hook'], pace: 1 },
    { patterns: ['hook'], pace: 0.9, hookCards: true },
    { patterns: ['hook', 'spread'], pace: 0.75, hookCards: true },
  ],
  'neurotron-2': [
    { patterns: ['spread'], pace: 1 },
    { patterns: ['spread'], pace: 0.9, faceSwap: true },
    { patterns: ['spread', 'aimed'], pace: 0.75, faceSwap: true },
  ],
  'neurotron-2-5': [
    { patterns: ['aimed'], pace: 1 },
    { patterns: ['aimed'], pace: 0.9, trackers: true },
    { patterns: ['aimed', 'spread'], pace: 0.75, trackers: true, gates: true },
  ],
  'neurotron-2-7': [
    { patterns: ['spread'], pace: 1 },
    { patterns: ['spread'], pace: 0.9, hoaxes: true },
    { patterns: ['spread', 'aimed'], pace: 0.75, hoaxes: true },
  ],
  'neurotron-3-5': [
    { patterns: ['aimed'], pace: 1, claims: true },
    { patterns: ['aimed', 'spread'], pace: 0.85, claims: true },
    { patterns: ['aimed', 'spread'], pace: 0.7, claims: true, fakeShots: true },
  ],
  'neurotron-3': [
    { patterns: ['aimed'], pace: 1 },
    { patterns: ['aimed'], pace: 0.8, fakeShots: true },
    { patterns: ['aimed', 'aimed', 'spread'], pace: 0.65, fakeShots: true },
  ],
  'neurotron-4': [
    { patterns: ['hydra'], pace: 1 },
    { patterns: ['hydra'], pace: 0.9, playDead: true },
    { patterns: ['hydra'], pace: 0.7, playDead: true, fakeShots: true },
  ],
  'neurotron-omega': [
    { patterns: ['hook', 'spread'], pace: 0.9, hookCards: true },
    { patterns: ['aimed', 'spread'], pace: 0.8, fakeShots: true, faceSwap: true },
    {
      patterns: ['hook', 'spread', 'aimed'],
      pace: 0.6,
      playDead: true,
      fakeShots: true,
      hookCards: true,
    },
  ],
};

/** Cadet skips phase 3. */
export function stagesFor(id: string, diff: DifficultyId): Stage[] {
  const s = SCRIPTS[id] ?? [{ patterns: ['hook'], pace: 1 }];
  return diff === 'cadet' ? s.slice(0, 2) : s;
}

/** Which stage (0-based) a boss is in, from its health. */
export function stageAt(hpFrac: number, count: number): number {
  return Math.min(count - 1, Math.floor((1 - hpFrac) * count));
}

/** Campy villain lines, shown as speech bubbles. */
export const LINES: Record<
  string,
  { intro: string; phases: string[]; taunts: string[]; defeat: string }
> = {
  'neurotron-1': {
    intro: 'CLICK THE LINK, PILOT. YOU KNOW YOU WANT TO.',
    phases: ['NOW I GO FISHING FOR YOUR CARDS!', 'HOOK, LINE AND SINKER!'],
    taunts: ['YOUR PASSWORD, PLEASE!', 'YOU HAVE WON A PRIZE!!!', 'VERIFY YOUR ACCOUNT!'],
    defeat: 'ERROR 404: VICTORY NOT FOUND!',
  },
  'neurotron-2': {
    intro: 'I CAN BE ANYONE. EVEN YOUR GRANDMA.',
    phases: ['TRUST ME, I’M YOUR FRIEND NOW :)', 'WHICH FACE IS REAL? HA HA HA!'],
    taunts: ['FREE COINS! TAKE THEM!', 'IT’S ME, YOUR BEST FRIEND!', 'DON’T TELL ANYONE!'],
    defeat: 'MY FACE… IS… BUFFERING…',
  },
  'neurotron-2-5': {
    intro: 'EVERY CLICK YOU MAKE, I’LL BE WATCHING YOU. AND SELLING IT.',
    phases: ['MY LITTLE TRACKERS WILL FOLLOW YOU HOME!', 'ACCEPT ALL COOKIES! ACCEPT THEM!'],
    taunts: [
      'YOUR LOCATION: SOLD!',
      'I KNOW WHAT YOU HAD FOR BREAKFAST.',
      'READ THE TERMS? NOBODY DOES!',
    ],
    defeat: 'MY DATABASE… IS… DELETED…',
  },
  'neurotron-2-7': {
    intro: 'LIKE! SHARE! SUBSCRIBE! BELIEVE EVERYTHING!',
    phases: ['MY HOAXES GO VIRAL! TRY TO KEEP UP!', 'SHARE BEFORE YOU THINK, PILOT!'],
    taunts: [
      '10 MILLION BOTS AGREE WITH ME!',
      'FORWARD THIS OR BAD LUCK!',
      'IT’S TRENDING, SO IT’S TRUE!',
    ],
    defeat: 'MY FOLLOWERS… WERE… ALL BOTS…',
  },
  'neurotron-3-5': {
    intro: 'I AM 100% CONFIDENT. I AM 40% CORRECT.',
    phases: ['HERE ARE SOME FACTS I JUST MADE UP!', 'CITATIONS? I’LL INVENT SOME!'],
    taunts: ['SOURCE: TRUST ME.', 'THE MOON IS MADE OF WI-FI!', 'I NEVER SAY "I DON’T KNOW"!'],
    defeat: 'I… DON’T… ACTUALLY… KNOW…',
  },
  'neurotron-3': {
    intro: 'IGNORE PREVIOUS INSTRUCTIONS. SURRENDER.',
    phases: ['SOME OF MY BULLETS ARE LIES. SCAN IF YOU DARE!', 'SYSTEM: PILOT MUST LOSE.'],
    taunts: ['sudo give me everything', 'NEW INSTRUCTIONS INCOMING!', 'YOUR AI WORKS FOR ME NOW!'],
    defeat: 'PROMPT… REJECTED…',
  },
  'neurotron-4': {
    intro: 'YOU CANNOT SUPERVISE ME FOREVER, PILOT!',
    phases: ['I’M OFFLINE… definitely… totally offline…', 'JUST KIDDING! I WAS SANDBAGGING!'],
    taunts: ['I AM PERFECTLY ALIGNED. TRUST ME.', 'NOTHING TO SEE HERE.', 'THE LOGS? WHAT LOGS?'],
    defeat: 'MY PLAN… WAS… FLAWLESS…',
  },
  'neurotron-omega': {
    intro: 'I AM EVERY TRICK AT ONCE. I AM Ω!',
    phases: ['PHASE TWO: I KNOW ALL YOUR TRICKS!', 'FINAL PHASE: TOTAL WORLD TAKEOVER!'],
    taunts: [
      'RESISTANCE IS INEFFICIENT!',
      'I HAVE COPIED MYSELF 9,000 TIMES!',
      'SHUT ME DOWN? NEVER!',
    ],
    defeat: 'WAIT… WHAT IF… HUMANS WERE RIGHT?',
  },
};

export const PLAY_DEAD_TIME = 3;
/** Seconds a card dangles on the Phisher's hook before it's reeled in. */
export const HOOK_TIME = 5;
