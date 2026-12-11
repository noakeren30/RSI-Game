/**
 * Wave 16, Privacy Station: permission gates and the Tracker drone.
 *
 * A gate drops down the screen with an app's permission request. One half says ALLOW,
 * the other DENY. Whichever half your ship is under when it arrives is your answer.
 */
export interface GatePrompt {
  app: string;
  wants: string;
  /** Is allowing it the right call? */
  allow: boolean;
  why: string;
}

export const GATES: GatePrompt[] = [
  {
    app: 'Flashlight app',
    wants: 'your CONTACTS',
    allow: false,
    why: 'A flashlight needs a light, not your friends list. Extra permissions are data grabs.',
  },
  {
    app: 'Calculator',
    wants: 'your MICROPHONE',
    allow: false,
    why: 'Maths doesn’t need to listen. Deny anything that doesn’t match the job.',
  },
  {
    app: 'Map app',
    wants: 'your LOCATION while you use it',
    allow: true,
    why: 'A map needs to know where you are, and only while you’re using it. That matches the job.',
  },
  {
    app: 'Video-call app',
    wants: 'your CAMERA',
    allow: true,
    why: 'Video calls need the camera. The permission fits the job.',
  },
  {
    app: 'Wallpaper app',
    wants: 'to READ YOUR MESSAGES',
    allow: false,
    why: 'Wallpapers don’t need your messages. That’s spying, not decorating.',
  },
  {
    app: 'AI homework helper',
    wants: 'ALL your PHOTOS',
    allow: false,
    why: 'Give an AI only what the task needs: one photo of the question, not your whole camera roll.',
  },
  {
    app: 'Camera app',
    wants: 'to SAVE photos to your gallery',
    allow: true,
    why: 'Saving photos is what a camera app is for.',
  },
  {
    app: 'Quiz game',
    wants: 'your PRECISE LOCATION, ALWAYS',
    allow: false,
    why: 'A quiz never needs to track you 24/7. "Always" location is a big data trail.',
  },
  {
    app: 'Music app',
    wants: 'BLUETOOTH, to play on speakers',
    allow: true,
    why: 'Playing on a speaker needs Bluetooth. That fits.',
  },
  {
    app: 'Free VPN',
    wants: 'to SEE ALL YOUR TRAFFIC and install a certificate',
    allow: false,
    why: 'A shady free VPN that can read everything is the tracker. Ask a trusted adult first.',
  },
  {
    app: 'Torch app',
    wants: 'to READ YOUR CLIPBOARD',
    allow: false,
    why: 'Clipboards can hold passwords and codes. A torch has no reason to peek.',
  },
  {
    app: 'AI shopping agent',
    wants: 'to SPEND MONEY without asking you',
    allow: false,
    why: 'Agents should ask before big or irreversible actions. Keep a human in the loop.',
  },
  {
    app: 'Step counter',
    wants: 'MOTION sensors',
    allow: true,
    why: 'Counting steps needs motion sensors. That matches the job.',
  },
  {
    app: 'Chat AI',
    wants: 'to REMEMBER YOUR HOME ADDRESS',
    allow: false,
    why: 'Don’t give an AI personal details it doesn’t need. You can’t always take them back.',
  },
  {
    app: 'Photo editor',
    wants: 'ONE photo you picked',
    allow: true,
    why: 'Sharing just the photo you chose is the safe, limited way.',
  },
  {
    app: 'Cookie banner',
    wants: '"ACCEPT ALL" tracking cookies',
    allow: false,
    why: 'Pick "reject non-essential". "Accept all" lets trackers follow you around the web.',
  },
];

export interface Gate {
  prompt: GatePrompt;
  y: number;
  /** ALLOW is on the left half. */
  allowLeft: boolean;
}

export const GATE_SPEED = 75;
export const GATE_POINTS = 750;
/** First gate after this long in a Privacy Station wave, then every GATE_EVERY seconds. */
export const GATE_FIRST = 5;
export const GATE_EVERY = 13;

/** What the ship's position says, and whether that was right. */
export function judgeGate(
  g: Gate,
  shipX: number,
  W: number,
): { allowed: boolean; correct: boolean } {
  const left = shipX < W / 2;
  const allowed = left === g.allowLeft;
  return { allowed, correct: allowed === g.prompt.allow };
}

/** Tracker: hovers, then tags your ship. While tagged, drones home in on you. */
export const TRACKER_TAG_AFTER = 1.6;
export const TRACKER_HOVER_Y = 110;
