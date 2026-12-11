/** Top-level app states. Only `play` advances the game simulation. */
export type AppState =
  | 'loading'
  | 'title'
  | 'play'
  | 'lesson'
  | 'bossIntro'
  | 'bossWin'
  | 'briefing'
  | 'gameOver';
