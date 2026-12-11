/-!
# Firewall Run: the core rules, proved

A model of the rules in `src/game/rules.ts`, one function for each. Everything is a whole
number: takeover is counted in tenths of a percent (0–1000), so half a miss on Pilot
(12.5%) is 125. Difficulty multipliers are percentages (0.72 → 72).

Plain-words explanations of every theorem are in `docs/PROOFS.md`.
-/
namespace FirewallRun

/-- One difficulty's tuning (mirrors `src/game/difficulty.ts`). -/
structure Diff where
  startLives : Nat
  maxLives : Nat
  /-- Percent of takeover per missed threat. -/
  takeoverPerMiss : Nat
  speed : Nat
  spawnGap : Nat
  droneInterval : Nat
  threatsPerWave : Nat
  safePerWave : Nat
  bossHealth : Nat
  bossShotSpeed : Nat
  bossAttackInterval : Nat
  deriving Repr, DecidableEq

def cadet : Diff :=
  { startLives := 5, maxLives := 6, takeoverPerMiss := 20, speed := 72, spawnGap := 130,
    droneInterval := 160, threatsPerWave := 4, safePerWave := 3, bossHealth := 65,
    bossShotSpeed := 75, bossAttackInterval := 140 }

def pilot : Diff :=
  { startLives := 3, maxLives := 5, takeoverPerMiss := 25, speed := 100, spawnGap := 100,
    droneInterval := 100, threatsPerWave := 5, safePerWave := 3, bossHealth := 100,
    bossShotSpeed := 100, bossAttackInterval := 100 }

def ace : Diff :=
  { startLives := 2, maxLives := 4, takeoverPerMiss := 34, speed := 130, spawnGap := 80,
    droneInterval := 70, threatsPerWave := 6, safePerWave := 4, bossHealth := 135,
    bossShotSpeed := 120, bossAttackInterval := 75 }

/-- Points between extra lives (`POINTS.extraLifeEvery`). -/
def extraLifeEvery : Nat := 25000
/-- Points for a right quiz answer (`POINTS.quizCorrect`). -/
def quizPoints : Nat := 1500

structure State where
  score : Nat
  lives : Nat
  /-- Tenths of a percent: 0 … 1000. -/
  takeover : Nat
  nextExtraLife : Nat
  over : Bool
  deriving Repr, DecidableEq

/-- How many extra-life thresholds a score has reached, starting from `next`. -/
def crossings (score next : Nat) : Nat :=
  if score < next then 0 else (score - next) / extraLifeEvery + 1

/-- `gainScore` in rules.ts: the score goes up, one life per threshold crossed, up to the cap. -/
def gainScore (d : Diff) (s : State) (p : Nat) : State :=
  let sc := s.score + p
  let k := crossings sc s.nextExtraLife
  { s with score := sc, nextExtraLife := s.nextExtraLife + k * extraLifeEvery,
           lives := min d.maxLives (s.lives + k) }

/-- Before the quiz points: one life back (up to the cap) and 15% off takeover. -/
def quizState (d : Diff) (s : State) : State :=
  { s with lives := min d.maxLives (s.lives + 1), takeover := s.takeover - 150 }

theorem quizState_lives (d : Diff) (s : State) :
    (quizState d s).lives = min d.maxLives (s.lives + 1) := rfl
theorem quizState_takeover (d : Diff) (s : State) : (quizState d s).takeover = s.takeover - 150 := rfl
theorem quizState_over (d : Diff) (s : State) : (quizState d s).over = s.over := rfl

inductive Event where
  /-- A right call: a threat blocked or a safe card approved. -/
  | correct (points : Nat)
  | missedThreat
  | blockedSafe
  | hit
  | wrongGate
  /-- The Reward Hacker eats points. -/
  | bite (n : Nat)
  | quizRight
  deriving Repr

def step (d : Diff) (s : State) : Event → State
  | .correct p => gainScore d s p
  | .missedThreat =>
      let t := min 1000 (s.takeover + d.takeoverPerMiss * 10)
      { s with takeover := t, over := decide (1000 ≤ t) }
  | .blockedSafe => { s with lives := s.lives - 1, over := decide (s.lives - 1 = 0) }
  | .hit => { s with lives := s.lives - 1, over := decide (s.lives - 1 = 0) }
  | .wrongGate => { s with takeover := max s.takeover (min 990 (s.takeover + d.takeoverPerMiss * 5)) }
  | .bite n => { s with score := s.score - min n s.score }
  | .quizRight => gainScore d (quizState d s) quizPoints

/-- Once the game is over, nothing changes. -/
def play (d : Diff) (s : State) (e : Event) : State := if s.over then s else step d s e

def start (d : Diff) : State :=
  { score := 0, lives := d.startLives, takeover := 0, nextExtraLife := extraLifeEvery, over := false }

/-- A whole game: any sequence of events from the start. -/
def run (d : Diff) (es : List Event) : State := es.foldl (play d) (start d)

/-- A difficulty that makes sense: you start alive, within the cap. -/
def Sane (d : Diff) : Prop := 0 < d.startLives ∧ d.startLives ≤ d.maxLives

theorem cadet_sane : Sane cadet := by unfold Sane cadet; decide
theorem pilot_sane : Sane pilot := by unfold Sane pilot; decide
theorem ace_sane : Sane ace := by unfold Sane ace; decide

/-- What's true in every reachable state. -/
structure Inv (d : Diff) (s : State) : Prop where
  lives_le : s.lives ≤ d.maxLives
  takeover_le : s.takeover ≤ 1000
  score_lt : s.score < s.nextExtraLife
  over_iff : s.over = true ↔ (s.lives = 0 ∨ 1000 ≤ s.takeover)

/-! ## Scoring and extra lives -/

/-- Earning points never lowers the score. -/
theorem gainScore_score (d : Diff) (s : State) (p : Nat) : (gainScore d s p).score = s.score + p := rfl

theorem gainScore_takeover (d : Diff) (s : State) (p : Nat) :
    (gainScore d s p).takeover = s.takeover := rfl

theorem gainScore_over (d : Diff) (s : State) (p : Nat) : (gainScore d s p).over = s.over := rfl

/-- Extra lives never go above the cap. -/
theorem gainScore_lives_le (d : Diff) (s : State) (p : Nat) : (gainScore d s p).lives ≤ d.maxLives :=
  Nat.min_le_left _ _

/-- Earning points never costs a life. -/
theorem gainScore_lives_ge (d : Diff) (s : State) (p : Nat) (h : s.lives ≤ d.maxLives) :
    s.lives ≤ (gainScore d s p).lives := by
  simp only [gainScore]; omega

/-- Exactly one life per threshold crossed (up to the cap). -/
theorem gainScore_lives (d : Diff) (s : State) (p : Nat) :
    (gainScore d s p).lives = min d.maxLives (s.lives + crossings (s.score + p) s.nextExtraLife) := rfl

/-- After earning, the next threshold is still ahead, so no threshold ever pays twice. -/
theorem gainScore_score_lt (d : Diff) (s : State) (p : Nat) :
    (gainScore d s p).score < (gainScore d s p).nextExtraLife := by
  simp only [gainScore, crossings, extraLifeEvery]
  split <;> omega

/-! ## Every step keeps the invariant -/

theorem step_inv (d : Diff) (s : State) (e : Event) (h : Inv d s) (hnot : s.over = false) :
    Inv d (step d s e) := by
  obtain ⟨hl, ht, hs, ho⟩ := h
  have halive : s.lives ≠ 0 ∧ s.takeover < 1000 := by
    rw [hnot] at ho
    constructor
    · intro h0; exact absurd (ho.mpr (Or.inl h0)) (by decide)
    · cases Nat.lt_or_ge s.takeover 1000 with
      | inl h1 => exact h1
      | inr h1 => exact absurd (ho.mpr (Or.inr h1)) (by decide)
  obtain ⟨hl0, ht0⟩ := halive
  cases e with
  | correct p =>
    show Inv d (gainScore d s p)
    refine ⟨gainScore_lives_le d s p, by rw [gainScore_takeover]; exact ht,
      gainScore_score_lt d s p, ?_⟩
    have := gainScore_lives_ge d s p hl
    rw [gainScore_over, gainScore_takeover, hnot]
    constructor
    · intro h; cases h
    · intro h; exfalso; omega
  | missedThreat =>
    refine ⟨hl, by simp only [step]; omega, hs, ?_⟩
    simp only [step, decide_eq_true_eq]
    constructor
    · intro h; exact Or.inr h
    · intro h; omega
  | blockedSafe =>
    refine ⟨by simp only [step]; omega, ht, hs, ?_⟩
    simp only [step, decide_eq_true_eq]
    constructor
    · intro h; exact Or.inl h
    · intro h; omega
  | hit =>
    refine ⟨by simp only [step]; omega, ht, hs, ?_⟩
    simp only [step, decide_eq_true_eq]
    constructor
    · intro h; exact Or.inl h
    · intro h; omega
  | wrongGate =>
    refine ⟨hl, by simp only [step]; omega, hs, ?_⟩
    simp only [step]
    rw [hnot]
    constructor
    · intro h; cases h
    · intro h; exfalso; omega
  | bite n =>
    refine ⟨hl, ht, by simp only [step]; omega, ?_⟩
    simp only [step]
    rw [hnot]
    constructor
    · intro h; cases h
    · intro h; exfalso; omega
  | quizRight =>
    show Inv d (gainScore d (quizState d s) quizPoints)
    have hl' : (quizState d s).lives ≤ d.maxLives := Nat.min_le_left _ _
    have hge := gainScore_lives_ge d (quizState d s) quizPoints hl'
    refine ⟨gainScore_lives_le _ _ _, ?_, gainScore_score_lt _ _ _, ?_⟩
    · rw [gainScore_takeover, quizState_takeover]; omega
    · rw [gainScore_over, gainScore_takeover, quizState_over, quizState_takeover]
      rw [quizState_lives] at hge
      rw [hnot]
      constructor
      · intro h; cases h
      · intro h; exfalso; omega

theorem play_inv (d : Diff) (s : State) (e : Event) (h : Inv d s) : Inv d (play d s e) := by
  unfold play
  cases hov : s.over with
  | true => simpa [hov] using h
  | false => simpa [hov] using step_inv d s e h hov

theorem start_inv (d : Diff) (hd : Sane d) : Inv d (start d) := by
  obtain ⟨h1, h2⟩ := hd
  refine ⟨h2, by simp [start], by simp [start, extraLifeEvery], ?_⟩
  simp only [start]
  constructor
  · intro h; cases h
  · intro h; exfalso; omega

theorem foldl_inv (d : Diff) : ∀ (es : List Event) (s : State), Inv d s → Inv d (es.foldl (play d) s)
  | [], _, h => h
  | e :: es, s, h => foldl_inv d es (play d s e) (play_inv d s e h)

/-- **The main theorem.** In every game, on every sane difficulty, after any events:
lives stay within 0…maxLives, takeover within 0…100%, the next extra life is always ahead,
and the game is over exactly when lives reach 0 or takeover reaches 100%. -/
theorem run_inv (d : Diff) (hd : Sane d) (es : List Event) : Inv d (run d es) :=
  foldl_inv d es (start d) (start_inv d hd)

/-! ## Fair mistakes -/

/-- A right call never costs a life and never adds takeover. -/
theorem correct_is_fair (d : Diff) (s : State) (p : Nat) (h : s.lives ≤ d.maxLives) :
    s.lives ≤ (step d s (.correct p)).lives ∧ (step d s (.correct p)).takeover = s.takeover :=
  ⟨gainScore_lives_ge d s p h, rfl⟩

/-- A right quiz answer never costs a life and never adds takeover. -/
theorem quiz_is_fair (d : Diff) (s : State) (h : s.lives ≤ d.maxLives) :
    s.lives ≤ (step d s .quizRight).lives ∧ (step d s .quizRight).takeover ≤ s.takeover := by
  show s.lives ≤ (gainScore d (quizState d s) quizPoints).lives ∧
    (gainScore d (quizState d s) quizPoints).takeover ≤ s.takeover
  have hl' : (quizState d s).lives ≤ d.maxLives := Nat.min_le_left _ _
  have hge := gainScore_lives_ge d (quizState d s) quizPoints hl'
  rw [gainScore_takeover, quizState_takeover]
  rw [quizState_lives] at hge
  omega

/-- A wrong gate never lowers the meter, and never ends the game on its own. -/
theorem gate_never_lowers (d : Diff) (s : State) : s.takeover ≤ (step d s .wrongGate).takeover :=
  Nat.le_max_left _ _

theorem gate_never_ends (d : Diff) (s : State) (h : s.takeover < 1000) :
    (step d s .wrongGate).takeover < 1000 := by
  simp only [step]; omega

/-! ## Difficulty ordering -/

/-- `a` is no harder than `b` on every tuning value. -/
def NoHarder (a b : Diff) : Prop :=
  b.startLives ≤ a.startLives ∧ b.maxLives ≤ a.maxLives ∧
  a.takeoverPerMiss ≤ b.takeoverPerMiss ∧ a.speed ≤ b.speed ∧ b.spawnGap ≤ a.spawnGap ∧
  b.droneInterval ≤ a.droneInterval ∧ a.threatsPerWave ≤ b.threatsPerWave ∧
  a.safePerWave ≤ b.safePerWave ∧ a.bossHealth ≤ b.bossHealth ∧
  a.bossShotSpeed ≤ b.bossShotSpeed ∧ b.bossAttackInterval ≤ a.bossAttackInterval

theorem cadet_le_pilot : NoHarder cadet pilot := by unfold NoHarder cadet pilot; decide
theorem pilot_le_ace : NoHarder pilot ace := by unfold NoHarder pilot ace; decide

/-! ## Boss fights end -/

/-- Boss health left after `k` hits of `dmg` each. -/
def afterHits (hp dmg : Nat) : Nat → Nat
  | 0 => hp
  | k + 1 => afterHits hp dmg k - dmg

theorem afterHits_le (hp dmg : Nat) (hd : 1 ≤ dmg) : ∀ k, afterHits hp dmg k ≤ hp - k
  | 0 => by simp [afterHits]
  | k + 1 => by
    have := afterHits_le hp dmg hd k
    simp only [afterHits]; omega

/-- Under constant fire, every boss is defeated within `hp` hits. -/
theorem boss_defeated (hp dmg : Nat) (hd : 1 ≤ dmg) : afterHits hp dmg hp = 0 := by
  have := afterHits_le hp dmg hd hp; omega

/-- Cracking the armour (extra damage) never slows a kill. -/
theorem cracks_never_slow (hp dmg extra : Nat) : ∀ k, afterHits hp (dmg + extra) k ≤ afterHits hp dmg k
  | 0 => by simp [afterHits]
  | k + 1 => by
    have := cracks_never_slow hp dmg extra k
    simp only [afterHits]; omega

end FirewallRun
