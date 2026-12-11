# Wave 2 playtest: playtest kit and attract mode

**Build:** branch `wave2/playtest-kit`, merged to `main`

## What's in the kit

| Tool | How to use it |
|---|---|
| **Playtest panel** | Add `?debug` to the address (always on in `npm run dev`), then press <kbd>`</kbd>. Shows live fps, accuracy, right calls, decision time, what cost each life and mistakes. |
| **Debug controls** (same panel) | Jump to any wave, call the boss now, set lives and takeover. |
| **Session recorder** | Records every run since the page loaded, in memory only. Nothing is saved or sent. |
| **Copy report** (panel) | Copies a Markdown table, one row per run, ready to paste into a playtest write-up. |
| **Copy session data** (game-over screen) | Copies the full session as JSON, for testers without the panel. |
| **Attract mode** | After 20 idle seconds on the title, the autopilot plays a silent 75-second demo with "INSERT COIN" blinking. Any key or tap returns to the title. Demo play is never recorded and never adds to the field guide. |
| **[Template](TEMPLATE.md)** | A 20-minute script: setup, what to time, questions to ask, where to paste the numbers. |

## First full session: pipeline check (autopilot, not a human)

To prove the kit end to end, the autopilot played a full Cadet run through the real game in the browser, recorded by the real recorder. These numbers show the pipeline works. **They say nothing about fun.** A human session is still to do.

### Session 2026-12-11 05:15

Frame rate: 59 fps average, 20 lowest

| Run | Mode | Time | Wave | Score | Accuracy | Right calls | Threats blocked | Decision time | Lives lost to | Bosses | Debrief | Lesson reading | Ended by |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | cadet | 148 s | 3 | 39500 | 46% | 96% | 93% | 0.9 s | 1 drone / 0 boss / 0 safe card | 2 | 1/2 | 0.8 s | takeover |

Most-missed cards: boot-lookalike-link (1)

Notes: the run was ended on purpose by setting takeover to 99% and dropping a threat past the ship. The debrief answers were clicked in rotation, not chosen. The 20 fps low is one dip, probably while the page was loading a module mid-run; watch it in human sessions.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 35 unit tests, build | ✅ |
| Autopilot soak tests (3 seeds, 4 minutes each) | ✅ >80% threats blocked, ≤1 safe card hit, beats boss 1 |
| Attract mode starts after 20 s idle, records nothing, exits on a key | ✅ |
| Debug panel: go to wave 3, boss now | ✅ Wave 3 Agent Mode, NEUROTRON 3.0 intro |
| Report generation from a real recorded run | ✅ (table above) |
| Copy buttons with a real mouse click | ⏳ Not verified: scripted clicks can't use the clipboard. Try it once by hand. |

## Done-when status

"A playtest produces a filled-in report with real numbers in under 20 minutes": the tooling is ready and the template is timed for 20 minutes. ⏳ Needs one real tester to confirm.
