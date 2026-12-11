# Wave 17 playtest: Social Signal and Truth Engine

**Build:** branch `wave17/sectors`, merged to `main` and pushed to GitHub

## Sector order now

Boot Sequence (1.0) → Social Engine (2.0) → Privacy Station (2.5) → **Social Signal (2.7)** → Agent Mode (3.0) → **Truth Engine (3.5)** → Strategist (4.0) → Singularity (Ω, which mixes every sector). The misaligned agents now arrive in Agent Mode (wave 5).

## What changed

| | Social Signal | Truth Engine |
|---|---|---|
| Cards | 16: copycat accounts, pile-ons, chain hoaxes, fake giveaways, sharing private messages, bought followers, exclusion; safe: block-report-tell, checking in, verifying a friend, debunking before sharing, telling a teacher, reports working, real announcements, kind comments | 16: made-up citations, confident myths, fake quotes, AI disaster photos, copy-my-homework, seller "studies", deepfake news clips, hidden uncertainty; safe: "I'm not sure", checkable sources, labelled AI art, reverse image search, explain-then-check, self-correction, lateral reading, librarians |
| Quiz | 5 | 5 |
| Enemy | Viral Hoax: copies itself every 2.6 s (max 10) | n/a |
| Boss | NEUROTRON 2.7, The Hoax Hive: spread shots; phases 2–3 keep a hoax spreading, and any hit on the Hive debunks every hoax at once | NEUROTRON 3.5, The Confabulator: claims every 3 s, two on screen at once; phase 3 adds fake shots |
| Music | Bouncy pop | Glitchy arpeggios |

**Fact-Check pickup** (drops from drones): the next 3 cards wear a SOURCE ✓ RELIABLE / ✕ UNRELIABLE tag.

**Tone on bullying:** threat cards are NEUROTRON pushing a pile-on, exclusion or sharing private messages. Safe cards model block-report-tell, checking in on a target, and a teacher taking it seriously. Lessons say plainly that it's never the target's fault.

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 118 unit tests, build | ✅ |
| Card and quiz counts, sector order, block/report/tell wording, Fact-Check rates exactly 3, hoaxes spread and the Hive debunks them, Confabulator flags | ✅ Unit tests |
| In the browser: Hoax Hive intro, hoaxes spreading, rated card | ✅ (save backed up and restored) |

## Educator review (to do)

| Reviewer | Bullying tone OK? | Any card to reword? | Notes |
|---|---|---|---|
| | | | |
