# Wave 16 playtest: Privacy Station

**Build:** branch `wave16/privacy`, merged to `main` and pushed to GitHub

## What changed

- **New sector 3, Privacy Station (level 2.5).** The sectors are now Boot Sequence, Social Engine, Privacy Station, Agent Mode, Strategist, Singularity. Misaligned agents moved to Agent Mode (wave 4).
- **16 cards:** permission grabs, live location to strangers, school-uniform photos, ACCEPT ALL cookie banners, data-harvest quizzes, an AI asking for your diary and passwords, a data-broker profile, face-photo grabs. The safe cards: map location while using, family location sharing, a fair cookie banner, privacy check-ups, an AI offering to blur your house number, private accounts, and a camera for a call.
- **5 quiz questions:** permissions, location, cookies, photos, data brokers.
- **Permission gates:** 16 prompts. The first gate comes 5 s into the wave, then one every 13 s. ALLOW and DENY swap sides randomly. Right = +750 × combo. Wrong = no life lost, but half a missed card's takeover, combo lost, and no PERFECT SECTOR. The commander explains each answer.
- **Tracker** (2 hits, 400 points): hovers above you, then tags the ship (green beam and pink target ring). While tagged, drones steer at you.
- **NEUROTRON 2.5, The Data Broker:** aimed shots. Phase 2 sends Trackers; phase 3 adds gates. It has its own portrait, lines and theme music.
- The star map, music and announcer all follow the new sector list.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 113 unit tests, build | ✅ |
| Sector content counts, gate judging, gate scoring and leaks, Tracker tag and homing, boss flags | ✅ Unit tests |
| In the browser: the gate looks right, the Tracker beam and TAGGED ring, the Data Broker intro portrait, phase 3 with both a Tracker and a gate | ✅ (save backed up and restored) |

**Fixed during the test:** the commander's message box covered falling gates, so it now fades back while a gate passes. The test also found Wave 14–15 bugs: the takeover scale in the checkpoint and music, and the read-aloud pace slowing enemies instead of cards. Those were fixed in their own commit.

## Content review and fun test (to do)

| Tester | Gates: fun or quiz in disguise? | Understood "does the app need it"? | Noticed being tagged? | Notes |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

**If gates feel like quizzes:** speed them up, add a near-miss bonus for switching sides late, or let shots open the right half.
