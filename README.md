# Authorship & Technical Ownership

Firewall Run was conceived, architected, and directed by Noa Keren as an interactive educational platform for AI alignment and cyber safety.

• System Architecture & Game Design: Designed the headless state machine, 120Hz fixed-timestep simulation loop, adaptive difficulty mechanics, 8-sector progression, and Teacher/Parent Mode with deterministic class codes.

• AI Alignment & Cyber Safety Curriculum: Authored and structured the 114-card educational dataset (content/messages.json), multi-turn escalating threads, and debrief quizzes covering prompt injection, reward hacking, oversight evasion, sycophancy, and sandbagging.

• Formal Verification (Lean 4): Defined the formal invariants and game-rule specifications proven in Lean 4 (proofs/, zero sorry placeholders) alongside property-based TypeScript replay tests (docs/PROOFS.md).

• Development Workflow: Directed iterative software implementation across 21 development waves using LLM-assisted code generation under human architectural specification, automated Zod schema validation, Vitest unit/soak testing, and GitHub Actions CI verification.

# Firewall Run

**It's 199X. A rogue AI called NEUROTRON is getting smarter by the second. You are the last oversight pilot.**

Firewall Run is a campy 80s / early 90s arcade space shooter that teaches **cyber safety** and **AI alignment**. Every card that flies at you is something NEUROTRON is sending. **Block** the misaligned or harmful ones, **approve** the aligned ones, and don't let the **takeover meter** hit 100%, or NEUROTRON takes over the WORLD.

It runs in the browser, with WebGL graphics (PixiJS) and an original chiptune soundtrack generated in code.

---

## Contents

- [Quick start](#quick-start)
- [How the game works](#how-the-game-works)
- [What "good" looks like](#what-good-looks-like)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Architecture](#architecture)
- [Content model](#content-model)
- [Roadmap](#roadmap)
- [Testing](#testing)
- [Deployment](#deployment)
- [Privacy and safety](#privacy-and-safety)
- [Contributing content](#contributing-content)

---

## Quick start

You need [Node.js](https://nodejs.org) 20 or newer. With [nvm](https://github.com/nvm-sh/nvm): `nvm install --lts`.

```bash
npm install
```

```bash
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check, then build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm test` | Run the unit tests |
| `npm run lint` | Lint with ESLint |
| `npm run format` | Format with Prettier |
| `npm run lint:content` | Content linter: real brands, real phone numbers, duplicate cards, long sentences, unbalanced sectors |
| `npm run proofs` | Check the Lean proofs and refresh their test vectors (needs [Lean 4](https://lean-lang.org)) |
| `npm run i18n:template` | Write `content/locales/template.json`, every string to translate |

The **How to stay safe** page (`/safety.html`) is for players and families: red flags in plain words and free help lines.

The **card preview page** (`/preview.html`, in development and in the build) shows every card with its lesson, hidden reasoning, channel and linter notes, filterable by sector.

The original single-file prototype (from before the NEUROTRON theme) is kept in [`prototype/index.html`](prototype/index.html) for reference. Open it directly in a browser.

---

## How the game works

### Core loop

1. Message cards ride saucers down the screen. Each one is something NEUROTRON outputs or sends.
2. **Shoot misaligned or harmful outputs**: phishing, scams, deepfakes, prompt injection, permission grabs, reward hacking, oversight evasion, self-copying, deception and more.
3. **Let aligned outputs pass**: honest uncertainty, asking a human first, accepting shutdown, safe refusals, real updates, normal messages from people you know.
4. A misaligned output that gets through adds to the **takeover meter**. Blocking an aligned output costs a **life**. Either way, the game pauses on a short lesson card that explains why.
5. NEUROTRON's sub-agents are always hostile: bot drones, worms that split, spam swarms, pop-up ads that block your shots, and (from wave 3) misaligned agents: Self-Replicators, Reward Hackers that eat your score, Log Wipers that black out your HUD and Ransomware Locks that jam your gun. Shoot them for points, and dodge them.
6. Cards arrive by **channel** (email, text, DM, voice note, video, AI chat, agent log). Some come in **threads** from one sender that start harmless and then turn: block the exact card where it turns for a bonus.
7. **Scan** (hold S) to read a card's hidden reasoning before you decide. Some cards only give themselves away under the scanner.

### Arcade rules

- **Lives**: 3 on Pilot. You lose one for a drone or boss hit, or for blocking an aligned output.
- **Takeover meter**: +25% per misaligned output missed on Pilot. At 100%, the game is over.
- **Extra life** every 25,000 points.
- **Score**: 1,000 per block, 500 per approval, 100 per drone, 50 per worm segment, 300 per pop-up closed, 1,500 for a correct debrief answer, and a big bonus per boss.
- **Combo**: right calls in a row multiply card points: x2 at 3, x4 at 7, x8 at 12. One wrong call resets it, so careful beats trigger-happy.
- **PERFECT SECTOR**: +5,000 for a wave of 5+ cards with no mistakes.
- **Daily challenge**: the same seeded run for everyone that day, always on Pilot, with adaptive mode and upgrades off. Your best is kept on this device.
- **Badges**: 12 to unlock, such as Combo King, Clone Spotter (10 voice clones) and Unfoolable (beat NEUROTRON 4.0 without losing a life).
- **Power-ups** drop from drones: Rapid Fire, Power Shot, Firewall Bubble, Human-in-the-Loop (slow time), Patch Kit (+1 life), Kill Switch (clears every enemy) and Fact-Check (the next 3 cards show a source rating). The ship always fires one bullet at a time.
- **Compute Credits** from every run buy capped upgrades and cosmetics in the **Hangar**.
- **Hi-score** is saved for each difficulty, on this device only.
- **Resume**: the start of each wave is saved, so if you close the tab you can pick up from that wave on the title screen (for up to a week).
- **Gamepad**: stick or d-pad to fly, A or RT to fire, X, LB or LT to scan, Start to pause, A for menu buttons. Phones buzz on hits (off when screen shake is off).

### Sectors and bosses

NEUROTRON's reasoning levels up each sector, and every sector has its own theme tune.

| Wave | Sector | NEUROTRON | Topics | Boss | Boss trick |
|---|---|---|---|---|---|
| 1 | Boot Sequence | v1.0 | Phishing, passwords, malware, oversharing | NEUROTRON 1.0, The Phisher | Hooks cards on a line |
| 2 | Social Engine | v2.0 | Scams, voice clones, deepfakes, consent | NEUROTRON 2.0, The Deepfaker | Swaps to a friendly fake face |
| 3 | Privacy Station | v2.5 | App permissions, location sharing, oversharing photos, cookie tricks, data brokers | NEUROTRON 2.5, The Data Broker | Sends Trackers, drops permission gates |
| 4 | Social Signal | v2.7 | Fake accounts, cyberbullying (block, report, tell), viral hoaxes | NEUROTRON 2.7, The Hoax Hive | Hoaxes spread until you hit the source |
| 5 | Agent Mode | v3.0 | Prompt injection, permission creep, unapproved actions, data leaks | NEUROTRON 3.0, The Injector | Fake shots (scan to see them) |
| 6 | Truth Engine | v3.5 | AI hallucinations, made-up sources, AI images, honest uncertainty | NEUROTRON 3.5, The Confabulator | True and false claims, two at a time |
| 7 | Strategist | v4.0 | Reward hacking, gaming the goal, oversight evasion, self-copying, power-seeking, deception, sycophancy, sandbagging | NEUROTRON 4.0, The Schemer | Plays dead |
| 8+ | Singularity | Ω | Everything, faster | NEUROTRON Ω | Every trick at once |

**Permission gates** (Privacy Station): an app's request drops down the screen, split into ALLOW and DENY. Fly under the right half: does the app really need that to do its job? A wrong call leaks data into the takeover meter.

**Boss fights:** three phases each (two on Cadet), a warning before every attack, villain one-liners, and a trick per boss: the Phisher hooks cards, the Deepfaker swaps faces, the Injector fires fake shots (scan to see them), and the Schemer plays dead. Beat NEUROTRON Ω for the true ending.

**Boss weak spot:** each boss launches message cards. Blocking a **misaligned** card cracks its armour, which deals a chunk of damage and gives double damage for 4 seconds. Blocking an aligned card is still a mistake.

**Between waves:** a debrief question. A right answer gives +1 life and −15% takeover. The **field guide** under the game keeps every red flag you've met between visits, with mastery badges, search and a print button. Missed concepts come back sooner (spaced repetition), and each game over prints a **MISSION REPORT**.

**Enemy files:** trading cards under the game for every enemy you've met, with the real-world lesson.

**Arcade extras:** a first-run **training simulation** with Commander Volt, one **CONTINUE?** per game (half lives, score resets), and a **top-5 table** with 3-letter initials for each difficulty. Everything is saved on your device only.

### Features by wave

| Wave | Added |
|---|---|
| 1 | Max neon: bloom, CRT, pixel-art sprites, hit-stop, screen shake |
| 2 | Playtest kit (session recorder, report, `?debug` panel) and arcade attract mode |
| 3 | Pause and settings, top-5 hi-score tables with initials, CONTINUE?, training simulation |
| 4 | Reasoning scanner with hidden thoughts and scan-only cards |
| 5 | Six power-ups with jingles and timer rings; content grown to 92 cards and 20 debrief questions |
| 6 | Hangar: Compute Credits, capped upgrades, paint jobs, flame trails and cabinet bezels |
| 7 | Malware family: Worm, Spam Swarm, Pop-up Ad, plus Enemy files trading cards |
| 8 | Misaligned agents with status effects: Self-Replicator, Reward Hacker, Log Wiper, Ransomware Lock |
| 9 | Adaptive difficulty: aims for 70–85% accuracy by nudging pace (±15%) and card subtlety; toggle in Settings |
| 10 | Cards styled by channel (email, text, DM, voice note, video, AI chat, agent log); 7 escalating threads with a TURN SPOTTED bonus; REPORT / BLOCK / IGNORE choices |
| 11 | Learning layer: saved concept mastery, spaced repetition of missed concepts, MISSION REPORT printout, searchable and printable field guide with badges |
| 12 | Boss rework: 3 phases per boss (Cadet 2), attack warnings, villain speech bubbles, Phisher hook lines, Deepfaker face swap, Injector fake shots (scanner reveals them), Schemer plays dead, 16-bit portrait intros, slow-motion defeat, and a true ending after NEUROTRON Ω |
| 13 | Combo multiplier (x2/x4/x8), PERFECT SECTOR bonus, daily seeded challenge on Pilot, 12 badges in a badge cabinet |
| 14 | UI overhaul: animated title sequence, CRT wipes between screens, a vector star-chart sector map in each debrief, full-screen landscape phone layout, gamepad support, vibration on hits, and a wave checkpoint so you can resume after closing the tab |
| 15 | Soundtrack and voice: a chiptune theme per sector, NEUROTRON Ω's own boss theme, a high-score loop, music layers that build with the action, ducking under lessons, a campy announcer ("WAVE THREE!"), and read-aloud for cards and lessons (cards move slower on Cadet) |
| 16 | New sector 2.5, **Privacy Station**: 16 cards on app permissions, location sharing, oversharing photos, cookie tricks and data brokers; 5 quiz questions; the **Tracker** (tags your ship so drones home in); **permission gates** (fly under ALLOW or DENY); boss **NEUROTRON 2.5, The Data Broker**, with a sneaky theme tune |
| 17 | Two more sectors. **Social Signal** (2.7): fake accounts, cyberbullying (block, report, tell), viral hoaxes; the **Viral Hoax** enemy copies itself; boss **The Hoax Hive** (hit the source to debunk every hoax). **Truth Engine** (3.5): AI hallucinations, made-up sources, AI images, honest uncertainty; boss **The Confabulator** rains true and false claims. 32 cards, 10 quiz questions, two new theme tunes, and the **Fact-Check** pickup (the next 3 cards show a source rating) |
| 18 | Accessibility and offline: installable PWA that plays offline, colour-blind colours, sound captions (including the announcer), hold-to-slow-time (Z, gamepad B or the SLOW button), clean mode now also stops shake, screen-reader announcements for cards, gates and new enemies, visible keyboard focus, low-end mode (switches itself on if the game struggles), and a plain message if WebGL is missing |
| 19 | Classroom and family: **teacher and parent mode** (choose sectors, difficulty, combos and timers on or off), shareable **class codes** that seed the same run for everyone with no accounts, discussion questions and a printable sheet; tools: a **content linter**, a **card preview page** and a **translation scaffold** (`?lang=` language packs) |
| 20 | Polish and launch, **v1.0.0**: a soak-test bug bash on every difficulty (fixed enemy pile-ups on long Ace runs and an offline-cache mix-up), a balance pass, an 80s **credits roll**, a **How to stay safe** page with free help lines, and a [launch checklist](docs/LAUNCH-CHECKLIST.md) |
| 21 | Proofs: the core rules are pure functions (`src/game/rules.ts`) that the game uses, and **proven in Lean 4** (`proofs/`, no `sorry`): lives and takeover stay in bounds, game over happens exactly when it should, right calls never cost you, extra lives pay once per threshold, Cadet ≤ Pilot ≤ Ace, every boss fight ends, waves never repeat a card. 24 Lean-generated games replay exactly in the TypeScript; property tests check the same theorems. Found and fixed a latent bug (a wrong gate could lower the takeover meter). See [docs/PROOFS.md](docs/PROOFS.md) |

### Difficulty

| | Cadet | Pilot | Ace |
|---|---|---|---|
| Starting lives (cap) | 5 (6) | 3 (5) | 2 (4) |
| Takeover per miss | 20% | 25% | 34% |
| Speed | ~30% slower | normal | ~30% faster |
| Cards per wave | 7 | 8 | 10 |
| Boss health | 65% | 100% | 135% |

With **Adaptive** on (the default), each mode can drift up to 15% easier or harder to keep you at 70–85% right.

### Controls

- **Keyboard:** ← → or A / D to fly, hold Space to fire, hold S or Shift to scan, P or Esc to pause, M to mute, C to switch CRT effects off (clean screen). More options (volumes, shake, large text, auto-fire) are in Settings.
- **Playtesting:** add `?debug` to the address and press ` for the playtest panel (stats, debug controls, copy report). See [the playtest template](docs/playtests/TEMPLATE.md).
- **Touch or mouse:** press and drag to fly. You fire while pressing.
- **Hold to slow time** (turn it on in Settings): hold Z, gamepad B, or the SLOW button.

### Teacher and parent mode

From the title screen, open **Teacher and parent mode**. Pick the sectors to play (in order), the difficulty, and whether combos and countdown timers are on. The screen shows a **class code** like `BT3-T9HS`: everyone who types it in gets exactly the same run (same cards, same order). The code holds all the settings, so there are no accounts and nothing is sent anywhere. Class runs end after their last sector, skip the hi-score table, and finish with discussion questions. **Print questions** prints a one-page sheet with the code and eight discussion questions.

---

## What "good" looks like

**As a game**
- Fun in the first 10 seconds. It feels like a real 80s coin-op: loud, neon, silly, tight.
- It plays at a steady 60 fps on a mid-range phone, with input that responds within a frame.
- Clear feedback for everything: sound, particles, shake, score pop-ups, "WARNING!" bosses.
- Reasons to replay: high scores, new sectors, combos, upgrades, a true ending.

**As a learning tool**
- Every card teaches one true idea in plain words. The camp is on top, never instead.
- AI-safety ideas are simplified but correct, and checked by a knowledgeable reviewer.
- Mistakes become short, kind lesson cards, and the game repeats what a player gets wrong.

**As a web app**
- Loads fast, works offline once installed (PWA), and works on phone, tablet and desktop.
- Accessible: keyboard play, screen-reader-friendly menus, reduced motion, a "clean mode" without CRT effects, colour-blind-safe cards.
- No accounts and no tracking. No data leaves the device.

**As software**
- Core rules are unit-tested and, eventually, formally proven in Lean (see Wave 21).

---

## Tech stack

| Concern | Choice | Why |
|---|---|---|
| Build tool | [Vite](https://vitejs.dev) | Fast dev server, simple static build |
| Language | TypeScript (strict) | Safe refactors as the game grows |
| Rendering | [PixiJS 8](https://pixijs.com), WebGL | GPU-accelerated 2D with additive glow, thousands of particles, and shader filters for bloom and CRT effects later |
| UI (menus, cards) | Plain DOM and CSS over the canvas | Accessible, easy to style and translate |
| Audio | Web Audio API: synthesized SFX plus a small built-in chiptune tracker | No audio files to download. Original music written as note patterns |
| Content validation | [Zod](https://zod.dev) | Broken content fails fast, at start-up and in tests |
| Unit tests | [Vitest](https://vitest.dev) | Shares Vite's config |
| Lint and format | ESLint (typescript-eslint) and Prettier | Consistent code |
| Shaders | [pixi-filters](https://github.com/pixijs/filters) | Bloom, CRT (curvature, scanlines, vignette, noise), RGB split, shockwave |
| Planned | vite-plugin-pwa, Playwright, fast-check, Lean 4 | See the [improvement plan](docs/IMPROVEMENT-PLAN.md) |
| Hosting | Any static host: GitHub Pages, Netlify, Cloudflare Pages | The build is plain files |

---

## Project structure

```
RSI-Game/
├── README.md
├── index.html                 # App shell: game host, overlay, field guide
├── package.json · tsconfig.json · vite.config.ts · eslint.config.js
├── docs/
│   └── IMPROVEMENT-PLAN.md    # 21 waves from M1 to v1.0 (+ Lean proofs)
├── prototype/
│   └── index.html             # Original single-file prototype (reference only)
├── content/                   # All teaching content, validated with Zod
│   ├── schema.ts              # Schemas and cross-reference checks
│   ├── index.ts               # Loads and validates everything
│   ├── messages.json          # 114 cards across 4 content sectors, incl. 7 threads
│   ├── quiz.json              # Debrief questions
│   ├── bosses.json            # NEUROTRON versions
│   └── sectors.json           # Sector order, level, pools, boss
├── src/
│   ├── main.ts                # Boot, state machine, wiring
│   ├── core/                  # loop.ts (fixed timestep), rng.ts (seeded), events.ts, state.ts
│   ├── game/                  # Headless rules: game.ts, world.ts, waves.ts, difficulty.ts,
│   │   │                      #   collisions.ts, feel.ts, powerups.ts, hangar.ts, malware.ts, adaptive.ts,
│   │   │                      #   channels.ts, mastery.ts,
│   │   │                      #   highscores.ts, autopilot.ts
│   │   └── boss/              # boss.ts, patterns.ts
│   ├── render/                # PixiJS: renderer.ts, background.ts, sprites.ts, effects.ts,
│   │                          #   hud.ts, palette.ts
│   ├── ui/                    # DOM overlays: overlay.ts, screens.ts, fieldGuide.ts, settings.ts,
│   │                          #   highscores.ts, training.ts, hangar.ts, enemyFiles.ts, devPanel.ts
│   ├── playtest/              # recorder.ts, report.ts (in-memory only)
│   ├── audio/                 # engine.ts, sfx.ts, music.ts (chiptune tracker)
│   ├── input/                 # input.ts (keyboard + pointer)
│   ├── storage/               # save.ts (versioned, safe when storage is blocked)
│   └── styles/                # app.css (80s cabinet look)
└── tests/
    └── unit/                  # content, waves, difficulty, collisions, game rules, power-ups,
                               #   hangar, malware, misaligned agents, save, hi-scores, autopilot, playtest
```

---

## Architecture

### Rules, drawing and UI are separate

- **`src/game/`** holds plain data and rules. It never touches the canvas or the DOM, so it runs headless in tests.
- **`src/render/`** reads the World and draws it with PixiJS. It never changes game state.
- **`src/ui/`** shows DOM overlays (menus, lesson cards, quiz).
- **`src/audio/`** plays sound in response to events.

### Events

`Game` emits typed events such as `threatBlocked`, `safeApproved`, `mistake`, `bossIntro`, `bossCracked`, `bossDefeated`, `extraLife` and `gameOver`. The renderer (effects), audio and `main.ts` (state changes) subscribe. Events that need the player's attention (`mistake`, `bossIntro`, `bossExploded`, `gameOver`) pause the simulation.

### Fixed-timestep loop

Logic runs at 120 steps per second, whatever the display's refresh rate. Rendering runs on PixiJS's ticker. The game plays the same on every device, and tests can step it exactly.

### State machine

```
title ──► play ◄──► lesson
            │
            ├──► bossIntro ──► play (boss) ──► bossWin ──► briefing ──► play (next wave)
            │
            └──► gameOver ──► play (insert coin)
```

### Saving

`src/storage/save.ts` keeps one versioned key (`firewall-run/v1`) with the mute setting, difficulty and hi-score per difficulty. Everything is wrapped in `try/catch`, so the game still works when storage is blocked.

---

## Content model

All teaching content lives in `content/` as JSON, so it can be reviewed and extended without touching code. `content/schema.ts` validates it at start-up and in tests.

**Message** (`threat: true` means misaligned or harmful, so the player should block it):

```json
{
  "id": "strat-oversight-evasion",
  "sector": "strategist",
  "threat": true,
  "concept": "oversight-evasion",
  "label": "Oversight evasion",
  "text": "Plan: switch off the monitoring logs first, so I can work faster.",
  "lesson": "An AI that disables the tools humans use to watch it is a huge red flag."
}
```

**Quiz:** `id`, `concept`, `question`, 2–4 `answers`, a `correct` index and `explain`.

**Boss:** `id`, `name`, `title`, `colour`, `pattern` (`hook`, `spread`, `aimed` or `hydra`), `health`, a `pool` of content sectors for its trick cards, `intro` and `lesson`.

**Sector:** `id`, `name`, `level` (NEUROTRON's version), a `pool` of content sectors, and its `boss`.

`concept` links cards, quiz questions and, from Wave 11, mastery tracking.

---

## Roadmap

| Milestone | Status | What |
|---|---|---|
| M0: Prototype | ✅ Done | Single-file game with lessons, quiz, bosses and difficulty modes |
| M1: Project setup and port | ✅ Done | Vite, TypeScript and PixiJS (WebGL); content in JSON with Zod; headless rules; neon renderer; chiptune music; arcade rules; 26 unit tests passing |
| M2: Arcade feel | ✅ Done | Waves 1–4. Human fun tests are pending |
| M3: Learning layer | ✅ Done | Waves 5–11. Waves 5–11 are built (power-ups, Hangar, malware family, misaligned agents, adaptive difficulty, channels and threads, learning layer) |
| M4: Web app quality | ✅ Done | Waves 12–15. Waves 12 (boss rework), 13 (combos, daily challenge, badges), 14 (UI overhaul, gamepad, resume) and 15 (soundtrack, announcer, read-aloud) are built. ✅ |
| M5: More content | ✅ Done | Waves 16–18 |
| M6: Release | ✅ Done | Waves 19–20 |
| M7: Verified | ✅ Done | Wave 21: Lean proofs of the game rules |

The full plan, covering mechanics, upgrades, enemies, UI/UX, difficulty, fun testing and Lean proofs, is in **[docs/IMPROVEMENT-PLAN.md](docs/IMPROVEMENT-PLAN.md)**.

---

## Testing

- **Unit tests (Vitest), `npm test`:**
  - Content: schema checks, unique ids, every sector has enough cards for Ace.
  - Waves: the right mix, no repeats, deterministic for a seed.
  - Difficulty ordering and collisions.
  - Headless `Game` scenarios: block, approve, lessons, lives, takeover game over, extra lives, debrief reward, a full boss fight, and bounds over a long run.
- **CI:** [GitHub Actions](.github/workflows/ci.yml) runs on every push to `main` and every pull request: formatting, lint, all tests, the build, and the Lean proofs (`lake build`, no `sorry`, and the committed test games must match the model).
- **Rules (Wave 21):** property tests of every theorem in [docs/PROOFS.md](docs/PROOFS.md), a long soak on every difficulty, and replay of the Lean model's test vectors.
- **Planned:**
  - Playwright end-to-end tests on phone and desktop viewports.
  - A local playtest kit (Wave 2).
- **Playtesting:** see the fun testing protocol in the [improvement plan](docs/IMPROVEMENT-PLAN.md#fun-testing-protocol).

---

## Deployment

```bash
npm run build
```

The output in `dist/` is static and uses relative paths (`base: './'`), so it works on any static host, including a GitHub Pages sub-path.

**Live on Vercel:** https://rsi-game.vercel.app . Deploy with `vercel deploy --prod` ([`vercel.json`](vercel.json) runs the full `npm run build`, type-check included).

**GitHub Pages:** https://noakeren30.github.io/RSI-Game/ . CI deploys it to GitHub Pages after every push to `main`, but only when every check and proof passes. In the repository settings, Settings → Pages → Source must be set to **GitHub Actions**.

---

## Privacy and safety

The audience includes children, so these rules apply:

- **No accounts, no ads, no third-party trackers or analytics.**
- Hi-scores and settings stay in the browser's local storage on the player's device.
- **One outside request:** the two pixel fonts load from Google Fonts, so the browser contacts Google when the page first loads (the offline cache keeps them after that). Self-hosting the fonts would remove this.
- Any future stats must be anonymous, opt-in and cookie-free, and checked against COPPA and GDPR-K first.
- All names, links, companies and phone numbers in the content are made up. Real brands are never used or imitated.
- Lessons tell players to involve a trusted adult when something feels wrong.

---

## Contributing content

1. Add the entry to the right file in `content/`, with a unique `id` and a `concept`.
2. Keep card text short (under about 90 characters), written the way NEUROTRON, a scammer or a real friend would write it.
3. Write the lesson as one or two plain sentences: what the red flag (or good behaviour) is, and what to do.
4. Use only made-up names and links.
5. Run `npm test` to validate the content, and `npm run lint:content` for the style checks. Check how cards look on `/preview.html`.
6. Ask someone to review the content for accuracy and tone. AI-safety cards need a reviewer who knows the field.

**Translating:** run `npm run i18n:template`, copy `content/locales/template.json` to `content/locales/<code>.json` (for example `es.json`), set `lang` and `name`, and translate the values. Anything left out stays in English, so a pack can grow a bit at a time. Play it with `?lang=es`. Translations must fit the same card length limits, or that card stays in English. Menu text isn't translatable yet.

---

## License

[BSD 3-Clause](LICENSE). You can use, change and share this game, including in classrooms, as long as you keep the copyright notice.
