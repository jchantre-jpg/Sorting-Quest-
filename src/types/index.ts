export interface PlayerProfile {
  id?: number;
  username: string;
  age: number;
  studyTime: string;
  studyMethod: string;
  otherMethod?: string;
  mode?: 'normal' | 'add';
  timestamp?: string;
  fCmin?: number; // BPM mínimo (aburrimiento) - calibración
  fCmax?: number; // BPM máximo (estrés/motivación) - calibración
  flow?: number; // BPM óptimo (flow state) - calibración
  fcMin?: number; // Alias para compatibilidad
  fcMax?: number; // Alias para compatibilidad
}

export interface PhysiologicalData {
  id?: number;
  playerId: number;
  timestamp: string;
  bpm: number;
  rr?: number;
  state?: string;
  level?: number;
}

export interface GameResult {
  id?: number;
  playerId: number;
  level: number;
  algorithm: string;
  score: number;
  lives: number;
  time: number;
  completed: boolean;
  timestamp: string;
  difficulty?: number;
  stars?: 0 | 1 | 2 | 3;
  attempts?: number; // Número de intentos para completar el nivel
}

export interface TestResult {
  id?: number;
  playerId: number;
  answers: Record<string, string>;
  totalCorrect: number;
  imiScores?: {
    interest: number;
    effort: number;
    pressure: number;
  };
  timestamp: string;
  // Respuestas detalladas por pregunta con sus escalas IMI
  detailedAnswers?: Array<{
    questionIndex: number;
    answer: string;
    imiScores: {
      interest: number;
      effort: number;
      pressure: number;
    };
  }>;
}

export interface HRVMetrics {
  id?: number;
  playerId: number;
  timestamp: string;
  rmssd?: number;
  sdnn?: number;
  pnn50?: number;
  lf?: number;
  hf?: number;
  lfHfRatio?: number;
}

export interface ImportedStudent {
  id?: number;
  studentId: string;
  name: string;
  age: number;
  studyTime: string;
  studyMethod: string;
  answers: Record<string, string>;
  totalCorrect: number;
  imiScores?: {
    interest: number;
    effort: number;
    pressure: number;
  };
  timestamp: string;
}

// Interfaz consolidada para guardar todos los datos del jugador en Firebase
export interface CompletePlayerData {
  id?: string;
  // Datos del perfil
  playerId: number;
  username: string;
  age: number;
  // Respuestas de las preguntas iniciales
  firstQuestionAnswer: string; // studyTime
  secondQuestionAnswer: string; // studyMethod
  otherMethod?: string;
  // Resultados por nivel (1-6)
  levelResults: Array<{
    level: number;
    algorithm: string;
    stars: 0 | 1 | 2 | 3;
    time: number; // tiempo en segundos
    attempts: number; // número de intentos
    completed: boolean;
    timestamp: string;
  }>;
  // Encuesta final - respuestas detalladas por pregunta
  finalSurveyAnswers: Array<{
    questionIndex: number;
    questionText?: string;
    answer: string;
    imiScores: {
      interest: number;
      effort: number;
      pressure: number;
    };
  }>;
  timestamp: string;
}

export type ScreenId = 
  | 'screen-start'
  | 'screen-register'
  | 'screen-mode'
  | 'screen-intro'
  | 'screen-activation'
  | 'screen-calibration-results'
  | 'screen-storytelling'
  | 'screen-pre-game'
  | 'screen-sorting-level'
  | 'screen-game'
  | 'screen-winner'
  | 'screen-loser'
  | 'screen-test'
  | 'screen-results'
  | 'screen-hr-visualization'
  | 'screen-teacher-login'
  | 'screen-teacher-panel'
  | 'screen-import-data'
  | 'screen-teacher-users'
  | 'screen-teacher-user-details'
  | 'screen-teacher-charts'
  | 'screen-edit-user';

export interface AlgorithmInstruction {
  name: string;
  longInstructions: string;
}

