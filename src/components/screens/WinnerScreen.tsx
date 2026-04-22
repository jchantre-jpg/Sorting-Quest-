import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { createStarfield } from '../../utils/ui';
import { playSound, Sounds } from '../../utils/audio';
import { getAllGameResults } from '../../utils/storage';
import { urlBadgeMaestro, urlBadgeNivel } from '../../utils/badgeUrls';

interface WinnerScreenProps {
  finalScore: number;
  finalLives: number;
  onContinue: () => void;
}

interface LevelResult {
  level: number;
  algorithm: string;
  stars: number;
  time: number;
  attempts: number;
  completed: boolean;
}

export default function WinnerScreen({ finalScore, finalLives, onContinue }: WinnerScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [levelResults, setLevelResults] = useState<LevelResult[]>([]);

  useEffect(() => {
    if (canvasRef.current) {
      createStarfield('starfield-winner');
    }
    playSound(Sounds.WINNER);
    
    // Cargar resultados de todos los niveles
    const loadLevelResults = async () => {
      try {
        const playerDataStr = localStorage.getItem('playerData');
        if (playerDataStr) {
          const playerData = JSON.parse(playerDataStr);
          const gameResults = await getAllGameResults(playerData.id || 0);
          
          // Agrupar por nivel y obtener el mejor resultado de cada uno (último completado)
          const levelMap = new Map<number, LevelResult>();
          
          // Primero, contar intentos por nivel
          const attemptsByLevel = new Map<number, number>();
          gameResults.forEach(gr => {
            if (gr.level) {
              attemptsByLevel.set(gr.level, (attemptsByLevel.get(gr.level) || 0) + 1);
            }
          });
          
          // Filtrar solo los completados y ordenar por timestamp (más reciente primero)
          const completedResults = gameResults
            .filter(gr => gr.completed && gr.level)
            .sort((a, b) => {
              // Ordenar por nivel primero
              if (a.level !== b.level) return a.level - b.level;
              // Si es el mismo nivel, usar el más reciente
              return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
            });
          
          // Obtener el último resultado completado de cada nivel (mejor resultado)
          completedResults.forEach(gr => {
            if (!levelMap.has(gr.level)) {
              levelMap.set(gr.level, {
                level: gr.level,
                algorithm: gr.algorithm || `Nivel ${gr.level}`,
                stars: gr.stars || 0,
                time: gr.time || 0,
                attempts: attemptsByLevel.get(gr.level) || 1,
                completed: gr.completed
              });
            }
          });
          
          // Convertir a array y ordenar por nivel
          const sortedResults = Array.from(levelMap.values()).sort((a, b) => a.level - b.level);
          
          setLevelResults(sortedResults);
        }
      } catch (error) {
        console.error('Error loading level results:', error);
      }
    };
    
    loadLevelResults();
  }, []);

  return (
    <div className="app-screen-bg relative overflow-hidden">
      <canvas
        id="starfield-winner"
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
      />
      <div className="relative z-10 flex items-center justify-center min-h-screen p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="app-panel rounded-2xl p-8 max-w-4xl w-full text-center overflow-y-auto max-h-[90vh]"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: 'rgba(255, 255, 255, 0.3) transparent'
          }}
        >
          {/* Insignia Maestro del Ordenamiento */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="mb-6"
          >
            <img
              src={urlBadgeMaestro()}
              alt="Maestro del Ordenamiento"
              className="w-80 h-80 mx-auto object-contain"
            />
          </motion.div>

          <h1 className="text-5xl font-bold text-yellow-400 mb-4">🎉 ¡FELICIDADES! 🎉</h1>
          <h2 className="text-3xl font-bold text-white mb-2">¡Lograste completar todos los niveles!</h2>
          <p className="text-white/80 mb-8 text-lg">
            ¡Excelente trabajo! Has dominado todos los algoritmos de ordenamiento.
          </p>
          
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="app-card rounded-lg p-4">
              <span className="text-white/80 block mb-1">Puntuación Final</span>
              <span className="text-yellow-400 font-bold text-2xl">{finalScore}</span>
            </div>
            <div className="app-card rounded-lg p-4">
              <span className="text-white/80 block mb-1">Vidas Restantes</span>
              <span className="text-green-400 font-bold text-2xl">{finalLives}</span>
            </div>
            <div className="app-card rounded-lg p-4">
              <span className="text-white/80 block mb-1">Niveles</span>
              <span className="text-blue-400 font-bold text-2xl">6/6</span>
            </div>
          </div>

          {/* Retroalimentación de todos los niveles */}
          {levelResults.length > 0 && (
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-white mb-4">📊 Retroalimentación de Niveles</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {levelResults.map((result, idx) => (
                  <motion.div
                    key={`level-${result.level}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + idx * 0.1 }}
                    className="bg-white/10 rounded-lg p-4 border border-white/20"
                  >
                    <div className="flex items-center justify-center mb-3">
                      <img
                        src={urlBadgeNivel(result.level)}
                        alt={`Insignia Nivel ${result.level}`}
                        className="w-20 h-20 object-contain"
                      />
                    </div>
                    <h4 className="text-white font-bold text-lg mb-1 text-center">
                      Nivel {result.level}
                    </h4>
                    <p className="text-white/70 text-sm mb-3 text-center">{result.algorithm}</p>
                    <div className="space-y-2 text-sm">
                      <div className="bg-yellow-500/20 rounded p-2 border border-yellow-400/30">
                        <div className="flex items-center justify-between">
                          <span className="text-yellow-300 text-xs">⭐ Estrellas</span>
                          <span className="text-white font-bold">{result.stars}/3</span>
                        </div>
                      </div>
                      <div className="bg-green-500/20 rounded p-2 border border-green-400/30">
                        <div className="flex items-center justify-between">
                          <span className="text-green-300 text-xs">⏱️ Tiempo</span>
                          <span className="text-white font-bold">{Math.round(result.time)}s</span>
                        </div>
                      </div>
                      <div className="bg-orange-500/20 rounded p-2 border border-orange-400/30">
                        <div className="flex items-center justify-between">
                          <span className="text-orange-300 text-xs">🔄 Intentos</span>
                          <span className="text-white font-bold">{result.attempts}</span>
                        </div>
                      </div>
                      <div className={`rounded p-2 border ${result.completed ? 'bg-green-500/20 border-green-400/30' : 'bg-red-500/20 border-red-400/30'}`}>
                        <div className="flex items-center justify-between">
                          <span className={`text-xs ${result.completed ? 'text-green-300' : 'text-red-300'}`}>Estado</span>
                          <span className={`font-bold ${result.completed ? 'text-green-400' : 'text-red-400'}`}>
                            {result.completed ? '✓ Completado' : '✗ Incompleto'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
          
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              playSound(Sounds.SELECT_BUTTON);
              onContinue();
            }}
            className="app-btn-primary px-8 py-3 rounded-lg text-lg"
          >
            Continuar al Test
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
}

