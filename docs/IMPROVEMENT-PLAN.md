# Firewall Run: 20-wave improvement plan

This plan takes Firewall Run from the M1 port to a polished v1.0 web game. The work comes in **20 waves**, each a release-sized chunk that ends in a playable build and a fun test.

Every wave covers some mix of six tracks:

| Track | What it covers |
|---|---|
| **Mechanics** | New ways to play and decide |
| **Upgrades** | In-run power-ups and between-run progression |
| **Enemies** | New threats, bosses and attack patterns |
| **UI and UX** | Menus, feedback, onboarding, accessibility |
| **Difficulty** | Balancing, adaptive tuning, fairness |
| **Fun testing** | What to playtest, and the bar it must pass |

The waves are grouped into the README milestones:

| Milestone | Waves |
|---|---|
| M2: Game feel | 1–4 |
| M3: Learning layer | 5–11 |
| M4: Web app quality | 12–15 |
| M5: More content | 16–18 |
| M6: Release | 19–20 |

---

## Guiding rules

**Two kinds of difficulty, tuned separately.**
- *Reading difficulty*: how subtle the red flags are and how much time you get to read.
- *Action difficulty*: speed, enemy count and boss patterns.

A young reader on Cadet should get gentle content *and* gentle action. An experienced teenager on Ace gets subtle content *and* fast action. Most players sit in between, and the game should be able to tell.

**Fail fairly.** Every lost shield has a clear, visible cause, and every mistake ends on a lesson card. Nothing hits you without warning.

**Target decision accuracy of 70–85%.** Above that is boring, and below it is frustrating. Adaptive tuning (Wave 9) steers toward this band.

**Learning is the core, never a tax.** Upgrades make you stronger at *playing*. They never answer the questions for you.

**Privacy always.** All metrics stay on the device. Playtest data is exported only by the tester, by hand.

---

## Fun testing protocol

Use this in every wave.

- **Who:** at least 3 players per wave. At least 1 should be from the target age group, and at least 1 should never have played before.
- **How:** players think aloud while playing. The observer stays silent and takes notes. Each session is 10–15 minutes.
- **Measures**, from the local debug overlay added in Wave 2:
  - Time to first "fun" moment (a laugh, "whoa", or leaning in).
  - Voluntary replay: do they press "Fly again" without being asked?
  - Decision accuracy, and the average time to decide on each message.
  - Cause of each lost shield: a misread message, a dodge failure, or something unclear.
  - Rage or confusion moments: a sigh, "what?", or "that's not fair".
- **Exit questions:** "What was the best moment?", "What was annoying?", "Tell me one scam trick you'd now spot."
- **Pass bar:** the wave ships when most players replay voluntarily, no "unfair" moments recur, and each player can name at least one red flag they learned.

Results go in `docs/playtests/wave-NN.md`.

---

## The waves

### Wave 1: Feel the hit
*Goal: make every action feel great in WebGL.*
- **UI and UX:** bloom on bullets, explosions and boss glows; a three-layer parallax nebula; engine trails; screen shake and a short hit-stop on big hits; smooth card pop-in.
- **Mechanics:** fire rate and bullet speed tuned to feel responsive. Movement gets slight acceleration and easing.
- **Difficulty:** none yet. Keep the M1 numbers.
- **Fun testing:** a baseline test on the M1 build *before* the changes, then the same test after. Compare the "fun moment" times.
- **Done when:** testers describe it as "smooth" or "juicy" without being prompted, and it runs at 60 fps on a mid-range phone.

### Wave 2: Playtest kit
*Goal: be able to measure fun and learning.*
- **UI and UX:** a dev-only stats overlay (accuracy, decision time, shield-loss causes, fps). Press F2 to toggle it.
- **Mechanics:** a session recorder that logs events locally, with a "Copy session JSON" button for testers.
- **Difficulty:** debug panel to jump to any wave or boss, set shields, and switch difficulty mid-run.
- **Fun testing:** write the playtest template, and run the first full protocol session.
- **Done when:** a playtest produces a filled-in report with real numbers in under 20 minutes.

### Wave 3: Settings, pause and first run
*Goal: nobody gets stuck or lost.*
- **UI and UX:** a pause button and pause menu; a settings screen (SFX and music volume, screen shake, reduced motion, text size, high contrast, hold-to-fire or auto-fire); an interactive first-run tutorial with 3 slow messages and gentle prompts.
- **Difficulty:** the tutorial cannot be failed. Shields aren't lost during it.
- **Fun testing:** give first-time players no instructions at all. Can they play within 30 seconds?
- **Done when:** every first-time tester understands "shoot threats, let safe pass" by their third message.

### Wave 4: The scanner
*Goal: reward checking before acting, the core real-world skill.*
- **Mechanics:** hold a Scan button (or long-press) to aim a scanner beam at a message card. It slows that card and reveals hidden details: the real link behind link text, the real sender address, a "this voice is AI-generated" tag. Scanning uses a recharging energy bar.
- **Upgrades:** the scanner's range and recharge rate are upgradeable later (Wave 6).
- **UI and UX:** the scanner reveals details with a small flip animation on the card.
- **Difficulty:** Cadet has more scan energy, and Ace less. Some messages on higher sectors can only be judged correctly by scanning.
- **Fun testing:** do players start scanning on their own once it's introduced? Does it feel clever rather than slow?
- **Done when:** in playtests, scanning is used on at least 30% of tricky messages and accuracy on those messages rises.

### Wave 5: Power-ups
*Goal: in-run variety and moments of power.*
- **Upgrades:** viruses sometimes drop power-ups:
  - **Rapid Fire** (8 seconds).
  - **Spread Shot** (8 seconds).
  - **Firewall Bubble** (blocks one hit).
  - **Think Field** (slows time for 5 seconds, for reading).
  - **Patch Kit** (+1 shield, rare).
- **UI and UX:** a distinct icon and sound for each power-up, and a timer ring on the HUD.
- **Difficulty:** drop rates scale with difficulty. Cadet gets more Think Fields.
- **Fun testing:** which power-up gets the biggest reaction? Is any one of them never noticed?
- **Done when:** each power-up is picked up and understood in testing, with none that is dominant or ignored.

### Wave 6: Hangar and progression
*Goal: a reason to come back.*
- **Upgrades:** runs earn **Data Shards**. In the Hangar between runs, players spend them on ship upgrades (more hull, a faster scanner, a stronger Think Field, a starting power-up) and cosmetic ship skins and trail colours.
- **Mechanics:** upgrades are capped, so a skilled new player can still beat an upgraded one.
- **UI and UX:** a Hangar screen with a live ship preview.
- **Difficulty:** upgrade costs are tuned so a full set takes about 10–15 runs.
- **Fun testing:** after 3 runs, do players *want* to play a fourth to buy something?
- **Done when:** most testers can name the next thing they're saving for.

### Wave 7: New enemies I, the malware family
*Goal: more action variety, with each enemy teaching something.*
- **Enemies:**
  - **Worm:** a segmented snake that splits into two worms when shot in the middle. *Lesson: worms spread by themselves.*
  - **Spam swarm:** lots of tiny, weak ships that crowd the screen. *Lesson: spam floods inboxes.*
  - **Adware pop-up:** a window that opens over part of the screen until you shoot its close button. *Lesson: adware hijacks your screen.*
- **UI and UX:** a field-guide entry for each enemy, unlocked when you first meet it.
- **Difficulty:** each enemy has its own wave from which it can appear, plus a spawn weight per difficulty.
- **Fun testing:** can players tell the enemies apart at a glance? Does any enemy feel cheap?
- **Done when:** each enemy is recognised and described correctly by testers.

### Wave 8: New enemies II, the sneaky ones
*Goal: enemies that need thought, not just aim.*
- **Enemies:**
  - **Ransomware lock:** latches onto your ship and locks your gun until you shoot its key orb. *Lesson: ransomware locks your files. Backups beat paying.*
  - **Keylogger:** shadows your ship and steals points while it stays close. *Lesson: keyloggers record what you type.*
  - **Trojan gift:** a shiny gift ship. Shooting it is fine, but letting it reach you unleashes viruses. *Lesson: "free" downloads can hide malware.*
- **Mechanics:** status effects (locked, slowed) with clear visuals.
- **Difficulty:** these enemies are limited to sector 2 onwards, and never in the tutorial.
- **Fun testing:** do players understand *why* the ransomware lock happened? Is getting free satisfying?
- **Done when:** no tester reports a status effect as "random".

### Wave 9: Adaptive difficulty
*Goal: keep every player in the 70–85% accuracy band.*
- **Difficulty:**
  - Dynamic difficulty adjustment, within limits set by the chosen mode. It tracks rolling decision accuracy, shield loss and reaction time, then nudges message speed, spawn gaps and the subtlety of content.
  - Content gets a subtlety rating from 1 to 3. Struggling players see more obvious examples first.
  - Enemy pressure eases off during reading moments, so players aren't asked to aim and read at once.
- **UI and UX:** an optional "Adaptive" toggle in settings (on by default). The end-of-run screen says something like "the game eased off speed this run".
- **Fun testing:** run strong and weak players together. Are both engaged? Do any notice the tuning and feel cheated?
- **Done when:** playtest accuracy lands between 70% and 85% for most players, across ability levels.

### Wave 10: Message variety and channels
*Goal: look like the real places scams arrive.*
- **Mechanics:** message cards styled by channel: email, text message, DM, voice note (a waveform plus transcript), video thumbnail, AI chat window.
  - **Chat threads:** a few messages in a row from one sender that start innocent and escalate. Players must spot *when* it turns.
  - **Response choice:** some messages pause for a quick choice of Report, Block or Ignore, worth bonus points.
- **UI and UX:** a channel icon on each card, plus a small "from" line.
- **Difficulty:** response choices only appear when Think Field or the tutorial makes time for them, or on Cadet.
- **Fun testing:** do chat threads create tension? Do response choices interrupt the flow too much?
- **Done when:** testers rate the threads as a highlight, and response choices don't slow play enough to annoy them.

### Wave 11: Learning layer
*Goal: prove learning happens, and show it.*
- **Mechanics:** concept mastery saved between runs (seen, missed, mastered), with spaced repetition that brings back missed concepts in later runs.
- **UI and UX:**
  - An end-of-run report: "You spotted 14 threats. New: voice clones. Practise: look-alike links."
  - A field guide with categories, search, mastery badges and a printable view.
- **Difficulty:** mastered concepts appear less often, and missed ones more.
- **Fun testing:** play two runs, a day apart if possible. Do repeat mistakes drop? Do players read the report or skip it?
- **Done when:** repeat mistakes on the same concept drop by at least half by the second run in testing.

### Wave 12: Boss rework
*Goal: bosses become the highlight of every sector.*
- **Enemies:** multi-phase bosses, each phase with a new pattern and a clear warning before every attack:
  - **Phisher King:** the hook grabs a passing message. Shoot the line if the message is a phish, but leave it if the message is safe.
  - **Scamlord Midas:** throws "prize" coins. Collecting them *hurts* you, so dodge them.
  - **The Injector:** hides commands inside its own bullets. Your scanner reveals which bullets are fake.
  - **Botnet Hydra:** heads regrow unless you hit the "patch" weak point after cutting one off.
- **UI and UX:** a boss intro cut-in, a phase-change flash and a defeat slow-motion.
- **Difficulty:** boss health and pattern speed scale with mode and adaptive tuning. Phase 3 is skipped on Cadet.
- **Fun testing:** do players talk about the boss afterwards? Do they understand each phase's trick without being told?
- **Done when:** most testers name a boss as the best moment.

### Wave 13: Score, combos and challenges
*Goal: depth for players who've mastered the basics.*
- **Mechanics:**
  - A **combo multiplier** for consecutive correct decisions. It breaks on a mistake.
  - **Perfect sector** bonuses.
  - A **daily challenge:** a seeded run that's the same for every player that day, with local best scores only.
- **Upgrades:** badges and achievements, such as "Spot 10 voice clones" or "Beat a boss without losing a shield".
- **UI and UX:** a combo meter on the HUD and a badge cabinet in the Hangar.
- **Difficulty:** the daily challenge always runs on Pilot settings, so results are comparable.
- **Fun testing:** do players chase combos? Do combos tempt careless shooting? If so, retune.
- **Done when:** combo play raises engagement without lowering decision accuracy.

### Wave 14: UI and UX overhaul
*Goal: feels like a shipped game, on every device.*
- **UI and UX:**
  - A new main menu.
  - A **sector star map** for picking unlocked sectors.
  - Animated screen transitions.
  - Landscape phone layout with thumb-zone controls.
  - Gamepad support.
  - Vibration on hits (where supported).
  - Consistent icons and type.
- **Mechanics:** continue a run after closing the tab, from a saved checkpoint at the start of each wave.
- **Fun testing:** test on a phone in both orientations and on a desktop with a gamepad. Note every fumble.
- **Done when:** no tester needs help finding any feature, on any device.

### Wave 15: Audio and voice
*Goal: sound that carries the mood and helps every reader.*
- **UI and UX:**
  - A music theme per sector, with layers that build as action intensifies, plus a boss theme.
  - A proper audio mix, with "ducking" of music under lesson cards.
  - **Read-aloud** for messages and lesson cards, using the browser's speech synthesis.
- **Difficulty:** read-aloud pairs with a slower message speed on Cadet.
- **Fun testing:** play with sound and without. Does music raise excitement? Do younger readers use read-aloud?
- **Done when:** testers prefer playing with sound on, and read-aloud works smoothly.

### Wave 16: New sector, Privacy Station
*Goal: broaden the lessons.*
- **Enemies and content:**
  - Messages about app permissions, location sharing, oversharing photos and cookie tricks.
  - A new enemy, the **Tracker drone**, which tags your ship and draws more enemies to you until you shoot it.
  - A new boss, **The Data Broker**.
- **Mechanics:** **permission gates.** A gate asks "Flashlight app wants your contacts", and you fly through *Allow* or *Deny*.
- **Difficulty:** this sector unlocks after the AI Frontier, or anytime in classroom mode.
- **Fun testing:** are permission gates fun or just quizzes in disguise? Iterate until they feel like play.
- **Done when:** the sector passes a content review and testers rate gates as fun.

### Wave 17: New sectors, Social Signal and Truth Engine
*Goal: cover social media and AI reliability.*
- **Social Signal:** fake accounts, cyberbullying (what to do: block, report, tell someone), viral hoaxes. New boss: **Hoax Hive**, which multiplies fake posts unless you hit the source.
- **Truth Engine:** AI mistakes and made-up facts, checking sources, AI-generated images. New boss: **The Confabulator**, which mixes true and false claims that you sort while dodging.
- **Mechanics:** **fact-check pickups**, which show a source rating on the next card.
- **Fun testing:** sensitive topics like bullying need careful tone. Have an educator review the content and watch a playtest.
- **Done when:** both sectors pass content and tone reviews, with 15 or more messages and 5 or more quiz questions each.

### Wave 18: Accessibility, offline and performance
*Goal: anyone can play, anywhere.*
- **UI and UX:**
  - Full keyboard and screen-reader flows for every menu and card.
  - Colour-blind-safe palettes, so threats and safe messages never rely on colour.
  - Captions for sounds.
  - Holding to slow time as an accessibility option.
- **Web app:**
  - A PWA: offline play, installable, icons and splash screen.
  - Performance: object pooling, texture atlases, a low-end mode (no bloom, fewer particles), and a fall-back when WebGL is unavailable.
- **Fun testing:** test with at least one player who uses assistive technology, and on a low-end Android phone.
- **Done when:** Lighthouse scores 90 or more in every category, and the low-end phone holds 60 fps in low-end mode.

### Wave 19: Classroom and family mode
*Goal: easy for teachers and parents to use.*
- **UI and UX:** a teacher and parent mode:
  - Choose sectors and set a fixed difficulty.
  - Turn off combos and timers for calm play.
  - Show a printable field guide and discussion questions.
  - Share a class code that seeds the same run for everyone, still with no accounts.
- **Content tooling:**
  - A content linter script.
  - A preview page showing every card.
  - A translation scaffold (strings in files) for future languages.
- **Fun testing:** run one class or family session with an adult leading it. Does it fit a 20-minute slot?
- **Done when:** an educator can run a session without help.

### Wave 20: Polish and launch
*Goal: ship v1.0.*
- **All tracks:** a bug bash, a balance pass on every sector and mode using playtest data, and final art and sound tweaks.
- **Difficulty:** lock the final tuning tables, and confirm the 70–85% accuracy band holds on all three modes.
- **UI and UX:** credits, a "How to stay safe" page with links to trusted resources, and launch store art for the PWA.
- **Fun testing:** a final round with 5 or more new players from the target age group, plus 1 educator.
- **Done when:** the launch checklist is complete, the pass bar is met, and v1.0 is deployed.

---

## Summary

| Wave | Focus | Main tracks |
|---|---|---|
| 1 | Feel the hit | UI/UX, mechanics |
| 2 | Playtest kit | Fun testing |
| 3 | Settings, pause, first run | UI/UX |
| 4 | The scanner | Mechanics |
| 5 | Power-ups | Upgrades |
| 6 | Hangar and progression | Upgrades |
| 7 | Malware family enemies | Enemies |
| 8 | Sneaky enemies | Enemies, mechanics |
| 9 | Adaptive difficulty | Difficulty |
| 10 | Message channels | Mechanics, content |
| 11 | Learning layer | Learning, UI/UX |
| 12 | Boss rework | Enemies |
| 13 | Combos and challenges | Mechanics, upgrades |
| 14 | UI/UX overhaul | UI/UX |
| 15 | Audio and voice | UI/UX, accessibility |
| 16 | Privacy Station | Content, mechanics |
| 17 | Social Signal and Truth Engine | Content, enemies |
| 18 | Accessibility, offline, performance | UI/UX, web app |
| 19 | Classroom and family mode | UI/UX, tooling |
| 20 | Polish and launch | All |
