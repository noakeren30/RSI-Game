# Wave 11 playtest: learning layer

**Build:** branch `wave11/learning`, merged to `main` and pushed to GitHub

## What changed

- **Concept mastery, saved between runs.** Every card decision updates its concept: new → seen → mastered (3 right in a row). A wrong call sets it to **practise**.
- **Spaced repetition.** Each new wave puts practise concepts first, then new and seen ones, and mastered ones last. Mastered concepts not seen for 4 runs come back for a refresher.
- **MISSION REPORT** printout on the game-over screen (dot-matrix paper): "You spotted 14 misaligned outputs… New: … Mastered: … ★ Practise: … You'll see these again soon."
- **Field guide** under the game, now saved between visits:
  - grouped by sector, with SEEN / PRACTISE / ★ MASTERED badges and "x of 41 red flags found";
  - a search box;
  - a **Print** button that prints only the guide, black on white.
- Training and the attract demo don't change mastery.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 92 unit tests, build | ✅ |
| Levels, deck order (missed first, mastered last), refreshers, safe parsing | ✅ Unit tests |
| Simulated learner repeats far fewer mistakes in run 2 | ✅ Unit test |
| In the browser: mission report, guide badges and counts | ✅ (save backed up and restored) |
| Print view | ⏳ Not printed |

## Human fun test (to do)

Play two runs, a day apart if possible. Count repeat mistakes on the same concept (the report's Practise line lists them).

| Tester | Repeat mistakes, run 1 | Repeat mistakes, run 2 | Used the guide? |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

**Pass bar:** repeat mistakes on the same concept fall by at least half by the second run.
