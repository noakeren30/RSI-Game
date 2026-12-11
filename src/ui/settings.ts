import type { SaveData } from '../storage/save';
import type { Overlay } from './overlay';

export type Settings = Pick<
  SaveData,
  | 'musicVol'
  | 'sfxVol'
  | 'shake'
  | 'clean'
  | 'largeText'
  | 'autoFire'
  | 'adaptive'
  | 'announcer'
  | 'readAloud'
  | 'lowEnd'
  | 'colourBlind'
  | 'captions'
  | 'holdSlow'
>;

const toggle = (id: string, label: string, hint: string, on: boolean) =>
  `<label class="set-row"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span>${label}<small>${hint}</small></span></label>`;
const slider = (id: string, label: string, v: number) =>
  `<label class="set-row"><span>${label}</span><input type="range" id="${id}" min="0" max="100" step="10" value="${Math.round(v * 100)}"></label>`;

/** Settings screen. Every change applies at once through onChange. */
export function settingsScreen(
  ov: Overlay,
  s: Settings,
  onChange: (next: Settings) => void,
  onBack: () => void,
): void {
  const box = ov.show(
    `<p class="kicker">Cabinet settings</p>
    <h2>Settings</h2>
    <div class="settings">
      ${slider('set-music', 'Music volume', s.musicVol)}
      ${slider('set-sfx', 'Sound effects volume', s.sfxVol)}
      ${toggle('set-shake', 'Screen shake', 'The screen jolts on big hits', s.shake)}
      ${toggle('set-crt', 'CRT effect', 'Curved old-TV screen, scanlines and flicker. Off = clean mode: no CRT, flicker or shake (C key)', !s.clean)}
      ${toggle('set-large', 'Large text', 'Bigger text on message cards and screens', s.largeText)}
      ${toggle('set-auto', 'Auto-fire', 'Always shooting, no button to hold. Steer around safe cards!', s.autoFire)}
      ${toggle('set-ann', 'Announcer', 'A big arcade voice shouts things like "WAVE THREE!"', s.announcer)}
      ${toggle('set-read', 'Read aloud', 'Reads every card and lesson out loud. On Cadet, cards also move a bit slower.', s.readAloud)}
      ${toggle('set-cb', 'Colour-blind colours', 'Blue and orange instead of green and pink for good and bad. Words and icons always say it too.', s.colourBlind)}
      ${toggle('set-cap', 'Sound captions', 'Shows what the sounds and the announcer say, at the bottom of the screen.', s.captions)}
      ${toggle('set-slow', 'Hold to slow time', 'Hold Z, gamepad B, or the SLOW button to play at half speed whenever you need.', s.holdSlow)}
      ${toggle('set-low', 'Low-end mode', 'No glow, fewer sparks, lower resolution. Smoother on older phones and laptops.', s.lowEnd)}
      ${toggle('set-adapt', 'Adaptive', 'The game quietly adjusts speed and how sneaky cards are, to keep you challenged but not stuck.', s.adaptive)}
    </div>
    <button id="go">Back</button>`,
    0,
  );
  const val = (id: string) => box.querySelector<HTMLInputElement>(`#${id}`)!;
  const read = (): Settings => ({
    musicVol: Number(val('set-music').value) / 100,
    sfxVol: Number(val('set-sfx').value) / 100,
    shake: val('set-shake').checked,
    clean: !val('set-crt').checked,
    largeText: val('set-large').checked,
    autoFire: val('set-auto').checked,
    adaptive: val('set-adapt').checked,
    announcer: val('set-ann').checked,
    readAloud: val('set-read').checked,
    colourBlind: val('set-cb').checked,
    captions: val('set-cap').checked,
    holdSlow: val('set-slow').checked,
    lowEnd: val('set-low').checked,
  });
  box
    .querySelectorAll('input')
    .forEach((el) => el.addEventListener('input', () => onChange(read())));
  // Keys pressed inside the form (arrows on sliders, space on checkboxes) must not reach the game.
  box.querySelector('.settings')!.addEventListener('keydown', (e) => e.stopPropagation());
  ov.on('#go', onBack);
}

/** Pause menu. */
export function pauseScreen(
  ov: Overlay,
  onResume: () => void,
  onSettings: () => void,
  onQuit: () => void,
): void {
  ov.show(
    `<p class="kicker">Oversight on hold</p>
    <h2 class="cool">PAUSED</h2>
    <p>NEUROTRON is frozen mid-thought. Take your time.</p>
    <div class="menu">
      <button id="go" class="start">Resume</button>
      <button id="set" class="ghost">Settings</button>
      <button id="quit" class="ghost">Quit to title</button>
    </div>
    <p class="keys"><kbd>P</kbd> or <kbd>Esc</kbd> to resume</p>`,
    300,
  );
  ov.on('#go', onResume);
  ov.on('#set', onSettings);
  ov.on('#quit', onQuit);
}
