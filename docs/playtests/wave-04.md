# Wave 4 playtest: the reasoning scanner

**Build:** branch `wave4/reasoning-scanner`, merged to `main`

## What changed

- **Scanner:** hold <kbd>S</kbd>, <kbd>Shift</kbd> or the round **SCAN** button. A green beam reads the lowest card above the ship (range 560 px), slows it to 30% speed, and after 0.35 s reveals NEUROTRON's **hidden reasoning** in a glitchy THOUGHT BUBBLE. The gun is off while scanning. Energy lasts 2 s and recharges after a short pause.
- **Hidden reasoning on every card** (48 cards), shown on lesson cards too.
- **Six scan-only cards** (3 innocent-looking threats, 3 scary-looking safe cards). From sector 4 (Strategist) on, every wave has at least one of each.
- **Commander Volt** introduces the scanner at wave 1 and warns at level 4.0.
- **Recorder and report:** scans, and for scan-only cards whether each was scanned and called right.
- **Content fix:** the phishing card no longer imitates a real brand.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 51 unit tests, build | ✅ |
| Scanner rules: reveal, slow-down, no firing, drain, recharge, empty bar | ✅ Unit tests |
| Scan-only cards in every sector 4 wave, never in sector 1 | ✅ Unit test (20 seeds) |
| In the browser at wave 4: beam, sweep line, thought bubble, energy bar, Commander lines | ✅ |
| SCAN button with a real finger | ⏳ Not checked: needs a phone |

## Human fun test (to do)

Use the [template](TEMPLATE.md). The report's **Scanner** line gives the done-when numbers. Use the playtest panel's **Wave 4** jump to reach scan-only cards quickly.

| Tester | Scanned on their own? (before any hint) | Scan-only cards seen | % scanned | Right when scanned | Right when not | "Clever" or "slow"? |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |

**Watch for:** do players scan on their own? Does it feel clever rather than slow? Does the beam make them forget to shoot?

**Pass bar:** scanning used on at least 30% of tricky cards, and accuracy on those cards rises.

## Tuning knobs

`FEEL.scan` in `src/game/feel.ts`: `drain`, `recharge`, `rechargeDelay`, `revealTime`, `slow`, `range`.
