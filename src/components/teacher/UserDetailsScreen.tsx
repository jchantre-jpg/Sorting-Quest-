import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getPlayerProfile, getAllGameResults, getAllTestResults, getAllPhysiologicalData } from '../../utils/syncStorage';
import { getCompletePlayerDataFromFirestore } from '../../utils/firestoreStorage';
import type { PlayerProfile, GameResult, TestResult, PhysiologicalData, CompletePlayerData } from '../../types';

interface UserDetailsScreenProps {
  userId: number;
  onBack: () => void;
  onEdit: (userId: number) => void;
}

export default function UserDetailsScreen({ userId, onBack, onEdit }: UserDetailsScreenProps) {
  const [user, setUser] = useState<PlayerProfile | null>(null);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [physiologicalData, setPhysiologicalData] = useState<PhysiologicalData[]>([]);
  const [completeData, setCompleteData] = useState<CompletePlayerData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserData();
  }, [userId]);

  const loadUserData = async () => {
    setLoading(true);
    try {
      // Intentar cargar datos consolidados de Firebase primero (más completos)
      try {
        const firebaseData = await getCompletePlayerDataFromFirestore(userId);
        if (firebaseData) {
          setCompleteData(firebaseData);
          // Crear un PlayerProfile desde los datos consolidados
          setUser({
            id: firebaseData.playerId,
            username: firebaseData.username,
            age: firebaseData.age,
            studyTime: firebaseData.firstQuestionAnswer,
            studyMethod: firebaseData.secondQuestionAnswer,
            otherMethod: firebaseData.otherMethod,
            timestamp: firebaseData.timestamp
          });
          // Los gameResults y testResults vienen de los datos consolidados
          setGameResults(firebaseData.levelResults.map(lr => ({
            playerId: firebaseData.playerId,
            level: lr.level,
            algorithm: lr.algorithm,
            score: 0, // No tenemos score en levelResults
            lives: 3, // No tenemos lives en levelResults
            time: lr.time,
            completed: lr.completed,
            timestamp: lr.timestamp,
            stars: lr.stars
          })));
          setTestResults(firebaseData.finalSurveyAnswers.length > 0 ? [{
            playerId: firebaseData.playerId,
            answers: firebaseData.finalSurveyAnswers.reduce((acc, fa) => {
              acc[fa.questionIndex.toString()] = fa.answer;
              return acc;
            }, {} as Record<string, string>),
            totalCorrect: 0, // No tenemos totalCorrect en completeData
            imiScores: firebaseData.finalSurveyAnswers[0]?.imiScores,
            detailedAnswers: firebaseData.finalSurveyAnswers,
            timestamp: firebaseData.timestamp
          }] : []);
        }
      } catch (firebaseError) {
        console.warn('No se encontraron datos consolidados en Firebase, usando datos locales:', firebaseError);
      }
      
      // Cargar datos locales como respaldo o complemento
      const [profile, games, tests, physio] = await Promise.all([
        getPlayerProfile(userId),
        getAllGameResults(userId),
        getAllTestResults(userId),
        getAllPhysiologicalData(userId)
      ]);
      
      // Solo usar datos locales si no hay datos de Firebase
      if (!completeData) {
        setUser(profile);
        setGameResults(games);
        setTestResults(tests);
      }
      setPhysiologicalData(physio);
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="app-screen-bg flex items-center justify-center">
        <div className="text-white text-xl">Cargando datos...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app-screen-bg flex items-center justify-center">
        <div className="text-white text-xl">Usuario no encontrado</div>
      </div>
    );
  }

  const totalScore = gameResults.reduce((sum, r) => sum + (r.score || 0), 0);
  const avgBPM = physiologicalData.length > 0
    ? physiologicalData.reduce((sum, d) => sum + d.bpm, 0) / physiologicalData.length
    : 0;

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        <style>{`
          .glass::-webkit-scrollbar {
            display: none;
          }
        `}</style>
        
        <h2 className="text-3xl font-bold text-white mb-6 text-center">Detalles del Usuario</h2>

        <div className="space-y-6">
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="text-xl font-bold text-white mb-4">Información Personal</h3>
            <div className="grid md:grid-cols-2 gap-4 text-white/80">
              <div>
                <strong>Nombre:</strong> {user.username}
              </div>
              <div>
                <strong>Edad:</strong> {user.age}
              </div>
              <div>
                <strong>Tiempo de Estudio:</strong> {user.studyTime}
              </div>
              <div>
                <strong>Método de Estudio:</strong> {user.studyMethod}
              </div>
              <div>
                <strong>Fecha de Registro:</strong> {user.timestamp ? new Date(user.timestamp).toLocaleString() : 'N/A'}
              </div>
            </div>
          </div>

          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="text-xl font-bold text-white mb-4">Resultados del Juego</h3>
            <div className="space-y-2">
              <div className="text-white/80">
                <strong>Puntuación Total:</strong> <span className="text-yellow-400 font-bold">{totalScore}</span>
              </div>
              <div className="text-white/80">
                <strong>Niveles Completados:</strong> {gameResults.filter(r => r.completed).length}/6
              </div>
              <div className="text-white/80">
                <strong>Partidas Jugadas:</strong> {gameResults.length}
              </div>
            </div>
          </div>

          {((completeData?.finalSurveyAnswers && completeData.finalSurveyAnswers.length > 0) || testResults.length > 0) && (
            <div className="bg-white/10 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Resultados del Test / Encuesta Final</h3>
              {completeData && completeData.finalSurveyAnswers.length > 0 ? (
                <div className="space-y-4">
                  <div className="text-white/80 mb-4">
                    <strong>Total de Preguntas Respondidas:</strong> {completeData.finalSurveyAnswers.length}
                  </div>
                  {completeData.finalSurveyAnswers.map((answer, idx) => (
                    <div key={idx} className="bg-white/5 rounded p-3 border-l-4 border-green-400">
                      <div className="text-white/90 mb-2">
                        <strong>Pregunta {answer.questionIndex + 1}:</strong> {answer.answer}
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-sm text-white/70">
                        <div><strong>Interés (IMI):</strong> {answer.imiScores.interest}</div>
                        <div><strong>Esfuerzo (IMI):</strong> {answer.imiScores.effort}</div>
                        <div><strong>Presión (IMI):</strong> {answer.imiScores.pressure}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : testResults.length > 0 ? (
                <div className="text-white/80">
                  <strong>Respuestas Correctas:</strong> {testResults[0].totalCorrect}/6
                </div>
              ) : null}
            </div>
          )}

          {physiologicalData.length > 0 && (
            <div className="bg-white/10 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Datos Fisiológicos</h3>
              <div className="text-white/80">
                <strong>BPM Promedio:</strong> {Math.round(avgBPM)}
              </div>
              <div className="text-white/80">
                <strong>Muestras:</strong> {physiologicalData.length}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-4 mt-6 justify-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onEdit(userId)}
            className="px-6 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg font-semibold"
          >
            Editar
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBack}
            className="px-6 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold"
          >
            Volver a Usuarios
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

