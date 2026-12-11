# Wave 18 playtest: accessibility, offline and performance

**Build:** branch `wave18/a11y`, merged to `main` and pushed to GitHub

## What changed

| Area | Feature |
|---|---|
| Offline | `manifest.webmanifest`, an SVG cabinet-art icon, and `sw.js`. Pages load network-first with an offline fallback; built files (hashed names) are cache-first. Registered only in the built game, never in development |
| Colour | A colour-blind option swaps green/pink to blue/orange for good/bad meaning (gates, source ratings, gate results). Text and icons always say it as well, so colour is never the only signal |
| Sound captions | `[warning siren: boss attack]`, `[zap: blocked]`, `[gate alarm]`, `ANNOUNCER: WAVE THREE!` and more, at the bottom of the screen |
| Hold to slow time | Hold Z, gamepad B, or the on-screen SLOW button: half speed while held |
| Clean mode | Turning off the CRT effect now also stops screen shake |
| Screen readers | The game area has a label. New cards ("Incoming DM from …: text"), permission gates (which side is ALLOW) and new enemies are announced in a polite live region. Lesson and menu screens were already live dialogs |
| Keyboard | Clear focus rings on every control |
| Low-end mode | No bloom, half the particles, 1× resolution. If a run stays under 40 fps for 5 s, it switches on once and the commander says so |
| No WebGL | A plain message explaining what to try, instead of a blank screen |

**Not done:** PixiJS 8 has no built-in Canvas renderer, so there is no Canvas fallback, only the message. Texture atlases weren't needed yet (the pixel art is a handful of tiny textures).

## Checks run

| Check | Result |
|---|---|
| Type-check, lint, 118 unit tests, build | ✅ |
| Built game (`vite preview`): service worker active, all game files, fonts and renderer chunks cached after one reload | ✅ |
| New settings saved; SLOW button appears in play; announcer caption shown; screen-reader region announces cards | ✅ |
| Lighthouse (target 90+), a real screen reader, a low-end Android phone | ⏳ To do |

## Device and assistive-tech test (to do)

| Tester / device | What they used | Could they play unaided? | Notes |
|---|---|---|---|
| Screen-reader user | | | |
| Low-end Android | Low-end mode on? fps? | | |
| Lighthouse run | Perf / A11y / Best practices / SEO / PWA | | |
