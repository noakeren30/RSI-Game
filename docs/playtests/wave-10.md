# Wave 10 playtest: message channels and escalating threads

**Build:** branch `wave10/channels`, merged to `main` and pushed to GitHub

## What changed

- **Channels:** every card shows where it arrived, with its own colour and icon: EMAIL (envelope), TEXT, DM, VOICE NOTE (waveform), VIDEO (play button), AI CHAT and AGENT LOG (green terminal text). Cards can set a channel; otherwise it's worked out from the text.
- **Escalating threads:** 7 threads (22 new cards, 114 in all). Each starts harmless from one sender, then turns: GameVault emails, an online "friend", Grandma's voice notes (then a clone), a home helper agent, a how-to video with a hidden prompt, a tutor bot that fakes grades, and a research AI that sandbags.
  - Most waves include one thread, played in order. Headers show the sender and step ("VOICE NOTE · Grandma · 3").
  - Blocking the exact card where it turns: **TURN SPOTTED! +500**.
- **Response choices:** after blocking a threat, the game can pause for REPORT, BLOCK or IGNORE (500 / 200 / 0 bonus) with a short why. Only with Human-in-the-Loop active, in training, or on Cadet (35% of blocks).
- Content checks make sure every thread starts harmless, has steps 1..n in one sector, and turns.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 87 unit tests, build | ✅ |
| All 7 channels used; threads in order within waves; wave sizes unchanged; turn bonus; choices only in the allowed modes | ✅ Unit tests |
| In the browser: channel headers and icons, thread headers, choice screen and result | ✅ (save backed up and restored) |
| Bug caught before running: the thread was re-picked for every card | ✅ Fixed |

## Human fun test (to do)

| Tester | Threads build tension? | Spotted the turn? | Choices break the flow? |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

**Pass bar:** testers call threads a highlight, and choices don't annoy them.
