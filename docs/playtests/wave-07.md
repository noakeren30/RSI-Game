# Wave 7 playtest: the malware family

**Build:** branch `wave7/malware`, merged to `main` and pushed to GitHub

## What changed

| Enemy | From wave | What it does | Lesson |
|---|---|---|---|
| Worm | 2 | A segmented snake. Shoot an end and it shrinks; shoot the middle and it splits in two | Worms spread themselves |
| Spam Swarm | 3 | A V of nine tiny, fast, one-hit ships (no power-up drops) | Spam floods inboxes so the real scam slips through |
| Pop-up Ad | 2 | A window that eats bullets until you shoot its ✕ (300 points); gives up after 14 s | Adware hijacks screens |

- Spawn weights per mode (Ace sees more of the new enemies).
- **Enemy files:** trading cards under the game, unlocked when you first meet each enemy, saved between visits.
- Commander Volt explains each enemy the first time it appears.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 72 unit tests, build | ✅ |
| Unlock waves, weights, worm split geometry, spam, pop-up ✕, Kill Switch | ✅ Unit tests |
| In the browser: worm, spam, pop-up window, Commander tip, Enemy files | ✅ (save backed up and restored) |

## Human fun test (to do)

| Tester | Could tell enemies apart at a glance? | Any feel cheap? | Described each enemy correctly? |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

**Pass bar:** testers recognise and describe every enemy correctly.
