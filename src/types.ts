export interface GameState {
  score: number;
  health: number;
  isGameOver: boolean;
  isPaused: boolean;
}

export interface Point {
  x: number;
  y: number;
}
