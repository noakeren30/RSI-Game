# Wave 20 playtest: polish and launch

**Build:** branch `wave20/launch`, merged to `main` and pushed to GitHub · version **1.0.0**

## What changed

| Area | Change |
|---|---|
| Bug bash | A new soak test plays 25 minutes per difficulty through all 8 sectors with the autopilot, checking for broken numbers, meters out of range and runaway entities |
| Bug found and fixed | Late in long Ace runs, replicators and hoaxes together could put 21+ agents on screen. Copying now stops at 16 agents in total (`MAX_AGENTS`) |
| Bug found and fixed | The offline service worker saved every page under the game's address, so opening another page could replace the cached game. Each page now has its own cache entry |
| Balance pass | Per-sector numbers below. No tuning change was needed |
| Credits roll | An 80s scrolling credits roll after the true ending, and from the footer. It's a plain scrollable list with reduced motion |
| How to stay safe | `safety.html`: what to do when something feels wrong, nine red flags in plain words, why humans stay in the loop, and free help lines (UK, USA, Australia) |
| Release | Version 1.0.0 in the footer, [launch checklist](../LAUNCH-CHECKLIST.md) |

## Balance numbers (autopilot, Pilot, six seeds)

| Sector | Hits per run (average) |
|---|---|
| Boot Sequence | 1.3 |
| Social Engine | 1.7 |
| Privacy Station | 1.0 |
| Social Signal | 1.8 |
| Agent Mode | 1.0 |
| Truth Engine | 2.0 |
| Strategist | 2.0 |

Each sector takes about 45–80 s. The autopilot isn't a child, so real playtests decide the final balance.

## Final round (to do)

| Player | Age | Difficulty | Sectors reached | Fun (1–5) | Could explain 3 red flags after? | Notes |
|---|---|---|---|---|---|---|
| | | | | | | |
| Educator | | | | | Ran a class run alone? | |
