
export enum GameStatus {
  START = 'START',
  PLAYING = 'PLAYING',
  GAMEOVER = 'GAMEOVER'
}

export interface Entity {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export interface Obstacle extends Entity {
  speed: number;
  type: 'car' | 'cone';
}

export interface Coin extends Entity {
  collected: boolean;
}

export interface GameState {
  status: GameStatus;
  score: number;
  highScore: number;
  speed: number;
  distance: number;
}
