# Wave 6 playtest: Hangar and progression

**Build:** branch `wave6/hangar`, merged to `main` and pushed to GitHub

## What changed

- Each finished run earns **Compute Credits**: 1 per 1,000 points, 5 per boss beaten and 1 per wave reached. Training and the attract demo earn nothing.
- The **Hangar** opens from the title and game-over screens. It shows a spinning neon wireframe of your ship.

| Upgrade | Per level | Levels | Cost |
|---|---|---|---|
| Reinforced hull | +1 starting life (still capped by difficulty) | 2 | 40, 80 |
| Scanner array | +20% scan range and recharge | 3 | 30, 60, 90 |
| Human-in-the-Loop | +1.5 s of slow time | 2 | 30, 60 |
| Launch bubble | Start each run with a Firewall Bubble | 1 | 60 |

- **Cosmetics:** 4 paint jobs, 4 flame trails and 4 cabinet bezels (chrome, wood-grain, sunset neon). One of each is free.
- Game over shows the credits earned, your total, and "Next up: …", with "You can afford it!" when you can.
- A full upgrade set costs 450 credits, about 12 solid Pilot runs (unit test).

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 66 unit tests, build | ✅ |
| Economy, caps, run count, loadout in a run, tampered save values | ✅ Unit tests |
| In the browser: buying, equipping, bezel, wireframe ship, +1 life at the start of a run | ✅ (your save was backed up and restored afterwards) |
| Phone layout of the Hangar | ⏳ Not checked |

## Human fun test (to do)

| Tester | After 3 runs, wanted a 4th to buy something? | Next thing they're saving for | Notes |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

**Pass bar:** most testers can name the next thing they're saving for.
