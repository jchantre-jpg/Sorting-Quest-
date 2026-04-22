import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { playSound, Sounds } from '../../utils/audio';
import { getAllCompletePlayerDataFromFirestore } from '../../utils/firestoreStorage';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../config/firebase';
import type { TestResult } from '../../types';
import { exportBPMDataBySection } from '../../utils/storage';

interface ResultsScreenProps {
  testScore: number;
  totalQuestions: number;
  gameScore: number;
  onExport: () => void;
  onRestart: () => void;
}

interface GameRanking {
  playerId: number;
  username: string;
  score: number;
  totalStars: number;
  totalAttempts: number;
  totalTime: number;
  completedLevels: number;
}

interface TestRanking {
  playerId: number;
  username: string;
  correctAnswers: number;
  totalQuestions: number;
}

export default function ResultsScreen({ testScore, totalQuestions, gameScore, onExport, onRestart }: ResultsScreenProps) {
  const percentage = (testScore / totalQuestions) * 100;
  const [gameRanking, setGameRanking] = useState<GameRanking[]>([]);
  const [testRanking, setTestRanking] = useState<TestRanking[]>([]);
  const [currentPlayerId, setCurrentPlayerId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRankings();
  }, []);

  const loadRankings = async () => {
    try {
      // Obtener playerId actual
      const playerDataStr = localStorage.getItem('playerData');
      if (playerDataStr) {
        const playerData = JSON.parse(playerDataStr);
        setCurrentPlayerId(playerData.id || null);
      }

      // Cargar todos los datos de jugadores
      const allPlayersData = await getAllCompletePlayerDataFromFirestore();

      // Calcular ranking del juego
      const gameRankings: GameRanking[] = allPlayersData
        .filter(player => player.levelResults && player.levelResults.length > 0)
        .map(player => {
          const completedLevels = player.levelResults.filter(l => l.completed);
          const totalStars = completedLevels.reduce((sum, l) => sum + (l.stars || 0), 0);
          const totalAttempts = completedLevels.reduce((sum, l) => sum + (l.attempts || 0), 0);
          const totalTime = completedLevels.reduce((sum, l) => sum + (l.time || 0), 0);
          const completedCount = completedLevels.length;

          // Calcular score: más estrellas y menos intentos/tiempo = mejor
          // Score = (estrellas * 1000) - (intentos * 10) - (tiempo * 0.5) + (niveles completados * 500)
          const score = (totalStars * 1000) - (totalAttempts * 10) - (totalTime * 0.5) + (completedCount * 500);

          return {
            playerId: player.playerId,
            username: player.username,
            score,
            totalStars,
            totalAttempts,
            totalTime,
            completedLevels: completedCount
          };
        })
        .sort((a, b) => b.score - a.score); // Ordenar de mayor a menor score

      // Calcular ranking del test - Intentar obtener totalCorrect desde TestResult
      let allTestResults: TestResult[] = [];
      try {
        const testResultsQuery = query(collection(db, 'testResults'), orderBy('timestamp', 'desc'));
        const testResultsSnapshot = await getDocs(testResultsQuery);
        allTestResults = testResultsSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            ...data,
            id: parseInt(doc.id) || 0,
            timestamp: data.timestamp?.toDate?.()?.toISOString() || data.timestamp || new Date().toISOString()
          } as TestResult;
        });
      } catch (error) {
        console.warn('Error loading test results from Firestore:', error);
      }

      // Crear un mapa de playerId -> TestResult para acceso rápido
      const testResultMap = new Map<number, TestResult>();
      allTestResults.forEach(tr => {
        if (!testResultMap.has(tr.playerId) || 
            new Date(tr.timestamp) > new Date(testResultMap.get(tr.playerId)!.timestamp)) {
          testResultMap.set(tr.playerId, tr);
        }
      });

      // Calcular ranking del test
      const testRankings: TestRanking[] = allPlayersData
        .filter(player => {
          // Incluir si tiene finalSurveyAnswers o TestResult
          return (player.finalSurveyAnswers && player.finalSurveyAnswers.length > 0) || 
                 testResultMap.has(player.playerId);
        })
        .map(player => {
          const testResult = testResultMap.get(player.playerId);
          const totalAnswers = player.finalSurveyAnswers?.length || 0;
          
          // Si hay TestResult con totalCorrect, usarlo. Si no, usar el número de respuestas completadas
          const correctAnswers = testResult?.totalCorrect ?? totalAnswers;
          // Para totalQuestions, usar el prop totalQuestions si está disponible, sino usar el número de respuestas o 6
          const totalQuestionsForPlayer = totalAnswers > 0 ? totalAnswers : (totalQuestions || 6);
          
          return {
            playerId: player.playerId,
            username: player.username,
            correctAnswers,
            totalQuestions: totalQuestionsForPlayer
          };
        })
        .filter(tr => tr.totalQuestions > 0) // Filtrar solo los que tienen datos válidos
        .sort((a, b) => {
          // Primero ordenar por número de respuestas correctas (mayor a menor)
          if (a.correctAnswers !== b.correctAnswers) {
            return b.correctAnswers - a.correctAnswers;
          }
          // Si hay empate en respuestas correctas, ordenar por porcentaje
          const percentageA = a.totalQuestions > 0 ? (a.correctAnswers / a.totalQuestions) * 100 : 0;
          const percentageB = b.totalQuestions > 0 ? (b.correctAnswers / b.totalQuestions) * 100 : 0;
          if (Math.abs(percentageA - percentageB) > 0.01) {
            return percentageB - percentageA;
          }
          // Si hay empate en porcentaje, ordenar por total de preguntas (más preguntas = mejor)
          return b.totalQuestions - a.totalQuestions;
        });

      setGameRanking(gameRankings);
      setTestRanking(testRankings);
      setLoading(false);
    } catch (error) {
      console.error('Error loading rankings:', error);
      setLoading(false);
    }
  };

  const getPlayerPosition = (rankings: GameRanking[] | TestRanking[], playerId: number | null): number => {
    if (playerId === null) return 0;
    const index = rankings.findIndex(r => r.playerId === playerId);
    return index >= 0 ? index + 1 : 0;
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const gamePosition = getPlayerPosition(gameRanking, currentPlayerId);
  const testPosition = getPlayerPosition(testRanking, currentPlayerId);
  const currentGamePlayer = gameRanking.find(r => r.playerId === currentPlayerId);
  const currentTestPlayer = testRanking.find(r => r.playerId === currentPlayerId);

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
      >
        <h2 className="app-banner mb-8 text-center block">Resultados</h2>
        
        <div className="space-y-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="app-card rounded-lg p-6"
          >
            <h3 className="text-xl font-bold text-white mb-4">Puntuación del Test</h3>
            <div className="text-center">
              <div className="text-5xl font-bold text-yellow-400 mb-2">
                {testScore}/{totalQuestions}
              </div>
              <div className="text-2xl text-white/80">
                {percentage.toFixed(1)}%
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="app-card rounded-lg p-6"
          >
            <h3 className="text-xl font-bold text-white mb-4">Puntuación del Juego</h3>
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-400">
                {gameScore}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Tabla de Ranking del Juego */}
        <div className="app-card rounded-lg p-6 mb-6">
          <h3 className="text-xl font-bold text-white mb-4">🏆 Clasificación del Juego</h3>
          {loading ? (
            <div className="text-white/70 text-center py-4">Cargando clasificación...</div>
          ) : gameRanking.length === 0 ? (
            <div className="text-white/70 text-center py-4">No hay datos de juego disponibles</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-white">
                <thead>
                  <tr className="border-b border-white/20">
                    <th className="text-left py-2 px-3">Pos</th>
                    <th className="text-left py-2 px-3">Jugador</th>
                    <th className="text-center py-2 px-3">⭐ Estrellas</th>
                    <th className="text-center py-2 px-3">🎯 Niveles</th>
                    <th className="text-center py-2 px-3">⏱️ Tiempo</th>
                    <th className="text-center py-2 px-3">🔄 Intentos</th>
                    <th className="text-center py-2 px-3">📊 Score</th>
                  </tr>
                </thead>
                <tbody>
                  {gameRanking.slice(0, 10).map((player, index) => {
                    const isCurrentPlayer = player.playerId === currentPlayerId;
                    return (
                      <tr
                        key={player.playerId}
                        className={`border-b border-white/10 hover:bg-white/5 ${
                          isCurrentPlayer ? 'bg-yellow-500/20 font-bold' : ''
                        }`}
                      >
                        <td className="py-2 px-3">
                          <span className="font-bold">
                            {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}`}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          {player.username}
                          {isCurrentPlayer && <span className="ml-2 text-yellow-400">(Tú)</span>}
                        </td>
                        <td className="text-center py-2 px-3">{player.totalStars}</td>
                        <td className="text-center py-2 px-3">{player.completedLevels}/6</td>
                        <td className="text-center py-2 px-3">{formatTime(player.totalTime)}</td>
                        <td className="text-center py-2 px-3">{player.totalAttempts}</td>
                        <td className="text-center py-2 px-3 font-bold">{Math.round(player.score)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {gamePosition > 10 && (
                <div className="mt-4 text-center text-white/70 text-sm">
                  Tu posición: #{gamePosition} de {gameRanking.length} jugadores
                </div>
              )}
              {gamePosition === 0 && currentGamePlayer && (
                <div className="mt-4 text-center text-yellow-400 text-sm">
                  Completa al menos un nivel para aparecer en la clasificación
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tabla de Ranking del Test */}
        <div className="app-card rounded-lg p-6 mb-6">
          <h3 className="text-xl font-bold text-white mb-4">📝 Clasificación del Test</h3>
          {loading ? (
            <div className="text-white/70 text-center py-4">Cargando clasificación...</div>
          ) : testRanking.length === 0 ? (
            <div className="text-white/70 text-center py-4">No hay datos de test disponibles</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-white">
                <thead>
                  <tr className="border-b border-white/20">
                    <th className="text-left py-2 px-3">Pos</th>
                    <th className="text-left py-2 px-3">Jugador</th>
                    <th className="text-center py-2 px-3">✅ Correctas</th>
                    <th className="text-center py-2 px-3">📋 Total</th>
                    <th className="text-center py-2 px-3">📊 Porcentaje</th>
                  </tr>
                </thead>
                <tbody>
                  {testRanking.slice(0, 10).map((player, index) => {
                    const isCurrentPlayer = player.playerId === currentPlayerId;
                    const playerPercentage = (player.correctAnswers / player.totalQuestions) * 100;
                    return (
                      <tr
                        key={player.playerId}
                        className={`border-b border-white/10 hover:bg-white/5 ${
                          isCurrentPlayer ? 'bg-yellow-500/20 font-bold' : ''
                        }`}
                      >
                        <td className="py-2 px-3">
                          <span className="font-bold">
                            {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}`}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          {player.username}
                          {isCurrentPlayer && <span className="ml-2 text-yellow-400">(Tú)</span>}
                        </td>
                        <td className="text-center py-2 px-3">{player.correctAnswers}</td>
                        <td className="text-center py-2 px-3">{player.totalQuestions}</td>
                        <td className="text-center py-2 px-3 font-bold">
                          {playerPercentage.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {testPosition > 10 && (
                <div className="mt-4 text-center text-white/70 text-sm">
                  Tu posición: #{testPosition} de {testRanking.length} jugadores
                </div>
              )}
              {testPosition === 0 && currentTestPlayer && (
                <div className="mt-4 text-center text-yellow-400 text-sm">
                  Completa el test para aparecer en la clasificación
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-4 justify-center flex-wrap">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              playSound(Sounds.SELECT_BUTTON);
              onExport();
            }}
            className="app-btn-success px-6 py-3 rounded-lg"
          >
            Exportar Datos
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={async () => {
              playSound(Sounds.SELECT_BUTTON);
              try {
                await exportBPMDataBySection();
              } catch (error) {
                console.error('Error exporting BPM data:', error);
                alert('Error al exportar datos de BPM. Por favor, intenta de nuevo.');
              }
            }}
            className="app-btn-primary px-6 py-3 rounded-lg"
          >
            Descargar Datos BPM
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              playSound(Sounds.SELECT_BUTTON);
              onRestart();
            }}
            className="app-btn-secondary px-6 py-3 rounded-lg"
          >
            Volver al inicio
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

