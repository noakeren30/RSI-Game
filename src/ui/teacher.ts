import type { Sector } from '../../content/schema';
import { decodeClassRun, encodeClassRun, sectorIndices, type ClassRun } from '../game/classCode';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../game/difficulty';
import { esc, type Overlay } from './overlay';

/** Wave 19: questions to talk about after a class or family session. */
export const DISCUSSION = [
  'Why does it matter that a human can check an AI’s work before it acts?',
  'Which red flag was hardest to spot? What gave it away in the end?',
  'NEUROTRON sometimes sounded friendly and helpful while being misaligned. How can you tell the difference?',
  'When should an app get a permission, and when should you say no?',
  'If someone is being bullied online, what are three things you can do?',
  'An AI says something with total confidence. How would you check whether it’s true?',
  'What would you do if a message asked you to keep a secret from your family?',
  'What does it mean for an AI to be "aligned"? Can you think of an example from the game?',
];

/**
 * The teacher and parent screen: pick sectors, difficulty and options, then share the class
 * code so everyone plays the same run. Or type a code to join one.
 */
export function teacherScreen(
  ov: Overlay,
  sectors: readonly Sector[],
  start: ClassRun,
  onStart: (run: ClassRun) => void,
  onBack: () => void,
): void {
  const run = { ...start };
  const box = ov.show(
    `<p class="kicker">Teacher and parent mode</p>
    <h2>Set up a class run</h2>
    <p>Choose what to play. Everyone who enters the <strong>class code</strong> gets exactly the same run: same cards, same order. No accounts, nothing sent anywhere.</p>
    <fieldset class="teach-sectors"><legend>Sectors (in this order)</legend>
      ${sectors
        .map(
          (s, i) =>
            `<label class="set-row"><input type="checkbox" data-sector="${i}" ${run.sectors & (1 << i) ? 'checked' : ''}><span>${esc(s.name)} <small>v${esc(s.level)}</small></span></label>`,
        )
        .join('')}
    </fieldset>
    <label class="set-row"><span>Difficulty</span><select id="t-diff">${DIFFICULTY_ORDER.map((d) => `<option value="${d}" ${d === run.diff ? 'selected' : ''}>${DIFFICULTIES[d].name}</option>`).join('')}</select></label>
    <label class="set-row"><input type="checkbox" id="t-combos" ${run.combos ? 'checked' : ''}><span>Combos<small>Off = every right answer scores the same, so nobody rushes.</small></span></label>
    <label class="set-row"><input type="checkbox" id="t-timers" ${run.timers ? 'checked' : ''}><span>Countdown timers<small>Off = the CONTINUE? screen waits for you.</small></span></label>
    <p class="classcode">Class code: <strong id="t-code"></strong></p>
    <button id="t-start" class="start">Start class run</button>
    <div class="row3"><input id="t-join" class="codein" placeholder="Enter a code" aria-label="Class code to join" maxlength="9" autocomplete="off"><button id="t-joinbtn" class="ghost small">Join</button><button id="t-print" class="ghost small">Print questions</button></div>
    <p class="keys" id="t-msg" aria-live="polite"></p>
    <details class="discussion"><summary>Discussion questions</summary><ol>${DISCUSSION.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></details>
    <button id="t-back" class="ghost small">Back</button>`,
    0,
  );
  const code = box.querySelector<HTMLElement>('#t-code')!;
  const msg = box.querySelector<HTMLElement>('#t-msg')!;
  const read = () => {
    let mask = 0;
    box.querySelectorAll<HTMLInputElement>('[data-sector]').forEach((el) => {
      if (el.checked) mask |= 1 << Number(el.dataset.sector);
    });
    run.sectors = mask;
    run.diff =
      (box.querySelector<HTMLSelectElement>('#t-diff')!.value as ClassRun['diff']) ?? 'pilot';
    run.combos = box.querySelector<HTMLInputElement>('#t-combos')!.checked;
    run.timers = box.querySelector<HTMLInputElement>('#t-timers')!.checked;
    code.textContent = run.sectors ? encodeClassRun(run) : '(pick a sector)';
  };
  read();
  box.querySelectorAll('input, select').forEach((el) => el.addEventListener('change', read));
  box.addEventListener('keydown', (e) => e.stopPropagation());
  ov.on('#t-start', () => {
    read();
    if (!run.sectors) {
      msg.textContent = 'Pick at least one sector.';
      return;
    }
    onStart({ ...run });
  });
  ov.on('#t-joinbtn', () => {
    const typed = box.querySelector<HTMLInputElement>('#t-join')!.value;
    const joined = decodeClassRun(typed);
    const valid = joined && sectorIndices(joined.sectors).every((i) => i < sectors.length);
    if (!joined || !valid) {
      msg.textContent = 'That code doesn’t look right. Check the letters and try again.';
      return;
    }
    onStart(joined);
  });
  ov.on('#t-print', () => {
    read();
    printSheet(run.sectors ? encodeClassRun(run) : null, sectors, run);
  });
  ov.on('#t-back', onBack);
}

/** A one-page sheet: the class code, what's in the run, and the discussion questions. */
function printSheet(code: string | null, sectors: readonly Sector[], run: ClassRun): void {
  let sheet = document.getElementById('print-sheet');
  if (!sheet) {
    sheet = document.createElement('div');
    sheet.id = 'print-sheet';
    document.body.append(sheet);
  }
  const names = sectorIndices(run.sectors)
    .map((i) => sectors[i]?.name)
    .filter(Boolean);
  sheet.innerHTML = `<h1>Firewall Run: class session</h1>
    ${code ? `<p class="big">Class code: <strong>${esc(code)}</strong></p>` : ''}
    <p>Sectors: ${names.map((n) => esc(n!)).join(', ') || 'none'} · Difficulty: ${DIFFICULTIES[run.diff].name}</p>
    <h2>Talk about it</h2>
    <ol>${DISCUSSION.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>
    <p class="small">Firewall Run has no accounts and sends no data anywhere. The field guide on the game page has every red flag.</p>`;
  document.body.classList.add('print-sheet');
  window.print();
  setTimeout(() => document.body.classList.remove('print-sheet'), 500);
}
