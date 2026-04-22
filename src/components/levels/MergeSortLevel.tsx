import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ScoreBoard from '../game-components/ScoreBoard';
import { generateRandomArray, getDifficultySize, isSorted } from '../../utils/sortingAlgorithms';
import { playMerge, playSuccess, playError } from '../../utils/soundEffects';
import { playSound, Sounds } from '../../utils/audio';
import { saveGameResult } from '../../utils/storage';
import type { Difficulty, Score } from '../../types/game.types';

interface MergeSortLevelProps {
  onComplete: (score: Score) => void;
  onGameOver?: () => void;
  difficulty: Difficulty;
  gameMode?: 'normal' | 'add';
  playerId?: number;
  levelId?: number;
  maxTimeSeconds?: number;
}

export default function MergeSortLevel({ onComplete, onGameOver, difficulty, gameMode = 'normal', playerId = 0, levelId = 5, maxTimeSeconds }: MergeSortLevelProps) {
  const size = getDifficultySize(difficulty);
  const [blocks, setBlocks] = useState<number[][]>(() => {
    // Limitar a máximo 8 números para evitar problemas de rendimiento
    // Asegurar que siempre haya un número par de bloques
    // Si el tamaño es impar, agregamos un elemento más para tener un número par
    const evenSize = size % 2 === 0 ? size : size + 1;
    const maxSize = Math.min(evenSize, 8); // Máximo 8 números
    const arr = generateRandomArray(maxSize, 1, 50);
    return arr.map(val => [val]); // Start with individual blocks
  });
  const [level, setLevel] = useState(0);
  const [merging, setMerging] = useState(false);
  const [merges, setMerges] = useState(0);
  const [time, setTime] = useState(0);
  const [lives, setLives] = useState(3);
  const [dynamicMaxTimeSeconds, setDynamicMaxTimeSeconds] = useState(maxTimeSeconds || 60);
  const [showExtraTimeNotification, setShowExtraTimeNotification] = useState(false);
  
  // Publicar cambios de vidas para que GameLevelContainer pueda monitorearlas
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('livesUpdated', { detail: { lives } }));
  }, [lives]);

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
  const [selectedBlocks, setSelectedBlocks] = useState<number[]>([]);
  const [mergeResult, setMergeResult] = useState<number[]>([]);
  const [availableNumbers, setAvailableNumbers] = useState<number[]>([]); // Todos los números disponibles para ordenar
  const [isCompleting, setIsCompleting] = useState(false); // Prevenir múltiples llamadas a onComplete
  const [errorMessage, setErrorMessage] = useState<string | null>(null); // Mensaje de error grande
  const [showExtraLifeNotification, setShowExtraLifeNotification] = useState(false);

  // Función helper para perder vida
  const loseLife = () => {
    setLives((prev) => {
      const newLives = Math.max(0, prev - 1);
      if (newLives === 0 && onGameOver) {
        setTimeout(() => onGameOver(), 500);
      }
      return newLives;
    });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Límite de tiempo para el nivel (usar tiempo dinámico si está en modo ADD)
  const effectiveMaxTime = gameMode === 'add' ? dynamicMaxTimeSeconds : (maxTimeSeconds || 60);
  
  useEffect(() => {
    if (!effectiveMaxTime || !onGameOver || isCompleting) return;
    if (time >= effectiveMaxTime) {
      onGameOver();
    }
  }, [time, effectiveMaxTime, onGameOver, isCompleting]);

  useEffect(() => {
    // Prevenir múltiples llamadas
    if (isCompleting) return;
    
    if (blocks.length === 1 && blocks[0] && blocks[0].length > 0 && isSorted(blocks[0])) {
      setIsCompleting(true);
      // Pequeño delay para asegurar que el estado se actualice
      setTimeout(() => {
        const score: Score = {
          moves: merges,
          time,
          stars: 0,
          efficiency: 0,
          lives,
        };
        
        // Guardar resultado en BD con tiempo
        saveGameResult({
          playerId,
          level: levelId,
          algorithm: 'Merge Sort',
          score: Math.max(100, 1500 - merges * 10 - time * 5),
          lives,
          time,
          completed: true,
          timestamp: new Date().toISOString(),
        }).catch(err => console.error('Error saving game result:', err));
        
        onComplete(score);
      }, 200);
    }
  }, [blocks, merges, time, size, onComplete, isCompleting, lives, playerId, levelId]);

  // Calcular cuál es el siguiente par de bloques que debe seleccionarse
  const getNextValidPair = (): [number, number] | null => {
    if (blocks.length < 2) return null;
    
    // Primero encontrar el tamaño más pequeño de los bloques disponibles
    const minSize = Math.min(...blocks.map(b => b.length));
    
    // Luego encontrar el primer par de bloques adyacentes del tamaño más pequeño
    // Esto asegura que primero se fusionen todos los pares pequeños, luego los medianos, etc.
    for (let i = 0; i < blocks.length - 1; i++) {
      const block1 = blocks[i];
      const block2 = blocks[i + 1];
      // Solo considerar pares del tamaño más pequeño disponible
      if (block1.length === minSize && block2.length === minSize) {
        return [i, i + 1];
      }
    }
    return null;
  };

  const handleBlockClick = async (index: number) => {
    if (merging) return;

    // Obtener el siguiente par válido que debe seleccionarse
    const nextValidPair = getNextValidPair();
    
    if (selectedBlocks.length === 0) {
      // Si no hay par válido, no permitir seleccionar
      if (!nextValidPair) {
        await playError();
        playSound(Sounds.INCORRECT);
        loseLife();
        setErrorMessage('¡No hay más pares para fusionar en este nivel!');
        setTimeout(() => setErrorMessage(null), 3000);
        return;
      }
      
      // Permitir seleccionar cualquiera de los dos bloques del par válido (no importa el orden)
      if (index !== nextValidPair[0] && index !== nextValidPair[1]) {
        await playError();
        playSound(Sounds.INCORRECT);
        loseLife();
        setErrorMessage('⚠️ Ve en orden por favor: selecciona el bloque ' + (nextValidPair[0] + 1) + ' o el bloque ' + (nextValidPair[1] + 1) + ' para fusionarlos');
        setTimeout(() => setErrorMessage(null), 4000);
        return;
      }
      
      // Selección correcta de uno de los bloques del par
      setSelectedBlocks([index]);
      setErrorMessage(null);
      await playSuccess();
      playSound(Sounds.CORRECT); // Sonido de éxito al seleccionar correctamente
    } else if (selectedBlocks.length === 1) {
      if (selectedBlocks[0] === index) {
        // Deseleccionar
        setSelectedBlocks([]);
        setErrorMessage(null);
      } else {
        // Verificar que el segundo bloque sea el correcto
        if (!nextValidPair) {
          await playError();
        playSound(Sounds.INCORRECT);
          loseLife();
          setErrorMessage('¡No hay más pares para fusionar en este nivel!');
          setTimeout(() => setErrorMessage(null), 3000);
          setSelectedBlocks([]);
          return;
        }
        
        // Verificar que el primer bloque seleccionado sea uno de los bloques del par válido
        const firstBlockInPair = selectedBlocks[0] === nextValidPair[0] || selectedBlocks[0] === nextValidPair[1];
        
        if (!firstBlockInPair) {
          // El primer bloque no es del par correcto
          await playError();
        playSound(Sounds.INCORRECT);
          loseLife();
          setErrorMessage('⚠️ Ve en orden por favor: selecciona el bloque ' + (nextValidPair[0] + 1) + ' o el bloque ' + (nextValidPair[1] + 1) + ' para fusionarlos');
          setTimeout(() => setErrorMessage(null), 4000);
          setSelectedBlocks([]);
          return;
        }
        
        // Verificar que el segundo bloque sea el otro bloque del par (el que falta)
        const secondBlockCorrect = (selectedBlocks[0] === nextValidPair[0] && index === nextValidPair[1]) ||
                                   (selectedBlocks[0] === nextValidPair[1] && index === nextValidPair[0]);
        
        if (!secondBlockCorrect) {
          // El segundo bloque no es el correcto
          const otherBlock = selectedBlocks[0] === nextValidPair[0] ? nextValidPair[1] : nextValidPair[0];
          await playError();
        playSound(Sounds.INCORRECT);
          loseLife();
          setErrorMessage('⚠️ Ahora toca el bloque ' + (otherBlock + 1) + '. Selecciona el bloque ' + (nextValidPair[0] + 1) + ' y el bloque ' + (nextValidPair[1] + 1) + ' para fusionarlos');
          setTimeout(() => setErrorMessage(null), 4000);
          setSelectedBlocks([selectedBlocks[0]]); // Mantener el primer bloque seleccionado
          return;
        }
        
        // Ambos bloques son correctos - verificar que sean adyacentes y del mismo tamaño
        const block1 = blocks[selectedBlocks[0]];
        const block2 = blocks[index];
        
        if (Math.abs(selectedBlocks[0] - index) !== 1) {
          await playError();
        playSound(Sounds.INCORRECT);
          loseLife();
          setErrorMessage('⚠️ Los bloques deben ser adyacentes para fusionarse');
          setTimeout(() => setErrorMessage(null), 3000);
          setSelectedBlocks([]);
          return;
        }
        
        if (block1.length !== block2.length) {
          await playError();
        playSound(Sounds.INCORRECT);
          loseLife();
          setErrorMessage('⚠️ Los bloques deben ser del mismo tamaño para fusionarse');
          setTimeout(() => setErrorMessage(null), 3000);
          setSelectedBlocks([]);
          return;
        }
        
        // Todo está correcto - proceder con la fusión
        setMerging(true);
        setSelectedBlocks([selectedBlocks[0], index]);
        setMergeResult([]); // Reset merge result
        setErrorMessage(null);
        // Inicializar todos los números disponibles (todos los números de ambos bloques)
        setAvailableNumbers([...block1, ...block2]);
        await playMerge();
      }
    }
  };

  // Manejar cuando se coloca un número en el resultado (para bloques grandes)
  const handlePlaceNumber = async (value: number) => {
    if (!merging || selectedBlocks.length !== 2) return;

    const block1 = blocks[selectedBlocks[0]];
    const block2 = blocks[selectedBlocks[1]];
    const totalLength = block1.length + block2.length;
    
    // Para pares simples (bloques de tamaño 1), permitir ordenar ambos números manualmente
    if (block1.length === 1 && block2.length === 1) {
      // Verificar que el número esté disponible
      const countInAvailable = availableNumbers.filter(n => n === value).length;
      const countInResult = mergeResult.filter(n => n === value).length;
      
      if (countInResult >= countInAvailable) {
        // Ya se usó este número
        await playError();
        playSound(Sounds.INCORRECT);
        loseLife();
        return;
      }
      
      // Agregar el número al resultado
      const newResult = [...mergeResult, value];
      
      // Si ya se colocaron ambos números, verificar si están ordenados correctamente
      if (newResult.length === 2) {
        const isCorrect = isSorted(newResult);
        
        if (isCorrect) {
          // Merge correcto - unir los bloques
          setMergeResult(newResult);
          await playSuccess();
      playSound(Sounds.CORRECT);
          
          // Prevenir ejecución si está completando
          if (isCompleting) return;
          
          const newBlocks = [...blocks];
          const firstIndex = Math.min(selectedBlocks[0], selectedBlocks[1]);
          newBlocks.splice(firstIndex, 2, newResult);
          setBlocks(newBlocks);
          setMerges((prev) => prev + 1);
          setMerging(false);
          setSelectedBlocks([]);
          setMergeResult([]);
          setAvailableNumbers([]);
          setErrorMessage(null); // Limpiar mensaje de error
          
          // Check if we need to go to next level
          if (newBlocks.length > 0) {
            const maxBlockSize = Math.max(...newBlocks.map(b => b.length));
            const expectedSize = Math.pow(2, level + 1);
            if (maxBlockSize >= expectedSize && newBlocks.length > 1) {
              setLevel((prev) => prev + 1);
            }
          }
        } else {
          // Merge incorrecto - revertir y mostrar error
          await playError();
        playSound(Sounds.INCORRECT);
          loseLife();
          // Revertir el resultado después de un breve delay
          setTimeout(() => {
            setMergeResult([]);
          }, 500);
        }
      } else {
        // Aún falta un número, solo agregarlo
        setMergeResult(newResult);
      }
      return;
    }
    
    // Para bloques más grandes, usar la lógica nueva
    // Verificar que el número esté disponible
    const countInAvailable = availableNumbers.filter(n => n === value).length;
    const countInResult = mergeResult.filter(n => n === value).length;
    
    if (countInResult >= countInAvailable) {
      // Ya se usó este número todas las veces disponibles
      await playError();
      loseLife();
      return;
    }
    
    // Agregar el número al resultado temporalmente
    const newResult = [...mergeResult, value];
    
    // Verificar si el orden es correcto (debe estar ordenado)
    const isValidOrder = isSorted(newResult);
    
    // Verificar si es el siguiente número correcto según merge sort
    // El siguiente número correcto es el menor de los disponibles
    const remainingNumbers = [...availableNumbers];
    // Remover los números que ya están en el resultado
    mergeResult.forEach(v => {
      const index = remainingNumbers.indexOf(v);
      if (index !== -1) {
        remainingNumbers.splice(index, 1);
      }
    });
    const correctNextValue = remainingNumbers.length > 0 ? Math.min(...remainingNumbers) : null;
    const isCorrectValue = correctNextValue !== null && value === correctNextValue;
    const isCorrect = isCorrectValue && isValidOrder;
    
    if (isCorrect) {
      // Colocación correcta
      setMergeResult(newResult);
      await playSuccess();
      playSound(Sounds.CORRECT);
      
      // Si el merge está completo, finalizar
      if (newResult.length === totalLength) {
        const newBlocks = [...blocks];
        const firstIndex = Math.min(selectedBlocks[0], selectedBlocks[1]);
        newBlocks.splice(firstIndex, 2, newResult);
        setBlocks(newBlocks);
        setMerges((prev) => prev + 1);
        setMerging(false);
        setSelectedBlocks([]);
        setMergeResult([]);
        setAvailableNumbers([]);
        setErrorMessage(null); // Limpiar mensaje de error
        
        // Check if we need to go to next level
        if (newBlocks.length > 0) {
          const maxBlockSize = Math.max(...newBlocks.map(b => b.length));
          const expectedSize = Math.pow(2, level + 1);
          if (maxBlockSize >= expectedSize && newBlocks.length > 1) {
            setLevel((prev) => prev + 1);
          }
        }
      }
    } else {
      // Colocación incorrecta - revertir después de mostrar el error
      await playError();
      loseLife();
      // No agregar al resultado, se mantiene como está
    }
  };
  
  // Remover un número del resultado (si se colocó incorrectamente)
  const handleRemoveFromResult = (index: number) => {
    if (!merging) return;
    const newResult = [...mergeResult];
    newResult.splice(index, 1);
    setMergeResult(newResult);
  };

  const getAvailableValues = (): number[] => {
    if (!merging || selectedBlocks.length !== 2) return [];
    
    const block1 = blocks[selectedBlocks[0]];
    const block2 = blocks[selectedBlocks[1]];
    
    // Crear copias de los bloques para rastrear qué valores se han usado
    const usedFromBlock1 = new Set<number>();
    const usedFromBlock2 = new Set<number>();
    
    // Rastrear qué valores se han usado de cada bloque
    // En merge sort, siempre tomamos el menor valor disponible
    let i1 = 0, i2 = 0;
    
    for (const v of mergeResult) {
      // Verificar si el valor viene del bloque 1 o del bloque 2
      // En merge sort, siempre tomamos el menor disponible, así que
      // si el valor está en la posición actual de block1 y es menor o igual al de block2, viene de block1
      // de lo contrario, viene de block2
      if (i1 < block1.length && i2 < block2.length) {
        if (block1[i1] <= block2[i2] && v === block1[i1]) {
          usedFromBlock1.add(i1);
          i1++;
        } else if (v === block2[i2]) {
          usedFromBlock2.add(i2);
          i2++;
        }
      } else if (i1 < block1.length && v === block1[i1]) {
        usedFromBlock1.add(i1);
        i1++;
      } else if (i2 < block2.length && v === block2[i2]) {
        usedFromBlock2.add(i2);
        i2++;
      }
    }
    
    // Encontrar el siguiente índice no usado en cada bloque
    let nextI1 = 0;
    while (nextI1 < block1.length && usedFromBlock1.has(nextI1)) {
      nextI1++;
    }
    
    let nextI2 = 0;
    while (nextI2 < block2.length && usedFromBlock2.has(nextI2)) {
      nextI2++;
    }
    
    // Get next available from each block
    const available: number[] = [];
    if (nextI1 < block1.length) available.push(block1[nextI1]);
    if (nextI2 < block2.length) available.push(block2[nextI2]);
    
    // Return both options (user must pick the correct one for merge sort)
    return available;
  };

  return (
    <div className="tower-level-bg">
      {/* Decoración: partículas cian */}
      <div className="tower-level-decor" style={{ top: '15%', left: '10%' }} aria-hidden />
      <div className="tower-level-decor" style={{ top: '25%', right: '15%', animationDelay: '0.5s' }} aria-hidden />
      <div className="tower-level-decor" style={{ bottom: '30%', left: '20%', animationDelay: '1s' }} aria-hidden />
      <div className="tower-level-decor" style={{ bottom: '20%', right: '10%', animationDelay: '1.5s' }} aria-hidden />
      <div className="tower-level-decor" style={{ top: '50%', left: '5%', animationDelay: '2s' }} aria-hidden />
      <div className="tower-level-decor" style={{ top: '40%', right: '8%', animationDelay: '0.8s' }} aria-hidden />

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
          <h2 className="tower-level-banner mb-2">Nivel 5: El Constructor de Torres</h2>
          <p className="text-cyan-100/90 text-base max-w-2xl mx-auto mb-2 leading-relaxed">
            La ciudad de construcción te espera. Fusiona bloques adyacentes comparando elementos y combinándolos en un todo perfecto.
          </p>
          <p className="text-white text-lg mb-1">Nivel de Fusión: {level}</p>
          <p className="text-white/70">Fusiones: {merges}</p>
        </div>

        <ScoreBoard
          moves={merges}
          time={time}
          timeLimitSeconds={effectiveMaxTime}
          lives={lives}
        />

      <div className="tower-level-panel rounded-xl p-6 mb-6">
        {!merging ? (
          <div>
            <h3 className="text-cyan-200 text-lg mb-4 font-semibold">Bloques de Construcción</h3>
            {(() => {
              const nextPair = getNextValidPair();
              if (nextPair) {
                return (
                  <p className="text-white/80 text-base mb-4 text-center">
                    Selecciona primero el bloque {nextPair[0] + 1}, luego el bloque {nextPair[1] + 1} para fusionarlos
                  </p>
                );
              }
              return (
            <p className="text-white/80 text-base mb-4 text-center">
              Selecciona dos bloques adyacentes para fusionarlos
            </p>
              );
            })()}
            
            {/* Mensaje de error grande en rojo */}
            {errorMessage && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="mb-4 p-4 bg-red-500/90 border-4 border-red-600 rounded-xl text-center"
              >
                <p className="text-white text-xl font-bold">{errorMessage}</p>
              </motion.div>
            )}
            
            <div className="flex flex-wrap justify-center gap-4">
              {blocks.map((block, index) => (
                <motion.button
                  key={`block-${index}`}
                  initial={{ scale: 0 }}
                  animate={{ 
                    scale: 1,
                    boxShadow: selectedBlocks.includes(index) ? '0 0 35px rgba(45, 212, 191, 0.9)' : 'none',
                  }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleBlockClick(index)}
                  className={`
                    min-w-[80px] p-4 rounded-lg flex flex-col items-center justify-center text-white font-bold shadow-lg
                    ${selectedBlocks.includes(index) ? 'tower-block-selected ring-4 ring-cyan-400' : 'tower-block'}
                    transition-all duration-300
                  `}
                >
                  {block.map((val, i) => (
                    <span key={i} className="text-lg">{val}</span>
                  ))}
                </motion.button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-6 text-center">
              <p className="text-cyan-200 text-xl mb-4 font-semibold">Fusiona los bloques en orden</p>
              <div className="flex justify-center items-center gap-4 mb-4 flex-wrap">
                {blocks[selectedBlocks[0]]?.map((val, i) => (
                  <motion.div
                    key={`left-${i}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="tower-block-left w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold"
                  >
                    {val}
                  </motion.div>
                ))}
                <span className="text-cyan-300 text-2xl font-bold">+</span>
                {blocks[selectedBlocks[1]]?.map((val, i) => (
                  <motion.div
                    key={`right-${i}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="tower-block-right w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold"
                  >
                    {val}
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <h4 className="text-cyan-200 text-center mb-4 font-semibold">Resultado de Fusión</h4>
              <div className="tower-platform flex flex-wrap justify-center gap-2 min-h-[100px] border-2 rounded-xl p-4">
                {mergeResult.map((val, i) => (
                  <motion.button
                    key={`result-${i}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleRemoveFromResult(i)}
                    className="tower-block w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold cursor-pointer hover:ring-2 hover:ring-cyan-400 transition-all"
                    title="Haz clic para remover"
                  >
                    {val}
                  </motion.button>
                ))}
                {mergeResult.length === 0 && (
                  <p className="text-white/50 text-center w-full mt-8">
                    Arrastra números aquí para ordenarlos
                  </p>
                )}
              </div>
            </div>

            <div>
              <h4 className="text-cyan-200 text-center mb-4 font-semibold">Números Disponibles</h4>
              <div className="flex flex-wrap justify-center gap-3">
                {(() => {
                  const block1 = blocks[selectedBlocks[0]];
                  const block2 = blocks[selectedBlocks[1]];
                  
                  // Para pares simples (bloques de tamaño 1), mostrar solo los dos números
                  if (block1.length === 1 && block2.length === 1) {
                    // Contar cuántas veces aparece cada número en availableNumbers y cuántas en mergeResult
                    const numberCounts = new Map<number, number>();
                    availableNumbers.forEach(n => {
                      numberCounts.set(n, (numberCounts.get(n) || 0) + 1);
                    });
                    
                    const resultCounts = new Map<number, number>();
                    mergeResult.forEach(n => {
                      resultCounts.set(n, (resultCounts.get(n) || 0) + 1);
                    });
                    
                    return [block1[0], block2[0]].map((val, i) => {
                      const availableCount = numberCounts.get(val) || 0;
                      const usedCount = resultCounts.get(val) || 0;
                      const isAvailable = usedCount < availableCount;
                      
                      return (
                        <motion.button
                          key={`available-${val}-${i}`}
                          initial={{ scale: 0 }}
                          animate={{ scale: isAvailable ? 1 : 0.5, opacity: isAvailable ? 1 : 0.4 }}
                          whileHover={isAvailable ? { scale: 1.1 } : {}}
                          whileTap={isAvailable ? { scale: 0.95 } : {}}
                          onClick={() => isAvailable && handlePlaceNumber(val)}
                          disabled={!isAvailable}
                          className={`w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg transition-all ${
                            !isAvailable
                              ? 'bg-slate-700/60 cursor-not-allowed opacity-50'
                              : 'tower-block-available cursor-pointer'
                          }`}
                          title={isAvailable ? `Haz clic para colocar ${val}` : `${val} ya fue usado`}
                        >
                          {val}
                        </motion.button>
                      );
                    });
                  }
                  
                  // Para bloques más grandes, mostrar todos los números disponibles
                  // Contar cuántas veces aparece cada número en availableNumbers y cuántas en mergeResult
                  const numberCounts = new Map<number, number>();
                  availableNumbers.forEach(n => {
                    numberCounts.set(n, (numberCounts.get(n) || 0) + 1);
                  });
                  
                  const resultCounts = new Map<number, number>();
                  mergeResult.forEach(n => {
                    resultCounts.set(n, (resultCounts.get(n) || 0) + 1);
                  });
                  
                  // En lugar de mostrar un solo botón por número (con contador),
                  // mostramos tantas "burbujas" como copias queden disponibles.
                  // Ej: si hay dos 3 y ya usaste uno, se mostrará solo un "3".
                  const buttons: JSX.Element[] = [];
                  Array.from(numberCounts.entries()).forEach(([val, availableCount], i) => {
                    const usedCount = resultCounts.get(val) || 0;
                    const remaining = Math.max(0, availableCount - usedCount);
                    
                    for (let k = 0; k < remaining; k++) {
                      buttons.push(
                        <motion.button
                          key={`available-${val}-${i}-${k}`}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handlePlaceNumber(val)}
                          className="tower-block-available w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg transition-all cursor-pointer"
                          title={`Haz clic para colocar ${val}`}
                        >
                          {val}
                        </motion.button>
                      );
                    }
                  });
                  
                  return buttons;
                })()}
              </div>
              <p className="text-white/70 text-base text-center mt-2">
                {(() => {
                  const block1 = blocks[selectedBlocks[0]];
                  const block2 = blocks[selectedBlocks[1]];
                  if (block1.length === 1 && block2.length === 1) {
                    return "Ordena los dos números en el resultado. Deben quedar ordenados de menor a mayor.";
                  }
                  return "Haz clic en los números para ordenarlos. El número correcto es el menor disponible.";
                })()}
              </p>
            </div>
          </div>
        )}
      </div>

        <div className="tower-level-instruction mt-6">
          <p>
            La ciudad de construcción te espera. Divide los bloques en mitades, ordena cada mitad, luego fusiona las partes ordenadas comparando elementos. La belleza está en cómo partes ya ordenadas se combinan en un todo perfecto.
          </p>
        </div>
      </div>
    </div>
  );
}

