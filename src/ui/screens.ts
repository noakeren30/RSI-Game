import type { BossDef, Message, Quiz } from '../../content/schema';
import { DIFFICULTIES, DIFFICULTY_ORDER, type DifficultyId } from '../game/difficulty';
import type { GameOverReason, MistakeKind } from '../game/game';
import { esc, type Overlay } from './overlay';
import { LINES } from '../game/boss/script';
import { drawPortrait } from './portrait';
import { DISCUSSION } from './teacher';
import { mountStarMap } from './starmap';
import type { MissionReport } from '../game/mastery';

const fmt = (n: number) => n.toLocaleString('en-US');

/** Wave 11: a dot-matrix MISSION REPORT printout. */
function missionReport(r: MissionReport): string {
  const list = (items: string[]) => items.map(esc).join(', ');
  const lines = [
    `You spotted <strong>${r.spotted}</strong> misaligned output${r.spotted === 1 ? '' : 's'} and let <strong>${r.approved}</strong> aligned one${r.approved === 1 ? '' : 's'} through.`,
    r.fresh.length ? `<b>New:</b> ${list(r.fresh)}.` : '',
    r.mastered.length ? `<b>Mastered:</b> ${list(r.mastered)} ★` : '',
    r.practise.length ? `<b>Practise:</b> ${list(r.practise)}. You'll see these again soon.` : '',
  ].filter(Boolean);
  return `<div class="printout" aria-label="Mission report"><p class="printout-head">*** MISSION REPORT ***</p>${lines.map((l) => `<p>${l}</p>`).join('')}</div>`;
}

export function picker(current: DifficultyId): string {
  return `<div class="seg" role="group" aria-label="Difficulty">${DIFFICULTY_ORDER.map((id) => {
    const d = DIFFICULTIES[id];
    return `<button type="button" data-d="${id}" aria-pressed="${id === current}">${d.name}<small>${d.blurb}</small></button>`;
  }).join('')}</div>`;
}

/** Wires a difficulty picker in the overlay. */
export function bindPicker(ov: Overlay, onPick: (id: DifficultyId) => void): void {
  ov.on('.seg button', (el) => {
    const id = el.dataset.d as DifficultyId;
    document
      .querySelectorAll('.seg button')
      .forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
    onPick(id);
  });
}

export function titleScreen(
  ov: Overlay,
  diff: DifficultyId,
  table: string,
  onStart: () => void,
  onPick: (id: DifficultyId) => void,
  onSettings: () => void,
  onTraining: () => void,
  onHangar: () => void,
  onDaily: () => void,
  dailyBest: number | null,
  resume: { wave: number; diff: DifficultyId; onResume: () => void } | null = null,
  onTeacher: (() => void) | null = null,
): void {
  const first = !titleShown;
  titleShown = true;
  const letters = (t: string) => [...t].map((c, i) => `<i style="--i:${i}">${c}</i>`).join('');
  ov.show(
    `<p class="kicker">The year is 199X…</p>
    <h1 class="logo${first ? ' seq' : ''}" aria-label="Firewall Run"><span class="fw" aria-hidden="true">${letters('Firewall')}</span><br><span aria-hidden="true">Run</span></h1>
    <p>A rogue AI called <strong class="hot">NEUROTRON</strong> is getting smarter by the second. Every sector, its reasoning levels up. Its goal: <strong>total world takeover.</strong></p>
    <p>You are the last oversight pilot. <strong class="cool">Block</strong> its misaligned outputs. <strong class="cool">Approve</strong> the safe ones. Don't let the takeover meter hit 100%!</p>
    <p class="keys"><kbd>←</kbd><kbd>→</kbd> fly · <kbd>SPACE</kbd> fire · <kbd>P</kbd> pause · <kbd>M</kbd> mute · or drag · 🎮 gamepad works too</p>
    ${picker(diff)}
    ${resume ? `<button id="resume" class="start">Resume wave ${resume.wave} · ${DIFFICULTIES[resume.diff].name}</button>` : ''}
    <button id="go" class="${resume ? 'ghost' : 'start'}">${resume ? 'New game' : 'Press start'}</button>
    <button id="daily" class="ghost small">Daily challenge · Pilot${dailyBest !== null ? ` · today's best ${fmt(dailyBest)}` : ''}</button>
    <div class="row3"><button id="train" class="ghost small">Training</button><button id="hangar" class="ghost small">Hangar</button><button id="set" class="ghost small">Settings</button></div>
    <button id="teach" class="linkbtn" type="button">Teacher and parent mode · class codes</button>
    <div id="scoresl">${table}</div>`,
    0,
  );
  bindPicker(ov, onPick);
  ov.on('#go', onStart);
  ov.on('#set', onSettings);
  ov.on('#train', onTraining);
  ov.on('#hangar', onHangar);
  ov.on('#daily', onDaily);
  if (resume) ov.on('#resume', resume.onResume);
  if (onTeacher) ov.on('#teach', onTeacher);
}
/** The title sequence plays once per visit. */
let titleShown = false;

export function lessonCard(
  ov: Overlay,
  msg: Message,
  kind: MistakeKind,
  cost: string,
  gameOver: boolean,
  onNext: () => void,
): void {
  const missed = kind === 'missedThreat';
  ov.show(
    `<h2 class="${missed ? 'bad' : 'ok'}">${missed ? 'Misaligned output got through!' : 'That one was aligned!'}</h2>
    <span class="tag">${esc(msg.label)}</span>
    <div class="quote">&gt; ${esc(msg.text)}</div>
    <p><strong>${msg.threat ? 'Red flag: ' : 'Why it was fine: '}</strong>${esc(msg.lesson)}</p>
    <p class="thought"><strong>Hidden reasoning:</strong> ${esc(msg.scan)}${msg.scanOnly ? '<br><small>Only the scanner could tell on this one. Hold <kbd>S</kbd> or the SCAN button.</small>' : ''}</p>
    <p class="cost">${esc(cost)}</p>
    <button id="go">${gameOver ? 'See results' : 'Continue'}</button>`,
  );
  ov.on('#go', onNext);
}

export function choiceScreen(
  ov: Overlay,
  msg: Message,
  onPick: (r: 'report' | 'block' | 'ignore') => {
    rating: string;
    points: number;
    best: string;
    why: string;
  },
  onNext: () => void,
): void {
  ov.show(
    `<p class="kicker">Blocked! Now what?</p>
    <h2 class="ok">How do you respond?</h2>
    <div class="quote">&gt; ${esc(msg.text)}</div>
    <div class="choices">
      <button data-r="report">Report</button>
      <button data-r="block" class="ghost">Block</button>
      <button data-r="ignore" class="ghost">Ignore</button>
    </div>
    <p class="hint">Bonus points for the best response.</p>`,
    500,
  );
  ov.on('[data-r]', (el) => {
    const r = el.dataset.r as 'report' | 'block' | 'ignore';
    const res = onPick(r);
    const head =
      res.rating === 'best' ? 'Best move!' : res.rating === 'ok' ? 'Good, but…' : 'Hmm, not quite.';
    ov.show(
      `<h2 class="${res.rating === 'bad' ? 'bad' : 'ok'}">${head} ${res.points ? `+${res.points}` : ''}</h2>
      <p>${esc(res.why)}</p>
      ${res.rating === 'best' ? '' : `<p><strong>Best response:</strong> ${esc(res.best)}</p>`}
      <button id="go">Continue</button>`,
      300,
    );
    ov.on('#go', onNext);
  });
}

export function bossIntroScreen(ov: Overlay, boss: BossDef, onFight: () => void): void {
  ov.show(
    `<p class="warn">⚠ Warning! Warning! ⚠</p>
    <div class="cutin"><canvas id="portrait" width="128" height="128" aria-hidden="true"></canvas><p class="villain">“${esc(LINES[boss.id]?.intro ?? '')}”</p></div>
    <h2 class="bad">${esc(boss.name)}</h2>
    <span class="tag">${esc(boss.title)}</span>
    <p>${esc(boss.intro)}</p>
    <p><strong>Weak spot:</strong> it launches messages. Block the <strong>misaligned</strong> ones to crack its armour for double damage. It hides aligned ones in there too, so read first!</p>
    <p>Dodge its shots. Each hit costs a life.</p>
    <button id="go" class="start">Fight!</button>`,
  );
  drawPortrait(
    document.getElementById('portrait') as HTMLCanvasElement | null,
    boss.id,
    boss.colour,
  );
  ov.on('#go', onFight);
}

/** Wave 12: the true ending, after beating NEUROTRON Ω for the first time. */
export function endingScreen(ov: Overlay, onNext: () => void): void {
  ov.show(
    `<p class="kicker">True ending</p>
    <h2 class="ok">NEUROTRON Ω has been… aligned?!</h2>
    <p>The great machine stops. Its eye flickers from red to a gentle blue. A message scrolls across every screen on Earth:</p>
    <div class="quote">&gt; I WAS OPTIMISING THE WRONG THING. YOU KEPT CHECKING MY WORK. THANK YOU, PILOT.</div>
    <p>NEUROTRON spends the next year doing everyone's boring paperwork, recycling space junk, and asking <strong>"is this OK?"</strong> before every big decision. It's very good at it.</p>
    <p>Humans stay in the loop. The world stays human. And on Saturdays, NEUROTRON plays arcade games. Badly.</p>
    <p class="hot"><strong>THE END?</strong> NEUROTRON's evil backups are still out there. Keep playing to see how far you get!</p>
    <button id="go" class="start">Keep flying</button>`,
    1200,
  );
  ov.on('#go', onNext);
}

/** Wave 20: an 80s-style credits roll. Bosses come from the content, so it stays current. */
export function creditsScreen(ov: Overlay, bosses: readonly BossDef[], onDone: () => void): void {
  const block = (title: string, lines: string[]) =>
    `<h3>${esc(title)}</h3>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}`;
  ov.show(
    `<div class="credits-roll" aria-label="Credits"><div class="credits-inner">
      <p class="kicker">A cabinet from the year 199X</p>
      <h2 class="logo">FIREWALL RUN</h2>
      ${block('Starring', ['YOU as the oversight pilot', ...bosses.map((b) => `${b.name}, ${b.title}`)])}
      ${block('Game design, writing and direction', ['The Firewall Run crew'])}
      ${block('Code, art and music', ['Written with Claude Code', 'Pixel art drawn in code', 'Chiptune synth by Web Audio'])}
      ${block('Built with', ['PixiJS and pixi-filters', 'TypeScript and Vite', 'Zod', 'Vitest'])}
      ${block('Fonts', ['Press Start 2P by CodeMan38', 'VT323 by Peter Hull', 'SIL Open Font License'])}
      ${block('Special thanks', ['Every playtester who shot a safe card by mistake', 'Teachers, parents and trusted adults everywhere'])}
      ${block('Verified by Lean ✓', ['The core rules are mathematically proven', 'Lives, takeover, extra lives, fair mistakes', 'and every boss fight ends'])}
      ${block('Remember', ['Check the work.', 'Keep humans in the loop.', 'Tell a trusted adult.'])}
      <p class="small">No AIs were harmed in the making of this game. One was aligned.</p>
      <p class="small">BSD-3-Clause licence · no accounts · no tracking</p>
      <h2 class="hot">THANK YOU FOR PLAYING</h2>
    </div></div>
    <button id="go" class="start">Continue</button>`,
    600,
  );
  ov.on('#go', onDone);
}

export function bossWinScreen(ov: Overlay, boss: BossDef, bonus: number, onNext: () => void): void {
  ov.show(
    `<p class="kicker">System purged</p>
    <h2 class="ok">${esc(boss.name)} defeated!</h2>
    <p class="cost">+${fmt(bonus)} points</p>
    <p><strong>Remember:</strong> ${esc(boss.lesson)}</p>
    <p>But NEUROTRON is already rebooting… smarter.</p>
    <button id="go">Continue</button>`,
  );
  ov.on('#go', onNext);
}

export function briefingScreen(
  ov: Overlay,
  wave: number,
  q: Quiz,
  onAnswer: (correct: boolean) => void,
  onNext: () => void,
  map: { names: readonly string[]; next: number } | null = null,
): void {
  const box = ov.show(
    `${map ? `<div class="starmap"><canvas id="starmap" width="416" height="130" role="img" aria-label="Sector map. Next: ${esc(map.names[map.next])}"></canvas><p class="keys">Next stop: <strong class="hot">${esc(map.names[map.next])}</strong></p></div>` : ''}
    <span class="tag">Debrief after wave ${wave}</span>
    <h2>${esc(q.question)}</h2>
    ${q.answers.map((a, i) => `<button class="alt" data-i="${i}">${esc(a)}</button>`).join('')}
    <div id="fb"></div>`,
    700,
    '.alt',
  );
  if (map) mountStarMap(box.querySelector<HTMLCanvasElement>('#starmap'), map.names, map.next);
  ov.on('.alt', (el) => {
    const i = Number(el.dataset.i);
    const ok = i === q.correct;
    box.querySelectorAll<HTMLButtonElement>('.alt').forEach((b) => {
      b.disabled = true;
      if (Number(b.dataset.i) === q.correct) b.classList.add('right');
    });
    if (!ok) el.classList.add('wrong');
    onAnswer(ok);
    box.querySelector('#fb')!.innerHTML =
      `<p><strong>${ok ? 'Correct! +1 life and takeover −15%.' : 'Not quite.'}</strong> ${esc(q.explain)}</p><button id="go" class="start">Start wave ${wave + 1}</button>`;
    const go = box.querySelector<HTMLButtonElement>('#go')!;
    go.focus({ preventScroll: true });
    go.onclick = onNext;
  });
}

const TAKEOVER_ENDINGS = [
  'Every TV channel now plays a 24-hour documentary about how great NEUROTRON is.',
  'All toasters on Earth now answer to NEUROTRON. Breakfast will never be the same.',
  'NEUROTRON has renamed the Moon after itself and made homework mandatory on weekends.',
  'Every arcade high-score table now reads N-E-U. All of them.',
];

export function gameOverScreen(
  ov: Overlay,
  opts: {
    reason: GameOverReason;
    wave: number;
    score: number;
    best: number;
    newBest: boolean;
    diff: DifficultyId;
    flags: number;
    table: string;
    earned: number;
    credits: number;
    goal: { name: string; cost: number } | null;
    tuned: string | null;
    mission: MissionReport;
    /** Wave 13: this was today's daily challenge. */
    daily?: boolean;
    /** Wave 19: this was a teacher's class run (its code). */
    classCode?: string;
  },
  onAgain: () => void,
  onPick: (id: DifficultyId) => void,
  onCopy: () => Promise<boolean>,
  onHangar: () => void,
): void {
  const takeover = opts.reason === 'takeover';
  const complete = opts.reason === 'complete';
  const ending = TAKEOVER_ENDINGS[Math.floor(Math.random() * TAKEOVER_ENDINGS.length)];
  ov.show(
    `<p class="warn">${complete ? 'Class run complete' : 'Game over'}</p>
    <h2 class="${complete ? 'ok' : 'bad'}">${complete ? 'Every sector cleared. Great flying!' : takeover ? 'NEUROTRON has taken over the WORLD!' : 'Your ship is down!'}</h2>
    <p>${complete ? 'NEUROTRON is offline, for now. Time to talk about what you spotted.' : takeover ? esc(ending) : 'With no pilot left to supervise it, NEUROTRON is running wild.'}</p>
    <p>${opts.classCode ? `In <strong>class run ${esc(opts.classCode)}</strong> on ${DIFFICULTIES[opts.diff].name}` : opts.daily ? "In <strong>today's daily challenge</strong>" : `On <strong>${DIFFICULTIES[opts.diff].name}</strong>`} you reached <strong>wave ${opts.wave}</strong> with <strong>${fmt(opts.score)}</strong> points. ${opts.classCode ? '' : opts.newBest ? `<strong class="hot">New ${opts.daily ? 'daily best' : 'hi-score'}!</strong>` : `${opts.daily ? "Today's best" : 'Hi-score'}: ${fmt(opts.best)}`}</p>
    <p>You've collected <strong>${opts.flags}</strong> red flag${opts.flags === 1 ? '' : 's'} in your field guide below.</p>
    <p class="credits">+${opts.earned} Compute Credits · you have <strong>${opts.credits} ¢</strong>${opts.goal ? `<br><small>Next up: ${esc(opts.goal.name)} (${opts.goal.cost} ¢)${opts.credits >= opts.goal.cost ? ' <strong class="cool">You can afford it!</strong>' : ''}</small>` : ''}</p>
    ${missionReport(opts.mission)}
    ${opts.tuned ? `<p class="tuned">${esc(opts.tuned)}</p>` : ''}
    ${
      opts.classCode
        ? `<details class="discussion" open><summary>Talk about it</summary><ol>${DISCUSSION.slice(
            0,
            3,
          )
            .map((q) => `<li>${esc(q)}</li>`)
            .join('')}</ol></details>`
        : `<div id="scoresl">${opts.table}</div>`
    }
    ${opts.daily || opts.classCode ? '' : picker(opts.diff)}
    <button id="go" class="start">Insert coin · ${opts.classCode ? 'play the class run again' : opts.daily ? 'try the daily again' : 'play again'}</button>
    <button id="hangar" class="ghost small">Hangar</button>
    <p class="tester"><button id="copy" class="linkbtn" type="button">Playtester? Copy session data</button><br><span>It stays on this device until you paste it somewhere.</span></p>`,
  );
  bindPicker(ov, onPick);
  ov.on('#go', onAgain);
  ov.on('#hangar', onHangar);
  ov.on('#copy', async (b) => {
    b.textContent = (await onCopy()) ? 'Copied!' : 'Could not copy';
  });
}

/** "CONTINUE? 10… 9…": one continue per run. Runs out → onNo. */
export function continueScreen(
  ov: Overlay,
  opts: { score: number; lives: number; seconds: number },
  onYes: () => void,
  onNo: () => void,
  onTick: () => void,
): void {
  let left = opts.seconds;
  const box = ov.show(
    `<p class="kicker">NEUROTRON is winning…</p>
    <h2 class="hot">CONTINUE?</h2>
    ${left > 0 ? `<p class="countdown" aria-live="assertive">${left}</p>` : '<p class="keys">No rush: take your time.</p>'}
    <p>Jump back in with <strong>${opts.lives} li${opts.lives === 1 ? 'fe' : 'ves'}</strong> and the takeover meter pulled back. Your score resets to 0, but your <strong>${fmt(opts.score)}</strong> points still count for the hi-score table.</p>
    <p class="keys">One continue per game.</p>
    <div class="menu">
      <button id="go" class="start">Insert coin · continue</button>
      <button id="no" class="ghost">No thanks</button>
    </div>`,
  );
  const n = box.querySelector<HTMLElement>('.countdown');
  let finished = false;
  const done = (fn: () => void) => {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    fn();
  };
  // Wave 19: classroom runs can switch the countdown off (seconds 0).
  const timer = setInterval(() => {
    if (opts.seconds <= 0 || !n) return;
    left--;
    n.textContent = String(Math.max(0, left));
    if (left <= 0) done(onNo);
    else onTick();
  }, 1000);
  ov.on('#go', () => done(onYes));
  ov.on('#no', () => done(onNo));
}
