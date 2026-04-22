import type { Score, Difficulty } from '../types/game.types';
import { getDifficultySize } from './sortingAlgorithms';

/** Estrellas según vidas restantes o, en su defecto, rendimiento (movimientos/tiempo). */
export function calculateStars(score: Score, difficulty: Difficulty): 0 | 1 | 2 | 3 {
  if (score.lives !== undefined) {
    return Math.min(3, Math.max(0, score.lives)) as 0 | 1 | 2 | 3;
  }

  const { moves, time, efficiency } = score;
  const optimalMoves = getDifficultySize(difficulty) * 2;
  const optimalTime = getDifficultySize(difficulty) * 10;

  let stars = 0;

  if (efficiency > 0) stars = 1;

  if (moves <= optimalMoves * 1.5 && time <= optimalTime * 1.5) stars = 2;

  if (moves <= optimalMoves * 1.2 && time <= optimalTime * 1.2 && efficiency >= 80) stars = 3;

  return stars as 0 | 1 | 2 | 3;
}
