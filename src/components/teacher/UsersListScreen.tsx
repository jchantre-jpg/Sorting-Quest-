import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getAllPlayerProfiles, deletePlayerProfile } from '../../utils/syncStorage';
import { getAllImportedStudents, deleteAllImportedStudents } from '../../utils/syncStorage';
import { getAllCompletePlayerDataFromFirestore } from '../../utils/firestoreStorage';
import type { PlayerProfile, ImportedStudent, CompletePlayerData } from '../../types';

interface UsersListScreenProps {
  onViewUser: (userId: number) => void;
  onEditUser: (userId: number) => void;
  onBack: () => void;
}

export default function UsersListScreen({ onViewUser, onEditUser, onBack }: UsersListScreenProps) {
  const [activeTab, setActiveTab] = useState<'digital' | 'imported'>('digital');
  const [digitalUsers, setDigitalUsers] = useState<PlayerProfile[]>([]);
  const [importedUsers, setImportedUsers] = useState<ImportedStudent[]>([]);
  const [completeData, setCompleteData] = useState<CompletePlayerData[]>([]);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    // Cargar datos consolidados de Firebase (todos los datos juntos)
    try {
      const firebaseData = await getAllCompletePlayerDataFromFirestore();
      setCompleteData(firebaseData);
      
      // También cargar perfiles locales como respaldo
      const digital = await getAllPlayerProfiles();
      const imported = await getAllImportedStudents();
      setDigitalUsers(digital);
      setImportedUsers(imported);
    } catch (error) {
      console.error('Error loading complete data from Firebase:', error);
      // Fallback a datos locales
      const digital = await getAllPlayerProfiles();
      const imported = await getAllImportedStudents();
      setDigitalUsers(digital);
      setImportedUsers(imported);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (confirm('¿Estás seguro de eliminar este usuario?')) {
      await deletePlayerProfile(userId);
      await loadUsers();
    }
  };

  const handleDeleteImported = async (_studentId: number) => {
    if (confirm('¿Estás seguro de eliminar este estudiante importado?')) {
      // TODO: Implementar deleteImportedStudent en storage si no existe
      await loadUsers();
    }
  };

  const handleDeleteAllImported = async () => {
    if (confirm('¿Estás seguro de eliminar TODOS los datos importados? Esta acción no se puede deshacer.')) {
      await deleteAllImportedStudents();
      await loadUsers();
    }
  };

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-6xl w-full max-h-[90vh] overflow-y-auto"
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
        
        <h2 className="app-banner mb-6 text-center block">Usuarios Registrados</h2>
        
        <div className="flex gap-4 mb-6">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveTab('digital')}
            className={`flex-1 px-4 py-2 rounded-lg font-semibold transition-colors ${
              activeTab === 'digital'
                ? 'bg-blue-500 text-white'
                : 'bg-white/20 text-white/70 hover:bg-white/30'
            }`}
          >
            Digitales ({completeData.length > 0 ? completeData.length : digitalUsers.length})
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveTab('imported')}
            className={`flex-1 px-4 py-2 rounded-lg font-semibold transition-colors ${
              activeTab === 'imported'
                ? 'bg-blue-500 text-white'
                : 'bg-white/20 text-white/70 hover:bg-white/30'
            }`}
          >
            Importados ({importedUsers.length})
          </motion.button>
        </div>

        {activeTab === 'digital' ? (
          <div className="grid gap-6">
            {completeData.length === 0 && digitalUsers.length === 0 ? (
              <p className="text-white/70 text-center col-span-full">No hay usuarios digitales</p>
            ) : (
              <>
                {              completeData.map((player) => {
                // Calcular estadísticas
                const completedLevels = player.levelResults.filter(l => l.completed).length;
                const totalStars = player.levelResults.reduce((sum, l) => sum + (l.stars || 0), 0);
                const totalTime = player.levelResults.reduce((sum, l) => sum + (l.time || 0), 0);
                const totalAttempts = player.levelResults.reduce((sum, l) => sum + (l.attempts || 0), 0);
                
                // Calcular promedios IMI
                const avgIMIInterest = player.finalSurveyAnswers.length > 0
                  ? player.finalSurveyAnswers.reduce((sum, ans) => sum + (ans.imiScores?.interest || 0), 0) / player.finalSurveyAnswers.length
                  : 0;
                const avgIMIEffort = player.finalSurveyAnswers.length > 0
                  ? player.finalSurveyAnswers.reduce((sum, ans) => sum + (ans.imiScores?.effort || 0), 0) / player.finalSurveyAnswers.length
                  : 0;
                const avgIMIPressure = player.finalSurveyAnswers.length > 0
                  ? player.finalSurveyAnswers.reduce((sum, ans) => sum + (ans.imiScores?.pressure || 0), 0) / player.finalSurveyAnswers.length
                  : 0;
                
                const totalCorrect = player.finalSurveyAnswers.length;
                
                return (
                  <div key={player.playerId} className="bg-white/10 rounded-lg p-5 shadow-lg hover:bg-white/15 transition-all">
                    {/* Header con nombre e ID */}
                    <div className="border-b border-white/20 pb-3 mb-3">
                      <h3 className="text-white font-bold text-lg mb-1">
                        {player.username?.trim() || 'Usuario sin nombre'}
                      </h3>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-white/70">ID: <span className="text-white font-semibold">{player.playerId}</span></span>
                        <span className="text-white/50">•</span>
                        <span className="text-white/70">Edad: <span className="text-white font-semibold">{player.age || 'N/A'}</span></span>
                      </div>
                    </div>

                    {/* Información personal - TODOS LOS CAMPOS */}
                    <div className="space-y-2 mb-4">
                      <p className="text-white font-semibold mb-2 text-sm border-b border-white/20 pb-1">
                        📝 Información Personal Completa
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="bg-white/5 rounded p-2">
                          <p className="text-white/60 text-xs mb-1">Tiempo de Estudio</p>
                          <p className="text-white font-medium">{player.firstQuestionAnswer || 'N/A'}</p>
                          <p className="text-white/40 text-xs mt-1">(respuestaPrimeraPregunta)</p>
                        </div>
                        <div className="bg-white/5 rounded p-2">
                          <p className="text-white/60 text-xs mb-1">Método de Estudio</p>
                          <p className="text-white font-medium">{player.secondQuestionAnswer || 'N/A'}</p>
                          <p className="text-white/40 text-xs mt-1">(respuestaSegundaPregunta)</p>
                        </div>
                        <div className="bg-white/5 rounded p-2 md:col-span-2">
                          <p className="text-white/60 text-xs mb-1">Otro Método</p>
                          <p className="text-white font-medium text-sm">{player.otherMethod || '(vacío)'}</p>
                          <p className="text-white/40 text-xs mt-1">(otroMetodo)</p>
                        </div>
                      </div>
                    </div>

                    {/* Estadísticas del juego */}
                    <div className="grid grid-cols-2 gap-2 mb-4">
                      <div className="bg-blue-500/20 rounded p-2 border border-blue-400/30">
                        <p className="text-blue-300 text-xs mb-1">Niveles</p>
                        <p className="text-white font-bold text-lg">{completedLevels}/6</p>
                      </div>
                      <div className="bg-yellow-500/20 rounded p-2 border border-yellow-400/30">
                        <p className="text-yellow-300 text-xs mb-1">⭐ Estrellas</p>
                        <p className="text-white font-bold text-lg">{totalStars}/18</p>
                      </div>
                      <div className="bg-green-500/20 rounded p-2 border border-green-400/30">
                        <p className="text-green-300 text-xs mb-1">⏱️ Tiempo</p>
                        <p className="text-white font-bold text-lg">{Math.round(totalTime)}s</p>
                      </div>
                      <div className="bg-purple-500/20 rounded p-2 border border-purple-400/30">
                        <p className="text-purple-300 text-xs mb-1">🔄 Intentos</p>
                        <p className="text-white font-bold text-lg">{totalAttempts}</p>
                      </div>
                    </div>

                    {/* Resultados por nivel - TODOS LOS DETALLES */}
                    {player.levelResults.length > 0 && (
                      <div className="mb-4">
                        <p className="text-white font-semibold mb-3 text-sm border-b border-white/20 pb-2">
                          🎮 Resultados Completos por Nivel ({player.levelResults.length} niveles)
                        </p>
                        <div className="space-y-3">
                          {player.levelResults.map((level, idx) => (
                            <div key={idx} className="bg-white/10 rounded-lg p-3 border border-white/10">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2">
                                <div className="bg-blue-500/20 rounded p-2 border border-blue-400/30">
                                  <p className="text-blue-300 text-xs mb-1">Nivel</p>
                                  <p className="text-white font-bold">{level.level}</p>
                                </div>
                                <div className="bg-purple-500/20 rounded p-2 border border-purple-400/30">
                                  <p className="text-purple-300 text-xs mb-1">Algoritmo</p>
                                  <p className="text-white font-bold text-xs">{level.algorithm}</p>
                                </div>
                                <div className="bg-yellow-500/20 rounded p-2 border border-yellow-400/30">
                                  <p className="text-yellow-300 text-xs mb-1">Estrellas</p>
                                  <p className="text-white font-bold">⭐ {level.stars}/3</p>
                                </div>
                                <div className={`rounded p-2 border ${level.completed ? 'bg-green-500/20 border-green-400/30' : 'bg-red-500/20 border-red-400/30'}`}>
                                  <p className={`text-xs mb-1 ${level.completed ? 'text-green-300' : 'text-red-300'}`}>Estado</p>
                                  <p className="text-white font-bold">{level.completed ? '✓ Completado' : '✗ No completado'}</p>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                <div className="bg-green-500/20 rounded p-2 border border-green-400/30">
                                  <p className="text-green-300 text-xs mb-1">⏱️ Tiempo</p>
                                  <p className="text-white font-semibold">{level.time}s</p>
                                </div>
                                <div className="bg-orange-500/20 rounded p-2 border border-orange-400/30">
                                  <p className="text-orange-300 text-xs mb-1">🔄 Intentos</p>
                                  <p className="text-white font-semibold">{level.attempts}</p>
                                </div>
                                <div className="bg-indigo-500/20 rounded p-2 border border-indigo-400/30 col-span-2 md:col-span-1">
                                  <p className="text-indigo-300 text-xs mb-1">📅 Fecha</p>
                                  <p className="text-white font-semibold text-xs">
                                    {level.timestamp ? new Date(level.timestamp).toLocaleDateString('es-ES', {
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    }) : 'N/A'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Encuesta final y IMI - TODAS LAS RESPUESTAS */}
                    {totalCorrect > 0 && (
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-3 border-b border-white/20 pb-2">
                          <p className="text-white font-semibold text-sm">
                            📋 Post-test - Todas las Respuestas ({totalCorrect} respuestas)
                          </p>
                          <div className="flex gap-2">
                            <div className="bg-blue-500/20 rounded px-2 py-1 border border-blue-400/30 text-center">
                              <p className="text-blue-300 text-xs">Interés Prom.</p>
                              <p className="text-white font-bold text-xs">{avgIMIInterest > 0 ? avgIMIInterest.toFixed(2) : '-'}</p>
                            </div>
                            <div className="bg-green-500/20 rounded px-2 py-1 border border-green-400/30 text-center">
                              <p className="text-green-300 text-xs">Esfuerzo Prom.</p>
                              <p className="text-white font-bold text-xs">{avgIMIEffort > 0 ? avgIMIEffort.toFixed(2) : '-'}</p>
                            </div>
                            <div className="bg-red-500/20 rounded px-2 py-1 border border-red-400/30 text-center">
                              <p className="text-red-300 text-xs">Presión Prom.</p>
                              <p className="text-white font-bold text-xs">{avgIMIPressure > 0 ? avgIMIPressure.toFixed(2) : '-'}</p>
                            </div>
                          </div>
                        </div>
                        
                        {/* TODAS las respuestas del post-test con TODOS los detalles */}
                        <div className="space-y-3">
                          {player.finalSurveyAnswers.map((ans, idx) => (
                            <div key={idx} className="bg-white/10 rounded-lg p-3 border border-white/10">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <span className="bg-blue-500/30 text-blue-200 px-2 py-1 rounded text-xs font-bold">
                                    Pregunta {ans.questionIndex + 1}
                                  </span>
                                  {ans.questionText && (
                                    <span className="text-white/60 text-xs">({ans.questionText.substring(0, 40)}...)</span>
                                  )}
                                </div>
                              </div>
                              
                              <div className="bg-white/5 rounded p-2 mb-2">
                                <p className="text-white/60 text-xs mb-1">Respuesta:</p>
                                <p className="text-white font-semibold">{ans.answer || 'Sin respuesta'}</p>
                              </div>
                              
                              <div className="grid grid-cols-3 gap-2">
                                <div className="bg-blue-500/20 rounded p-2 border border-blue-400/30">
                                  <p className="text-blue-300 text-xs mb-1">Interés (IMI)</p>
                                  <p className="text-white font-bold text-lg">{ans.imiScores?.interest || 0}</p>
                                </div>
                                <div className="bg-green-500/20 rounded p-2 border border-green-400/30">
                                  <p className="text-green-300 text-xs mb-1">Esfuerzo (IMI)</p>
                                  <p className="text-white font-bold text-lg">{ans.imiScores?.effort || 0}</p>
                                </div>
                                <div className="bg-red-500/20 rounded p-2 border border-red-400/30">
                                  <p className="text-red-300 text-xs mb-1">Presión (IMI)</p>
                                  <p className="text-white font-bold text-lg">{ans.imiScores?.pressure || 0}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Fecha de registro - TODOS LOS DETALLES */}
                    <div className="border-t border-white/20 pt-3 mt-4">
                      <div className="bg-white/5 rounded p-3">
                        <p className="text-white/70 text-xs mb-2 font-semibold">📅 Fecha de Registro Completa</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          <div>
                            <p className="text-white/60 text-xs mb-1">Fecha Formateada:</p>
                            <p className="text-white font-semibold text-sm">
                              {player.timestamp ? new Date(player.timestamp).toLocaleDateString('es-ES', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit'
                              }) : 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-white/60 text-xs mb-1">ISO Timestamp:</p>
                            <p className="text-white/80 font-mono text-xs break-all">
                              {player.timestamp || 'N/A'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Botones de acción */}
                    <div className="flex gap-2 mt-4">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => onViewUser(player.playerId)}
                        className="flex-1 px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm font-medium shadow-lg"
                      >
                        Ver
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => onEditUser(player.playerId)}
                        className="flex-1 px-3 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded text-sm font-medium shadow-lg"
                      >
                        Editar
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleDeleteUser(player.playerId)}
                        className="flex-1 px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded text-sm font-medium shadow-lg"
                      >
                        Eliminar
                      </motion.button>
                    </div>
                  </div>
                );
              })}
              {/* Mostrar usuarios locales como respaldo si no hay datos en Firebase */}
              {completeData.length === 0 && digitalUsers.map((user) => (
                <div key={user.id} className="bg-white/10 rounded-lg p-4">
                  <h3 className="text-white font-bold mb-2 text-lg">
                    {user.username || 'Usuario sin nombre'}
                  </h3>
                  <div className="space-y-1 text-sm">
                    <p className="text-white/80">ID: {user.id}</p>
                    <p className="text-white/80">Edad: {user.age || 'N/A'}</p>
                    <p className="text-white/80">
                      Tiempo de estudio: {user.studyTime || 'N/A'}
                    </p>
                    <p className="text-white/80">
                      Método: {user.studyMethod || 'N/A'}
                    </p>
                    <p className="text-white/60 text-xs mt-2">
                    Fecha: {user.timestamp ? new Date(user.timestamp).toLocaleDateString() : 'N/A'}
                  </p>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onViewUser(user.id || 0)}
                      className="flex-1 px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm"
                    >
                      Ver
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onEditUser(user.id || 0)}
                      className="flex-1 px-3 py-1 bg-yellow-500 hover:bg-yellow-600 text-white rounded text-sm"
                    >
                      Editar
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleDeleteUser(user.id || 0)}
                      className="flex-1 px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded text-sm"
                    >
                      Eliminar
                    </motion.button>
                  </div>
                </div>
              ))}
              </>
            )}
          </div>
        ) : (
          <div>
            {importedUsers.length > 0 && (
              <div className="mb-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleDeleteAllImported}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold"
                >
                  Eliminar TODOS los datos importados
                </motion.button>
              </div>
            )}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {importedUsers.length === 0 ? (
                <p className="text-white/70 text-center col-span-full">No hay datos importados</p>
              ) : (
                importedUsers.map((student) => (
                  <div key={student.id} className="bg-white/10 rounded-lg p-4">
                    <h3 className="text-white font-bold mb-2">{student.name || 'Estudiante sin nombre'}</h3>
                    <p className="text-white/70 text-sm">ID: {student.studentId}</p>
                    <p className="text-white/70 text-sm">Edad: {student.age || 'N/A'}</p>
                    <p className="text-white/70 text-sm">Correctas: {student.totalCorrect || 0}/6</p>
                    <p className="text-white/70 text-sm">
                      IMI: {student.imiScores ? (student.imiScores.interest || 'N/A') : 'N/A'}
                    </p>
                    <div className="flex gap-2 mt-4">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleDeleteImported(student.id || 0)}
                        className="flex-1 px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded text-sm"
                      >
                        Eliminar
                      </motion.button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="mt-6 text-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBack}
            className="px-6 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold transition-colors"
          >
            Volver al Panel
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

