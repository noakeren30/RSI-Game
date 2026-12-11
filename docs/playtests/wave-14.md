# Wave 14 playtest: UI and UX overhaul

**Build:** branch `wave14/ui`, merged to `main` and pushed to GitHub

## What changed

| Feature | Details |
|---|---|
| Title sequence | "FIREWALL" letters drop in, "RUN" zooms in. Once per visit; off with reduced motion |
| Screen wipes | Every overlay screen wipes in like a CRT redraw (0.28 s) |
| Sector map | Each debrief opens with a vector star chart: cleared sectors cyan, the next one pulsing pink, NEUROTRON's core a star |
| Landscape phones | Under 520 px tall in landscape, the game fills the screen. Big SCAN button bottom-left, pause bottom-right |
| Gamepad | Stick/d-pad fly, A/RT fire, X/LB/LT scan, Start pause, A presses the main menu button |
| Vibration | Buzz on hits, mistakes and boss kills. Follows the screen-shake setting |
| Checkpoint | Each wave start (from wave 2) is saved. The title shows "Resume wave N". Kept for a week; cleared at game over; not for daily or training |

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 105 unit tests, build | ✅ |
| Checkpoint validation, resume at wave/score/lives/takeover | ✅ Unit tests |
| In the browser: title sequence, Resume button, resumed run, debrief star map, landscape 812×375 | ✅ (save backed up and restored) |
| Gamepad and vibration | ⏳ Needs real hardware |

**Fixed during the test:** star-map labels overlapped and were cut off at the edges. Landscape had leftover page padding, and the SCAN button covered the meters.

## Device test (to do)

| Device | Orientation | Found everything unaided? | Notes |
|---|---|---|---|
| Phone | Portrait | | |
| Phone | Landscape | | |
| Desktop + gamepad | — | | |
