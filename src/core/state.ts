/** Top-level app states. Only `play` and the attract-mode `demo` advance the simulation. */
export type AppState =
  | 'loading'
  | 'title'
  | 'demo'
  | 'play'
  | 'lesson'
  | 'bossIntro'
  | 'bossWin'
  | 'briefing'
  | 'gameOver';
