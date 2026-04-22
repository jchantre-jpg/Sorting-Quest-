import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ScoreBoard from '../game-components/ScoreBoard';
import { generateRandomArray, getDifficultySize, isSorted } from '../../utils/sortingAlgorithms';
import { playSpaceJump, playSwap, playSuccess, playError } from '../../utils/soundEffects';
import { playSound, Sounds } from '../../utils/audio';
import { saveGameResult } from '../../utils/storage';
import type { Difficulty, Score } from '../../types/game.types';

interface ShellSortLevelProps {
  onComplete: (score: Score) => void;
  onGameOver?: () => void;
  difficulty: Difficulty;
  playerId?: number;
  levelId?: number;
  maxTimeSeconds?: number;
}

export default function ShellSortLevel({ onComplete, onGameOver, difficulty, playerId = 0, levelId = 6, maxTimeSeconds }: ShellSortLevelProps) {
  const size = getDifficultySize(difficulty);
  const [array, setArray] = useState<number[]>(() => generateRandomArray(size, 1, 50));
  const [gaps] = useState<number[]>(() => {
    // Shell sequence: n/2, n/4, n/8, ..., 1
    const sequence: number[] = [];
    let gap = Math.floor(size / 2);
    while (gap > 0) {
      sequence.push(gap);
      gap = Math.floor(gap / 2);
    }
    return sequence;
  });
  const [gapIndex, setGapIndex] = useState(0);
  const [comparisons, setComparisons] = useState(0);
  const [swaps, setSwaps] = useState(0);
  const [time, setTime] = useState(0);
  const [lives, setLives] = useState(3);
  const [dynamicMaxTimeSeconds, setDynamicMaxTimeSeconds] = useState(maxTimeSeconds || 75);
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
    // ShellSortLevel no tiene gameMode en props, pero puede detectarlo desde GameLevelContainer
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
  }, [time]);

  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [currentComparator, setCurrentComparator] = useState<number | null>(null);
  const [holeIndex, setHoleIndex] = useState<number | null>(null);
  const [tempValue, setTempValue] = useState<number | null>(null);
  // Evita que el nivel dispare la lógica de completado muchas veces seguidas
  const [isCompleting, setIsCompleting] = useState(false);
  const [showExtraLifeNotification, setShowExtraLifeNotification] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Límite de tiempo para el nivel (usar tiempo dinámico si está en modo ADD)
  // Nota: ShellSortLevel no tiene gameMode prop, así que usamos dynamicMaxTimeSeconds si ha sido actualizado
  const effectiveMaxTime = dynamicMaxTimeSeconds > (maxTimeSeconds || 75) ? dynamicMaxTimeSeconds : (maxTimeSeconds || 75);
  
  useEffect(() => {
    if (!effectiveMaxTime || !onGameOver || isCompleting) return;
    if (time >= effectiveMaxTime && !isCompleting) {
      onGameOver();
    }
  }, [time, effectiveMaxTime, onGameOver, isCompleting]);

  // Verifica si el arreglo ya quedó completamente ordenado y finaliza el nivel
  const finalizeIfSorted = async (finalArray: number[]) => {
    if (isCompleting) return;              // ya estamos completando
    if (finalArray.length === 0) return;   // nada que ordenar
    if (!isSorted(finalArray)) return;     // todavía no está ordenado

    setIsCompleting(true);                 // marcar que ya se procesa el final

    const score: Score = {
        moves: swaps,
        time,
        stars: 0,
        efficiency: 0,
      lives,
    };

    try {
      await saveGameResult({
        playerId,
        level: levelId,
        algorithm: 'Shell Sort',
        score: Math.max(100, 1500 - swaps * 10 - time * 5),
        lives,
        time,
        completed: true,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Error saving game result:', err);
    }

    onComplete(score);
  };

  // Prepare insertion process when gap changes
  useEffect(() => {
    if (gapIndex >= gaps.length) return;
    if (currentIndex !== null) return;

    const gap = gaps[gapIndex];
    if (gap <= 0 || array.length <= gap) {
      // Nothing to do with this gap, advance
      if (gapIndex < gaps.length - 1) {
        setGapIndex((prev) => prev + 1);
      } else {
        setGapIndex(gaps.length);
      }
      return;
    }

    startInsertion(gap, gap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gapIndex, currentIndex, gaps, array]);

  const startInsertion = (gap: number, startIndex: number) => {
    if (startIndex >= array.length) {
      advanceGap();
      return;
    }
    setCurrentIndex(startIndex);
    setCurrentComparator(startIndex - gap);
    setHoleIndex(startIndex);
    setTempValue(array[startIndex]);
    playSpaceJump();
  };

  const advanceGap = () => {
    if (gapIndex < gaps.length - 1) {
      setGapIndex((prev) => prev + 1);
      setCurrentIndex(null);
      setCurrentComparator(null);
      setHoleIndex(null);
      setTempValue(null);
    } else {
      setGapIndex(gaps.length);
      setCurrentIndex(null);
      setCurrentComparator(null);
      setHoleIndex(null);
      setTempValue(null);
    }
  };

  const advanceToNextIndex = () => {
    if (gapIndex >= gaps.length) return;
    const gap = gaps[gapIndex];
    const nextIndex = (currentIndex ?? gap) + 1;

    if (nextIndex < array.length) {
      startInsertion(gap, nextIndex);
    } else {
      advanceGap();
    }
  };

  const handleShift = async () => {
    if (
      gapIndex >= gaps.length ||
      currentComparator === null ||
      holeIndex === null ||
      tempValue === null
    ) {
      // Si no hay condiciones básicas, permitir pero con error y perder vida
      await playError();
      playSound(Sounds.INCORRECT);
      setLives((prev) => {
        const newLives = Math.max(0, prev - 1);
        if (newLives === 0 && onGameOver) {
          setTimeout(() => onGameOver(), 500);
        }
        return newLives;
      });
      return;
    }

    const gap = gaps[gapIndex];
    const isValidMove = currentComparator >= 0 && array[currentComparator] > tempValue;
    
    // PERMITIR cualquier movimiento siempre
    if (isValidMove) {
      const newArray = [...array];
      newArray[holeIndex] = newArray[currentComparator];
      setArray(newArray);
      setHoleIndex(currentComparator);
      setCurrentComparator(currentComparator - gap);
      setComparisons((prev) => prev + 1);
      setSwaps((prev) => prev + 1);
      await playSwap();
      await playSuccess();
      playSound(Sounds.CORRECT);
      // comprobar si ya está completamente ordenado
      await finalizeIfSorted(newArray);
    } else {
      // Movimiento incorrecto - PERMITIR pero con error y perder vida
      // Aún así hacer el movimiento para permitir el error
      if (currentComparator >= 0) {
        const newArray = [...array];
        newArray[holeIndex] = newArray[currentComparator];
        setArray(newArray);
        setHoleIndex(currentComparator);
        setCurrentComparator(currentComparator - gap);
        setComparisons((prev) => prev + 1);
        setSwaps((prev) => prev + 1);
        await playSwap();
        // incluso con movimiento incorrecto, comprobar si quedó ordenado
        await finalizeIfSorted(newArray);
      }
      await playError();
      playSound(Sounds.INCORRECT);
      setLives((prev) => {
        const newLives = Math.max(0, prev - 1);
        if (newLives === 0 && onGameOver) {
          setTimeout(() => onGameOver(), 500);
        }
        return newLives;
      });
    }
  };

  const handlePlace = async () => {
    if (gapIndex >= gaps.length || holeIndex === null || tempValue === null) {
      // Si no hay condiciones básicas, permitir pero con error y perder vida
      await playError();
      playSound(Sounds.INCORRECT);
      setLives((prev) => {
        const newLives = Math.max(0, prev - 1);
        if (newLives === 0 && onGameOver) {
          setTimeout(() => onGameOver(), 500);
        }
        return newLives;
      });
      return;
    }

    const canPlace =
      currentComparator === null ||
      currentComparator < 0 ||
      array[currentComparator] <= tempValue;

    // PERMITIR colocar siempre
    const newArray = [...array];
    newArray[holeIndex] = tempValue;
    setArray(newArray);
    setComparisons((prev) => prev + 1);
    
    // Avanzar al siguiente índice después de colocar
    advanceToNextIndex();
    
    if (canPlace) {
      // Colocación correcta
      await playSuccess();
      playSound(Sounds.CORRECT);
    } else {
      // Colocación incorrecta - PERMITIR pero con error y perder vida
      await playError();
      playSound(Sounds.INCORRECT);
      setLives((prev) => {
        const newLives = Math.max(0, prev - 1);
        if (newLives === 0 && onGameOver) {
          setTimeout(() => onGameOver(), 500);
        }
        return newLives;
      });
    }

    // comprobar si ya está completamente ordenado después de colocar
    await finalizeIfSorted(newArray);

    // Reset states for next iteration
    setTempValue(null);
    setHoleIndex(null);
    setCurrentComparator(null);
    setCurrentIndex(null);

    advanceToNextIndex();
  };

  const currentGap = gapIndex < gaps.length ? gaps[gapIndex] : 1;
  const canShift =
    currentComparator !== null &&
    currentComparator >= 0 &&
    tempValue !== null &&
    array[currentComparator] > tempValue;
  const canPlace =
    holeIndex !== null &&
    tempValue !== null &&
    (currentComparator === null ||
      currentComparator < 0 ||
      array[currentComparator] <= tempValue);

  return (
    <div className="space-level-bg">
      {/* Estrellas decorativas */}
      <div className="space-level-star" style={{ top: '10%', left: '8%' }} aria-hidden />
      <div className="space-level-star" style={{ top: '20%', right: '12%', animationDelay: '1s' }} aria-hidden />
      <div className="space-level-star" style={{ bottom: '25%', left: '15%', animationDelay: '2s' }} aria-hidden />
      <div className="space-level-star" style={{ bottom: '15%', right: '10%', animationDelay: '0.5s' }} aria-hidden />
      <div className="space-level-star" style={{ top: '50%', left: '5%', animationDelay: '1.5s' }} aria-hidden />
      <div className="space-level-star" style={{ top: '35%', right: '6%', animationDelay: '2.5s' }} aria-hidden />

      {/* Notificaciones */}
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
        {showExtraTimeNotification && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.8 }}
            className="fixed top-32 left-1/2 transform -translate-x-1/2 z-50"
          >
            <div className="bg-gradient-to-r from-blue-500 to-cyan-600 text-white px-8 py-4 rounded-xl shadow-2xl border-2 border-blue-300">
              <div className="flex items-center gap-3">
                <span className="text-4xl">⏱️</span>
                <div>
                  <div className="text-xl font-bold">¡Tiempo Extra Otorgado!</div>
                  <div className="text-base opacity-90">Detectamos que estás estresado, aquí tienes más tiempo</div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <div className="relative max-w-6xl mx-auto pt-20 pb-10 px-4">
        {/* Banner nivel - mismo lugar que todos los niveles */}
        <div className="text-center mb-6">
          <h2 className="space-level-banner mb-2">Nivel 6: Saltos en el Espacio</h2>
          <p className="text-purple-200/90 text-base max-w-2xl mx-auto leading-relaxed">
            El vacío cuántico es tu último desafío. Ordena usando intervalos que se reducen gradualmente: saltos grandes primero, luego pequeños.
          </p>
        </div>

        <ScoreBoard
          moves={swaps}
          time={time}
          timeLimitSeconds={effectiveMaxTime}
          comparisons={comparisons}
          swaps={swaps}
          lives={lives}
        />

      <div className="space-level-panel rounded-xl p-6 mb-6">
        <div className="text-center mb-6">
          <p className="text-purple-200 text-2xl mb-2 font-semibold">Gap Actual: {currentGap}</p>
          <p className="text-white/80 mb-4">
            Fase {gapIndex + 1} de {gaps.length}
          </p>
          <div className="flex justify-center gap-2 mb-4 flex-wrap">
            {gaps.map((gap, idx) => (
              <div
                key={idx}
                className={`px-3 py-1 rounded-lg font-bold ${
                  idx === gapIndex
                    ? 'space-gap-active'
                    : idx < gapIndex
                    ? 'space-gap-done'
                    : 'space-gap-pending'
                }`}
              >
                {gap}
              </div>
            ))}
          </div>
          <div className="flex justify-center gap-4 flex-wrap">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleShift}
              className="space-btn-shift px-4 py-3 rounded-lg font-semibold transition-all"
            >
              Mover a la izquierda
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handlePlace}
              className="space-btn-place px-4 py-3 rounded-lg font-semibold transition-all"
            >
              Siguiente comparación
            </motion.button>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-purple-200 text-lg mb-4 text-center font-semibold">Arreglo de Números</h3>
          <p className="text-white/80 text-base mb-4 text-center">
            Gap {currentGap}: mueve el número seleccionado {currentGap}{' '}
            posiciones cada vez hasta que pueda colocarse en el lugar correcto.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {array.map((value, index) => {
              const isHole = holeIndex === index;
              const isComparator = currentComparator === index;

              return (
                <motion.button
                  key={`shell-sort-item-${index}`}
                  initial={{ scale: 0, y: 100 }}
                  animate={{ 
                    scale: 1, 
                    y: 0,
                    boxShadow: isHole
                      ? '0 0 35px rgba(34, 211, 238, 0.9)'
                      : isComparator
                      ? '0 0 30px rgba(236, 72, 153, 0.8)'
                      : 'none',
                  }}
                  disabled
                  className={`
                    w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg
                    ${isHole ? 'space-card-hole' : isComparator ? 'space-card-compare' : 'space-card'}
                    opacity-100 transition-all duration-300
                  `}
                >
                  {isHole && tempValue !== null ? tempValue : value}
                </motion.button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-purple-200/90 text-base">
            {gapIndex >= gaps.length
              ? '¡Completado! Todos los números están ordenados.'
              : currentComparator !== null && currentComparator >= 0
              ? `Compara ${array[currentComparator]} con el número seleccionado.`
              : 'Ya puedes colocar el número en el hueco actual.'
            }
          </p>
        </div>
      </div>

        <div className="space-level-instruction mt-6">
          <p>
            El vacío cuántico es tu último desafío. Ordena usando intervalos que se reducen gradualmente: saltos grandes primero, luego pequeños. Cada reducción acerca los elementos a sus posiciones finales. Este es el desafío final antes de convertirte en maestro.
          </p>
        </div>
      </div>
    </div>
  );
}

