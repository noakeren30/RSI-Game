# Wave 3 playtest: high scores, pause and first run

**Build:** branch `wave3/scores-pause-first-run`, merged to `main`

## What changed

| Feature | Details |
|---|---|
| **Pause** | P, Esc or the pause button. Switching tabs or apps pauses too. Resume, Settings, Quit to title. Music ducks. |
| **Settings** | Music and sound volume, screen shake, CRT effect, large text, auto-fire. From the title or the pause menu. Saved locally. |
| **High scores** | Top 5 per difficulty with 3-letter initials, on the title and game-over screens. Type letters, or use ▲/▼ and ◀/▶ (touch buttons too). |
| **CONTINUE?** | On the first game over, a 10-second countdown. Continue once with half lives and takeover at most 50%. The score resets, but the old score still counts for the table. |
| **Training simulation** | First play (or the Training button): 3 slow cards, one at a time, with Commander Volt. Card 1 and 2 come with hints, card 3 doesn't. Can't be failed. |

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 46 unit tests, build | ✅ |
| Save data: round trip, bad values ignored, old saves load (old hi-score kept as "YOU") | ✅ Unit tests |
| Pause freezes the game, Settings → Back returns to pause, Resume continues | ✅ Browser |
| Large text: bigger cards (27 px lines) and screen text, saved | ✅ Browser |
| Initials: typed "TST", Enter, table shows "1ST 987,650 TST" | ✅ Browser (test score removed afterwards) |
| Continue: countdown, resume with 2 lives / 50% / score 0; second loss skips it; carried score reaches the table | ✅ Browser |
| Training: 3 cards one at a time, hints, reactions, no drones, debrief screen | ✅ Browser (autopilot run) |
| Training can't be failed; one card at a time | ✅ Unit tests |
| Copy and initials entry on a real phone keyboard | ⏳ Not checked |

## Human fun test (to do)

From the plan: **give first-timers no instructions**. Use the [template](TEMPLATE.md).

To see training again on a device that has finished it, use the title's **Training** button. For a true first run, use a private window.

| Tester | Age | Understood "block bad, let good pass" by card 3? | Seconds to get it | Card 3 right? | Entered initials happily? | Used continue? | Notes |
|---|---|---|---|---|---|---|---|
| 1 | | | | | | | |
| 2 | | | | | | | |
| 3 | | | | | | | |

**Watch for:**
- Do they read Commander Volt's lines? Is the radio box in the way of the ship?
- Does anyone find Settings or pause on their own?
- On continue: do they understand the score reset, or feel cheated?

**Pass bar:** every first-time tester gets it within 30 seconds, and testers enter initials happily.
