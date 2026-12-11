# Wave 15 playtest: soundtrack and voice

**Build:** branch `wave15/sound`, merged to `main` and pushed to GitHub

## What changed

| Feature | Details |
|---|---|
| Sector themes | Boot Sequence (the original), Social Engine (funky), Agent Mode (driving), Strategist (minor, tense), Singularity (epic) |
| Boss themes | The boss theme for 1.0–4.0, and a faster Ω theme |
| High-score loop | Plays while you enter your initials |
| Layers | A calm wave plays lead and bass. As the takeover meter, cards on screen and later sectors build, the arpeggio comes in (0.3), then full drums (0.55), then a low lead double (0.85). Bosses play everything |
| Ducking | Music drops under lessons, choices and pause |
| Announcer | "WAVE THREE!", "WARNING! NEUROTRON APPROACHING!", "ARMOUR CRACKED!", "COMBO! TIMES EIGHT!", "PERFECT SECTOR!", "SYSTEM PURGED!", "WORLD TAKEOVER IMMINENT!" (at 75%). On by default |
| Read-aloud | Off by default. Reads each card as it appears (with who sent it) and each lesson. Links are read as "a link"; emoji are skipped. On Cadet, cards move at 0.8× while it's on |

Speech uses the browser's own speech synthesis. This code sends nothing anywhere (the browser or system provides the voices).

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 108 unit tests, build | ✅ |
| Songs well formed (64 steps, 4 chords, valid notes), a different theme per sector, Ω theme, read-aloud text cleanup | ✅ Unit tests |
| In the browser: Settings toggles, "WAVE ONE!" announced, card and lesson read aloud, Cadet card pace 0.8 | ✅ (speech captured, save backed up and restored) |
| Hearing the music | ⏳ Needs ears |

## Human test (to do)

| Tester | Age | Preferred sound on? | Used read-aloud? | Hummed a tune afterwards? | Notes |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
