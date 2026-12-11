import './styles/app.css';
import { content, contentLang } from '../content';
import { AudioEngine } from './audio/engine';
import { Music } from './audio/music';
import { Sfx } from './audio/sfx';
import { FixedLoop } from './core/loop';
import type { AppState } from './core/state';
import { DIFFICULTIES, type DifficultyId } from './game/difficulty';
import { autopilot } from './game/autopilot';
import { FEEL } from './game/feel';
import { insertScore, qualifies } from './game/highscores';
import type { PowerKind } from './game/powerups';
import {
  buyUpgrade,
  COSMETICS,
  creditsForRun,
  loadoutFor,
  nextCost,
  nextGoal,
  UPGRADE_ORDER,
} from './game/hangar';
import { hangarScreen } from './ui/hangar';
import { dailySeed, dateKey } from './game/daily';
import type { Checkpoint } from './game/checkpoint';
import { encodeClassRun, sectorIndices, type ClassRun } from './game/classCode';
import { teacherScreen } from './ui/teacher';
import { buzz, Pad } from './input/gamepad';
import { bossSong, sectorSong } from './audio/music';
import { spellWave, Voice } from './audio/voice';
import { COUNTER_BADGES, unlock } from './game/badges';
import { renderBadges } from './ui/badges';
import { adaptSummary } from './game/adaptive';
import { level, priority, record, type MissionReport } from './game/mastery';
import type { Message } from '../content/schema';
import { bestResponse, CHANNELS, channelOf, RESPONSE_WHY } from './game/channels';
import { ENEMIES } from './game/malware';
import { renderEnemyFiles } from './ui/enemyFiles';
import { Game, type GameEvents, type GameOverReason } from './game/game';
import { InputState } from './input/input';
import { SessionRecorder } from './playtest/recorder';
import { sessionReport } from './playtest/report';
import { Renderer } from './render/renderer';
import { loadSave, writeSave } from './storage/save';
import { copyText, DevPanel, devPanelEnabled } from './ui/devPanel';
import { FieldGuide } from './ui/fieldGuide';
import {
  bindCommander,
  Comms,
  TRAINING_CARDS,
  trainingDoneScreen,
  trainingIntroScreen,
} from './ui/training';
import { initialsScreen, scoreTable } from './ui/highscores';
import { pauseScreen, settingsScreen, type Settings } from './ui/settings';
import { Overlay } from './ui/overlay';
import {
  bossIntroScreen,
  bossWinScreen,
  creditsScreen,
  endingScreen,
  briefingScreen,
  continueScreen,
  gameOverScreen,
  lessonCard,
  titleScreen,
  choiceScreen,
} from './ui/screens';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Seconds idle on the title before the attract-mode demo starts, and how long it runs. */
const ATTRACT_AFTER = 20;
const DEMO_LENGTH = 75;

/** Music climbs in key as NEUROTRON levels up. */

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
  const guide = new FieldGuide(
    $('guide'),
    content.messages,
    document.getElementById('guide-search') as HTMLInputElement | null,
    document.getElementById('guide-print'),
  );
  const save = loadSave();
  // Wave 18: sound captions, screen-reader announcements and the SLOW button.
  const captionsEl = document.getElementById('captions')!;
  const srLive = document.getElementById('sr-live')!;
  const slowBtn = document.getElementById('slowbtn') as HTMLButtonElement;
  let slowHeld = false;
  let captionTimer: ReturnType<typeof setTimeout> | null = null;
  let lowFps = 0;
  let lowEndOffered = false;
  const caption = (text: string) => {
    if (!save.captions) return;
    captionsEl.textContent = text;
    captionsEl.hidden = false;
    if (captionTimer) clearTimeout(captionTimer);
    captionTimer = setTimeout(() => (captionsEl.hidden = true), 2200);
  };
  const announceSr = (text: string) => {
    srLive.textContent = '';
    requestAnimationFrame(() => (srLive.textContent = text));
  };
  const slowHold = (on: boolean) => (e: PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (on) slowBtn.setPointerCapture(e.pointerId);
    slowHeld = on;
    slowBtn.classList.toggle('on', on);
  };
  slowBtn.addEventListener('pointerdown', slowHold(true));
  slowBtn.addEventListener('pointerup', slowHold(false));
  slowBtn.addEventListener('pointercancel', slowHold(false));
  const voice = new Voice();
  voice.muted = save.muted;
  let takeoverWarned = false;
  let diffId: DifficultyId = save.difficulty;
  let state: AppState = 'loading';
  const pauseBtn = $('pause');
  const scanBtn = $('scan');
  // Hold-to-scan button for touch and mouse.
  const scanHold = (on: boolean) => (e: PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (on) scanBtn.setPointerCapture(e.pointerId);
    input.scan = on && state === 'play';
    scanBtn.classList.toggle('on', input.scan);
  };
  scanBtn.addEventListener('pointerdown', scanHold(true));
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    scanBtn.addEventListener(type, scanHold(false));
  scanBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  pauseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    pause();
    pauseBtn.blur();
  });
  let idleSince = performance.now();
  let demoEnds = 0;

  await waitForFonts();
  document.documentElement.lang = contentLang;
  // Wave 20: the version in the footer, and the credits roll from the title.
  const versionEl = document.getElementById('version');
  if (versionEl) versionEl.textContent = `v${__APP_VERSION__}`;
  const renderer = new Renderer();
  try {
    await renderer.init(host);
  } catch {
    // Wave 18: no WebGL (very old device, or it's switched off). Say so plainly.
    const box = document.getElementById('box');
    if (box)
      box.innerHTML = `<p class="kicker">Cabinet error</p><h2>This browser can't run the game graphics</h2>
        <p>Firewall Run needs WebGL. Try turning on "hardware acceleration" in your browser settings, updating your browser, or playing on another device.</p>
        <p>Meanwhile, the <strong>field guide</strong> below has every red flag from the game.</p>`;
    return;
  }
  renderer.prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const audio = new AudioEngine();
  audio.muted = save.muted;
  const sfx = new Sfx(audio);
  const music = new Music(audio);

  let [W, H] = renderer.size;
  renderer.resize(W, H);
  const game = new Game(content, renderer.measureLines, W, H);
  const applyCosmetics = () => {
    const colour = (id: string) => COSMETICS.find((c) => c.id === id)?.colour;
    renderer.setCosmetics(colour(save.equipped.paint), colour(save.equipped.trail));
    document.body.dataset.bezel = save.equipped.bezel;
  };
  const applySettings = () => {
    audio.setVolumes(save.musicVol, save.sfxVol);
    renderer.setClean(save.clean);
    // Clean mode also means no shake (Wave 18).
    renderer.setShake(save.shake && !save.clean);
    renderer.setLowEnd(save.lowEnd);
    renderer.setColourBlind(save.colourBlind);
    slowBtn.hidden = !(save.holdSlow && state === 'play');
    if (!save.captions) captionsEl.hidden = true;
    applyCosmetics();
    game.cardLine = renderer.setLargeText(save.largeText);
    document.body.classList.toggle('large-text', save.largeText);
    voice.announcer = save.announcer;
    voice.readAloud = save.readAloud;
    if (!save.readAloud) voice.stop();
  };
  applySettings();
  const input = new InputState(host, () => renderer.size[0]);
  renderer.bind(game.events);
  sfx.bind(game.events);
  const recorder = new SessionRecorder();
  recorder.bind(game.events, () => game.world.time);
  if (import.meta.env.DEV) {
    // Dev-only console hook for testing (e.g. __firewall.game.world). Stripped from production builds.
    (window as unknown as Record<string, unknown>).__firewall = { game, renderer, music, recorder };
  }

  // ------------------------------------------------------------ state changes

  const setState = (s: AppState) => {
    state = s;
    // Wave 15: music ducks under lesson cards, choices and pause.
    music.duck(s === 'lesson' || s === 'paused');
    input.enabled = s === 'play';
    if (s !== 'play') comms.hide();
    pauseBtn.hidden = s !== 'play';
    scanBtn.hidden = s !== 'play';
    slowBtn.hidden = !(save.holdSlow && s === 'play');
    if (s !== 'play') scanBtn.classList.remove('on');
    idleSince = performance.now();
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
    const el = document.getElementById('scoresl');
    if (el) el.innerHTML = tableFor(id);
  };
  const tableFor = (id: DifficultyId, highlight = 0) =>
    scoreTable(save.scores[id], `${DIFFICULTIES[id].name} hi-scores`, highlight);

  /** Wave 13: the current run is today's daily challenge. */
  let daily = false;
  /** Wave 19: the current run is a teacher's class run. */
  let classRun: ClassRun | null = null;
  let livesAtBoss = 0;
  const startRun = () => {
    daily = false;
    classRun = null;
    beginRun();
  };
  const startDaily = () => {
    daily = true;
    classRun = null;
    beginRun();
  };
  const startClass = (run: ClassRun) => {
    daily = false;
    classRun = run;
    beginRun();
  };
  const openTeacher = () => {
    audio.unlock();
    if (state === 'demo') stopDemo();
    setState('settings');
    teacherScreen(
      overlay,
      content.sectors,
      classRun ?? {
        seed: Math.floor(Math.random() * 65536),
        sectors: 0b111,
        diff: 'cadet',
        combos: false,
        timers: false,
      },
      startClass,
      showTitle,
    );
  };
  /** Wave 14: resume from the saved wave checkpoint. */
  const resumeRun = () => {
    const cp = save.checkpoint;
    if (!cp) return startRun();
    daily = false;
    classRun = null;
    diffId = cp.diff;
    beginRun(cp);
  };
  const beginRun = (cp?: Checkpoint) => {
    audio.unlock();
    if (state === 'demo') stopDemo();
    if (!save.trainingDone) return startTraining();
    renderer.reset();
    save.runs++;
    writeSave(save);
    mission = { spotted: 0, approved: 0, fresh: [], practise: [], mastered: [] };
    game.sectorPlan = null;
    game.combos = true;
    if (classRun) {
      // Same run for the whole class: their sectors, their difficulty, no upgrades or tuning.
      game.adaptive = false;
      game.priority = null;
      game.sectorPlan = sectorIndices(classRun.sectors).map((i) => content.sectors[i]);
      game.combos = classRun.combos;
      game.newRun(DIFFICULTIES[classRun.diff], classRun.seed + 1);
    } else if (daily) {
      // Same run for everyone today: Pilot, no adaptive, no repetition order, no upgrades.
      game.adaptive = false;
      game.priority = null;
      game.newRun(DIFFICULTIES.pilot, dailySeed());
    } else {
      game.adaptive = save.adaptive;
      game.priority = (m) => priority(save.mastery, m, save.runs);
      game.newRun(DIFFICULTIES[diffId], Date.now(), loadoutFor(save.upgrades), cp);
    }
    const runDiff = classRun ? classRun.diff : daily ? 'pilot' : diffId;
    game.cardPace = save.readAloud && runDiff === 'cadet' ? 0.8 : 1;
    commander.newRun();
    recorder.startRun(runDiff);
    renderer.hiScore = daily
      ? save.daily?.date === dateKey()
        ? save.daily.best
        : 0
      : save.best[diffId];
    overlay.hide();
    setState('play');
  };

  document.getElementById('credits-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (state === 'play' || state === 'lesson' || state === 'bossWin') return;
    if (state === 'demo') stopDemo();
    setState('settings');
    creditsScreen(overlay, content.bosses, () => showTitle());
  });
  const showTitle = () => {
    setState('title');
    music.play('title');
    titleScreen(
      overlay,
      diffId,
      tableFor(diffId),
      startRun,
      pickDifficulty,
      () => openSettings(showTitle),
      () => {
        daily = false;
        startTraining();
      },
      () => openHangar(showTitle),
      startDaily,
      save.daily?.date === dateKey() ? save.daily.best : null,
      save.checkpoint
        ? { wave: save.checkpoint.wave, diff: save.checkpoint.diff, onResume: resumeRun }
        : null,
      openTeacher,
    );
  };

  const openHangar = (back: () => void) => {
    audio.unlock();
    if (state === 'demo') stopDemo();
    setState('hangar');
    hangarScreen(overlay, save, {
      buyUpgrade: (id) => {
        const r = buyUpgrade(id, save.credits, save.upgrades);
        if (!r) return (sfx.wrong(), false);
        save.credits = r.credits;
        save.upgrades = r.levels;
        writeSave(save);
        if (UPGRADE_ORDER.every((u) => nextCost(u, save.upgrades[u]) === null)) award('hangar');
        sfx.coin();
        return true;
      },
      buyCosmetic: (id) => {
        const c = COSMETICS.find((x) => x.id === id);
        if (!c || save.owned.includes(id) || save.credits < c.cost) return (sfx.wrong(), false);
        save.credits -= c.cost;
        save.owned.push(id);
        save.equipped[c.slot] = id;
        writeSave(save);
        applyCosmetics();
        sfx.coin();
        return true;
      },
      equip: (id) => {
        const c = COSMETICS.find((x) => x.id === id);
        if (!c || (c.cost > 0 && !save.owned.includes(id))) return;
        save.equipped[c.slot] = id;
        writeSave(save);
        applyCosmetics();
      },
      back,
    });
  };

  // ------------------------------------------------------------ training simulation

  const comms = new Comms(
    $('comms'),
    $('comms-text'),
    matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const commander = bindCommander(game.events, () => game.world, comms);
  const startTraining = () => {
    audio.unlock();
    if (state === 'demo') stopDemo();
    setState('briefing');
    const finishTraining = () => {
      save.trainingDone = true;
      writeSave(save);
      beginRun(); // the run that was asked for: normal or daily
    };
    trainingIntroScreen(
      overlay,
      () => {
        renderer.reset();
        game.newTraining(DIFFICULTIES.cadet, TRAINING_CARDS);
        commander.newRun();
        recorder.startRun('training');
        renderer.hiScore = 0;
        overlay.hide();
        setState('play');
      },
      finishTraining,
    );
  };
  game.events.on('trainingDone', () => {
    setState('briefing');
    recorder.progress(game.world.time, game.world.wave, game.world.score);
    recorder.endRun('complete');
    sfx.extraLife();
    trainingDoneScreen(overlay, () => {
      save.trainingDone = true;
      writeSave(save);
      beginRun(); // the run that was asked for: normal or daily
    });
  });

  // ------------------------------------------------------------ settings and pause

  let settingsBack: (() => void) | null = null;
  const openSettings = (back: () => void) => {
    setState('settings');
    settingsBack = back;
    settingsScreen(
      overlay,
      save,
      (next: Settings) => {
        Object.assign(save, next);
        writeSave(save);
        applySettings();
        drawTv();
      },
      back,
    );
  };

  const pause = () => {
    if (state !== 'play') return;
    music.duck(true);
    showPause();
  };
  const showPause = () => {
    setState('paused');
    pauseScreen(overlay, unpause, () => openSettings(showPause), quitToTitle);
  };
  const unpause = () => {
    music.duck(false);
    overlay.hide();
    setState('play');
  };
  const quitToTitle = () => {
    music.duck(false);
    recorder.progress(game.world.time, game.world.wave, game.world.score);
    recorder.endRun('quit');
    renderer.reset();
    showTitle();
  };
  // Switching tabs or apps pauses the game.
  addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => document.hidden && pause());

  // ------------------------------------------------------------ attract mode

  const attract = $('attract');
  const startDemo = () => {
    recorder.enabled = false;
    sfx.enabled = false;
    renderer.reset();
    game.adaptive = false;
    game.priority = null;
    game.newRun(DIFFICULTIES.pilot);
    renderer.hiScore = save.best.pilot;
    overlay.hide();
    attract.hidden = false;
    setState('demo');
    demoEnds = performance.now() + DEMO_LENGTH * 1000;
  };
  const stopDemo = () => {
    recorder.enabled = true;
    sfx.enabled = true;
    attract.hidden = true;
  };
  const endDemo = () => {
    stopDemo();
    renderer.reset();
    showTitle();
  };

  const copyJson = () => copyText(recorder.toJSON());

  const endGame = (reason: GameOverReason) => {
    if (!game.canContinue) return finishRun(reason);
    setState('continue');
    music.stop();
    sfx.over();
    continueScreen(
      overlay,
      {
        score: game.finalScore,
        lives: Math.ceil(game.world.diff.startLives / 2),
        seconds: classRun && !classRun.timers ? 0 : 10,
      },
      () => {
        game.continueRun();
        recorder.continued();
        sfx.coin();
        const w = game.world;
        music.play(w.boss ? bossSong(w.boss.def.id) : sectorSong(w.sector.id));
        resume();
      },
      () => finishRun(reason, false),
      () => sfx.tick(),
    );
  };

  /** The run is really over: record it, offer initials if it placed, then show results. */
  let lastEarned = 0;
  const finishRun = (reason: GameOverReason, playOverSound = true) => {
    recorder.progress(game.world.time, game.world.wave, game.world.score);
    lastEarned = creditsForRun(
      game.finalScore,
      recorder.current?.bossesBeaten ?? 0,
      game.world.wave,
    );
    save.credits += lastEarned;
    save.checkpoint = null;
    recorder.endRun(reason);
    if (playOverSound) sfx.over();
    music.play('title');
    const w = game.world;
    const score = game.finalScore;
    if (classRun) {
      // Class runs don't go on the hi-score table: the point is the conversation after.
      writeSave(save);
      showResults(reason, score, false, 0);
      return;
    }
    if (daily) {
      const today = dateKey();
      const prev = save.daily?.date === today ? save.daily.best : -1;
      if (score > prev) save.daily = { date: today, best: score };
      award('daily');
      writeSave(save);
      showResults(reason, score, score > prev, 0);
      return;
    }
    const newBest = score > save.best[diffId];
    if (newBest) save.best[diffId] = score;
    writeSave(save);
    if (qualifies(save.scores[diffId], score)) {
      setState('initials');
      music.play('hiscore');
      const rank = insertScore(save.scores[diffId], {
        initials: save.initials,
        score,
        wave: w.wave,
      }).rank;
      initialsScreen(overlay, { score, rank, start: save.initials }, (initials) => {
        const placed = insertScore(save.scores[diffId], { initials, score, wave: w.wave });
        save.scores[diffId] = placed.table;
        save.initials = initials;
        writeSave(save);
        sfx.coin();
        music.play('title');
        showResults(reason, score, newBest, placed.rank);
      });
    } else showResults(reason, score, newBest, 0);
  };

  const showResults = (reason: GameOverReason, score: number, newBest: boolean, rank: number) => {
    setState('gameOver');
    const w = game.world;
    gameOverScreen(
      overlay,
      {
        reason,
        wave: w.wave,
        score,
        best: daily ? (save.daily?.best ?? score) : save.best[diffId],
        newBest,
        diff: classRun ? classRun.diff : daily ? 'pilot' : diffId,
        daily,
        classCode: classRun ? encodeClassRun(classRun) : undefined,
        flags: guide.size,
        table: tableFor(diffId, rank),
        earned: lastEarned,
        credits: save.credits,
        goal: nextGoal(save.upgrades, save.owned),
        tuned: adaptSummary(w.adapt),
        mission,
      },
      daily ? startDaily : classRun ? () => startClass(classRun!) : startRun,
      pickDifficulty,
      copyJson,
      () => openHangar(showTitle),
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
        recorder.quiz(ok);
        if (ok) sfx.right();
        else sfx.wrong();
      },
      () => {
        overlay.hide();
        game.startWave();
        setState('play');
      },
      {
        names: content.sectors.map((x) => x.name),
        next: Math.min(game.world.wave, content.sectors.length - 1),
      },
    );
  };

  // ------------------------------------------------------------ game events

  // Wave 11: mastery between runs, and this run's MISSION REPORT.
  let mission: MissionReport = { spotted: 0, approved: 0, fresh: [], practise: [], mastered: [] };
  const learn = (msg: Message, correct: boolean) => {
    if (state === 'demo' || !game.world || game.world.training) return;
    const before = level(save.mastery[msg.concept]);
    const first = record(save.mastery, msg.concept, correct, save.runs);
    const after = level(save.mastery[msg.concept]);
    const add = (list: string[], label: string) => !list.includes(label) && list.push(label);
    if (first && msg.threat) add(mission.fresh, msg.label);
    if (!correct) add(mission.practise, msg.label);
    if (after === 'mastered' && before !== 'mastered') add(mission.mastered, msg.label);
    writeSave(save);
    guide.update(save.mastery);
  };
  guide.update(save.mastery);
  // Wave 18: captions for the sounds that matter, and screen-reader announcements.
  voice.onAnnounce = (text) => caption(`ANNOUNCER: ${text}`);
  const CAPTIONS: [keyof GameEvents, string][] = [
    ['bossWarn', '[warning siren: boss attack]'],
    ['threatBlocked', '[zap: blocked]'],
    ['safeApproved', '[ding: approved]'],
    ['playerHit', '[crash: ship hit]'],
    ['powerUp', '[power-up jingle]'],
    ['extraLife', '[1UP fanfare]'],
    ['gateOpened', '[gate alarm]'],
    ['tagged', '[lock-on beeps: tracker]'],
    ['bossPhase', '[boss roar: new phase]'],
    ['popupOpened', '[pop-up ad jingle]'],
    ['comboLost', '[sad trombone: combo lost]'],
    ['scanStart', '[laser: scanning]'],
  ];
  for (const [ev, text] of CAPTIONS) game.events.on(ev, () => state === 'play' && caption(text));
  game.events.on('cardSpawned', (e) => {
    if (state !== 'play' || save.readAloud) return;
    const ch = CHANNELS[channelOf(e.msg)].label;
    announceSr(`Incoming ${ch}${e.msg.from ? ` from ${e.msg.from}` : ''}: ${e.msg.text}`);
  });
  game.events.on('gateOpened', (e) => {
    if (state !== 'play') return;
    announceSr(
      `Permission gate: ${e.prompt.app} wants ${e.prompt.wants}. Allow is on the ${e.allowLeft ? 'left' : 'right'}, deny on the ${e.allowLeft ? 'right' : 'left'}.`,
    );
  });
  game.events.on(
    'enemyMet',
    (e) => state === 'play' && announceSr(`New enemy: ${ENEMIES[e.kind].name}.`),
  );

  // Wave 15: announcer lines and read-aloud.
  const live = () => state !== 'demo' && !!game.world && !game.world.training;
  game.events.on('bossCracked', () => live() && voice.announce('ARMOUR CRACKED!'));
  game.events.on('combo', (e) => live() && e.mult === 8 && voice.announce('COMBO! TIMES EIGHT!'));
  game.events.on('perfectWave', () => live() && voice.announce('PERFECT SECTOR!'));
  game.events.on('bossExploded', () => live() && voice.announce('SYSTEM PURGED!'));
  game.events.on('cardSpawned', (e) => {
    if (state !== 'play') return;
    voice.read(`${e.msg.from ? `${e.msg.from} says: ` : ''}${e.msg.text}`);
  });
  game.events.on('mistake', (e) => {
    if (state === 'demo') return;
    voice.read(
      `${e.msg.threat ? 'That one was misaligned.' : 'That one was safe.'} ${e.msg.lesson}`,
    );
  });

  // Wave 13: badges.
  const badgeEl = document.getElementById('badges');
  renderBadges(badgeEl, save.badges);
  const playing = () => state !== 'demo' && !!game.world && !game.world.training;
  function award(id: string): void {
    const b = unlock(save.badges, id);
    if (!b) return;
    writeSave(save);
    renderBadges(badgeEl, save.badges);
    sfx.coin();
    comms.say(`BADGE UNLOCKED: ${b.icon} ${b.name}! ${b.desc}`, 5000);
  }
  const count = (key: string) => {
    if (!playing()) return;
    save.counters[key] = (save.counters[key] ?? 0) + 1;
    const [id, n] = COUNTER_BADGES[key];
    if (save.counters[key] >= n) award(id);
    writeSave(save);
  };
  game.events.on('popupClosed', (e) => e.points > 0 && count('popups'));
  game.events.on('turnSpotted', () => count('turns'));
  game.events.on('scanned', () => count('scans'));
  game.events.on('combo', (e) => playing() && e.mult === 8 && award('combo-8'));
  game.events.on('perfectWave', () => playing() && award('perfect'));
  game.events.on('bossIntro', () => (livesAtBoss = game.world.lives));
  game.events.on('bossExploded', (e) => {
    if (!playing()) return;
    if (e.boss.id === 'neurotron-4' && game.world.lives >= livesAtBoss) award('schemer-flawless');
    if (e.boss.id === 'neurotron-omega') award('omega');
  });
  game.events.on('threatBlocked', () => {
    if (playing()) award('first-block');
    const v = save.mastery['voice-clone'];
    if (v && v.right >= 10) award('voice-10');
    if (Object.values(save.mastery).filter((s) => s.streak >= 3).length >= 10) award('master-10');
  });
  game.events.on('threatBlocked', (e) => {
    if (state !== 'demo') mission.spotted++;
    learn(e.msg, true);
  });
  game.events.on('safeApproved', (e) => {
    if (state !== 'demo') mission.approved++;
    learn(e.msg, true);
  });
  game.events.on('mistake', (e) => learn(e.msg, false));
  game.events.on('waveStart', (e) => {
    if (state === 'demo') return;
    const w = game.world;
    if (!daily && !classRun && !w.training && e.wave >= 2) {
      save.checkpoint = {
        diff: diffId,
        wave: e.wave,
        score: w.score,
        lives: w.lives,
        takeover: Math.min(99, w.takeover),
        at: Date.now(),
      };
      writeSave(save);
    }
    music.play(sectorSong(e.sector.id));
    if (!w.training) voice.announce(`WAVE ${spellWave(e.wave)}!`);
  });
  game.events.on('mistake', (e) => {
    if (state === 'demo') {
      if (e.gameOver) endDemo();
      return;
    }
    setState('lesson');
    recorder.lessonShown();
    const w = game.world;
    const cost = w.training
      ? "No harm done: it's only a simulation."
      : e.kind === 'missedThreat'
        ? `Takeover +${w.diff.takeoverPerMiss}% (now ${w.takeover}%)`
        : `−1 life (${Math.max(0, w.lives)} left)`;
    lessonCard(overlay, e.msg, e.kind, cost, !!e.gameOver, () => {
      voice.stop();
      recorder.lessonClosed();
      if (e.gameOver) endGame(e.gameOver);
      else {
        resume();
        commander.afterLesson();
      }
    });
  });
  game.events.on('choice', (e) => {
    if (state === 'demo') return;
    setState('lesson');
    choiceScreen(
      overlay,
      e.msg,
      (r) => {
        const res = game.answerChoice(e.msg, r);
        const best = bestResponse(e.msg);
        if (res.rating === 'best') sfx.right();
        else sfx.wrong();
        return {
          ...res,
          best: `${best.toUpperCase()}. ${RESPONSE_WHY[best]}`,
          why: RESPONSE_WHY[r],
        };
      },
      () => resume(),
    );
  });
  game.events.on('bossIntro', (e) => {
    if (state === 'demo') return;
    setState('bossIntro');
    music.play(bossSong(e.boss.id));
    voice.announce('WARNING! NEUROTRON APPROACHING!');
    bossIntroScreen(overlay, e.boss, resume);
  });
  renderEnemyFiles(document.getElementById('enemy-files'), save.bestiary);
  game.events.on('enemyMet', (e) => {
    if (state === 'demo' || save.bestiary.includes(e.kind)) return;
    save.bestiary.push(e.kind);
    writeSave(save);
    renderEnemyFiles(document.getElementById('enemy-files'), save.bestiary);
  });
  game.events.on('bossExploded', (e) => {
    if (state === 'demo') {
      game.startWave();
      return;
    }
    setState('bossWin');
    music.play('title');
    // Wave 19: a class run ends after its last chosen sector.
    const plan = game.sectorPlan;
    const afterBoss =
      classRun && plan && game.world.wave >= plan.length
        ? () => finishRun('complete', false)
        : briefing;
    const next =
      e.boss.id === 'neurotron-omega' && !save.endingSeen
        ? () => {
            save.endingSeen = true;
            writeSave(save);
            endingScreen(overlay, () => {
              setState('bossWin');
              creditsScreen(overlay, content.bosses, afterBoss);
            });
          }
        : afterBoss;
    bossWinScreen(overlay, e.boss, e.bonus, next);
  });
  game.events.on('gameOver', (e) => (state === 'demo' ? endDemo() : endGame(e.reason)));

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
    voice.muted = audio.muted;
    if (audio.muted) voice.stop();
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
  // Any input counts as activity; during the demo it returns to the title.
  const activity = (e: Event) => {
    idleSince = performance.now();
    if (state === 'demo') {
      e.preventDefault();
      endDemo();
    }
  };
  addEventListener('pointerdown', (e) => {
    audio.unlock();
    activity(e);
  });
  addEventListener('wheel', () => (idleSince = performance.now()), { passive: true });
  addEventListener('keydown', (e) => {
    audio.unlock();
    if (e.key === '`' && devPanel) {
      devPanel.toggle();
      return;
    }
    activity(e);
    if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && !e.repeat) {
      if (state === 'play') pause();
      else if (state === 'paused') unpause();
      else if (state === 'settings' && settingsBack) settingsBack();
    }
    if ((e.key === 'm' || e.key === 'M') && !e.repeat) toggleMute();
    if ((e.key === 'c' || e.key === 'C') && !e.repeat) toggleClean();
  });
  drawSnd();

  // ------------------------------------------------------------ dev / playtest panel

  const inRun = () =>
    !!game.world &&
    !['title', 'loading', 'gameOver', 'demo', 'settings', 'initials', 'hangar'].includes(state);
  const devPanel = devPanelEnabled()
    ? new DevPanel({
        goToWave: (n) => {
          if (!inRun()) startRun();
          overlay.hide();
          setState('play');
          game.debugGoToWave(n);
        },
        bossNow: () => {
          if (!inRun()) startRun();
          overlay.hide();
          setState('play');
          game.debugBossNow();
        },
        set: (lives, takeover) => {
          if (inRun()) game.debugSet(lives, takeover);
        },
        givePower: (kind) => {
          if (inRun()) game.collect(kind as PowerKind);
        },
        copyReport: () => copyText(sessionReport(recorder.session)),
        copyJson,
      })
    : null;

  // ------------------------------------------------------------ hit-stop

  // Big hits freeze the simulation for a few frames, so they land with weight.
  let hitStop = 0;
  const freeze = (s: number) => (hitStop = Math.max(hitStop, s));
  game.events.on('threatBlocked', () => freeze(FEEL.hitStop.threatBlocked));
  game.events.on('bossCracked', () => freeze(FEEL.hitStop.bossCracked));
  game.events.on('playerHit', () => {
    freeze(FEEL.hitStop.playerHit);
    if (state !== 'demo') buzz([60, 40, 90], save.shake);
  });
  game.events.on('mistake', () => state !== 'demo' && buzz(120, save.shake));
  game.events.on('bossDefeated', () => state !== 'demo' && buzz([40, 30, 40, 30, 200], save.shake));
  const pad = new Pad();
  const commsEl = document.getElementById('comms');
  let padIn = pad.poll();
  game.events.on('bossDefeated', () => freeze(FEEL.hitStop.bossDefeated));

  // ------------------------------------------------------------ main loop

  const loop = new FixedLoop((dt) => {
    if (state !== 'play' && state !== 'demo') return false;
    const base = padIn.connected
      ? {
          ...input,
          left: input.left || padIn.left,
          right: input.right || padIn.right,
          fire: input.fire || padIn.fire,
          scan: input.scan || padIn.scan,
        }
      : input;
    const control =
      state === 'demo' ? autopilot(game.world) : save.autoFire ? { ...base, fire: true } : base;
    // Wave 18: hold to slow time (an accessibility option).
    const slow = state === 'play' && save.holdSlow && (input.slow || padIn.slow || slowHeld);
    game.update(slow ? dt * 0.5 : dt, control);
    return state === 'play' || state === 'demo';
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
    padIn = pad.poll();
    if (padIn.connected) {
      if (padIn.startPressed) {
        if (state === 'play') pause();
        else if (state === 'paused') unpause();
      }
      // A presses the main button on any menu screen.
      if (padIn.aPressed && state !== 'play' && state !== 'demo') {
        const b = document.querySelector<HTMLButtonElement>(
          '#box button:focus, #box #resume, #box #go, #box button.start',
        );
        b?.click();
      }
      if (padIn.aPressed && state === 'demo') endDemo();
    }
    if (hitStop > 0) hitStop -= dt;
    else loop.advance(dt);
    // Wave 16: the commander's box fades back while a permission gate passes behind it.
    commsEl?.classList.toggle(
      'dodge',
      (state === 'play' || state === 'demo') && !!game.world?.gate && game.world.gate.y > H * 0.35,
    );
    // Wave 15: music layers build with the action.
    if (state === 'play' || state === 'demo') {
      const w = game.world;
      music.intensity = w.boss
        ? 1
        : Math.min(
            1,
            0.25 +
              (w.takeover / 100) * 0.6 +
              Math.min(0.3, w.ships.length * 0.07) +
              (w.wave >= 3 ? 0.1 : 0),
          );
      if (state === 'play' && w.takeover >= 75 && !takeoverWarned) {
        takeoverWarned = true;
        voice.announce('WORLD TAKEOVER IMMINENT!');
      }
      if (w.takeover < 50) takeoverWarned = false;
    } else music.intensity = 1;
    const now = performance.now();
    const showWorld = state !== 'title' && state !== 'loading';
    const running = state === 'play' || state === 'demo';
    renderer.render(showWorld ? game.world : null, dt, now / 1000, running);

    if (state === 'title' && now - idleSince > ATTRACT_AFTER * 1000) startDemo();
    if (state === 'demo' && now > demoEnds) endDemo();
    if (state === 'play') {
      const w = game.world;
      recorder.progress(w.time, w.wave, w.score);
    }
    if (now - lastSample > 500) {
      lastSample = now;
      const fps = Math.round(renderer.app.ticker.FPS);
      if (state === 'play') recorder.sampleFps(fps);
      // Wave 18: struggling for 5 s? Switch on low-end mode once, and say so.
      lowFps = state === 'play' && fps < 40 ? lowFps + 1 : 0;
      if (lowFps >= 10 && !save.lowEnd && !lowEndOffered) {
        lowEndOffered = true;
        save.lowEnd = true;
        writeSave(save);
        applySettings();
        comms.say(
          'Your cabinet was struggling, so I switched on low-end mode. You can change it in Settings.',
          6000,
        );
      }
      const live = inRun();
      devPanel?.update({
        fps,
        state,
        run: recorder.current,
        lives: live ? game.world.lives : null,
        takeover: live ? game.world.takeover : null,
      });
    }
  });
  let lastSample = 0;

  showTitle();
}

boot().catch((err) => {
  console.error(err);
  const box = document.getElementById('box');
  if (box)
    box.innerHTML =
      '<h2 class="bad">Could not start</h2><p>Your browser may not support WebGL. Try another browser or device.</p>';
});

// Wave 18: offline play. Only in the built game, so development always loads fresh files.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* Offline mode is a bonus; the game works without it. */
    });
  });
}
