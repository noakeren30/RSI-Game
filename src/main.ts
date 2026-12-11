import './styles/app.css';
import { content } from '../content';
import { AudioEngine } from './audio/engine';
import { Music } from './audio/music';
import { Sfx } from './audio/sfx';
import { FixedLoop } from './core/loop';
import type { AppState } from './core/state';
import { DIFFICULTIES, type DifficultyId } from './game/difficulty';
import { FEEL } from './game/feel';
import { Game, type GameOverReason } from './game/game';
import { InputState } from './input/input';
import { Renderer } from './render/renderer';
import { loadSave, writeSave } from './storage/save';
import { FieldGuide } from './ui/fieldGuide';
import { Overlay } from './ui/overlay';
import {
  bossIntroScreen,
  bossWinScreen,
  briefingScreen,
  gameOverScreen,
  lessonCard,
  titleScreen,
} from './ui/screens';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Music climbs in key as NEUROTRON levels up. */
const SECTOR_KEYS = [0, 2, 3, 5, 7];

function waitForFonts(): Promise<unknown> {
  const fonts = Promise.all([
    document.fonts.load('20px VT323'),
    document.fonts.load('10px "Press Start 2P"'),
  ]);
  return Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]);
}

async function boot(): Promise<void> {
  const host = $('game');
  const overlay = new Overlay($('ov'), $('box'));
  const guide = new FieldGuide($('guide'));
  const save = loadSave();
  let diffId: DifficultyId = save.difficulty;
  let state: AppState = 'loading';

  await waitForFonts();
  const renderer = new Renderer();
  await renderer.init(host);
  renderer.prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setClean(save.clean);

  const audio = new AudioEngine();
  audio.muted = save.muted;
  const sfx = new Sfx(audio);
  const music = new Music(audio);

  let [W, H] = renderer.size;
  renderer.resize(W, H);
  const game = new Game(content, renderer.measureLines, W, H);
  const input = new InputState(host, () => renderer.size[0]);
  renderer.bind(game.events);
  sfx.bind(game.events);
  if (import.meta.env.DEV) {
    // Dev-only console hook for testing (e.g. __firewall.game.world). Stripped from production builds.
    (window as unknown as Record<string, unknown>).__firewall = { game, renderer, music };
  }

  // ------------------------------------------------------------ state changes

  const setState = (s: AppState) => {
    state = s;
    input.enabled = s === 'play';
    if (s !== 'play') input.clear();
  };

  const resume = () => {
    overlay.hide();
    setState('play');
  };

  const pickDifficulty = (id: DifficultyId) => {
    diffId = id;
    save.difficulty = id;
    writeSave(save);
    sfx.coin();
    const best = save.best[id];
    const el = document.getElementById('bestl');
    if (el)
      el.textContent = best
        ? `Hi-score (${DIFFICULTIES[id].name}): ${best.toLocaleString('en-US')}`
        : '';
  };

  const startRun = () => {
    audio.unlock();
    renderer.reset();
    game.newRun(DIFFICULTIES[diffId]);
    renderer.hiScore = save.best[diffId];
    overlay.hide();
    setState('play');
  };

  const showTitle = () => {
    setState('title');
    music.play('title');
    titleScreen(overlay, diffId, save.best[diffId], startRun, pickDifficulty);
  };

  const endGame = (reason: GameOverReason) => {
    setState('gameOver');
    sfx.over();
    music.play('title');
    const w = game.world;
    const newBest = w.score > save.best[diffId];
    if (newBest) {
      save.best[diffId] = w.score;
      writeSave(save);
    }
    gameOverScreen(
      overlay,
      {
        reason,
        wave: w.wave,
        score: w.score,
        best: save.best[diffId],
        newBest,
        diff: diffId,
        flags: guide.size,
      },
      startRun,
      pickDifficulty,
    );
  };

  const briefing = () => {
    setState('briefing');
    briefingScreen(
      overlay,
      game.world.wave,
      game.nextQuiz(),
      (ok) => {
        game.answerQuiz(ok);
        if (ok) sfx.right();
        else sfx.wrong();
      },
      () => {
        overlay.hide();
        game.startWave();
        setState('play');
      },
    );
  };

  // ------------------------------------------------------------ game events

  game.events.on('learned', (e) => guide.add(e.msg));
  game.events.on('waveStart', (e) => {
    music.play('sector', SECTOR_KEYS[Math.min(e.wave, SECTOR_KEYS.length) - 1]);
  });
  game.events.on('mistake', (e) => {
    setState('lesson');
    const w = game.world;
    const cost =
      e.kind === 'missedThreat'
        ? `Takeover +${w.diff.takeoverPerMiss}% (now ${w.takeover}%)`
        : `−1 life (${Math.max(0, w.lives)} left)`;
    lessonCard(overlay, e.msg, e.kind, cost, !!e.gameOver, () => {
      if (e.gameOver) endGame(e.gameOver);
      else resume();
    });
  });
  game.events.on('bossIntro', (e) => {
    setState('bossIntro');
    music.play('boss', SECTOR_KEYS[Math.min(game.world.wave, SECTOR_KEYS.length) - 1]);
    bossIntroScreen(overlay, e.boss, resume);
  });
  game.events.on('bossExploded', (e) => {
    setState('bossWin');
    music.play('title');
    bossWinScreen(overlay, e.boss, e.bonus, briefing);
  });
  game.events.on('gameOver', (e) => endGame(e.reason));

  // ------------------------------------------------------------ sound controls

  const sndBtn = $('snd');
  const drawSnd = () => {
    sndBtn.setAttribute('aria-label', audio.muted ? 'Turn sound on' : 'Mute sound');
    sndBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${
      audio.muted
        ? '<path d="M17 9l5 6M22 9l-5 6"/>'
        : '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'
    }</svg>`;
  };
  const toggleMute = () => {
    audio.unlock();
    audio.muted = !audio.muted;
    save.muted = audio.muted;
    writeSave(save);
    drawSnd();
  };
  sndBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMute();
    sndBtn.blur();
  });
  const tvBtn = $('tv');
  const drawTv = () => {
    tvBtn.setAttribute('aria-pressed', String(!save.clean));
    tvBtn.setAttribute(
      'aria-label',
      save.clean ? 'Turn CRT effects on' : 'Turn CRT effects off (clean screen)',
    );
    tvBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M8 2l4 4 4-4"/>${
      save.clean ? '<path d="M4 20L20 5"/>' : '<path d="M7 11h10M7 14h10" opacity=".6"/>'
    }</svg>`;
  };
  const toggleClean = () => {
    save.clean = !save.clean;
    renderer.setClean(save.clean);
    writeSave(save);
    drawTv();
  };
  tvBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleClean();
    tvBtn.blur();
  });
  drawTv();
  addEventListener('pointerdown', () => audio.unlock());
  addEventListener('keydown', (e) => {
    audio.unlock();
    if ((e.key === 'm' || e.key === 'M') && !e.repeat) toggleMute();
    if ((e.key === 'c' || e.key === 'C') && !e.repeat) toggleClean();
  });
  drawSnd();

  // ------------------------------------------------------------ hit-stop

  // Big hits freeze the simulation for a few frames, so they land with weight.
  let hitStop = 0;
  const freeze = (s: number) => (hitStop = Math.max(hitStop, s));
  game.events.on('threatBlocked', () => freeze(FEEL.hitStop.threatBlocked));
  game.events.on('bossCracked', () => freeze(FEEL.hitStop.bossCracked));
  game.events.on('playerHit', () => freeze(FEEL.hitStop.playerHit));
  game.events.on('bossDefeated', () => freeze(FEEL.hitStop.bossDefeated));

  // ------------------------------------------------------------ main loop

  const loop = new FixedLoop((dt) => {
    if (state !== 'play') return false;
    game.update(dt, input);
    return state === 'play';
  });

  renderer.app.ticker.add((ticker) => {
    const dt = ticker.deltaMS / 1000;
    const [w, h] = renderer.size;
    if (w !== W || h !== H) {
      W = w;
      H = h;
      renderer.resize(W, H);
      game.resize(W, H);
    }
    if (hitStop > 0) hitStop -= dt;
    else loop.advance(dt);
    const showWorld = state !== 'title' && state !== 'loading';
    renderer.render(showWorld ? game.world : null, dt, performance.now() / 1000, state === 'play');
  });

  showTitle();
}

boot().catch((err) => {
  console.error(err);
  const box = document.getElementById('box');
  if (box)
    box.innerHTML =
      '<h2 class="bad">Could not start</h2><p>Your browser may not support WebGL. Try another browser or device.</p>';
});
