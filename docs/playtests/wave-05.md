# Wave 5 playtest: power-ups (and the content expansion)

**Build:** branch `wave5/power-ups`, merged to `main` and pushed to GitHub

## What changed

Destroyed drones sometimes drop capsules: 24% on Cadet, 17% on Pilot, 12% on Ace. Fly into a capsule to catch it.

| Power-up | Effect | Rarity |
|---|---|---|
| Rapid Fire | Half the fire cooldown for 8 s | Common |
| Power Shot | A bigger single bullet that smashes through drones, 8 s. **Replaces the plan's Spread Shot**, since the ship always fires one bullet | Common |
| Firewall Bubble | Blocks the next hit | Common |
| Human-in-the-Loop | Everything except the ship slows to 45% for 5 s | Common (twice as common on Cadet) |
| Patch Kit | +1 life (bonus points at the cap) | Rare |
| Kill Switch | Every drone shut down, boss shots cleared | Rare |

Each one has its own pixel icon, chiptune jingle and HUD timer ring. Commander Volt explains each one the first time it's caught, linking Human-in-the-Loop and Kill Switch to real AI-safety ideas.

**Content:** 92 cards (was 48) and 20 debrief questions (was 10), adding prompt injection, sandbox escapes, data poisoning, plugins, goal misgeneralization, specification gaming, alignment faking, collusion and more.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 59 unit tests, build | ✅ |
| Drop rates per difficulty, rarity, Cadet Human-in-the-Loop bonus | ✅ Unit test (20,000 rolls) |
| Every effect (rapid, power, bubble, slow time, patch, kill switch) | ✅ Unit tests |
| In the browser: capsules, icons, timer rings, bubble ring, green slow-time tint, Commander tips | ✅ |
| Jingles | ⏳ Not heard: listen once |

## Human fun test (to do)

The report's **Power-ups caught** line shows what was picked up. The playtest panel can **Give** any power-up.

| Tester | Biggest reaction (which power-up?) | Any never noticed? | Understood what each did? | Notes |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

**Pass bar:** every power-up is picked up and understood, with none dominant or ignored.
