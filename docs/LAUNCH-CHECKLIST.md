# v1.0 launch checklist

✅ = done and checked · ⏳ = needs a person, a device or a decision

## Game
- ✅ All 8 sectors and bosses playable on Cadet, Pilot and Ace (autopilot soak, `tests/unit/soak.test.ts`)
- ✅ No runaway state in long runs: finite numbers, meters in range, capped cards, bullets and enemies
- ✅ Balance pass: about 45–80 s per sector and 1–2 hits per sector on Pilot (six seeds), rising gently
- ✅ True ending, credits roll, version shown in the footer (v1.0.0)
- ⏳ Final round: 5 or more new players from the target age group, plus 1 educator ([playtests/wave-20.md](playtests/wave-20.md))

## Content
- ✅ 162 cards and 35 quiz questions pass the schema and the content linter (no real brands, fictional phone numbers, no duplicates)
- ⏳ An AI-safety reviewer and a child-safety reviewer read every card
- ⏳ The help links on the safety page checked for each country you launch in

## Access and devices
- ✅ Keyboard, touch, gamepad; captions, colour-blind colours, slow time, clean mode, large text, screen-reader announcements
- ⏳ Lighthouse 90+ in every category
- ⏳ A real screen reader, a low-end Android phone, an iPad, and Safari on iOS

## Privacy
- ✅ No accounts, ads, analytics or tracking; saves stay in the browser
- ⏳ Fonts still load from Google Fonts on the first visit. Self-host them to remove that request

## Release
- ✅ `npm run build` produces a static site with relative paths; offline service worker
- ✅ Live on Vercel: https://rsi-game.vercel.app
- ✅ CI deploys to GitHub Pages from `main` once every check passes (https://noakeren30.github.io/RSI-Game/)
- ⏳ Tag the release `v1.0.0`
