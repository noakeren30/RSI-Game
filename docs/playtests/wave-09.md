# Wave 9 playtest: adaptive difficulty

**Build:** branch `wave9/adaptive`, merged to `main` and pushed to GitHub

## What changed

- **Adaptive mode** (on by default; Settings → Adaptive) watches your last 10 card decisions and lives lost.
  - Below 70% right, it eases off; above 85%, it pushes. Each step is small.
  - It moves card speed, the gap between cards and enemy spawns by at most ±15% of the chosen mode, so Cadet never turns into Ace.
- **Card subtlety 1–3:** scan-only cards are 3; Agent Mode and Strategist cards 2; the rest 1 (a card can set its own). Struggling players get obvious tricks first; players on a roll get sneakier ones.
- **Read, then aim:** with Adaptive on, enemies spawn at half rate while a card is on screen.
- **Game over** says what the game tuned, e.g. "Adaptive mode slowed things by up to 15% and showed clearer tricks first."
- The attract demo and (later) the daily challenge play without it.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 82 unit tests, build | ✅ |
| Simulated weak (55%) and strong (97%) players move towards the band; limits hold | ✅ Unit test |
| Off means off; card ratings; deck lean; in-game slowdown | ✅ Unit tests |
| Bug caught by the tests: the deck leaned the wrong way (subtle cards first for struggling players) | ✅ Fixed |

## Human fun test (to do)

Mix strong and weak players. The report shows accuracy per run.

| Tester | Strong or weak? | Accuracy | Engaged? | Felt cheated? |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |

**Pass bar:** accuracy between 70% and 85% for most testers, across ability levels.
