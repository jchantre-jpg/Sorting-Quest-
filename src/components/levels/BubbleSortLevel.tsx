import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ScoreBoard from '../game-components/ScoreBoard';
import { generateRandomArray, getDifficultySize, isSorted } from '../../utils/sortingAlgorithms';
import { playBubble, playSwap, playError, playTick, playSuccess } from '../../utils/soundEffects';
import { playSound, Sounds } from '../../utils/audio';
import { initADDEngine, updateDifficulty, cleanupADDEngine } from '../../utils/addEngine';
import { saveGameResult } from '../../utils/storage';
import type { Difficulty, Score } from '../../types/game.types';

interface BubbleSortLevelProps {
  onComplete: (score: Score) => void;
  onGameOver?: () => void;
  difficulty: Difficulty;
  gameMode?: 'normal' | 'add';
  playerId?: number;
  levelId?: number;
  maxTimeSeconds?: number;
}

export default function BubbleSortLevel({ onComplete, onGameOver, difficulty, gameMode = 'normal', playerId = 0, levelId = 1, maxTimeSeconds }: BubbleSortLevelProps) {
  const size = getDifficultySize(difficulty);
  const [array, setArray] = useState<number[]>(() => generateRandomArray(size, 1, 50));
  const [frozen, setFrozen] = useState<boolean[]>(new Array(size).fill(false));
  const [swaps, setSwaps] = useState(0);
  const [comparisons, setComparisons] = useState(0);
  const [time, setTime] = useState(0);
  const [lives, setLives] = useState(3);
  const [dynamicMaxTimeSeconds, setDynamicMaxTimeSeconds] = useState(maxTimeSeconds || 120);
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
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(120); // 2 minutes
  const [currentPass, setCurrentPass] = useState(0);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [timeoutProgress, setTimeoutProgress] = useState(100);
  const [timeoutDuration, setTimeoutDuration] = useState(5000); // 5 segundos para cada comparación
  const ddaAdjustmentsRef = useRef<{ speed: number; timeLimit: number; distractors: number; musicTempo: number } | null>(null);
  
  // Nuevos estados para las mejoras dinámicas
  const [bubblesFalling, setBubblesFalling] = useState(false); // Cambiar a false para mostrar inmediatamente
  const [bubbleFallProgress, setBubbleFallProgress] = useState<number[]>(new Array(size).fill(100)); // Iniciar en 100 para que estén en posición
  const [showQuestion, setShowQuestion] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const [swappingIndices, setSwappingIndices] = useState<[number, number] | null>(null);
  const [explosionParticles, setExplosionParticles] = useState<Array<{id: string; x: number; y: number; value: number}>>([]);
  const [points, setPoints] = useState(0);
  const [passCompleted, setPassCompleted] = useState(false);
  const tickSoundIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [showExtraLifeNotification, setShowExtraLifeNotification] = useState(false);

  // Inicializar DDA si está en modo 'add'
  useEffect(() => {
    if (gameMode === 'add') {
      // Inicializar el motor DDA con los datos de calibración
      const calibrationData = localStorage.getItem('calibrationData');
      if (calibrationData) {
        try {
          const data = JSON.parse(calibrationData);
          initADDEngine({ flow: data.flow });
        } catch (e) {
          initADDEngine();
        }
      } else {
        initADDEngine();
      }

      // Actualizar ajustes cada 2 segundos
      const ddaInterval = setInterval(() => {
        const result = updateDifficulty();
        if (result) {
          ddaAdjustmentsRef.current = result.adjustments;
          // Aplicar ajustes: modificar tiempo restante y duración del timeout
          // Aplicar ajustes de tiempo del DDA
          const effectiveTimeLimit = gameMode === 'add' ? dynamicMaxTimeSeconds : baseTimeRemaining;
          setTimeRemaining(prev => {
            const adjustment = result.adjustments.timeLimit - 60; // Diferencia respecto a 60s base
            const newTime = Math.max(effectiveTimeLimit * 0.3, Math.min(effectiveTimeLimit * 1.5, prev + adjustment));
            return Math.round(newTime);
          });
          setTimeoutDuration(prev => {
            const newDuration = prev * result.adjustments.speed;
            return Math.max(2000, Math.min(10000, newDuration));
          });
        }
      }, 2000);

      return () => {
        cleanupADDEngine();
        clearInterval(ddaInterval);
      };
    }
  }, [gameMode]);

  // Animación inicial: burbujas cayendo
  useEffect(() => {
    if (bubblesFalling) {
      const startTime = Date.now();
      const fallInterval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        
        setBubbleFallProgress((prev) => {
          const newProgress = prev.map((p, i) => {
            if (p >= 100) return 100;
            // Cada burbuja cae con un delay escalonado más rápido
            const delay = i * 80; // 80ms de diferencia entre cada burbuja
            const fallDuration = 600; // 600ms para completar la caída (más rápido)
            const bubbleStartTime = elapsed - delay;
            
            if (bubbleStartTime < 0) return 0;
            if (bubbleStartTime >= fallDuration) return 100;
            
            return Math.min(100, (bubbleStartTime / fallDuration) * 100);
          });
          
          // Si todas las burbujas han caído, detener la animación
          if (newProgress.every(p => p >= 100)) {
            setBubblesFalling(false);
            clearInterval(fallInterval);
          }
          
          return newProgress;
        });
      }, 16); // ~60fps
      
      return () => clearInterval(fallInterval);
    } else {
      // Si no está cayendo, asegurar que todas las burbujas estén en 100%
      setBubbleFallProgress(new Array(size).fill(100));
    }
  }, [bubblesFalling, size]);

  // Timer principal
  useEffect(() => {
    const timer = setInterval(() => {
      setTime((prev) => prev + 1);
      setTimeRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Efectos de sonido para la barra de tiempo
  useEffect(() => {
    const timePercent = (timeRemaining / 120) * 100;
    
    // Sonido de tick cuando queda 10% o menos
    if (timePercent <= 10 && timeRemaining > 0) {
      if (!tickSoundIntervalRef.current) {
        tickSoundIntervalRef.current = setInterval(() => {
          playTick();
        }, 500); // Tick cada 500ms
      }
    } else {
      if (tickSoundIntervalRef.current) {
        clearInterval(tickSoundIntervalRef.current);
        tickSoundIntervalRef.current = null;
      }
    }
    
    return () => {
      if (tickSoundIntervalRef.current) {
        clearInterval(tickSoundIntervalRef.current);
        tickSoundIntervalRef.current = null;
      }
    };
  }, [timeRemaining]);

  useEffect(() => {
    if (timeRemaining === 0 && !isSorted(array)) {
      // Time's up - game over
      if (onGameOver) {
        onGameOver();
      }
    }
  }, [timeRemaining, array, onGameOver]);

  useEffect(() => {
    if (isSorted(array) && array.length > 0) {
      const allFrozen = new Array(array.length).fill(true);
      setFrozen(allFrozen);
      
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
        algorithm: 'Bubble Sort',
        score: Math.max(100, 1500 - swaps * 10 - time * 5),
        lives,
        time,
        completed: true,
        timestamp: new Date().toISOString(),
      }).catch(err => console.error('Error saving game result:', err));
      
      onComplete(score);
    }
  }, [array, swaps, time, size, onComplete, lives, playerId, levelId]);

  // Timer para el timeout de cada comparación
  useEffect(() => {
    // SIEMPRE permitir revisar hasta el último número (sin importar la pasada)
    const nextValidPos = Math.min(currentPosition, array.length - 2);
    const maxPos = array.length - 2;
    
    if (selectedIndex === null && !showQuestion && !passCompleted && nextValidPos < maxPos && nextValidPos >= 0 && !bubblesFalling) {
      setTimeoutProgress(100);
      
      const interval = setInterval(() => {
        setTimeoutProgress((prev) => {
          const decrement = (100 / (timeoutDuration / 100));
          const newProgress = Math.max(0, prev - decrement);
          
          if (newProgress <= 0) {
            const leftIndex = nextValidPos;
            const rightIndex = nextValidPos + 1;
            
            if (rightIndex < array.length && array[leftIndex] <= array[rightIndex]) {
              setComparisons((prev) => prev + 1);
              playBubble();
              const nextPos = currentPosition + 1;
              if (nextPos > maxPos) {
                // Pasada completada
                setPassCompleted(true);
                setShowQuestion(true);
              } else {
                setCurrentPosition(nextPos);
              }
            }
            return 100;
          }
          return newProgress;
        });
      }, 100);

      return () => clearInterval(interval);
    } else {
      setTimeoutProgress(100);
    }
  }, [currentPosition, currentPass, selectedIndex, array, timeoutDuration, showQuestion, bubblesFalling, passCompleted]);

  const getNextValidPosition = (): number => {
    // SIEMPRE permitir revisar hasta el último número (sin importar la pasada)
    const maxPosition = array.length - 2;
    return Math.min(currentPosition, maxPosition);
  };

  const isValidBubbleSortComparison = (leftIndex: number, rightIndex: number): { valid: boolean; needsSwap: boolean } => {
    if (Math.abs(leftIndex - rightIndex) !== 1) return { valid: false, needsSwap: false };
    
    const expectedLeft = getNextValidPosition();
    if (Math.min(leftIndex, rightIndex) !== expectedLeft) return { valid: false, needsSwap: false };
    
    const needsSwap = array[leftIndex] > array[rightIndex];
    
    return { valid: true, needsSwap };
  };

  const advanceToNext = () => {
    const nextPos = currentPosition + 1;
    // SIEMPRE permitir revisar hasta el último número (sin importar la pasada)
    const maxPos = array.length - 2;
    
    if (nextPos > maxPos) {
      // Pasada completada - mostrar pregunta
      setPassCompleted(true);
      setShowQuestion(true);
      setTimeoutProgress(100); // Pausar el timer durante la pregunta
    } else {
      setCurrentPosition(nextPos);
    }
  };

  // Verificar si necesita otra pasada
  const needsAnotherPass = (): boolean => {
    // Verificar si hay elementos desordenados
    for (let i = 0; i < array.length - 1; i++) {
      if (array[i] > array[i + 1]) {
        return true; // Hay elementos desordenados, necesita otra pasada
      }
    }
    return false; // Está ordenado, no necesita otra pasada
  };

  const handleQuestionAnswer = async (answer: boolean) => {
    const correctAnswer = needsAnotherPass();
    
    if (answer === correctAnswer) {
      // Respuesta correcta
      setPoints((prev) => prev + 50); // Bonus por respuesta correcta
      await playBubble();
      
      if (correctAnswer) {
        // Sí necesita otra pasada - continuar
        setCurrentPass((prev) => prev + 1);
        setCurrentPosition(0);
      } else {
        // No necesita otra pasada - el array está ordenado
        // El useEffect detectará que está ordenado y completará el juego
      }
      
      setShowQuestion(false);
      setPassCompleted(false);
    } else {
      // Respuesta incorrecta - perder vida
      await playError();
      playSound(Sounds.INCORRECT);
      setTimeRemaining((prev) => Math.max(0, prev - 10)); // Restar 10 segundos
      setLives((prev) => {
        const newLives = Math.max(0, prev - 1);
        if (newLives === 0 && onGameOver) {
          setTimeout(() => onGameOver(), 500);
        }
        return newLives;
      });
      
      // Si dijo "No" pero aún necesita pasada, continuar de todas formas
      if (!answer && correctAnswer) {
        setCurrentPass((prev) => prev + 1);
        setCurrentPosition(0);
      }
      
      setShowQuestion(false);
      setPassCompleted(false);
    }
  };

  const handleNext = async () => {
    const nextValidPos = getNextValidPosition();
    const leftIndex = nextValidPos;
    const rightIndex = nextValidPos + 1;
    
    if (rightIndex >= array.length) return;
    
    setTimeoutProgress(100);
    
    // Verificar si están en orden
    const isCorrect = array[leftIndex] <= array[rightIndex];
    
    if (isCorrect) {
      // Correcto - elementos están en orden, avanzar
      setComparisons((prev) => prev + 1);
      await playBubble();
      await playSuccess();
      playSound(Sounds.CORRECT);
      advanceToNext();
      setSelectedIndex(null);
    } else {
      // Error - elementos NO están en orden, pero PERMITIR avanzar con error y perder vida
      await playError();
      playSound(Sounds.INCORRECT);
      setLives((prev) => {
        const newLives = Math.max(0, prev - 1);
        if (newLives === 0 && onGameOver) {
          setTimeout(() => onGameOver(), 500);
        }
        return newLives;
      });
      // Avanzar de todas formas
      advanceToNext();
      setSelectedIndex(null);
    }
  };

  const performSwap = async (leftIndex: number, rightIndex: number, isCorrect: boolean = true) => {
    setIsSwapping(true);
    setSwappingIndices([leftIndex, rightIndex]);
    
    // Si es incorrecto, quitar vida inmediatamente
    if (!isCorrect) {
      setLives((prev) => {
        const newLives = Math.max(0, prev - 1);
        if (newLives === 0 && onGameOver) {
          setTimeout(() => onGameOver(), 500);
        }
        return newLives;
      });
      await playError();
      playSound(Sounds.INCORRECT);
    }
    
    // Crear partículas de explosión
    const leftValue = array[leftIndex];
    const rightValue = array[rightIndex];
    const particles = [
      { id: `particle-${leftIndex}-${Date.now()}`, x: leftIndex, y: 0, value: leftValue },
      { id: `particle-${rightIndex}-${Date.now()}`, x: rightIndex, y: 0, value: rightValue },
    ];
    setExplosionParticles(particles);
    
    await playSwap();
    
    // Esperar un poco para la explosión
    setTimeout(() => {
      // Cambiar el array después de la explosión
      const newArray = [...array];
      [newArray[leftIndex], newArray[rightIndex]] = [newArray[rightIndex], newArray[leftIndex]];
      setArray(newArray);
      setSwaps((prev) => prev + 1);
      if (isCorrect) {
        setPoints((prev) => prev + 20);
      }
      
      // Limpiar partículas y continuar
      setTimeout(() => {
        setExplosionParticles([]);
        setIsSwapping(false);
        setSwappingIndices(null);
        if (isCorrect) {
          advanceToNext();
          playSuccess();
          playSound(Sounds.CORRECT);
        }
      }, 300);
    }, 400); // Duración de la explosión
  };

  const handleBubbleClick = async (index: number) => {
    if (frozen[index] || showQuestion || isSwapping) return;

    setTimeoutProgress(100);

    if (selectedIndex === null) {
      const nextValidPos = getNextValidPosition();
      if (index === nextValidPos || index === nextValidPos + 1) {
        setSelectedIndex(index);
        await playBubble();
      } else {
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
    } else if (selectedIndex === index) {
      setSelectedIndex(null);
    } else {
      const leftIndex = Math.min(selectedIndex, index);
      const rightIndex = Math.max(selectedIndex, index);
      
      // Verificar si son elementos adyacentes
      if (Math.abs(leftIndex - rightIndex) !== 1) {
        await playError();
        playSound(Sounds.INCORRECT);
        setLives((prev) => {
          const newLives = Math.max(0, prev - 1);
          if (newLives === 0 && onGameOver) {
            setTimeout(() => onGameOver(), 500);
          }
          return newLives;
        });
        setSelectedIndex(null);
        return;
      }
      
      const validation = isValidBubbleSortComparison(leftIndex, rightIndex);
      const needsSwap = array[leftIndex] > array[rightIndex];
      
      // SIEMPRE PERMITIR el intercambio si son adyacentes, pero sonar error si es incorrecto
      if (needsSwap) {
        // Hay que intercambiar (mayor primero, menor después)
        if (validation.valid && validation.needsSwap) {
          // Intercambio correcto y necesario
          setComparisons((prev) => prev + 1);
          await performSwap(leftIndex, rightIndex, true);
        } else {
          // Intercambio incorrecto (no es el momento correcto o posición incorrecta) - PERMITIR pero con error y perder vida
          await performSwap(leftIndex, rightIndex, false);
        }
      } else {
        // No necesita intercambio (ya están en orden) - PERMITIR intercambio pero con error y perder vida
          await performSwap(leftIndex, rightIndex, false);
      }
      setSelectedIndex(null);
    }
  };

  // Color base para las burbujas
  const getBubbleColor = () => {
    return 'from-bubble-light to-bubble-dark';
  };

  const nextValidPos = getNextValidPosition();
  // SIEMPRE permitir revisar hasta el último número (sin importar la pasada)
  const maxPos = array.length - 2;

  return (
    <div className="bubble-level-bg">
      {/* Burbujas decorativas de fondo */}
      <div className="bubble-level-decor bubble-level-decor--large" style={{ top: '15%', left: '8%' }} />
      <div className="bubble-level-decor bubble-level-decor--medium" style={{ top: '30%', right: '14%' }} />
      <div className="bubble-level-decor bubble-level-decor--small" style={{ top: '60%', left: '18%' }} />
      <div className="bubble-level-decor bubble-level-decor--small" style={{ top: '65%', right: '22%' }} />
      <div className="bubble-level-floor" />

      <div className="relative max-w-5xl mx-auto pt-24 pb-10 px-4">
      {/* Banner nivel */}
      <div className="text-center mb-6">
        <h2 className="bubble-level-banner mb-2">Nivel 1: Burbujas Flotantes</h2>
        <p className="text-cyan-100/90 text-base max-w-2xl mx-auto leading-relaxed">
          En el fondo del mar, las burbujas suben intercambiándose. Compara cada par y, si están desordenadas, intercámbialas para que las más grandes lleguen arriba.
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
        swaps={swaps}
        lives={lives}
      />

      <div className="glass rounded-3xl p-6 mb-6 bg-gradient-to-b from-sky-900/70 via-sky-950/80 to-slate-950/80 border border-cyan-400/30 shadow-2xl shadow-cyan-500/20">
        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <div className="flex-1"></div>
            <div className="text-center flex-1">
              <p className="text-yellow-300 text-2xl font-bold">{points}</p>
              <p className="text-white/80 text-sm font-medium">Puntos</p>
            </div>
            <div className="text-right flex-1">
              <p className="text-white text-lg">Pasada: {currentPass + 1}</p>
            </div>
          </div>
        </div>

        {/* Pregunta interactiva al final de cada pasada */}
        {showQuestion && passCompleted && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="mb-6 p-6 bg-gradient-to-br from-blue-500/30 to-purple-500/30 border-2 border-blue-400 rounded-xl shadow-lg"
          >
            <div className="text-center mb-4">
              <p className="text-white text-xl font-bold mb-2">
                🎯 Pasada {currentPass + 1} Completada
              </p>
              <p className="text-white text-lg font-semibold mb-4">
                ¿Necesitamos otra pasada para ordenar completamente la lista?
              </p>
              <p className="text-yellow-300 text-base mb-4">
                Analiza si quedaron elementos desordenados en el array
              </p>
            </div>
            <div className="flex justify-center gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleQuestionAnswer(true)}
                className="px-8 py-4 bg-green-500 hover:bg-green-600 text-white rounded-lg font-bold text-lg shadow-lg"
              >
                ✔ Sí
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleQuestionAnswer(false)}
                className="px-8 py-4 bg-red-500 hover:bg-red-600 text-white rounded-lg font-bold text-lg shadow-lg"
              >
                ✖ No
              </motion.button>
            </div>
          </motion.div>
        )}

        <div className="flex flex-wrap justify-center gap-4 relative pb-8 min-h-[220px] overflow-hidden">
          {/* Partículas de explosión */}
          <AnimatePresence>
            {explosionParticles.map((particle) => (
              <motion.div
                key={particle.id}
                initial={{ 
                  scale: 1,
                  opacity: 1,
                  x: 0,
                  y: 0,
                  rotate: 0
                }}
                animate={{ 
                  scale: [1, 1.5, 0],
                  opacity: [1, 0.8, 0],
                  x: (Math.random() - 0.5) * 200,
                  y: (Math.random() - 0.5) * 200,
                  rotate: 360
                }}
                exit={{ opacity: 0, scale: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="absolute w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg pointer-events-none z-50"
                style={{
                  left: `calc(${(particle.x * (64 + 16))}px + 32px)`,
                  top: '50%',
                  background: 'radial-gradient(circle, rgba(255,100,100,0.9) 0%, rgba(255,200,0,0.9) 50%, rgba(255,255,255,0.9) 100%)',
                  boxShadow: '0 0 30px rgba(255, 200, 0, 1), 0 0 60px rgba(255, 255, 255, 0.8)'
                }}
              >
                {particle.value}
              </motion.div>
            ))}
          </AnimatePresence>
          
          <AnimatePresence>
            {array.map((value, index) => {
              const nextPos = getNextValidPosition();
              // Incluir la última comparación (cuando nextPos === maxPos)
              const isNextPair = (index === nextPos || index === nextPos + 1) && selectedIndex === null && nextPos <= maxPos && !showQuestion && !bubblesFalling;
              const isLeftOfPair = index === nextPos && isNextPair;
              const isSwappingThis = swappingIndices && (index === swappingIndices[0] || index === swappingIndices[1]);
              
              // Calcular posición Y para la animación de caída
              // Cuando progress es 0, la burbuja está arriba (y negativo)
              // Cuando progress es 100, la burbuja está en su posición final (y = 0)
              const fallDistance = 250; // Distancia que cae la burbuja
              const currentY = bubblesFalling 
                ? -fallDistance + (bubbleFallProgress[index] / 100) * fallDistance 
                : 0;
              
              return (
                <div key={`bubble-wrapper-${index}`} className="relative">
                  {/* Barra roja de timeout */}
                  {isLeftOfPair && !showQuestion && (
                    <motion.div
                      key={`timeout-bar-${index}`}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute -top-8 left-1/2 transform -translate-x-1/2 z-10"
                      style={{ width: '128px' }}
                    >
                      <div className="w-full h-2 bg-red-500/50 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-red-600 rounded-full"
                          initial={{ width: '100%' }}
                          animate={{ width: `${timeoutProgress}%` }}
                          transition={{ duration: 0.1 }}
                        />
                      </div>
                    </motion.div>
                  )}
                  
              <motion.button
                key={`bubble-${index}`}
                    initial={bubblesFalling ? { 
                      scale: 0.8, 
                      y: -250,
                      rotate: 180,
                      opacity: 0
                    } : {
                      scale: 1,
                      y: 0,
                      rotate: 0,
                      opacity: 1
                    }}
                animate={{ 
                      scale: isSwappingThis ? [1, 2, 0] : 1, 
                      y: frozen[index] ? -20 : currentY,
                      rotate: bubblesFalling ? (bubbleFallProgress[index] < 100 ? 180 - (bubbleFallProgress[index] / 100) * 180 : 0) : (isSwappingThis ? [0, 360, 720] : 0),
                      opacity: bubblesFalling ? Math.min(1, bubbleFallProgress[index] / 10) : (isSwappingThis ? [1, 0.5, 0] : 1),
                      x: 0, // Ya no se mueven en x
                  boxShadow: frozen[index] 
                    ? '0 0 20px rgba(255, 215, 0, 0.8)' 
                        : isSwappingThis
                        ? ['0 0 20px rgba(255, 100, 100, 0.8)', '0 0 40px rgba(255, 200, 0, 1)', '0 0 60px rgba(255, 255, 255, 1)']
                    : selectedIndex === index
                    ? '0 0 15px rgba(59, 130, 246, 0.8)'
                    : 'none',
                }}
                    transition={isSwappingThis ? {
                      scale: { duration: 0.4, times: [0, 0.5, 1] },
                      rotate: { duration: 0.4 },
                      opacity: { duration: 0.4, times: [0, 0.5, 1] },
                      boxShadow: { duration: 0.4 }
                    } : bubblesFalling ? {
                      y: { type: "spring", stiffness: 100, damping: 15 },
                      rotate: { duration: 0.4 },
                      opacity: { duration: 0.2 }
                    } : {
                      duration: 0.3
                    }}
                    exit={{ scale: 0, opacity: 0 }}
                    whileHover={!frozen[index] && !showQuestion && !bubblesFalling ? { scale: 1.1 } : {}}
                    whileTap={!frozen[index] && !showQuestion && !bubblesFalling ? { scale: 0.95 } : {}}
                onClick={() => handleBubbleClick(index)}
                    disabled={frozen[index] || showQuestion || isSwapping || bubblesFalling}
                className={`
                      w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg relative
                      transition-all duration-300 border border-cyan-200/40
                  ${frozen[index] 
                    ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 cursor-not-allowed' 
                    : selectedIndex === index
                    ? 'bg-gradient-to-br from-blue-400 to-blue-600'
                        : isNextPair
                    ? 'bg-gradient-to-br from-green-400 to-green-600 ring-2 ring-green-300'
                        : `bg-gradient-to-br ${getBubbleColor()} hover:from-bubble-medium hover:to-bubble-dark opacity-50`
                  }
                `}
              >
                {value}
              </motion.button>
                </div>
              );
            })}
          </AnimatePresence>
        </div>

        <div className="mt-6 text-center">
          {!showQuestion && (
          <p className="text-white/80 text-base mb-3">
            {selectedIndex !== null 
              ? `Selecciona la otra burbuja para comparar e intercambiar`
              : (() => {
                  const nextPos = getNextValidPosition();
                    // SIEMPRE permitir revisar hasta el último número (sin importar la pasada)
                    if (nextPos < array.length - 2) {
                  const leftVal = array[nextPos];
                  const rightVal = array[nextPos + 1];
                  return `Compara posición ${nextPos + 1} (${leftVal}) y ${nextPos + 2} (${rightVal})`
                    }
                    return '¡Sigue ordenando!'
                })()
            }
          </p>
          )}
          
            {selectedIndex === null && !showQuestion && nextValidPos <= maxPos && !bubblesFalling && (
            <div className="flex flex-col items-center gap-3">
              <motion.button
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleNext}
                className="px-8 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors shadow-lg"
              >
                Intercambio →
              </motion.button>
              <p className="text-yellow-300 text-sm max-w-md">
                💡 Compara las burbujas verdes. Si están en orden, presiona "Intercambio". Si no, intercámbialas primero.
              </p>
            </div>
          )}
          
        </div>
      </div>
      </div>
    </div>
  );
}

