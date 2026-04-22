import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ScoreBoard from '../game-components/ScoreBoard';
import { generateRandomArray, getDifficultySize, isSorted } from '../../utils/sortingAlgorithms';
import { playCardFlip, playSuccess, playError } from '../../utils/soundEffects';
import { playSound, Sounds } from '../../utils/audio';
import { saveGameResult } from '../../utils/storage';
import type { Difficulty, Score } from '../../types/game.types';

interface InsertionSortLevelProps {
  onComplete: (score: Score) => void;
  onGameOver?: () => void;
  difficulty: Difficulty;
  gameMode?: 'normal' | 'add';
  playerId?: number;
  levelId?: number;
  maxTimeSeconds?: number;
}

export default function InsertionSortLevel({ onComplete, onGameOver, difficulty, gameMode = 'normal', playerId = 0, levelId = 2, maxTimeSeconds }: InsertionSortLevelProps) {
  const size = Math.min(getDifficultySize(difficulty), 15);
  // Generar el array inicial una sola vez y guardarlo
  const initialArray = React.useMemo(() => generateRandomArray(size, 1, 50), [size]);
  const [unsorted, setUnsorted] = useState<number[]>([...initialArray]);
  const [sorted, setSorted] = useState<number[]>([]);
  const [draggedCard, setDraggedCard] = useState<number | null>(null);
  const [insertions, setInsertions] = useState(0);
  const [comparisons, setComparisons] = useState(0);
  const [combos, setCombos] = useState(0);
  const [time, setTime] = useState(0);
  const [lives, setLives] = useState(3);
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

  const [highlightIndex, setHighlightIndex] = useState<number | null>(null);
  const [lastCorrectInsertion, setLastCorrectInsertion] = useState(0);
  const [currentCardIndex, setCurrentCardIndex] = useState(0); // Índice de la carta actual a insertar
  const [showExtraLifeNotification, setShowExtraLifeNotification] = useState(false);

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
    // Game is complete when:
    // 1. Unsorted is empty (todas las cartas han sido movidas de arriba)
    // 2. Sorted has all the cards (length equals size)
    // 3. Sorted array is actually sorted
    // Si se cumplen estas condiciones, el nivel está completo
    if (unsorted.length === 0 && sorted.length === size && sorted.length > 0 && isSorted(sorted)) {
      const score: Score = {
          moves: insertions,
          time,
          stars: 0,
          efficiency: 0,
        lives,
      };
      
      // Guardar resultado en BD con tiempo
      saveGameResult({
        playerId,
        level: levelId,
        algorithm: 'Insertion Sort',
        score: Math.max(100, 1500 - insertions * 10 - time * 5),
        lives,
        time,
        completed: true,
        timestamp: new Date().toISOString(),
      }).catch(err => console.error('Error saving game result:', err));
      
      onComplete(score);
    }
  }, [unsorted.length, sorted, size, insertions, time, onComplete, lives, playerId, levelId]);

  // Get the current card that should be inserted (according to insertion sort algorithm)
  const getCurrentCard = (): number | null => {
    if (currentCardIndex >= unsorted.length) return null;
    return unsorted[currentCardIndex];
  };

  const handleDragStart = async (value: number, index: number) => {
    // PERMITIR arrastrar cualquier carta
    setDraggedCard(value);
    await playCardFlip();
  };

  const handleDragOver = (e: React.DragEvent, insertIndex: number) => {
    e.preventDefault();
    if (draggedCard !== null) {
      setHighlightIndex(insertIndex);
    }
  };

  // Validate if insertion position is correct according to insertion sort
  const isValidInsertionPosition = (card: number, insertIndex: number): boolean => {
    // Si no hay cartas ordenadas, cualquier posición es válida
    if (sorted.length === 0) return true;
    
    // If inserting at the beginning
    if (insertIndex === 0) {
      // Must be less than or equal to the first card in sorted (permite duplicados)
      return card <= sorted[0];
    }
    
    // If inserting at the end
    if (insertIndex === sorted.length) {
      // Must be greater than or equal to the last card in sorted (permite duplicados)
      return card >= sorted[sorted.length - 1];
    }
    
    // If inserting in the middle
    // Card must be >= left neighbor and <= right neighbor (permite duplicados explícitamente)
    const leftNeighbor = sorted[insertIndex - 1];
    const rightNeighbor = sorted[insertIndex];
    
    // Permitir si está entre los vecinos (incluyendo cuando es igual a cualquiera de ellos)
    return card >= leftNeighbor && card <= rightNeighbor;
  };

  const handleDrop = async (e: React.DragEvent, insertIndex: number) => {
    e.preventDefault();
    if (draggedCard === null) return;
    
    // PERMITIR insertar cualquier carta en cualquier posición
    const newSorted = [...sorted];
    newSorted.splice(insertIndex, 0, draggedCard);
    
    // Verificar si la inserción es correcta
    // Una inserción es correcta si:
    // 1. La posición es válida (la carta está en el lugar correcto según el orden)
    // 2. El array resultante está ordenado
    // NOTA: Permitimos duplicados si la posición es válida (ej: poner un 37 al lado de otro 37)
    const isValidPosition = isValidInsertionPosition(draggedCard, insertIndex);
    const isCorrect = isValidPosition && isSorted(newSorted);
    
    if (isCorrect) {
      // Inserción correcta: agregar a sorted y remover de unsorted
      setSorted(newSorted);
      // Remover la carta de unsorted (buscar por valor, no solo por índice)
      setUnsorted((prev) => {
        const newUnsorted = [...prev];
        const cardIndex = newUnsorted.indexOf(draggedCard);
        if (cardIndex !== -1) {
          newUnsorted.splice(cardIndex, 1);
          // Si la carta removida estaba antes o en el currentCardIndex, ajustar el índice
          if (cardIndex <= currentCardIndex) {
            setCurrentCardIndex((prevIdx) => Math.max(0, prevIdx - 1));
          }
        }
        return newUnsorted;
      });
      setInsertions((prev) => prev + 1);
      setComparisons((prev) => prev + 1);
      
      // Check for combo
      if (time - lastCorrectInsertion < 3) {
        setCombos((prev) => prev + 1);
      } else {
        setCombos(0);
      }
      setLastCorrectInsertion(time);
      
      await playSuccess();
      playSound(Sounds.CORRECT);
    } else {
      // Inserción incorrecta - PERMITIR la inserción visualmente pero con error
      // Mostrar la inserción temporalmente y luego revertir
        setSorted(newSorted);
      // Revertir después de mostrar el error (700ms)
        setTimeout(() => {
          setSorted((prev) => {
            const reverted = [...prev];
            // Remover la carta que acabamos de agregar incorrectamente
            // Buscar la carta en la posición donde la insertamos
            const indexToRemove = reverted.findIndex((val, idx) => val === draggedCard && idx === insertIndex);
            if (indexToRemove !== -1) {
              reverted.splice(indexToRemove, 1);
            }
            return reverted;
          });
        }, 700);
      // No remover de unsorted - la carta permanece ahí hasta que se inserte correctamente
      // No avanzar el índice de carta si es incorrecta
      await playError();
      playSound(Sounds.INCORRECT);
      playSound(Sounds.INCORRECT);
      setLives((prev) => {
        const newLives = Math.max(0, prev - 1);
        if (newLives === 0 && onGameOver) {
          setTimeout(() => onGameOver(), 500);
        }
        return newLives;
      });
    }
    
    setDraggedCard(null);
    setHighlightIndex(null);
  };

  const handleDropEnd = () => {
    setDraggedCard(null);
    setHighlightIndex(null);
  };

  return (
    <div className="cards-level-bg">
      {/* Símbolo arcano y partículas */}
      <div className="cards-level-arcane" aria-hidden />
      <div className="cards-level-particle" style={{ top: '22%', left: '18%', animationDelay: '0s' }} />
      <div className="cards-level-particle" style={{ top: '35%', right: '20%', animationDelay: '2s' }} />
      <div className="cards-level-particle" style={{ top: '55%', left: '25%', animationDelay: '4s' }} />
      <div className="cards-level-particle" style={{ top: '48%', right: '15%', animationDelay: '1s' }} />
      <div className="cards-level-particle" style={{ top: '70%', left: '40%', animationDelay: '3s' }} />

      <div className="relative max-w-5xl mx-auto pt-24 pb-10 px-4">
      {/* Banner nivel */}
      <div className="text-center mb-6">
        <h2 className="cards-level-banner mb-2">Nivel 2: Cartas en la mano</h2>
        <p className="text-purple-200/90 text-base max-w-2xl mx-auto leading-relaxed">
          En el reino de las cartas mágicas, cada carta debe encontrar su lugar. Toma la carta activa y colócala entre las ya ordenadas, como cuando organizas tu mano en un juego.
        </p>
      </div>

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
      
      <ScoreBoard
        lives={lives}
        moves={insertions}
        time={time}
        timeLimitSeconds={effectiveMaxTime}
        comparisons={comparisons}
      />

      <div className="glass rounded-2xl p-6 mb-6 bg-gradient-to-b from-violet-950/80 via-purple-950/70 to-slate-950/90 border border-amber-500/40 shadow-2xl shadow-purple-500/20">
        <div className="text-center mb-6">
          <p className="text-white text-lg mb-2">
            Cartas por ordenar: {unsorted.length - currentCardIndex} | 
            Insertadas: {sorted.length} | 
            Comparaciones: {comparisons}
          </p>
          {combos > 0 && (
            <motion.p
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-yellow-300 text-xl font-bold"
            >
              ¡Combo x{combos}!
            </motion.p>
          )}
          {currentCardIndex < unsorted.length && (
            <p className="text-green-300 text-base mt-2">
              💡 Toma la carta: <span className="font-bold text-lg">{getCurrentCard()}</span>
            </p>
          )}
        </div>

        {/* Unsorted cards */}
        <div className="mb-8">
          <h3 className="text-white/90 text-lg mb-4 font-semibold">Mano Desordenada</h3>
          <div className="flex flex-wrap justify-center gap-4">
            <AnimatePresence>
              {unsorted.map((value, index) => {
                const isCurrentCard = index === currentCardIndex;
                const isDisabled = index > currentCardIndex;
                
                return (
                  <motion.div
                    key={`unsorted-${value}-${index}`}
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ 
                      scale: isDisabled ? 0.7 : 1, 
                      rotate: 0,
                      opacity: isDisabled ? 0.4 : 1,
                    }}
                    exit={{ scale: 0, rotate: 180 }}
                    draggable={isCurrentCard}
                    onDragStart={() => handleDragStart(value, index)}
                    onDragEnd={handleDropEnd}
                    whileHover={isCurrentCard ? { scale: 1.08, rotate: 3 } : {}}
                    whileDrag={isCurrentCard ? { scale: 1.15, rotate: 8, zIndex: 50 } : {}}
                    className={`
                      card-level2 w-24 h-32 flex items-center justify-center text-white font-bold text-2xl
                      transition-all duration-200
                      ${isCurrentCard 
                        ? 'card-level2-current ring-2 ring-amber-300 cursor-grab active:cursor-grabbing' 
                        : isDisabled
                        ? 'opacity-40 cursor-not-allowed saturate-0'
                        : 'opacity-60 cursor-not-allowed'
                      }
                    `}
                  >
                    {value}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Sorted area - mesa con ranuras */}
        <div>
          <h3 className="text-white/90 text-lg mb-4 font-semibold">Zona Ordenada</h3>
          <div
            className="cards-level-table min-h-[200px] rounded-xl p-6 flex flex-wrap justify-center items-center gap-0"
            onDragOver={(e) => {
              e.preventDefault();
              // Si no hay cartas, permitir insertar al inicio
              if (sorted.length === 0) {
                setHighlightIndex(0);
              } else {
                // Si hay cartas, permitir insertar al final
                setHighlightIndex(sorted.length);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (draggedCard !== null) {
                if (sorted.length === 0) {
                  handleDrop(e, 0);
                } else {
                  handleDrop(e, sorted.length);
                }
              }
            }}
          >
            <AnimatePresence>
              {/* Indicador de posición al inicio (antes de la primera carta) */}
              {sorted.length > 0 && (
                <motion.div
                  key="drop-indicator-start"
                  className={`
                    w-12 h-32 rounded transition-all duration-200 cursor-pointer
                    ${highlightIndex === 0 ? 'bg-amber-400/50 ring-1 ring-amber-300' : 'bg-transparent hover:bg-violet-500/20'}
                  `}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setHighlightIndex(0);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleDrop(e, 0);
                  }}
                />
              )}
              {sorted.map((value, index) => (
                <React.Fragment key={`sorted-${value}-${index}`}>
                  {/* Indicador de inserción a la izquierda de esta carta (o entre esta y la anterior) */}
                  <motion.div
                    key={`indicator-left-${index}`}
                    className={`
                      w-12 h-32 rounded transition-all duration-200 cursor-pointer
                      ${highlightIndex === index ? 'bg-amber-400/50 ring-1 ring-amber-300' : 'bg-transparent hover:bg-violet-500/20'}
                    `}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setHighlightIndex(index);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleDrop(e, index);
                    }}
                  />
                  {/* Carta ordenada */}
                  <motion.div
                    key={`card-${value}-${index}`}
                    initial={{ scale: 0, x: -50 }}
                    animate={{ 
                      scale: 1, 
                      x: 0,
                    }}
                    exit={{ scale: 0, x: 50 }}
                    className="card-level2 card-level2-sorted w-24 h-32 flex items-center justify-center text-white font-bold text-2xl transition-all duration-200"
                  >
                    {value}
                  </motion.div>
                  {/* Indicador de inserción a la derecha de esta carta (o entre esta y la siguiente) */}
                  <motion.div
                    key={`indicator-right-${index}`}
                    className={`
                      w-12 h-32 rounded transition-all duration-200 cursor-pointer
                      ${highlightIndex === index + 1 ? 'bg-amber-400/50 ring-1 ring-amber-300' : 'bg-transparent hover:bg-violet-500/20'}
                    `}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setHighlightIndex(index + 1);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleDrop(e, index + 1);
                    }}
                  />
                </React.Fragment>
              ))}
            </AnimatePresence>
            {sorted.length === 0 && (
              <p className="text-white/50 text-center w-full mt-8">
                Arrastra cartas aquí para ordenarlas
              </p>
            )}
          </div>
        </div>

        {/* Panel de instrucción (estilo reino de las cartas) */}
        <div className="cards-level-instruction mt-6">
          <p>
            Has llegado al reino de las cartas, donde la elegancia es la clave. Toma cada carta nueva e insértala en su posición exacta. Construye orden sobre lo que ya está ordenado. La construcción incremental es tu herramienta.
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}

