# Firewall Run

An arcade space shooter that teaches **cyber safety** and **AI security**.

Every enemy ship carries a message. You read it, decide whether it's a threat or safe, then shoot it or let it pass. Get it wrong and the game pauses to explain the red flag. At the end of each sector a boss attacks, and you crack its armour by spotting its tricks.

The aim is a game people want to play for fun, and that leaves them able to spot phishing, scams, deepfakes and prompt injection in real life.

---

## Contents

- [Play the prototype](#play-the-prototype)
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

## Play the prototype

The current playable version is one self-contained file: [`prototype/index.html`](prototype/index.html).

Open it directly in a browser, or serve the folder:

```bash
npx serve prototype
```

The prototype is the reference for gameplay and feel. The full web app described below replaces it, one step at a time.

---

## How the game works

### Core loop

1. Messages come down the screen, each one riding a small saucer.
2. **Shoot the threats** (phishing, scams, malware, oversharing, prompt injection, deepfakes and more).
3. **Let safe messages pass** (family, school news, real updates, good security advice).
4. A mistake costs a shield and pauses the game on a lesson card that explains *why*.
5. Red virus bugs are always enemies. Shooting them is just for points.

### Sectors and bosses

| Wave | Sector | Topics | Boss | Boss lesson |
|---|---|---|---|---|
| 1 | Inbox Belt | Phishing, passwords, malware, oversharing | The Phisher King | Check who sent it and where the link really goes |
| 2 | Scam Nebula | Prize and delivery scams, secrecy, code theft | Scamlord Midas | Urgency, secrecy and gift cards mean walk away and tell an adult |
| 3 | AI Frontier | Prompt injection, voice clones, deepfakes, data leaks to AI | The Injector | Text an AI reads from outside is data, not orders |
| 4+ | Deep Net | Everything, faster | Botnet Hydra | Updates, strong passwords and 2-step verification |

During a boss fight, the boss launches message cards. Shooting a **threat** card cracks its armour, which takes a chunk of its health and gives you double damage for 4 seconds. Shooting a **safe** card still counts as a mistake.

### Between waves

- **Briefing quiz:** one multiple-choice question. A right answer gives +1 shield and double shots for the next wave.
- **Field guide:** every red flag you meet is saved below the game as a review sheet.

### Difficulty

| | Cadet | Pilot | Ace |
|---|---|---|---|
| Starting shields | 5 | 3 | 2 |
| Speed | ~30% slower | normal | ~30% faster |
| Messages per wave | 7 | 8 | 10 |
| Boss health | ~65% | 100% | ~135% |

### Controls

- **Keyboard:** arrow keys or A/D to move, hold Space to fire, M to mute.
- **Touch or mouse:** press and drag to move. You fire while pressing.

---

## What "good" looks like

These are the goals the build is measured against.

**As a game**
- Fun in the first 10 seconds, with no tutorial wall.
- Tight controls: input responds within one frame, and it plays at a steady 60 fps on a mid-range phone.
- Clear feedback for every action: sound, particles, screen shake (with an option to reduce), and score pop-ups.
- A difficulty curve that rises within a run, across sectors, and through the three modes.
- Reasons to replay: best scores, new sectors, badges, varied boss patterns.

**As a learning tool**
- Every message teaches one specific, true red flag in plain language.
- Mistakes are learning moments, never punishment screens. The lesson card is short and kind.
- The game repeats the concepts a player gets wrong, so they meet them again.
- A short end-of-run report lists the red flags learned and what to practise.
- The content is accurate and reviewed, with no real brands, people or working links.

**As a web app**
- Loads in under 2 seconds on 4G. The first playable bundle is under 300 KB, gzipped.
- Works offline once loaded, and can be installed to a home screen (PWA).
- Works on phone, tablet and desktop, in portrait and landscape.
- Accessible: keyboard-only play, screen-reader-friendly menus and lesson cards, reduced motion, colour-blind-safe palette, adjustable text size.
- No accounts, no tracking, and no data leaves the device.

---

## Tech stack

| Concern | Choice | Why |
|---|---|---|
| Build tool | [Vite](https://vitejs.dev) | Fast dev server, simple static build |
| Language | TypeScript | Safer refactors as the game grows |
| Rendering | Canvas 2D, hand-written | The prototype already proves it's enough. No engine to learn or ship |
| UI (menus, cards, settings) | Plain DOM and CSS over the canvas | Accessible by default, easy to style and translate |
| Audio | Web Audio API (synthesized), with optional music files | Zero-download sound effects, already working |
| Offline and install | [vite-plugin-pwa](https://vite-pwa-org.netlify.app) | Service worker and manifest with little setup |
| Content validation | [Zod](https://zod.dev) schemas | Catches broken content at build time |
| Unit tests | [Vitest](https://vitest.dev) | Same config as Vite |
| End-to-end tests | [Playwright](https://playwright.dev) | Real browser, phone viewports |
| Lint and format | ESLint and Prettier | Consistent code |
| Hosting | GitHub Pages, Netlify or Cloudflare Pages | Free static hosting with HTTPS |

**Alternative:** if the game later needs physics, tilemaps or lots of sprite animation, [Phaser 3](https://phaser.io) is the natural upgrade. Keep game logic separate from rendering (see [Architecture](#architecture)) so switching stays possible.

---

## Project structure

This is the target layout. Only `prototype/` and this README exist today.

```
RSI-Game/
├── README.md
├── prototype/
│   └── index.html            # Current single-file playable version (reference)
├── index.html                # App shell: canvas, overlay root, manifest link
├── package.json
├── vite.config.ts            # Includes the PWA plugin
├── tsconfig.json
├── public/
│   ├── icons/                # PWA icons (192, 512, maskable)
│   └── audio/                # Optional music loops
├── src/
│   ├── main.ts               # Boot: load settings, content, start the loop
│   ├── core/
│   │   ├── loop.ts           # Fixed-timestep game loop
│   │   ├── state.ts          # State machine: menu, play, lesson, briefing, boss, gameOver
│   │   ├── rng.ts            # Seeded random numbers (repeatable runs and tests)
│   │   └── events.ts         # Small event bus (hit, miss, bossDefeated, …)
│   ├── game/
│   │   ├── world.ts          # Holds all entities for a run
│   │   ├── player.ts
│   │   ├── messageShip.ts
│   │   ├── virus.ts
│   │   ├── boss/
│   │   │   ├── boss.ts       # Shared boss behaviour: health, armour, movement
│   │   │   └── patterns.ts   # Attack patterns: hook, spread, aimed, hydra
│   │   ├── projectiles.ts
│   │   ├── collisions.ts
│   │   ├── waves.ts          # Picks messages per wave, sector and difficulty
│   │   └── difficulty.ts     # Cadet, Pilot and Ace settings
│   ├── render/
│   │   ├── renderer.ts       # Canvas setup, DPR scaling, resize
│   │   ├── sprites.ts        # Drawing for ships, bosses and bugs
│   │   ├── effects.ts        # Particles, screen shake, flashes
│   │   └── hud.ts
│   ├── ui/                   # DOM overlays
│   │   ├── menu.ts
│   │   ├── lessonCard.ts
│   │   ├── briefing.ts
│   │   ├── bossIntro.ts
│   │   ├── gameOver.ts       # Includes the end-of-run report
│   │   ├── fieldGuide.ts
│   │   └── settings.ts       # Sound, motion, text size, controls
│   ├── input/
│   │   ├── keyboard.ts
│   │   ├── pointer.ts        # Touch and mouse drag
│   │   └── gamepad.ts
│   ├── audio/
│   │   ├── sfx.ts            # Synthesized sound effects
│   │   └── music.ts
│   ├── learning/
│   │   ├── progress.ts       # Which concepts were seen, missed or mastered
│   │   └── adaptive.ts       # Brings back concepts the player got wrong
│   ├── storage/
│   │   └── save.ts           # Versioned localStorage wrapper, safe when missing
│   └── styles/
│       └── app.css
├── content/
│   ├── schema.ts             # Zod schemas for everything below
│   ├── messages.json         # Threat and safe messages
│   ├── quiz.json             # Briefing questions
│   ├── bosses.json           # Boss names, lessons and patterns
│   └── sectors.json          # Sector names, topics and order
└── tests/
    ├── unit/                 # Waves, difficulty, collisions, content schema
    └── e2e/                  # Start a run, make a mistake, beat a boss, play offline
```

---

## Architecture

### Game loop

Use a **fixed timestep** (for example 120 updates a second) with rendering on `requestAnimationFrame`. The game then plays the same on every device, and tests can step it exactly.

```
accumulate frame time
while accumulator >= STEP:
    update(world, STEP)
    accumulator -= STEP
render(world, accumulator / STEP)   // interpolation
```

### State machine

```
menu ──► play ◄──► lesson (paused)
           │
           ├──► bossIntro ──► play (boss) ──► bossDefeated
           │                                      │
           └──────────────────────────────────────┴──► briefing ──► play (next wave)
           │
           └──► gameOver ──► menu / play
```

Each state owns its input handling and which overlay is shown. Only `play` runs `update()`.

### Separate logic from drawing

- `game/` holds plain data and rules. It never touches the canvas or the DOM.
- `render/` reads the world and draws it.
- `ui/` listens to events and shows overlays.

This keeps the rules unit-testable, and leaves room to switch the renderer later (for example to Phaser or WebGL).

### Events

Game code emits events such as `threatBlocked`, `safeShot`, `threatMissed`, `bossArmourCracked`, `bossDefeated` and `quizAnswered`. Audio, effects, UI and the learning tracker subscribe to them. No module needs to know about the others.

### Saving

All saved data goes through `storage/save.ts`:
- One versioned key (for example `firewall-run/v1`), with migrations when the shape changes.
- Settings, best score per difficulty, field-guide progress and concept mastery.
- Always wrapped in `try/catch`. The game must work when storage is blocked, as in private mode or some embedded viewers.

---

## Content model

All teaching content lives in `content/` as JSON, so it can be reviewed and extended without touching game code. It's validated at build time.

### Message

```json
{
  "id": "phish-lookalike-link",
  "sector": "inbox-belt",
  "threat": true,
  "concept": "lookalike-domain",
  "label": "Phishing link",
  "text": "URGENT: Your account is locked! Log in now at paypa1-secure.co",
  "lesson": "Look-alike web address (a 1 instead of an l) plus panic. Go to the real site yourself instead of clicking.",
  "minAge": 8
}
```

### Quiz question

```json
{
  "id": "q-strong-password",
  "concept": "passphrase",
  "question": "Which password is strongest?",
  "answers": ["Fluffy2015", "purple-tiger-rocket-moon", "P@ssw0rd"],
  "correct": 1,
  "explain": "Long passphrases of random words are strong and easy to remember."
}
```

### Boss

```json
{
  "id": "phisher-king",
  "sector": "inbox-belt",
  "name": "The Phisher King",
  "colour": "#ff6040",
  "pattern": "hook",
  "health": 45,
  "intro": "He dangles shiny bait from his hook and waits for someone to click.",
  "lesson": "Check who really sent a message and where a link really goes before you click."
}
```

`concept` links messages, quiz questions and the learning tracker, so the game knows what a player has mastered.

---

## Roadmap

### M0: Prototype ✅
Single-file game with message ships, lesson cards, quiz, field guide, sound effects, four bosses and three difficulty modes.

### M1: Project setup and port
- Set up Vite, TypeScript, ESLint, Prettier and Vitest.
- Move content into `content/*.json` with Zod schemas.
- Port the prototype into the modules above, keeping the same behaviour.
- Add a fixed-timestep loop and a seeded random number generator.
- **Done when:** the app plays the same as the prototype, and unit tests cover waves, difficulty and collisions.

### M2: Game feel
- Proper sprite art (hand-drawn SVG or a pixel-art sheet) for the player, saucers, bugs and bosses.
- Screen shake, hit-stop, an engine trail and a parallax nebula background.
- A music loop for each sector, plus a boss theme.
- A pause button and a settings screen (volume, reduced motion, text size, control layout).
- Gamepad support.
- **Done when:** a playtester says it feels like a real arcade game.

### M3: Learning layer
- Track concept mastery: seen, missed, mastered.
- Adaptive waves that bring back missed concepts sooner.
- An end-of-run report: "You spotted 12 threats. Practise: voice clones, look-alike links."
- A field guide with categories, search and "mastered" badges.
- Optional read-aloud for messages and lessons (Web Speech API) for younger or struggling readers.
- **Done when:** a player's second run shows fewer repeat mistakes on the same concepts.

### M4: Web app quality
- PWA: offline play, installable, app icons and a splash screen.
- Accessibility pass: focus order, ARIA on overlays, colour-blind-safe palette, a WCAG AA contrast check.
- Performance pass: object pooling for bullets and particles, and a check on low-end Android.
- Responsive layout for portrait phones, landscape and desktop.
- **Done when:** Lighthouse scores are 90+ for Performance, Accessibility, Best Practices and PWA.

### M5: More content
- New sectors such as **Privacy Station** (location sharing, app permissions), **Social Signal** (fake accounts, bullying, viral hoaxes) and **Truth Engine** (AI mistakes and hallucinations, checking sources).
- A new boss with a new attack pattern for each sector.
- 15 or more messages and 5 or more quiz questions per sector, all reviewed.
- **Done when:** each sector has passed a content review.

### M6: Release and classroom mode
- A teacher or parent mode: pick sectors, set a fixed difficulty, show a printable field guide.
- Shareable run results that contain no personal data (a score and badges only).
- Deploy to a public URL.
- **Done when:** the game is live, and a small group of players and one educator have tried it.

---

## Testing

- **Unit tests (Vitest):** wave composition per difficulty, boss damage and armour timing, collision maths, save migrations, and content schema checks (every message has a lesson, every quiz `correct` index is valid, ids are unique).
- **End-to-end tests (Playwright):** start a run, let a threat through and see the lesson card, beat a boss (using a debug seed and a "low boss health" flag), finish a quiz, reload offline and play.
- **Playtesting:** watch at least 3 people from the target age group play without help, and note where they hesitate or misread a message.
- **Content review:** a second person checks every message and lesson for accuracy and tone before it ships.

Development-only debug flags (behind `import.meta.env.DEV`) should allow jumping to any wave or boss, setting shields, and showing hitboxes.

---

## Deployment

The build output is static files, so any static host works.

```bash
npm run build      # outputs to dist/
npm run preview    # serves dist/ locally to check it
```

GitHub Pages is the suggested host: a GitHub Actions workflow builds on every push to `main` and publishes `dist/`. Set `base` in `vite.config.ts` if the site is served from a sub-path.

---

## Privacy and safety

The audience includes children, so these rules apply:

- **No accounts, no ads, no third-party trackers or analytics.**
- All progress stays in the browser's local storage on the player's device.
- If usage stats are ever added, they must be anonymous, opt-in and cookie-free, and checked against COPPA and GDPR-K rules first.
- All names, links, companies and phone numbers in the content are made up. Real brands are never used or imitated.
- Lessons tell players to involve a trusted adult when something feels wrong.

---

## Contributing content

1. Add the entry to the right file in `content/`, with a unique `id` and a `concept`.
2. Write the message the way a real scam or a real friend would write it: short, and under about 90 characters.
3. Write the lesson as one or two plain sentences: what the red flag is and what to do instead.
4. Use only made-up names and links (for example `paypa1-secure.co`, `bit.ly/x8k2q`).
5. Run `npm test` to validate the content schema.
6. Ask someone to review the content for accuracy and tone.

---

## License

To be decided.
