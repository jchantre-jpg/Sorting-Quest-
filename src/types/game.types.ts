/** Dificultad usada en niveles y cálculo de estrellas. */
export type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';

/** Resultado de un nivel (movimientos, tiempo, vidas, etc.). */
export interface Score {
  moves: number;
  time: number;
  stars: 0 | 1 | 2 | 3;
  efficiency: number;
  lives?: number;
}
