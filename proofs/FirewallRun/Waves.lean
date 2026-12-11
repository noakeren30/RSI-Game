/-!
# Wave building

`buildWave` in `src/game/waves.ts` shuffles the sector's threats (and its safe cards) and
takes the first `threatsPerWave` (and `safePerWave`). The shuffle is any reordering of the
pool, so the theorems hold for every `order` that is a permutation of the pool.
-/
namespace FirewallRun

/-- The first `n` cards of a shuffled pool. -/
def pickWave {α : Type} (order : List α) (n : Nat) : List α := order.take n

variable {α : Type} (pool order : List α) (n : Nat)

/-- Exactly `n` cards when the pool has enough, otherwise the whole pool. -/
theorem pickWave_length (hp : order.Perm pool) : (pickWave order n).length = min n pool.length := by
  simp [pickWave, List.length_take, hp.length_eq]

/-- Only cards from the sector's pool. -/
theorem pickWave_mem (hp : order.Perm pool) {x : α} (hx : x ∈ pickWave order n) : x ∈ pool :=
  hp.mem_iff.mp (List.mem_of_mem_take hx)

/-- No card twice (card ids are unique, which `tests/unit/content.test.ts` checks). -/
theorem pickWave_nodup (hp : order.Perm pool) (hn : pool.Nodup) : (pickWave order n).Nodup :=
  (hp.nodup_iff.mpr hn).sublist (List.take_sublist _ _)

end FirewallRun
