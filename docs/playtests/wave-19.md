# Wave 19 playtest: classroom and family mode

**Build:** branch `wave19/classroom`, merged to `main` and pushed to GitHub

## What changed

| Area | Feature |
|---|---|
| Teacher and parent mode | Title screen → choose sectors (in order), difficulty, combos on/off and countdown timers on/off |
| Class codes | A 7-character code (like `BT3-T9HS`) holds the seed and every setting, with a checksum against typos. It forgives lowercase, spaces, O/0 and I/L/1. Same code = same run, no accounts and no server |
| Class runs | Only the chosen sectors; no upgrades, adaptive tuning or repeat-order, so everyone's run is the same. They end after the last sector ("Class run complete"), skip the hi-score table and close with discussion questions |
| Discussion | 8 questions (human oversight, alignment, checking confident AI claims, permissions, bullying, secrets). **Print questions** prints a one-page sheet with the code |
| Content linter | `npm run lint:content`: real brands, real (non-555) phone numbers, real-looking domains, duplicate cards, long lesson sentences, threat share per sector, quiz concepts without cards. The shipped content is all clear |
| Card preview | `/preview.html`: every card with lesson, hidden reasoning, channel, subtlety and linter notes; filter by sector, kind or search |
| Translation scaffold | Language packs in `content/locales/<code>.json`, loaded with `?lang=`. Missing strings stay English; translations that don't fit a card are refused. `npm run i18n:template` writes the English template (162 cards) |

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 131 unit tests (class-code round trips for many seeds, same code → same cards, linter catches brands, phone numbers and duplicates, language packs), build | ✅ |
| Browser: teacher screen, code changes with settings, bad code rejected, class run plays only Privacy Station with combos off | ✅ |
| Browser: beating that sector's boss ends the run with "Class run complete"; CONTINUE? waits with no countdown; results name the class code and Cadet | ✅ |
| Browser: card preview lists 162 cards, filters work, linter all clear | ✅ |
| Printing the sheet on paper | ⏳ |

## Adult-led session (to do)

Goal: an educator runs a 20-minute session without help.

| Session | Group | Sectors chosen | Did it fit 20 min? | Where did the adult need help? | Best discussion question |
|---|---|---|---|---|---|
| | | | | | |
