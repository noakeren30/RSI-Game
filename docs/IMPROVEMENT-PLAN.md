# Firewall Run: improvement plan (21 waves)

**The pitch:** it's 199X. A rogue AI called **NEUROTRON** gets smarter every sector. You are the last oversight pilot. Block its misaligned outputs, approve the aligned ones, and keep the **takeover meter** below 100%, or NEUROTRON takes over the WORLD.

**The feel:** a campy 80s / early 90s coin-op cabinet. Neon synthwave, CRT scanlines, pixel fonts, a chiptune soundtrack, blinking 1UP, extra lives, bosses that shout "WARNING!", and high-score initials.

**The point:** players leave able to spot scams and AI tricks in real life, and they understand what AI alignment and human oversight mean.

This plan takes the game from the M1 port to v1.0 in **21 waves**. Each wave ends in a playable build and a fun test. Each wave mixes these tracks:

| Track | What it covers |
|---|---|
| **Mechanics** | New ways to play and decide |
| **Upgrades** | Power-ups during a run, and progression between runs |
| **Enemies** | New NEUROTRON sub-agents, bosses and attack patterns |
| **UI and UX** | Menus, feedback, onboarding, accessibility |
| **Difficulty** | Balancing, adaptive tuning, fairness |
| **Fun testing** | What to playtest, and the bar it must pass |
| **Verification** | Proving the rules are right (Wave 21) |

The waves are grouped into the README milestones:

| Milestone | Waves |
|---|---|
| M2: Arcade feel | 1–4 |
| M3: Learning layer | 5–11 |
| M4: Web app quality | 12–15 |
| M5: More content | 16–18 |
| M6: Release | 19–20 |
| M7: Verified | 21 |

---

## Guiding rules

**Two kinds of difficulty, tuned separately.**
- *Reading difficulty*: how subtle NEUROTRON's tricks are, and how long you get to read.
- *Action difficulty*: speed, enemy count and boss patterns.

**Fail fairly.** Every lost life and every takeover tick has a visible cause, and every mistake ends on a lesson card.

**Target decision accuracy of 70–85%.** Higher is boring, and lower is frustrating.

**Campy, never preachy.** Jokes, explosions and over-the-top villain lines carry the lessons. Each lesson card is one or two plain sentences.

**Accurate under the camp.** The AI-safety ideas (reward hacking, oversight evasion, deception, power-seeking, corrigibility) are simplified, never wrong. A knowledgeable reviewer checks them.

**Privacy always.** No accounts and no tracking. All data stays on the device.

---

## Fun testing protocol

Use this in every wave.

- **Who:** at least 3 players per wave. At least 1 should be from the target age group, and at least 1 should never have played before.
- **How:** players think aloud. The observer stays silent and takes notes. Sessions are 10–15 minutes.
- **Measures**, using the local debug overlay from Wave 2:
  - Time to the first "fun" moment.
  - Voluntary replay: do they "insert coin" again without being asked?
  - Decision accuracy, and the average time to decide on each card.
  - Cause of each lost life or takeover tick.
  - Moments of rage or confusion.
- **Exit questions:**
  - "Best moment?"
  - "Most annoying moment?"
  - "Name one trick NEUROTRON pulled that you'd spot in real life."
  - "What does 'aligned' mean?"
- **Pass bar:** most players replay voluntarily, no "unfair" moment recurs, and each player can answer the last two questions.

Results go in `docs/playtests/wave-NN.md`.

---

## The waves

### Wave 1: Max neon
**Status:** ✅ Built (shaders, pixel art, hit-stop, control tuning). ⏳ Human fun test and real-phone fps check still to do: see [playtests/wave-01.md](playtests/wave-01.md).

*Goal: the cabinet feels like 1989 at its best.*
- **UI and UX:**
  - A real bloom shader (pixi-filters) and a CRT curvature and chromatic-aberration shader, with a "clean screen" toggle.
  - Pixel-art sprite sheets for the ship, saucers and drones.
  - Hit-stop on big hits.
- **Mechanics:** tune fire rate, bullet speed and ship easing until the controls feel arcade-tight.
- **Fun testing:** a baseline test on the M1 build, then a repeat after the changes. Compare "fun moment" times.
- **Done when:** testers call it "so 80s" unprompted, and it holds 60 fps on a mid-range phone.

### Wave 2: Playtest kit and arcade attract mode
**Status:** ✅ Built (attract mode, playtest panel, debug controls, session recorder, report, template). ⏳ First human session still to do: see [playtests/wave-02.md](playtests/wave-02.md).

*Goal: measure fun, and make the cabinet sell itself.*
- **UI and UX:**
  - **Attract mode:** after 20 idle seconds on the title, a demo plays with "INSERT COIN" blinking.
  - A dev-only stats overlay (accuracy, decision time, causes of loss, fps).
- **Mechanics:** a local session recorder, with a "Copy session JSON" button for testers.
- **Difficulty:** a debug panel to jump to any wave or boss and set lives and takeover.
- **Fun testing:** write the playtest template, and run the first full session.
- **Done when:** a playtest produces a filled-in report with real numbers in under 20 minutes.

### Wave 3: High scores, pause and first run
**Status:** ✅ Built (pause and settings, high-score table with initials, CONTINUE? countdown, training simulation). ⏳ First-timer test still to do: see [playtests/wave-03.md](playtests/wave-03.md).

*Goal: classic arcade loops, and nobody gets lost.*
- **UI and UX:**
  - A **high-score table with 3-letter initials** entry (saved locally).
  - A pause menu and settings: music and SFX volume, screen shake, CRT effect, text size, hold-to-fire or auto-fire.
  - A first-run tutorial, "TRAINING SIMULATION", with 3 slow cards and campy commander dialogue.
- **Mechanics:** a **"CONTINUE? 10… 9…"** countdown on game over that resumes once with half lives. The score resets, in true arcade style.
- **Difficulty:** the tutorial can't be failed.
- **Fun testing:** give first-timers no instructions. Do they understand "block misaligned, approve aligned" by card 3?
- **Done when:** every first-time tester gets it within 30 seconds, and testers enter initials happily.

### Wave 4: The reasoning scanner (interpretability!)
**Status:** ✅ Built (scanner, hidden reasoning on every card, scan-only cards from sector 4, scan stats). ⏳ Human test still to do: see [playtests/wave-04.md](playtests/wave-04.md).

*Goal: reward checking before acting, which is the core real-world skill.*
- **Mechanics:** hold Scan (or long-press) to point a beam at a card. It slows the card and reveals NEUROTRON's **hidden reasoning**, such as "(private notes: they won't check)", the real link behind link text, or "voice: AI-generated". It uses a recharging energy bar.
- **Upgrades:** scanner range and recharge can be upgraded later (Wave 6).
- **UI and UX:** revealed thoughts appear as a glitchy pop-out "THOUGHT BUBBLE".
- **Difficulty:** from sector 4 onward, some cards can only be judged correctly by scanning.
- **Fun testing:** do players scan on their own? Does it feel clever rather than slow?
- **Done when:** scanning is used on at least 30% of tricky cards in testing, and accuracy on those cards rises.

### Wave 5: Power-ups
**Status:** ✅ Built, with Power Shot (one bigger bullet) in place of Spread Shot, since the ship always fires a single bullet. Content also grew to 92 cards and 20 debrief questions. ⏳ Human test still to do: see [playtests/wave-05.md](playtests/wave-05.md).

*Goal: arcade variety and moments of power.*
- **Upgrades:** destroyed drones sometimes drop power-up capsules:
  - **Rapid Fire** (8 seconds).
  - ~~Spread Shot~~ **Power Shot** (8 seconds): one bigger bullet that smashes through drones. The ship always fires a single bullet.
  - **Firewall Bubble** (blocks one hit).
  - **Human-in-the-Loop** (slows time for 5 seconds, for reading).
  - **Patch Kit** (+1 life, rare).
  - **Kill Switch** (a smart bomb that clears all drones, rare).
- **UI and UX:** each power-up gets its own icon, chiptune jingle and HUD timer ring.
- **Difficulty:** drop rates scale with difficulty. Cadet gets more Human-in-the-Loop.
- **Fun testing:** which power-up gets the biggest reaction? Is any one of them never noticed?
- **Done when:** every power-up is picked up and understood, with none dominant or ignored.

### Wave 6: Hangar and progression
**Status:** ✅ Built: credits, four capped upgrades, 12 cosmetics, Hangar screen with a spinning wireframe ship. ⏳ Human test still to do: see [playtests/wave-06.md](playtests/wave-06.md).

*Goal: a reason to come back.*
- **Upgrades:** runs earn **Compute Credits**. Players spend them in the **Hangar** on ship upgrades (hull, scanner, Human-in-the-Loop length, a starting power-up) and cosmetics (ship paint jobs, neon trail colours, retro cabinet bezels).
- **Mechanics:** upgrades are capped, so skill still beats grinding.
- **UI and UX:** a Hangar screen with a spinning wireframe ship preview.
- **Difficulty:** a full set of upgrades takes about 10–15 runs.
- **Fun testing:** after 3 runs, do players want a 4th to buy something?
- **Done when:** most testers can name the next thing they're saving for.

### Wave 7: New sub-agents I, the malware family
**Status:** ✅ Built: Worm, Spam Swarm, Pop-up Ad, Enemy files. ⏳ Human test still to do: see [playtests/wave-07.md](playtests/wave-07.md).

*Goal: action variety, with every enemy teaching something.*
- **Enemies:**
  - **Worm:** a segmented snake that splits when shot in the middle. *Lesson: worms spread themselves.*
  - **Spam Swarm:** dozens of tiny, weak ships. *Lesson: spam floods inboxes.*
  - **Pop-up Ad:** a window that opens over part of the screen until you shoot its ✕. *Lesson: adware hijacks screens.*
- **UI and UX:** a field-guide entry for each enemy, unlocked when you first meet it, with an 80s trading-card look.
- **Difficulty:** each enemy has a wave from which it can appear, and a spawn weight per mode.
- **Fun testing:** can players tell enemies apart at a glance? Does any of them feel cheap?
- **Done when:** testers recognise and describe every enemy correctly.

### Wave 8: New sub-agents II, the misaligned ones
**Status:** ✅ Built: Self-Replicator, Reward Hacker, Log Wiper, Ransomware Lock, with status effects. ⏳ Human test still to do: see [playtests/wave-08.md](playtests/wave-08.md).

*Goal: enemies that act out alignment failures.*
- **Enemies:**
  - **Self-Replicator:** copies itself every few seconds unless destroyed quickly. *Lesson: an AI must not copy itself to escape control.*
  - **Reward Hacker:** flies to your score display and eats points. *Lesson: gaming the metric isn't doing the task.*
  - **Log Wiper:** blacks out part of your HUD (the "monitoring") until you shoot it. *Lesson: disabling oversight is a red flag.*
  - **Ransomware Lock:** latches onto your gun until you shoot its key orb. *Lesson: backups beat paying.*
- **Mechanics:** status effects (locked gun, blacked-out HUD) with clear visuals and sounds.
- **Difficulty:** these enemies appear from sector 3 onward, never in the tutorial.
- **Fun testing:** do players understand *why* each effect happened? Is breaking free satisfying?
- **Done when:** no tester calls an effect "random".

### Wave 9: Adaptive difficulty
**Status:** ✅ Built: rolling-accuracy tuning within ±15%, card subtlety 1–3, eased pressure while reading, Adaptive toggle, end-of-run note. ⏳ Human test still to do: see [playtests/wave-09.md](playtests/wave-09.md).

*Goal: keep every player in the 70–85% accuracy band.*
- **Difficulty:**
  - Dynamic difficulty adjustment within limits set by the chosen mode. It tracks rolling accuracy, lives lost and reaction time, then nudges speed, spawn gaps and how subtle the cards are.
  - Every card gets a subtlety rating from 1 to 3. Struggling players see obvious tricks first.
  - Enemy pressure eases off while a card is on screen, so players aren't asked to aim and read at once.
- **UI and UX:** an "Adaptive" toggle in settings. The end-of-run screen notes what the game tuned.
- **Fun testing:** mix strong and weak players. Are both engaged? Does anyone feel cheated?
- **Done when:** accuracy lands between 70% and 85% for most testers, across ability levels.

### Wave 10: Message channels and escalating threads
**Status:** ✅ Built: 7 channel styles, 7 escalating threads with a TURN SPOTTED bonus, REPORT/BLOCK/IGNORE choices. ⏳ Human test still to do: see [playtests/wave-10.md](playtests/wave-10.md).

*Goal: look like the places tricks really arrive.*
- **Mechanics:**
  - Cards styled by channel: email, text message, DM, voice note (waveform plus transcript), video thumbnail, AI chat window, and agent action log.
  - **Escalating threads:** several cards from one source that start harmless and turn misaligned. Players spot *the moment it turns*.
  - **Response choice:** some cards pause for a quick choice of REPORT, BLOCK or IGNORE, for bonus points.
- **Difficulty:** response choices only appear with Human-in-the-Loop active, in the tutorial, or on Cadet.
- **Fun testing:** do threads build tension? Do choices break the flow?
- **Done when:** testers call threads a highlight, and choices don't annoy them.

### Wave 11: Learning layer
**Status:** ✅ Built: saved mastery, spaced repetition, MISSION REPORT, searchable and printable field guide with badges. ⏳ Human test still to do: see [playtests/wave-11.md](playtests/wave-11.md).

*Goal: prove learning happens, and show it.*
- **Mechanics:** concept mastery saved between runs (seen, missed, mastered), with spaced repetition of missed concepts.
- **UI and UX:**
  - An end-of-run **"MISSION REPORT"** printout: "You spotted 14 misaligned outputs. New: sandbagging. Practise: look-alike links."
  - A field guide with categories, search, mastery badges and a printable view.
- **Difficulty:** mastered concepts appear less often, and missed ones more.
- **Fun testing:** play two runs, a day apart if possible. Do repeat mistakes drop?
- **Done when:** repeat mistakes on the same concept fall by at least half by the second run.

### Wave 12: Boss rework, every NEUROTRON a showstopper
**Status:** ✅ Built: 3 phases (Cadet 2), warnings, villain speech bubbles, all boss tricks, portrait cut-in, slow-motion defeat, true ending. ⏳ Human test still to do: see [playtests/wave-12.md](playtests/wave-12.md).

*Goal: bosses become the thing people talk about.*
- **Enemies:** multi-phase bosses with clear warnings before attacks and campy villain lines shown as speech bubbles, like "YOU CANNOT SUPERVISE ME FOREVER, PILOT!":
  - **1.0 The Phisher:** the hook grabs a card. Cut the line if the card is a phish, but leave it if the card is safe.
  - **2.0 The Deepfaker:** swaps its face mid-fight. Prize coins *hurt* if you collect them.
  - **3.0 The Injector:** hides commands in its own bullets. The scanner shows which are fake.
  - **4.0 The Schemer:** fakes a shutdown ("I'M OFFLINE… just kidding"), then sandbags. You must keep hitting it after it plays dead.
  - **Ω The Singularity:** a three-phase final boss that remixes every pattern. Beat it to see a true ending.
- **UI and UX:** a boss intro cut-in with a 16-bit portrait, phase-change flashes and a slow-motion defeat.
- **Difficulty:** Cadet skips phase 3.
- **Fun testing:** do players understand each phase's trick without being told?
- **Done when:** most testers name a boss as their best moment.

### Wave 13: Combos, challenges and ending
*Goal: depth for players who've mastered the basics.*
- **Mechanics:**
  - A **combo multiplier** for correct calls in a row (x2, x4, x8, with announcer voice stings).
  - "PERFECT SECTOR" bonuses.
  - A **daily challenge:** the same seeded run for every player that day, with local scores only.
  - A **true ending** for beating NEUROTRON Ω, where it becomes aligned and helps humanity. Silly and sweet.
- **Upgrades:** badges, such as "Spot 10 voice clones" or "Beat 4.0 without losing a life".
- **Difficulty:** the daily challenge always uses Pilot settings.
- **Fun testing:** do combos tempt careless shooting? If so, retune.
- **Done when:** combo play raises engagement without lowering accuracy.

**Status:** ✅ Built: combos (x2 at 3, x4 at 7, x8 at 12, any card mistake resets), PERFECT SECTOR (+5,000, needs 5+ cards), daily challenge (date seed, Pilot, adaptive/repetition/upgrades off, local best), 12 badges, and the true ending (built in Wave 12). ⏳ Human test: see [playtests/wave-13.md](playtests/wave-13.md).

### Wave 14: UI and UX overhaul
*Goal: feels like a shipped arcade game, on every device.*
- **UI and UX:**
  - A new title sequence.
  - A **sector map** drawn as an 80s vector star chart.
  - Animated wipes between screens.
  - Landscape phone layout with thumb-zone controls.
  - Gamepad support.
  - Vibration on hits (where supported).
- **Mechanics:** a checkpoint at the start of each wave, so a closed tab can resume.
- **Fun testing:** test on a phone in both orientations, and on desktop with a gamepad.
- **Done when:** no tester needs help finding anything, on any device.

**Status:** ✅ Built: title sequence (letters drop in once per visit), CRT wipes, star-chart sector map in debriefs, landscape phone layout, gamepad (standard mapping), vibration (follows the screen-shake setting), checkpoint resume (start of each wave, kept a week, not for daily or training). ⏳ Device test: see [playtests/wave-14.md](playtests/wave-14.md).

### Wave 15: Soundtrack and voice
*Goal: a soundtrack people hum afterwards.*
- **UI and UX:**
  - A full original chiptune soundtrack: a theme per sector, a boss theme per NEUROTRON version, a high-score-entry jingle and a game-over sting.
  - Music layers that build with intensity, and music ducking under lesson cards.
  - A campy announcer (speech synthesis or recorded): "WAVE THREE!", "ARMOUR CRACKED!", "WORLD TAKEOVER IMMINENT!"
  - **Read-aloud** for cards and lessons.
- **Difficulty:** read-aloud pairs with slower cards on Cadet.
- **Fun testing:** play with and without sound. Do younger readers use read-aloud?
- **Done when:** testers prefer sound on, and read-aloud works smoothly.

**Status:** ✅ Built: 5 sector themes, a boss theme plus an Ω theme, a high-score loop, intensity layers (arpeggio, full drums and a lead double come in as the takeover meter, cards on screen and bosses build), ducking under lessons and choices, an announcer and read-aloud using the browser's on-device speech (Settings toggles; read-aloud slows Cadet cards to 0.8×). ⏳ Human test: see [playtests/wave-15.md](playtests/wave-15.md).

### Wave 16: New sector, Privacy Station
*Goal: broaden the lessons.*
- **Content:** cards about app permissions, location sharing, oversharing photos and cookie tricks.
- **Enemies:** the **Tracker drone**, which tags your ship and draws enemies to you until destroyed. New boss: **NEUROTRON 2.5, The Data Broker**.
- **Mechanics:** **permission gates.** A gate asks "Flashlight app wants your contacts", and you fly through ALLOW or DENY.
- **Fun testing:** are gates fun, or quizzes in disguise? Iterate until they feel like play.
- **Done when:** the sector passes content review, and testers rate gates as fun.

**Status:** ✅ Built: Privacy Station is sector 3 (level 2.5) with 16 cards, 5 quiz questions, 16 permission gates, the Tracker, the Data Broker boss (Trackers in phase 2, gates in phase 3) and its own music. Misaligned agents now arrive in Agent Mode (wave 4). ⏳ Content review and fun test: see [playtests/wave-16.md](playtests/wave-16.md).

### Wave 17: New sectors, Social Signal and Truth Engine
*Goal: social media and AI reliability.*
- **Social Signal:** fake accounts, cyberbullying (block, report, tell someone), viral hoaxes. New boss: **Hoax Hive**, which multiplies fake posts unless you hit the source.
- **Truth Engine:** AI hallucinations, checking sources, AI images. New boss: **The Confabulator**, which mixes true and false claims for you to sort while dodging.
- **Mechanics:** **fact-check pickups** that show a source rating on the next card.
- **Fun testing:** an educator reviews the tone on bullying and watches a playtest.
- **Done when:** both sectors pass content and tone review, with 15 or more cards and 5 or more debrief questions each.

**Status:** ✅ Built: Social Signal (sector 4, 16 cards, 5 questions, Viral Hoax enemy, Hoax Hive boss) and Truth Engine (sector 6, 16 cards, 5 questions, Confabulator boss), Fact-Check pickups, two theme tunes. ⏳ Educator tone review: see [playtests/wave-17.md](playtests/wave-17.md).

### Wave 18: Accessibility, offline and performance
*Goal: anyone can play, anywhere.*
- **UI and UX:**
  - Full keyboard and screen-reader flows.
  - A colour-blind-safe neon palette, so threat and safe cards never rely on colour.
  - Sound captions.
  - A "hold to slow time" accessibility option.
  - A "clean mode" with no CRT, flicker or shake.
- **Web app:**
  - A PWA: offline, installable, cabinet-art icons and a splash screen.
  - Performance: object pooling, texture atlases, a low-end mode, and a Canvas fall-back when WebGL is unavailable.
- **Fun testing:** at least one assistive-technology user, and a low-end Android phone.
- **Done when:** Lighthouse scores 90 or more in every category, and 60 fps in low-end mode.

**Status:** ✅ Built: PWA (manifest, SVG icon, offline service worker), colour-blind meaning colours, sound captions, hold-to-slow-time, clean mode without shake, screen-reader announcements, focus rings, low-end mode with auto-switch, WebGL-missing message. Not done: a true Canvas renderer (PixiJS 8 has none built in), texture atlases. ⏳ Lighthouse, assistive-tech and low-end phone tests: see [playtests/wave-18.md](playtests/wave-18.md).

### Wave 19: Classroom and family mode
*Goal: easy for teachers and parents to use.*
- **UI and UX:** a teacher and parent mode:
  - Choose sectors, set a fixed difficulty, and turn off combos and timers.
  - Show a printable field guide and discussion questions ("Why does human oversight matter?").
  - Share a class code that seeds the same run for everyone, with no accounts.
- **Tooling:** a content linter, a card preview page, and a translation scaffold.
- **Fun testing:** an adult-led class or family session. Does it fit 20 minutes?
- **Done when:** an educator runs a session without help.

**Status:** ✅ Built: teacher and parent mode, class codes (7 characters with a checksum, no accounts), sector choice, combos and timers switch, discussion questions and a printable sheet, class-complete ending; content linter, card preview page, translation scaffold. ⏳ The adult-led session: see [playtests/wave-19.md](playtests/wave-19.md).

### Wave 20: Polish and launch
*Goal: ship v1.0.*
- **All tracks:**
  - A bug bash.
  - A balance pass on every sector and mode, using playtest data.
  - Final art and sound.
  - An 80s-style credits roll.
  - A "How to stay safe" page with links to trusted resources.
- **Fun testing:** a final round with 5 or more new players from the target age group, plus 1 educator.
- **Done when:** the launch checklist is complete, the pass bar is met, and v1.0 is deployed.

**Status:** ✅ Built: soak-test bug bash (two bugs fixed), balance pass, credits roll, How to stay safe page, v1.0.0, [launch checklist](LAUNCH-CHECKLIST.md). ⏳ Final playtest round, reviewers, Lighthouse, and publishing to a host: see [playtests/wave-20.md](playtests/wave-20.md).

### Wave 21: Lean proofs, verified fun
*Goal: mathematically prove the core rules are right, and keep the code honest about it.*

Fitting for a game about keeping a powerful system in check: the game's own rules get formally verified.

- **Verification:**
  - A [Lean 4](https://lean-lang.org) project in `proofs/` that models the core game rules as pure functions: the score and extra lives, lives, the takeover meter, mistakes, the debrief reward, wave building and boss damage.
  - **Theorems to prove:**
    - **Bounds:** lives always stay between 0 and `maxLives`. Takeover always stays between 0 and 100. Score never decreases.
    - **Game over is exact:** the game ends *if and only if* lives reach 0 or takeover reaches 100.
    - **Fair mistakes:** a correct call never costs a life or adds takeover. Only a wrong call or a hit can.
    - **Extra lives:** a life is awarded exactly once per `extraLifeEvery` points crossed, and never above the cap.
    - **Wave building:** a wave contains exactly `threatsPerWave` threats when the pool allows it, has no duplicate messages, and only uses messages from the sector's pool.
    - **Difficulty ordering:** Cadet is no harder than Pilot, and Pilot no harder than Ace, on every tuning value.
    - **Boss termination:** under constant fire, every boss is defeated in a bounded number of hits. Cracked armour never *slows* a kill.
  - **Linking proofs to the TypeScript:**
    - Lean `#eval` exports test vectors (inputs and expected outputs) to `proofs/vectors/*.json`.
    - A Vitest suite replays those vectors against the real TypeScript rules, so the shipped code must agree with the proven model.
    - Property-based tests ([fast-check](https://fast-check.dev)) check the same theorems on random inputs in TypeScript.
  - **CI:** `lake build` must pass (no `sorry`), and the vector tests must pass, before anything merges.
- **UI and UX:** a "VERIFIED BY LEAN ✓" badge on the credits screen, and a short `docs/PROOFS.md` explaining each theorem in plain words.
- **Fun testing:** none needed for the proofs. Do re-run the balance checks if a proof forces a rule change, for example if one finds a way lives could exceed the cap.
- **Done when:** every theorem above is proven with no `sorry`, the vectors pass in CI, and any bug the proofs find is fixed in the TypeScript.

**Status:** 🟡 Partly done. Built: `src/game/rules.ts` (used by the game), property tests for every theorem (pass; a seeded generator stands in for fast-check, so nothing new was installed), the Lean model with all theorems and no `sorry` in `proofs/`, the vector exporter and replay test, and [PROOFS.md](PROOFS.md). One latent bug was found and fixed (a wrong gate could lower takeover), and the "score never decreases" theorem was corrected (the Reward Hacker eats points). ⏳ Not done: installing Lean, running `lake build` (the proofs may need small fixes), exporting the vectors, CI, and the "VERIFIED BY LEAN ✓" credits badge (only once `lake build` passes).

---

## Summary

| Wave | Focus | Main tracks |
|---|---|---|
| 1 | Max neon | UI/UX, mechanics |
| 2 | Playtest kit and attract mode | Fun testing, UI/UX |
| 3 | High scores, pause, first run | UI/UX, mechanics |
| 4 | Reasoning scanner | Mechanics |
| 5 | Power-ups | Upgrades |
| 6 | Hangar and progression | Upgrades |
| 7 | Malware-family sub-agents | Enemies |
| 8 | Misaligned sub-agents | Enemies, mechanics |
| 9 | Adaptive difficulty | Difficulty |
| 10 | Channels and escalating threads | Mechanics, content |
| 11 | Learning layer | Learning, UI/UX |
| 12 | Boss rework | Enemies |
| 13 | Combos, challenges, true ending | Mechanics, upgrades |
| 14 | UI/UX overhaul | UI/UX |
| 15 | Soundtrack and voice | UI/UX, accessibility |
| 16 | Privacy Station | Content, mechanics |
| 17 | Social Signal and Truth Engine | Content, enemies |
| 18 | Accessibility, offline, performance | UI/UX, web app |
| 19 | Classroom and family mode | UI/UX, tooling |
| 20 | Polish and launch | All |
| 21 | Lean proofs | Verification |
