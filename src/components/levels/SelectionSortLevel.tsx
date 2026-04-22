import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ScoreBoard from '../game-components/ScoreBoard';
import { generateRandomArray, getDifficultySize, isSorted } from '../../utils/sortingAlgorithms';
import { playSuccess, playError, playSwap } from '../../utils/soundEffects';
import { playSound, Sounds } from '../../utils/audio';
import { saveGameResult } from '../../utils/storage';
import type { Difficulty, Score } from '../../types/game.types';

interface SelectionSortLevelProps {
  onComplete: (score: Score) => void;
  onGameOver?: () => void;
  difficulty: Difficulty;
  gameMode?: 'normal' | 'add';
  playerId?: number;
  levelId?: number;
  maxTimeSeconds?: number;
}

export default function SelectionSortLevel({ onComplete, onGameOver, difficulty, gameMode = 'normal', playerId = 0, levelId = 3, maxTimeSeconds }: SelectionSortLevelProps) {
  const size = getDifficultySize(difficulty);
  const [array, setArray] = useState<number[]>(() => generateRandomArray(size, 1, 50));
  const [sortedCount, setSortedCount] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [swaps, setSwaps] = useState(0);
  const [comparisons, setComparisons] = useState(0);
  const [time, setTime] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [lives, setLives] = useState(3);
  const [showExtraLifeNotification, setShowExtraLifeNotification] = useState(false);
  const [dynamicMaxTimeSeconds, setDynamicMaxTimeSeconds] = useState(maxTimeSeconds || 50);
  const [showExtraTimeNotification, setShowExtraTimeNotification] = useState(false);
  
  // Publicar cambios de vidas para que GameLevelContainer pueda monitorearlas
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('livesUpdated', { detail: { lives } }));
  }, [lives]);

  // Escuchar eventos de vida extra cuando está estresado
  useEffect(() => {
    const handleExtraLife = (event: Event) => {
      const customEvent = event as CustomEvent<{ newLives: number; reason?: string }>;
      if (customEvent.detail && customEvent.detail.newLives) {
        setLives(customEvent.detail.newLives);
        console.log('💚 Vida extra recibida! Nuevas vidas:', customEvent.detail.newLives);
        
        // Mostrar notificación visual
        setShowExtraLifeNotification(true);
        setTimeout(() => {
          setShowExtraLifeNotification(false);
        }, 4000); // Mostrar por 4 segundos
      }
    };

    window.addEventListener('extraLifeGranted', handleExtraLife as EventListener);
    
    return () => {
      window.removeEventListener('extraLifeGranted', handleExtraLife as EventListener);
    };
  }, []);

  // Escuchar ajustes dinámicos de tiempo límite del DDA
  useEffect(() => {
    if (gameMode !== 'add') return;

    const handleTimeLimitUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ newTimeLimit: number; reason?: string }>;
      if (customEvent.detail && customEvent.detail.newTimeLimit) {
        const newLimit = customEvent.detail.newTimeLimit;
        setDynamicMaxTimeSeconds(newLimit);
        
        if (customEvent.detail.reason === 'estresado') {
          console.log(`⏱️ Tiempo límite actualizado a ${newLimit}s (estresado)`);
        }
      }
    };

    const handleTimeEmergency = (event: Event) => {
      const customEvent = event as CustomEvent<{ currentTimeLimit: number; baseTimeLimit: number }>;
      if (customEvent.detail) {
        const { currentTimeLimit } = customEvent.detail;
        const timeRemaining = currentTimeLimit - time;
        const timePercent = (timeRemaining / currentTimeLimit) * 100;
        
        // Si le queda menos del 20% del tiempo, dar tiempo extra
        if (timePercent < 20 && timePercent > 0) {
          const extraTime = Math.round(currentTimeLimit * 0.15); // 15% más tiempo
          const newLimit = currentTimeLimit + extraTime;
          setDynamicMaxTimeSeconds(newLimit);
          setShowExtraTimeNotification(true);
          
          console.log(`⏱️ Tiempo extra de emergencia: +${extraTime}s (nuevo límite: ${newLimit}s)`);
          
          setTimeout(() => {
            setShowExtraTimeNotification(false);
          }, 4000);
          
          // Notificar al GameLevelContainer
          window.dispatchEvent(new CustomEvent('timeLimitUpdated', {
            detail: { newTimeLimit: newLimit, reason: 'emergencia_estresado' }
          }));
        }
      }
    };

    window.addEventListener('timeLimitUpdated', handleTimeLimitUpdate as EventListener);
    window.addEventListener('checkTimeEmergency', handleTimeEmergency as EventListener);
    
    return () => {
      window.removeEventListener('timeLimitUpdated', handleTimeLimitUpdate as EventListener);
      window.removeEventListener('checkTimeEmergency', handleTimeEmergency as EventListener);
    };
  }, [gameMode, time]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Límite de tiempo para el nivel (usar tiempo dinámico si está en modo ADD)
  const effectiveMaxTime = gameMode === 'add' ? dynamicMaxTimeSeconds : (maxTimeSeconds || 50);
  
  useEffect(() => {
    if (!effectiveMaxTime || !onGameOver) return;
    if (time >= effectiveMaxTime) {
      onGameOver();
    }
  }, [time, effectiveMaxTime, onGameOver]);

  useEffect(() => {
    if (sortedCount === size && size > 0 && isSorted(array)) {
      const score: Score = {
        moves: swaps,
        time,
        stars: 0,
        efficiency: 0,
        lives,
      };
      
      // Guardar resultado en BD con tiempo
      saveGameResult({
        playerId,
        level: levelId,
        algorithm: 'Selection Sort',
        score: Math.max(100, 1500 - swaps * 10 - time * 5),
        lives,
        time,
        completed: true,
        timestamp: new Date().toISOString(),
      }).catch(err => console.error('Error saving game result:', err));
      
      onComplete(score);
    }
  }, [sortedCount, size, swaps, time, array, onComplete, lives, playerId, levelId]);

  // Find the minimum in the unsorted portion (without incrementing comparisons)
  const findMinimum = (): { value: number; index: number | null } => {
    let min = Infinity;
    let minIndex: number | null = null;
    
    for (let i = sortedCount; i < array.length; i++) {
      if (array[i] < min) {
        min = array[i];
        minIndex = i;
      }
    }
    
    return { value: min === Infinity ? -1 : min, index: minIndex };
  };

  // Check if an element is a valid minimum (handles duplicates)
  const isValidMinimum = (index: number): boolean => {
    if (index < sortedCount) return false;
    const { value: minValue } = findMinimum();
    return array[index] === minValue;
  };

  const handleElementClick = async (index: number) => {
    // If clicking on sorted elements, ignore
    if (index < sortedCount) {
      return;
    }

    // For unsorted elements
    if (selectedIndex === null) {
      // First click - check if it's a valid minimum (handles duplicates)
      if (isValidMinimum(index)) {
        // It's a valid minimum - select it
      setSelectedIndex(index);
      } else {
        // Not the minimum - ERROR: quitar vida y sonar error
        await playError();
        playSound(Sounds.INCORRECT);
        setLives((prev) => {
          const newLives = Math.max(0, prev - 1);
          if (newLives === 0 && onGameOver) {
            setTimeout(() => onGameOver(), 500);
          }
          return newLives;
        });
        // No seleccionar el elemento incorrecto
        return;
      }
    } else if (selectedIndex === index) {
      // Clicked the same element - check if it's still a valid minimum and in correct position
      if (isValidMinimum(selectedIndex)) {
        // It's still a valid minimum - check if it's already in the correct position
        if (selectedIndex === sortedCount) {
          // Already in correct position, just advance
          await handleAdvance();
        } else {
          // Need to swap - click on first unsorted position
          // Keep selection and show message
        }
      } else {
        // Not the minimum anymore - deselect (esto no debería pasar si la lógica es correcta)
        setSelectedIndex(null);
      }
    } else {
      // Second click on different element
      // If clicking on the first unsorted position (sortedCount), try to swap
      if (index === sortedCount) {
        await handleSwap(selectedIndex, index);
      } else {
        // Clicked on a different unsorted element - verificar si es un mínimo válido
        if (isValidMinimum(index)) {
          // Es un mínimo válido - cambiar selección
        setSelectedIndex(index);
        } else {
          // No es el mínimo - ERROR: quitar vida y sonar error
          await playError();
        playSound(Sounds.INCORRECT);
          setLives((prev) => {
            const newLives = Math.max(0, prev - 1);
            if (newLives === 0 && onGameOver) {
              setTimeout(() => onGameOver(), 500);
            }
            return newLives;
          });
          // No cambiar la selección
        }
      }
    }
  };

  const handleAdvance = async () => {
    // Count comparisons
    for (let i = sortedCount; i < array.length; i++) {
      setComparisons((prev) => prev + 1);
    }
    
    // The minimum is already in the correct position, just advance
    setSortedCount((prev) => prev + 1);
    setRounds((prev) => prev + 1);
    setSelectedIndex(null);
    await playSuccess();
    playSound(Sounds.CORRECT);
  };

  const handleSwap = async (selectedIdx: number, targetIdx: number) => {
    // Count comparisons for finding minimum
    for (let i = sortedCount; i < array.length; i++) {
      setComparisons((prev) => prev + 1);
    }
    
    // Validar si el intercambio es correcto (maneja duplicados)
    const isCorrectMin = isValidMinimum(selectedIdx);
    const isCorrectTarget = targetIdx === sortedCount;
    const isCorrect = isCorrectMin && isCorrectTarget;

    // PERMITIR cualquier intercambio
    const newArray = [...array];
    const temp = newArray[targetIdx];
    newArray[targetIdx] = newArray[selectedIdx];
    newArray[selectedIdx] = temp;
    setArray(newArray);

    if (isCorrect) {
      // Intercambio correcto
      setSortedCount((prev) => prev + 1);
      setRounds((prev) => prev + 1);
      setSwaps((prev) => prev + 1);
      await playSwap();
      await playSuccess();
    playSound(Sounds.CORRECT);
    } else {
      // Intercambio incorrecto - PERMITIR pero con error y perder vida
      await playSwap();
      await playError();
      setLives((prev) => {
        const newLives = Math.max(0, prev - 1);
        if (newLives === 0 && onGameOver) {
          setTimeout(() => onGameOver(), 500);
        }
        return newLives;
      });
    }
    
    setSelectedIndex(null);
  };

  const getTreasureClass = (index: number) => {
    if (index < sortedCount) return 'treasure-gem treasure-gem-sorted';
    const isFirstUnsorted = index === sortedCount;
    const isSelected = selectedIndex === index;
    const isMinimum = isValidMinimum(index);
    if (isSelected && isFirstUnsorted && isMinimum) return 'treasure-gem treasure-gem-selected';
    if (isSelected) return 'treasure-gem treasure-gem-selected';
    if (isFirstUnsorted && selectedIndex !== null) return 'treasure-gem treasure-gem-target';
    return 'treasure-gem treasure-gem-unsorted';
  };

  return (
    <div className="treasure-level-bg">
      {/* Gemas flotantes decorativas */}
      <div className="treasure-level-gem treasure-level-gem--gold" style={{ width: 14, height: 14, top: '18%', left: '12%', animationDelay: '0s' }} />
      <div className="treasure-level-gem treasure-level-gem--blue" style={{ width: 12, height: 12, top: '28%', right: '15%', animationDelay: '1.5s' }} />
      <div className="treasure-level-gem treasure-level-gem--green" style={{ width: 10, height: 10, top: '50%', left: '20%', animationDelay: '3s' }} />
      <div className="treasure-level-gem treasure-level-gem--purple" style={{ width: 14, height: 14, top: '45%', right: '18%', animationDelay: '2s' }} />
      <div className="treasure-level-gem treasure-level-gem--gold" style={{ width: 10, height: 10, top: '65%', left: '35%', animationDelay: '4s' }} />
      <div className="treasure-level-gem treasure-level-gem--blue" style={{ width: 12, height: 12, top: '72%', right: '25%', animationDelay: '0.5s' }} />

      <div className="relative max-w-5xl mx-auto pt-24 pb-10 px-4">
        <div className="text-center mb-6">
          <h2 className="treasure-level-banner mb-2">Nivel 3: El cazador de tesoros</h2>
          <p className="text-amber-200/90 text-base max-w-2xl mx-auto leading-relaxed">
            En la cueva del tesoro, cada ronda debes encontrar la gema más pequeña entre las que brillan. Selecciónala y colócala en el cofre de las ya ordenadas.
          </p>
        </div>

      {/* Notificación de vida extra */}
      <AnimatePresence>
        {showExtraLifeNotification && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.8 }}
            className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50"
          >
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-8 py-4 rounded-xl shadow-2xl border-2 border-green-300">
              <div className="flex items-center gap-3">
                <span className="text-4xl">💚</span>
                <div>
                  <div className="text-xl font-bold">¡Vida Extra Otorgada!</div>
                  <div className="text-base opacity-90">Estabas muy estresado, toma una vida extra</div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <ScoreBoard
        moves={swaps}
        time={time}
        timeLimitSeconds={maxTimeSeconds}
        comparisons={comparisons}
        lives={lives}
        swaps={swaps}
      />

      <div className="glass rounded-2xl p-6 mb-6 bg-gradient-to-b from-amber-950/70 via-stone-900/80 to-slate-950/90 border-2 border-amber-600/50 shadow-2xl shadow-amber-900/30">
        <div className="text-center mb-6">
          <p className="text-amber-100 text-lg mb-2 font-semibold">Ronda: {rounds + 1}</p>
          <p className="text-amber-200/90 text-base mb-2">
            Ordenados: {sortedCount} / {size} |
            Comparaciones: {comparisons} |
            Intercambios: {swaps}
          </p>
          {selectedIndex !== null && (
            <motion.p
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-amber-200 text-base mt-2 font-semibold"
            >
              ✓ Tesoro elegido: <span className="text-yellow-200 text-lg">{array[selectedIndex]}</span>.
              {isValidMinimum(selectedIndex) ? (
                <>
                  <span className="text-emerald-300"> ✓ Es el de menor valor!</span>
                  {selectedIndex === sortedCount ? (
                    <span className="text-emerald-300"> Ya está en su posición. Haz clic de nuevo para avanzar.</span>
                  ) : (
                    <span className="text-violet-300"> Haz clic en la posición {sortedCount + 1} (resaltada) para intercambiar</span>
                  )}
                </>
              ) : (
                <span className="text-red-300"> ✗ No es el mínimo. El mínimo es {findMinimum().value}</span>
              )}
            </motion.p>
          )}
              {selectedIndex === null && sortedCount < array.length && (
            <motion.p
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-amber-200 text-base mt-2"
            >
              💎 Encuentra el tesoro de menor valor entre los no ordenados (dorados) y haz clic en él
            </motion.p>
          )}
        </div>

        <div className="mb-6">
          <h3 className="text-amber-100 text-lg mb-4 font-semibold">Cofre (ya ordenados)</h3>
          <div className="treasure-level-chest rounded-xl p-4 mb-6">
            <div className="flex flex-wrap justify-center gap-3">
              {array.slice(0, sortedCount).map((value, index) => (
                <motion.div
                  key={`sorted-${index}`}
                  initial={{ scale: 0, x: -50 }}
                  animate={{ scale: 1, x: 0 }}
                  className="treasure-gem treasure-gem-sorted w-16 h-16 flex items-center justify-center font-bold text-lg"
                >
                  {value}
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-amber-100 text-lg mb-4 font-semibold">Tesoros por ordenar</h3>
          <div className="flex flex-wrap justify-center gap-4">
            {array.map((value, index) => {
              const isSorted = index < sortedCount;
              
              return (
                <motion.button
                  key={`element-${index}`}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  whileHover={!isSorted ? { scale: 1.08, y: -4 } : {}}
                  whileTap={!isSorted ? { scale: 0.95 } : {}}
                  onClick={() => handleElementClick(index)}
                  disabled={isSorted}
                  className={`
                    w-20 h-20 rounded-xl flex items-center justify-center font-bold text-xl
                    ${getTreasureClass(index)}
                    ${isSorted ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}
                    transition-all duration-300
                  `}
                >
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200 }}
                  >
                    {value}
                  </motion.span>
                </motion.button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 text-center">
          {sortedCount < array.length ? (
            <div className="flex flex-col items-center gap-2">
              <p className="text-amber-200/90 text-base">
                {selectedIndex === null 
                  ? `Paso 1: Haz clic en el tesoro de menor valor (entre los dorados)`
                  : `Paso 2: Haz clic en la posición ${sortedCount + 1} (resaltada) para colocar el tesoro`
                }
              </p>
              <p className="text-amber-300/90 text-sm">
                💡 Selection Sort: En cada ronda, encuentra el mínimo y colócalo en su posición correcta
              </p>
            </div>
          ) : (
            <motion.p
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-emerald-300 text-lg font-bold"
            >
              ¡Completado! Todos los tesoros están ordenados
            </motion.p>
          )}
        </div>

        <div className="treasure-level-instruction mt-6">
          <p>
            La isla de tesoros te espera. Encuentra sistemáticamente el tesoro de menor valor en cada ronda. Primero busca, luego selecciona. La paciencia en la búsqueda es más valiosa que la acción apresurada.
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}

