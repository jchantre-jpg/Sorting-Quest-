import { useState, useEffect } from 'react';
import type { PlayerProfile, ScreenId, TestResult } from '../types';
import type { Score } from '../types/game.types';
import { QUESTIONS } from '../constants/questions';
import { initStorage, savePlayerProfile, exportToCSV, exportToJSON } from '../utils/syncStorage';
import { initAudio } from '../utils/audio';
import { consolidateAndSavePlayerData } from '../utils/playerDataConsolidation';
import { getAllGameResults } from '../utils/storage';
import type { AppSession, CalibrationSnapshot } from './session.types';

export function useAppSession(): AppSession {
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('screen-start');
  const [playerData, setPlayerData] = useState<PlayerProfile | null>(null);
  const [gameMode, setGameMode] = useState<'normal' | 'add' | null>(null);
  const [fCmin, setFCmin] = useState<number | undefined>(undefined);
  const [calibrationData, setCalibrationData] = useState<CalibrationSnapshot | null>(null);
  const [gameScore, setGameScore] = useState(0);
  const [gameLives, setGameLives] = useState(3);
  const [gameLevel, setGameLevel] = useState(1);
  const [testScore, setTestScore] = useState(0);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [currentSortingLevel, setCurrentSortingLevel] = useState(1);
  const [sortingLevelScores, setSortingLevelScores] = useState<Record<number, Score>>({});

  useEffect(() => {
    void (async () => {
      await initStorage();
      initAudio();
    })();
  }, []);

  const handleStartComplete = () => {
    setCurrentScreen('screen-register');
  };

  const handleRegister = async (profile: Omit<PlayerProfile, 'id' | 'timestamp'>) => {
    try {
      const playerId = await savePlayerProfile(profile);
      const fullProfile: PlayerProfile = {
        ...profile,
        id: playerId,
        timestamp: new Date().toISOString(),
      };
      setPlayerData(fullProfile);
      localStorage.setItem('playerData', JSON.stringify(fullProfile));
      setCurrentScreen('screen-mode');
    } catch (error) {
      console.error('Error saving profile:', error);
      const fullProfile: PlayerProfile = {
        ...profile,
        id: 0,
        timestamp: new Date().toISOString(),
      };
      setPlayerData(fullProfile);
      localStorage.setItem('playerData', JSON.stringify(fullProfile));
      setCurrentScreen('screen-mode');
    }
  };

  const handleModeSelected = (mode: 'normal' | 'add') => {
    setGameMode(mode);
    if (playerData) {
      const updatedData = { ...playerData, mode };
      setPlayerData(updatedData);
      localStorage.setItem('playerData', JSON.stringify(updatedData));
    }
    setCurrentScreen('screen-intro');
  };

  const handleTeacherLogin = () => {
    setCurrentScreen('screen-teacher-login');
  };

  const handleIntroComplete = (data?: CalibrationSnapshot) => {
    if (gameMode === 'add' && data) {
      setFCmin(data.fCmin);
    }
    setCurrentScreen('screen-activation');
  };

  const handleActivationComplete = async (data?: CalibrationSnapshot) => {
    if (gameMode === 'add' && data) {
      setCalibrationData(data);
      if (playerData) {
        const updatedData = {
          ...playerData,
          fCmin: data.fCmin,
          fCmax: data.fCmax,
          flow: data.flow,
        };
        setPlayerData(updatedData);
        localStorage.setItem('playerData', JSON.stringify(updatedData));
      }
      setCurrentScreen('screen-calibration-results');
    } else {
      setCurrentScreen('screen-storytelling');
    }
  };

  const handleCalibrationResultsComplete = () => {
    setCurrentScreen('screen-storytelling');
  };

  const handleStorytellingComplete = () => {
    setCurrentScreen('screen-pre-game');
  };

  const handlePreGameStart = () => {
    setCurrentSortingLevel(1);
    setSortingLevelScores({});
    setCurrentScreen('screen-sorting-level');
  };

  const handleSortingLevelComplete = (levelId: number, score: Score) => {
    setSortingLevelScores((prev) => ({ ...prev, [levelId]: score }));
  };

  const handleNextSortingLevel = () => {
    if (currentSortingLevel < 6) {
      setCurrentSortingLevel((prev) => prev + 1);
      setCurrentScreen('screen-sorting-level');
    } else {
      const totalScore = Object.values(sortingLevelScores).reduce(
        (sum, score) => sum + (score.moves || 0),
        0
      );
      setGameScore(totalScore);
      setGameLives(3);
      setCurrentScreen('screen-winner');
    }
  };

  const handleSortingLevelGameOver = (levelId: number) => {
    setGameLevel(levelId);
    setGameScore(0);
    setCurrentScreen('screen-loser');
  };

  const handleRetrySortingLevel = () => {
    setCurrentScreen('screen-sorting-level');
  };

  const handleLevelComplete = (level: number, score: number) => {
    setGameScore(score);
    setGameLevel(level);
  };

  const handleGameComplete = (finalScore: number, finalLives: number) => {
    setGameScore(finalScore);
    setGameLives(finalLives);
    setCurrentScreen('screen-winner');
  };

  const handleGameOver = (score: number, level: number) => {
    setGameScore(score);
    setGameLevel(level);
    setCurrentScreen('screen-loser');
  };

  const handleTestSubmit = async (
    answers: Record<string, string>,
    totalCorrect: number,
    imiScores: { interest: number; effort: number; pressure: number },
    detailedAnswers?: Array<{
      questionIndex: number;
      answer: string;
      imiScores: { interest: number; effort: number; pressure: number };
    }>
  ) => {
    setTestScore(totalCorrect);

    if (playerData) {
      try {
        const gameResults = await getAllGameResults(playerData.id || 0);
        const testResult: TestResult = {
          playerId: playerData.id || 0,
          answers,
          totalCorrect,
          imiScores,
          detailedAnswers: detailedAnswers || [],
          timestamp: new Date().toISOString(),
        };
        const docId = await consolidateAndSavePlayerData(playerData, gameResults, testResult);
        alert(
          `Datos guardados en Firebase.\n\nID del documento: ${docId}\n\nColección: completePlayerData`
        );
      } catch (error) {
        console.error('Error consolidating and saving player data to Firebase:', error);
      }
    }

    setCurrentScreen('screen-results');
  };

  const handleExportData = async () => {
    try {
      const format = confirm('¿Exportar como CSV? (Cancelar para JSON)');
      if (format) {
        await exportToCSV();
      } else {
        await exportToJSON();
      }
    } catch (error) {
      console.error('Error exporting data:', error);
    }
  };

  const resetSessionToRegister = () => {
    setPlayerData(null);
    setGameMode(null);
    setFCmin(undefined);
    setCalibrationData(null);
    setGameScore(0);
    setGameLives(3);
    setGameLevel(1);
    setTestScore(0);
    setCurrentSortingLevel(1);
    setSortingLevelScores({});
    localStorage.removeItem('playerData');
    setCurrentScreen('screen-register');
  };

  return {
    currentScreen,
    setCurrentScreen,
    playerData,
    gameMode,
    fCmin,
    calibrationData,
    gameScore,
    gameLives,
    gameLevel,
    testScore,
    selectedUserId,
    setSelectedUserId,
    currentSortingLevel,
    sortingLevelScores,
    handleStartComplete,
    handleRegister,
    handleModeSelected,
    handleTeacherLogin,
    handleIntroComplete,
    handleActivationComplete,
    handleCalibrationResultsComplete,
    handleStorytellingComplete,
    handlePreGameStart,
    handleSortingLevelComplete,
    handleNextSortingLevel,
    handleSortingLevelGameOver,
    handleRetrySortingLevel,
    handleLevelComplete,
    handleGameComplete,
    handleGameOver,
    handleTestSubmit,
    handleExportData,
    resetSessionToRegister,
  };
}
