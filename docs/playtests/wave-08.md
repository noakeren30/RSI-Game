# Wave 8 playtest: the misaligned ones

**Build:** branch `wave8/misaligned`, merged to `main` and pushed to GitHub

## What changed

From wave 3, never in training:

| Enemy | What it does | Status effect | Lesson |
|---|---|---|---|
| Self-Replicator | A cell that copies itself every 3.5 s (up to 8); bulges and flashes just before | None, but they multiply | An AI must not copy itself to escape control |
| Reward Hacker | Flies to your score and eats 100 points a second | Score drains, "-50" floaters | Gaming the metric isn't doing the task |
| Log Wiper | An eraser that parks on the HUD | Score, scanner and takeover meter blacked out: "LOGS DELETED" | Disabling oversight is a red flag |
| Ransomware Lock | A padlock that homes in on you | Gun locked (fires 3x slower), chains on the ship, a key orb to shoot; a "backup" frees it after 10 s | Backups beat paying |

- Every effect has a clear floater ("MONITORING OFFLINE!", "GUN LOCKED! PAY 9999 COINS?", "UNLOCKED! NO RANSOM PAID") and its own sound.
- Commander Volt explains each enemy the first time. They're in the Enemy files too.
- The Firewall Bubble stops a lock; Kill Switch clears every agent and effect.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 78 unit tests, build | ✅ |
| Each agent and status effect, the backup timeout, Kill Switch | ✅ Unit tests |
| In the browser: blackout, padlocked gun, key orb, replicators | ✅ (save backed up and restored) |

## Human fun test (to do)

| Tester | Understood why each effect happened? | Breaking free satisfying? | Called anything "random"? |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

**Pass bar:** no tester calls an effect "random".
