import FirewallRun

/-!
Writes test vectors: games of pseudo-random events on each difficulty, with the state after
every step. `tests/unit/leanVectors.test.ts` replays them against the TypeScript rules.
Run: `lake exe vectors > vectors/rules.json`
-/
open FirewallRun

def lcg (x : Nat) : Nat := (x * 1103515245 + 12345) % 2147483648

def eventOf (r : Nat) : Event :=
  match r % 7 with
  | 0 => .correct ((r / 7) % 9000)
  | 1 => .missedThreat
  | 2 => .blockedSafe
  | 3 => .hit
  | 4 => .wrongGate
  | 5 => .bite ((r / 7) % 400)
  | _ => .quizRight

def evJson : Event → String
  | .correct p => "{\"ev\":\"correct\",\"n\":" ++ toString p ++ "}"
  | .missedThreat => "{\"ev\":\"missedThreat\"}"
  | .blockedSafe => "{\"ev\":\"blockedSafe\"}"
  | .hit => "{\"ev\":\"hit\"}"
  | .wrongGate => "{\"ev\":\"wrongGate\"}"
  | .bite n => "{\"ev\":\"bite\",\"n\":" ++ toString n ++ "}"
  | .quizRight => "{\"ev\":\"quizRight\"}"

def stJson (s : State) : String :=
  "{\"score\":" ++ toString s.score ++ ",\"lives\":" ++ toString s.lives ++
  ",\"takeoverTenths\":" ++ toString s.takeover ++ ",\"next\":" ++ toString s.nextExtraLife ++
  ",\"over\":" ++ toString s.over ++ "}"

/-- `steps` events from `seed`, with the state after each. -/
def trace (d : Diff) (seed steps : Nat) : List String := Id.run do
  let mut s := start d
  let mut r := seed
  let mut out : List String := []
  for _ in [0:steps] do
    r := lcg r
    let e := eventOf (r / 65536)
    s := play d s e
    out := out ++ ["{\"event\":" ++ evJson e ++ ",\"after\":" ++ stJson s ++ "}"]
  return out

def game (name : String) (d : Diff) (seed : Nat) : String :=
  "{\"diff\":\"" ++ name ++ "\",\"seed\":" ++ toString seed ++ ",\"steps\":[" ++
  ",".intercalate (trace d seed 120) ++ "]}"

def main : IO Unit := do
  let games := [1, 2, 3, 4, 5].flatMap fun seed =>
    [game "cadet" cadet seed, game "pilot" pilot seed, game "ace" ace seed]
  IO.println ("{\"games\":[" ++ ",".intercalate games ++ "]}")
