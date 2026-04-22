import type { Dispatch, SetStateAction } from 'react';
import type { PlayerProfile, ScreenId } from '../types';
import type { Score } from '../types/game.types';

/** Resultado de la calibración fisiológica (modo ADD). */
export type CalibrationSnapshot = {
  fCmin: number;
  fCmax: number;
  flow: number;
};

/** Todo lo que `AppScreenRouter` necesita para pintar la pantalla activa. */
export type AppSession = {
  currentScreen: ScreenId;
  setCurrentScreen: Dispatch<SetStateAction<ScreenId>>;
  playerData: PlayerProfile | null;
  gameMode: 'normal' | 'add' | null;
  fCmin: number | undefined;
  calibrationData: CalibrationSnapshot | null;
  gameScore: number;
  gameLives: number;
  gameLevel: number;
  testScore: number;
  selectedUserId: number | null;
  setSelectedUserId: Dispatch<SetStateAction<number | null>>;
  currentSortingLevel: number;
  sortingLevelScores: Record<number, Score>;
  handleStartComplete: () => void;
  handleRegister: (profile: Omit<PlayerProfile, 'id' | 'timestamp'>) => Promise<void>;
  handleModeSelected: (mode: 'normal' | 'add') => void;
  handleTeacherLogin: () => void;
  handleIntroComplete: (data?: CalibrationSnapshot) => void;
  handleActivationComplete: (data?: CalibrationSnapshot) => Promise<void>;
  handleCalibrationResultsComplete: () => void;
  handleStorytellingComplete: () => void;
  handlePreGameStart: () => void;
  handleSortingLevelComplete: (levelId: number, score: Score) => void;
  handleNextSortingLevel: () => void;
  handleSortingLevelGameOver: (levelId: number) => void;
  handleRetrySortingLevel: () => void;
  handleLevelComplete: (level: number, score: number) => void;
  handleGameComplete: (finalScore: number, finalLives: number) => void;
  handleGameOver: (score: number, level: number) => void;
  handleTestSubmit: (
    answers: Record<string, string>,
    totalCorrect: number,
    imiScores: { interest: number; effort: number; pressure: number },
    detailedAnswers?: Array<{
      questionIndex: number;
      answer: string;
      imiScores: { interest: number; effort: number; pressure: number };
    }>
  ) => Promise<void>;
  handleExportData: () => Promise<void>;
  resetSessionToRegister: () => void;
};
