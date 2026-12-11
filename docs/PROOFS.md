# Proofs: the rules, checked by maths

Firewall Run is a game about keeping a powerful system in check, so its own rules are checked
too. The core rules live in [`src/game/rules.ts`](../src/game/rules.ts) as small pure functions.
The game uses them, and they're checked in three ways:

1. **Lean 4 proofs** in [`proofs/`](../proofs): a model of the same rules, and theorems about
   *every possible game*, not just the ones we thought to test.
2. **Property tests** ([`tests/unit/rules.property.test.ts`](../tests/unit/rules.property.test.ts)):
   the same theorems, checked on thousands of random games against the real TypeScript.
3. **Test vectors** ([`tests/unit/leanVectors.test.ts`](../tests/unit/leanVectors.test.ts)): the
   Lean model writes out games step by step, and the TypeScript must get exactly the same
   result at every step.

> **Status:** ✅ every theorem below is proven: `lake build` passes on Lean 4.36.0 with no
> `sorry`, using only Lean's standard axioms (`propext`, `Quot.sound`, `Classical.choice`).
> The Lean model's 24 test games (about 1,600 live steps, including 21 extra-life
> thresholds, gate caps and both kinds of game over) replay exactly in the TypeScript.

## The theorems, in plain words

| Theorem (Lean name) | What it means |
|---|---|
| `run_inv` (the main one) | In **every** game, after **any** events, on every difficulty: lives stay between 0 and the cap, the takeover meter stays between 0% and 100%, and the game is over **exactly** when lives reach 0 or takeover reaches 100% |
| `gainScore_score` | Earning points never lowers your score. (The Reward Hacker can still *eat* points, but never below 0) |
| `gainScore_lives`, `gainScore_lives_le`, `gainScore_score_lt` | You get exactly one extra life for each 25,000-point threshold you cross, never above the cap, and never twice for the same threshold, even if a hacker eats points and you earn them back |
| `correct_is_fair`, `quiz_is_fair` | A right call or a right quiz answer never costs a life and never adds takeover. Only wrong calls and hits can |
| `gate_never_lowers`, `gate_never_ends` | A wrong permission gate never lowers the meter, and never ends the game on its own |
| `cadet_le_pilot`, `pilot_le_ace` | Cadet is no harder than Pilot, and Pilot no harder than Ace, on all 11 tuning values |
| `boss_defeated`, `cracks_never_slow` | Under constant fire, every boss goes down in a bounded number of hits, and cracking its armour never slows the kill |
| `pickWave_length`, `pickWave_mem`, `pickWave_nodup` | A wave has exactly the right number of threats when the sector has enough, only uses that sector's cards, and never repeats a card |

## What the checking found

- **A latent bug:** a wrong permission gate capped takeover with `min(99, …)`. If the meter
  were ever above 99%, a gate would have *lowered* it. The rule now never lowers the meter
  (`gate_never_lowers`).
- **A stronger theorem than planned:** the next extra life is always ahead of the score
  after earning points, whatever state you started in (`gainScore_score_lt` needs no
  assumption). Lean pointed out the assumption was never used.
- **A wrong theorem in the plan:** "score never decreases" isn't true, because the Reward
  Hacker eats points by design. The right statement is that *earning* never lowers the score
  and the score never goes below zero.

## Running the checks

CI ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) runs all of this on every push and pull request.

```bash
npm test             # property tests and vector replay
npm run proofs       # check every proof and refresh the vectors (needs Lean 4: https://lean-lang.org)
```
