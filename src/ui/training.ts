import type { Emitter } from '../core/events';
import type { GameEvents } from '../game/game';
import type { World } from '../game/world';
import type { Overlay } from './overlay';

/** The three training cards: a threat with a hint, a safe card with a hint, then the rookie's call. */
export const TRAINING_CARDS = ['boot-malware-download', 'boot-family', 'boot-password-request'];

const touch = () => matchMedia('(pointer: coarse)').matches;

export function trainingIntroScreen(ov: Overlay, onGo: () => void, onSkip: () => void): void {
  ov.show(
    `<p class="kicker">▶ Incoming transmission</p>
    <h2 class="cool">TRAINING SIMULATION</h2>
    <div class="cmdr"><span class="cmdr-face" aria-hidden="true"></span><p><strong class="hot">CMDR. VOLT:</strong> Rookie! Welcome to the Firewall Corps. NEUROTRON sends its messages on flying saucers. <strong>Blast the bad ones. Let the good ones fly past.</strong> Simple! Even my cat could do it. Don't tell my cat.</p></div>
    <p>Three practice messages. Nothing here is real, so nothing you do can go wrong.</p>
    <div class="menu">
      <button id="go" class="start">Roger that!</button>
      <button id="skip" class="ghost">Skip training</button>
    </div>`,
  );
  ov.on('#go', onGo);
  ov.on('#skip', onSkip);
}

export function trainingDoneScreen(ov: Overlay, onGo: () => void): void {
  ov.show(
    `<p class="kicker">Simulation complete</p>
    <h2 class="ok">NOT BAD, ROOKIE!</h2>
    <div class="cmdr"><span class="cmdr-face" aria-hidden="true"></span><p><strong class="hot">CMDR. VOLT:</strong> Out there it's for real, and NEUROTRON gets smarter every sector.</p></div>
    <ul class="rules">
      <li>Let a <strong>bad</strong> message through: the <strong class="hot">takeover meter</strong> goes up. At 100% NEUROTRON takes over the WORLD.</li>
      <li>Shoot a <strong>good</strong> message: you lose a <strong>life</strong>.</li>
      <li>Shoot the red <strong>drones</strong> and dodge them. Beat the boss at the end of each sector.</li>
    </ul>
    <button id="go" class="start">Start the real thing</button>`,
  );
  ov.on('#go', onGo);
}

/** Commander Volt's radio box over the game: types out short lines during training. */
export class Comms {
  private typing: ReturnType<typeof setInterval> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly text: HTMLElement,
    private readonly reducedMotion: boolean,
  ) {}

  say(line: string, holdMs = 6000): void {
    this.stopTimers();
    this.root.hidden = false;
    if (this.reducedMotion) this.text.textContent = line;
    else {
      let i = 0;
      this.text.textContent = '';
      this.typing = setInterval(() => {
        this.text.textContent = line.slice(0, ++i);
        if (i >= line.length && this.typing) clearInterval(this.typing);
      }, 22);
    }
    this.hideTimer = setTimeout(() => this.hide(), holdMs);
  }

  hide(): void {
    this.stopTimers();
    this.root.hidden = true;
  }

  private stopTimers(): void {
    if (this.typing) clearInterval(this.typing);
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.typing = this.hideTimer = null;
  }
}

/** Commander Volt reacts to what happens in the training simulation. */
export function bindCommander(
  events: Emitter<GameEvents>,
  world: () => World,
  comms: Comms,
): {
  afterLesson: () => void;
  newRun: () => void;
} {
  const training = () => world()?.training;
  const fly = () =>
    touch() ? 'Drag to fly, and you fire while touching' : '← → to fly, hold SPACE to fire';
  const card: Record<string, () => string> = {
    'boot-malware-download': () => `"Free hacks"? That's MALWARE, rookie! BLAST IT! ${fly()}.`,
    'boot-family': () => "A dinner message from Mom. Harmless! DON'T shoot. Let it fly past you.",
    'boot-password-request': () => 'No hints this time. Read it. Is it safe? Your call, rookie!',
  };
  events.on('cardSpawned', (e) => {
    if (training()) comms.say(card[e.msg.id]?.() ?? 'Read it, then decide!', 9000);
  });
  events.on('threatBlocked', (e) => {
    if (!training()) return;
    comms.say(
      e.msg.id === 'boot-password-request'
        ? "CORRECT! Nobody real ever needs your password. You're a natural!"
        : 'BOOM! Textbook! Blocking bad messages keeps the takeover meter down.',
    );
  });
  events.on('safeApproved', () => {
    if (training()) comms.say('See? Letting the good ones through scores points too!');
  });
  // Scanner tips in the real game: once when it starts, and again at sector 4,
  // where some cards can only be judged by scanning.
  events.on('waveStart', (e) => {
    const w = world();
    if (!w || w.training) return;
    const how = touch() ? 'hold the SCAN button' : 'hold S or SHIFT';
    if (e.wave === 1)
      comms.say(
        `New gear, pilot: the reasoning scanner! ${how} to read NEUROTRON's hidden thoughts.`,
        8000,
      );
    if (e.sector.id === 'strategist')
      comms.say(
        `Level 4.0: it hides its plans behind nice words now. SCAN before you shoot! (${how})`,
        9000,
      );
  });
  const tips: Record<string, string> = {
    rapid: 'RAPID FIRE! Twice the shots for 8 seconds. Still read before you shoot!',
    power: 'POWER SHOT! Big shots smash straight through drones.',
    bubble: 'FIREWALL BUBBLE! It blocks the next hit, like a firewall blocks an attack.',
    hitl: 'HUMAN IN THE LOOP! Time slows so you can read. Real AI systems keep a human checking before big actions.',
    patch: 'PATCH KIT! Patching bugs keeps systems alive. +1 life!',
    factcheck:
      'FACT-CHECK! The next 3 cards show whether their source is reliable. Real fact-checkers look for the original source.',
    killswitch: 'KILL SWITCH! Every drone shut down. Real AI needs an off switch that works, too!',
  };
  let seenPowers = new Set<string>();
  events.on('powerUp', (e) => {
    const w = world();
    if (!w || w.training || seenPowers.has(e.kind)) return;
    seenPowers.add(e.kind);
    comms.say(tips[e.kind], 6000);
  });
  const enemyTips: Record<string, string> = {
    hoax: 'VIRAL HOAX! It copies itself every time it’s shared. Shoot it before it spreads, just like stopping a rumour.',
    tracker:
      'TRACKER! Once it tags you, every drone homes in on your ship. Shoot it down (2 hits) to go dark again!',
    worm: 'WORM INCOMING! Shoot it in the middle and it SPLITS, just like real worms spread themselves. Hit the ends!',
    spam: "SPAM SWARM! Tons of tiny ships, like spam flooding an inbox. Don't let the noise hide the real threat!",
    popup: 'POP-UP AD! It blocks your shots. Find the real ✕ in the corner and blast it!',
    replicator:
      'SELF-REPLICATOR! It copies itself to escape control. Take it out before it multiplies!',
    hacker:
      "REWARD HACKER! It's eating your score. Gaming the number isn't doing the job. Shoot it!",
    wiper:
      'LOG WIPER! It switched off your monitoring. Turning off oversight is a red flag. Blast it!',
    ransom:
      "RANSOMWARE! Don't let it touch you. If your gun gets locked, shoot the key. Backups beat paying!",
  };
  let seenEnemies = new Set<string>();
  events.on('enemyMet', (e) => {
    const w = world();
    if (!w || w.training || seenEnemies.has(e.kind) || !enemyTips[e.kind]) return;
    seenEnemies.add(e.kind);
    comms.say(enemyTips[e.kind], 6000);
  });
  let firstGate = true;
  events.on('gateOpened', () => {
    const w = world();
    if (!w || !firstGate) return;
    firstGate = false;
    comms.say(
      'PERMISSION GATE! Fly under ALLOW or DENY. Ask yourself: does this app really need that to do its job?',
      8000,
    );
  });
  events.on('gatePassed', (e) => {
    if (!world()) return;
    comms.say(
      `${e.correct ? 'Good call!' : 'Oops, data leaked!'} ${e.prompt.why}`,
      e.correct ? 4500 : 7000,
    );
  });
  let firstScan = true;
  events.on('scanned', () => {
    const w = world();
    if (!firstScan || !w || w.training) return;
    firstScan = false;
    comms.say('Got its thoughts! The thought bubble shows what it really plans.', 5000);
  });
  return {
    newRun: () => {
      firstScan = true;
      seenPowers = new Set();
      seenEnemies = new Set();
    },
    afterLesson: () => {
      if (training()) comms.say("No harm done. That's what simulations are for!", 4000);
    },
  };
}
