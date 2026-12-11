# Wave 12 playtest: boss rework

**Build:** branch `wave12/bosses`, merged to `main` and pushed to GitHub

## What changed

- **Phases:** every boss has 3 phases by health (Cadet: 2). Each phase attacks faster; phase changes shake, flash and shockwave.
- **Warnings:** a burst flashes 0.5 s before every attack.
- **Villain lines** in a speech bubble beside the boss: an intro, one per phase, random taunts and a defeat line.
- **Boss tricks:**

| Boss | Trick |
|---|---|
| 1.0 The Phisher | Phases 2–3: some cards dangle on a hook line. Cut the line (or shoot the card) if it's a phish; leave safe ones. A phish left on the hook is reeled in as a miss |
| 2.0 The Deepfaker | Swaps between its real face and a friendly green fake. Its "prize" coins hurt |
| 3.0 The Injector | Half its shots are fake and harmless. While scanning, shots are ringed: green fake, pink real |
| 4.0 The Schemer | Plays dead for 3 s ("I'M OFFLINE… definitely…"). Keep hitting it for double damage, or it reboots and heals |
| Ω The Singularity | Remixes all of the above across three phases |

- **Intro cut-in** with a 16-bit pixel portrait and the boss's opening line.
- **Slow-motion defeat.**
- **True ending** the first time you beat NEUROTRON Ω: it becomes aligned, asks "is this OK?" before big decisions, and plays arcade games badly on Saturdays.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 98 unit tests, build | ✅ |
| Phases and Cadet's shorter fight, warnings before attacks, hook line, fake shots, playing dead, slow-motion defeat | ✅ Unit tests |
| In the browser: portrait cut-in, speech bubble, play-dead dimming | ✅ (save backed up and restored) |
| True ending screen | ⏳ Not seen in the browser |

## Human fun test (to do)

| Tester | Understood each phase's trick without being told? | Best moment | Notes |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

**Pass bar:** most testers name a boss as their best moment.
