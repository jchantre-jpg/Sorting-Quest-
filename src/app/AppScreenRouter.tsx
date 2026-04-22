import type { AppSession } from './session.types';
import { QUESTIONS } from '../constants/questions';
import StartScreen from '../components/screens/StartScreen';
import RegisterScreen from '../components/screens/RegisterScreen';
import ModeSelectionScreen from '../components/screens/ModeSelectionScreen';
import IntroScreen from '../components/screens/IntroScreen';
import ActivationScreen from '../components/screens/ActivationScreen';
import CalibrationResultsScreen from '../components/screens/CalibrationResultsScreen';
import StorytellingScreen from '../components/screens/StorytellingScreen';
import PreGameScreen from '../components/screens/PreGameScreen';
import GameLevelContainer from '../components/game-components/GameLevelContainer';
import GameScreen from '../components/game/GameScreen';
import WinnerScreen from '../components/screens/WinnerScreen';
import LoserScreen from '../components/screens/LoserScreen';
import TestScreen from '../components/screens/TestScreen';
import ResultsScreen from '../components/screens/ResultsScreen';
import HRVisualizationScreen from '../components/screens/HRVisualizationScreen';
import TeacherLoginScreen from '../components/teacher/TeacherLoginScreen';
import TeacherPanel from '../components/teacher/TeacherPanel';
import UsersListScreen from '../components/teacher/UsersListScreen';
import UserDetailsScreen from '../components/teacher/UserDetailsScreen';
import EditUserScreen from '../components/teacher/EditUserScreen';
import ChartsScreen from '../components/teacher/ChartsScreen';
import ImportDataScreen from '../components/teacher/ImportDataScreen';

type Props = { session: AppSession };

/**
 * Único lugar donde se decide qué pantalla montar según `currentScreen`.
 * La lógica de estado vive en `useAppSession`.
 */
export function AppScreenRouter({ session: s }: Props) {
  switch (s.currentScreen) {
    case 'screen-start':
      return <StartScreen onComplete={s.handleStartComplete} />;

    case 'screen-register':
      return (
        <RegisterScreen
          onRegister={s.handleRegister}
          onTeacherLogin={s.handleTeacherLogin}
        />
      );

    case 'screen-mode':
      return (
        <ModeSelectionScreen
          onModeSelected={s.handleModeSelected}
          onBack={() => s.setCurrentScreen('screen-register')}
        />
      );

    case 'screen-intro':
      return <IntroScreen onComplete={s.handleIntroComplete} gameMode={s.gameMode || 'normal'} />;

    case 'screen-activation':
      return (
        <ActivationScreen
          gameMode={s.gameMode || 'normal'}
          onComplete={s.handleActivationComplete}
          fCmin={s.fCmin}
        />
      );

    case 'screen-calibration-results':
      return s.calibrationData ? (
        <CalibrationResultsScreen
          fCmin={s.calibrationData.fCmin}
          fCmax={s.calibrationData.fCmax}
          flow={s.calibrationData.flow}
          onContinue={s.handleCalibrationResultsComplete}
        />
      ) : null;

    case 'screen-storytelling':
      return <StorytellingScreen onComplete={s.handleStorytellingComplete} />;

    case 'screen-pre-game':
      return <PreGameScreen onStartGame={s.handlePreGameStart} />;

    case 'screen-sorting-level':
      return (
        <GameLevelContainer
          key={s.currentSortingLevel}
          levelId={s.currentSortingLevel}
          difficulty="normal"
          gameMode={s.gameMode || 'normal'}
          onComplete={s.handleSortingLevelComplete}
          onNextLevel={s.handleNextSortingLevel}
          onGameOver={s.handleSortingLevelGameOver}
        />
      );

    case 'screen-game':
      return s.playerData ? (
        <GameScreen
          playerData={s.playerData}
          gameMode={s.gameMode || 'normal'}
          onLevelComplete={s.handleLevelComplete}
          onGameComplete={s.handleGameComplete}
          onGameOver={s.handleGameOver}
        />
      ) : null;

    case 'screen-winner':
      return (
        <WinnerScreen
          finalScore={s.gameScore}
          finalLives={s.gameLives}
          onContinue={() => s.setCurrentScreen('screen-test')}
        />
      );

    case 'screen-loser':
      return (
        <LoserScreen
          score={s.gameScore}
          level={s.gameLevel}
          onRetry={
            s.currentSortingLevel <= 6 ? s.handleRetrySortingLevel : () => window.location.reload()
          }
          onContinue={() => s.setCurrentScreen('screen-test')}
        />
      );

    case 'screen-test':
      return s.playerData ? (
        <TestScreen
          playerData={s.playerData}
          questions={QUESTIONS}
          onSubmit={s.handleTestSubmit}
        />
      ) : null;

    case 'screen-results':
      return (
        <ResultsScreen
          testScore={s.testScore}
          totalQuestions={6}
          gameScore={s.gameScore}
          onExport={s.handleExportData}
          onRestart={s.resetSessionToRegister}
        />
      );

    case 'screen-hr-visualization':
      return <HRVisualizationScreen onBack={() => s.setCurrentScreen('screen-results')} />;

    case 'screen-teacher-login':
      return (
        <TeacherLoginScreen
          onLogin={() => s.setCurrentScreen('screen-teacher-panel')}
          onBack={() => s.setCurrentScreen('screen-register')}
        />
      );

    case 'screen-teacher-panel':
      return (
        <TeacherPanel
          onViewUsers={() => s.setCurrentScreen('screen-teacher-users')}
          onViewCharts={() => s.setCurrentScreen('screen-teacher-charts')}
          onImportData={() => s.setCurrentScreen('screen-import-data')}
          onBack={() => s.setCurrentScreen('screen-register')}
        />
      );

    case 'screen-teacher-users':
      return (
        <UsersListScreen
          onViewUser={(userId) => {
            s.setSelectedUserId(userId);
            s.setCurrentScreen('screen-teacher-user-details');
          }}
          onEditUser={(userId) => {
            s.setSelectedUserId(userId);
            s.setCurrentScreen('screen-edit-user');
          }}
          onBack={() => s.setCurrentScreen('screen-teacher-panel')}
        />
      );

    case 'screen-teacher-user-details':
      return s.selectedUserId !== null ? (
        <UserDetailsScreen
          userId={s.selectedUserId}
          onBack={() => s.setCurrentScreen('screen-teacher-users')}
          onEdit={(userId) => {
            s.setSelectedUserId(userId);
            s.setCurrentScreen('screen-edit-user');
          }}
        />
      ) : null;

    case 'screen-edit-user':
      return s.selectedUserId !== null ? (
        <EditUserScreen
          userId={s.selectedUserId}
          onSave={() => s.setCurrentScreen('screen-teacher-users')}
          onCancel={() => s.setCurrentScreen('screen-teacher-users')}
        />
      ) : null;

    case 'screen-teacher-charts':
      return <ChartsScreen onBack={() => s.setCurrentScreen('screen-teacher-panel')} />;

    case 'screen-import-data':
      return <ImportDataScreen onBack={() => s.setCurrentScreen('screen-teacher-panel')} />;

    default:
      return <StartScreen onComplete={s.handleStartComplete} />;
  }
}
