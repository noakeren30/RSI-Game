# Wave 1 playtest: Max neon

**Build:** branch `wave1/max-neon`, merged to `main`
**Changes under test:** eased ship controls and banking, faster weapon, hit-stop, bloom, CRT shader, shockwave, clean-screen toggle, pixel-art sprites.

## Automated and developer checks (done)

| Check | Result |
|---|---|
| Type-check, lint, unit tests | ✅ Pass (29 tests, including new ship-feel tests) |
| Production build | ✅ Pass |
| Frame rate, desktop preview (Chromium, 800 px wide, bloom + CRT on) | ✅ 60–62 fps |
| Clean-screen toggle removes CRT and colour split, and is saved | ✅ |
| Card text stays readable with bloom (cards are kept out of bloom) | ✅ |
| HUD corners readable through the CRT vignette | ✅ After softening the vignette (0.32 → 0.45 radius, 0.75 → 0.5 alpha) |
| Frame rate on a real mid-range phone | ⏳ Not measured yet: needs a real device |

## Human fun test (to do)

Follow the [fun testing protocol](../IMPROVEMENT-PLAN.md#fun-testing-protocol). Wave 1 compares the M1 build with this build.

- **Baseline build:** `git checkout 2a692c2` (M1)
- **Wave 1 build:** `main`

| Tester | Age group | First time? | M1 "fun moment" (s) | Wave 1 "fun moment" (s) | Replayed unprompted? | Said "smooth", "juicy" or "so 80s"? | Notes |
|---|---|---|---|---|---|---|---|
| 1 | | | | | | | |
| 2 | | | | | | | |
| 3 | | | | | | | |

**Things to watch for:**
- Does the CRT curvature or noise bother anyone? Do they find the clean-screen toggle (TV button or C)?
- Does hit-stop feel punchy, or like lag? The values are in `src/game/feel.ts`.
- Can players read cards while dodging, now that the ship has momentum?
- Do the pixel drones read clearly as enemies?

**Pass bar (from the plan):** testers call it "so 80s" (or similar) unprompted, and it holds 60 fps on a mid-range phone.

## Tuning knobs

All in `src/game/feel.ts` and `src/render/screenfx.ts`:
- `maxSpeed`, `accel`, `brake`, `pointerGain`: ship handling
- `bulletSpeed`, `fireCooldown`: weapon
- `hitStop.*`: freeze length per event
- CRT `curvature`, `lineContrast`, `noise`, `vignetting*`: screen look
- Bloom `threshold`, `bloomScale`, `blur`: glow strength
