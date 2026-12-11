# Wave 13 playtest: combos, daily challenge and badges

**Build:** branch `wave13/combos`, merged to `main` and pushed to GitHub

## What changed

| Feature | Rule |
|---|---|
| Combo | Right card calls in a row: x2 at 3, x4 at 7, x8 at 12. Shown under the score, with a floater and a rising jingle |
| Combo lost | Any card mistake resets it (shown if it was 3+) |
| PERFECT SECTOR | +5,000 for a wave of 5+ cards with no mistakes |
| Daily challenge | Title-screen button. Date-seeded, always Pilot; adaptive, repetition order and upgrades off. Local best only |
| Badges | 12, shown in a cabinet below the game. Unlocks show a commander message and a coin sound |

**Why combos only count card calls:** drones and worms don't build the combo, so spraying bullets doesn't pay. Shooting a safe card costs both a life and the combo.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 103 unit tests, build | ✅ |
| Combo steps, reset on mistake, PERFECT SECTOR, daily seed, badge unlocks | ✅ Unit tests |
| In the browser: daily from the title (through training on a first visit), combo HUD, x8 floater, badge toast and cabinet, daily best saved, daily results screen | ✅ |

**Bugs found and fixed:**
- Choosing Daily on a first visit went through training and then started a normal run.
- The daily results screen said "On Pilot" and offered the difficulty picker.

## Human fun test (to do)

| Tester | Accuracy without combos | Accuracy with combos | Shot cards carelessly to keep a combo? | Notes |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

**Pass bar:** accuracy doesn't drop. If it does, reset the combo on the second mistake in a wave instead, or lower x8.
