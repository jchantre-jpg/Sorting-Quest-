import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import Tutorial from './Tutorial';
import BubbleSortLevel from '../levels/BubbleSortLevel';
import InsertionSortLevel from '../levels/InsertionSortLevel';
import SelectionSortLevel from '../levels/SelectionSortLevel';
import QuickSortLevel from '../levels/QuickSortLevel';
import MergeSortLevel from '../levels/MergeSortLevel';
import ShellSortLevel from '../levels/ShellSortLevel';
import type { Score, Difficulty } from '../../types/game.types';
import { calculateStars } from '../../utils/gameLogic';
import { playComplete } from '../../utils/soundEffects';
import { saveGameResult } from '../../utils/storage';
import { getCurrentBPM, getIsConnected } from '../../utils/polarConnect';
import { updateDifficulty, initADDEngine, cleanupADDEngine } from '../../utils/addEngine';
import { playMusicByState, playMusic, Music, stopMusic } from '../../utils/audio';
import { savePhysiologicalData } from '../../utils/syncStorage';
import { urlBadgeNivel } from '../../utils/badgeUrls';

interface GameLevelContainerProps {
  levelId: number;
  difficulty: Difficulty;
  gameMode?: 'normal' | 'add';
  onComplete: (levelId: number, score: Score) => void;
  onNextLevel: () => void;
  onGameOver: (levelId: number) => void;
}

const TUTORIALS: Record<number, { title: string; description: string; steps: string[]; code?: string }> = {
  1: {
    title: 'Bubble Sort - Burbujas Flotantes',
    description: 'En el fondo del mar, las burbujas suben intercambiándose. Compara cada par de burbujas vecinas y, si están desordenadas, intercámbialas para que las más grandes lleguen arriba.',
    steps: [
      'Observa el par de burbujas resaltado en verde: son los vecinos que debes comparar',
      'Si la burbuja de la izquierda es mayor, haz clic en ambas para intercambiarlas',
      'Al final de cada pasada, responde si necesitas otra pasada para ordenar todo',
      'Repite hasta que todas las burbujas floten en el orden correcto',
    ],
    code: `// Bubble Sort: recorre el arreglo haciendo "pasadas" y cambiando vecinos desordenados
function bubbleSort(array) {
  const n = array.length;

  // Recorremos el arreglo varias veces
  for (let pass = 0; pass < n - 1; pass++) {
    let swapped = false; // marca si hubo algún intercambio en esta pasada

    // Comparamos cada par de vecinos: posición i y i + 1
    for (let i = 0; i < n - 1 - pass; i++) {
      // Si el de la izquierda es mayor que el de la derecha, los intercambiamos
      if (array[i] > array[i + 1]) {
        const temp = array[i];
        array[i] = array[i + 1];
        array[i + 1] = temp;
        swapped = true;
      }
    }

    // Si en una pasada completa no hubo intercambios, el arreglo ya está ordenado
    if (!swapped) break;
  }

  return array; // devolvemos el arreglo ordenado
}`,
  },
  2: {
    title: 'Insertion Sort - Cartas en la Mano',
    description: 'En el reino de las cartas mágicas, cada carta debe encontrar su lugar. Toma la carta activa y colócala entre las ya ordenadas, como cuando organizas tu mano en un juego.',
    steps: [
      'Toma la carta resaltada en verde de la mano desordenada',
      'Arrástrala hacia la mesa de cartas ordenadas',
      'Colócala en su posición correcta (entre las menores y las mayores)',
      'Repite hasta que todas las cartas queden ordenadas en la mesa',
    ],
    code: `// Insertion Sort: inserta cada elemento en su posición correcta de izquierda a derecha
function insertionSort(array) {
  // Empezamos desde el segundo elemento (i = 1)
  for (let i = 1; i < array.length; i++) {
    const key = array[i];   // carta actual que queremos colocar
    let j = i - 1;          // índice que recorre la parte ya ordenada

    // Mientras haya elementos mayores a "key" a la izquierda, los movemos una posición a la derecha
    while (j >= 0 && array[j] > key) {
      array[j + 1] = array[j];
      j = j - 1;
    }

    // Insertamos "key" en el hueco que quedó libre
    array[j + 1] = key;
  }

  return array; // arreglo ordenado
}`,
  },
  3: {
    title: 'Selection Sort - El Cazador de Tesoros',
    description: 'En la cueva del tesoro, cada ronda debes encontrar la gema más pequeña entre las que brillan. Selecciónala y colócala en el cofre de las ya ordenadas.',
    steps: [
      'Busca la gema de menor valor entre las que aún no están en el cofre',
      'Haz clic en la gema más pequeña para seleccionarla como tesoro',
      'Haz clic en la posición indicada (primera no ordenada) para intercambiarlas',
      'Repite hasta guardar todas las gemas en el cofre en orden',
    ],
    code: `// Selection Sort: en cada ronda busca el mínimo y lo pone al inicio de la parte no ordenada
function selectionSort(array) {
  // i marca el inicio de la parte no ordenada
  for (let i = 0; i < array.length - 1; i++) {
    let minIndex = i; // asumimos que el mínimo está en i

    // Buscamos el valor más pequeño desde i+1 hasta el final
    for (let j = i + 1; j < array.length; j++) {
      if (array[j] < array[minIndex]) {
        minIndex = j; // encontramos un nuevo mínimo
      }
    }

    // Si el mínimo no está ya en i, intercambiamos
    if (minIndex !== i) {
      const temp = array[i];
      array[i] = array[minIndex];
      array[minIndex] = temp;
    }
  }

  return array; // arreglo ordenado
}`,
  },
  4: {
    title: 'Quick Sort - El Guerrero Dividiendo',
    description: 'En el campo de batalla, la estrategia es dividir y vencer. Elige un pivote (tu vara de poder) y coloca los elementos menores a la izquierda y los mayores a la derecha.',
    steps: [
      'Toca cualquier número para elegirlo como pivote (como la vara brillante del guerrero)',
      'Arrastra los elementos MENORES al pivote a la zona izquierda (ejército oscuro)',
      'Arrastra los elementos MAYORES o IGUALES al pivote a la zona derecha (ejército dorado)',
      'Cuando todos estén colocados en sus zonas, la partición de ese grupo estará completa',
      'El proceso se repite automáticamente con cada grupo hasta ordenar todo',
    ],
    code: `// Quick Sort: elige un pivote y separa menores a la izquierda y mayores/iguales a la derecha
function quickSort(array, low = 0, high = array.length - 1) {
  // Caso base: segmento de tamaño 0 o 1 ya está ordenado
  if (low < high) {
    // Particionamos el segmento y obtenemos la posición final del pivote
    const pivotIndex = partition(array, low, high);
    // Ordenamos recursivamente la parte izquierda del pivote
    quickSort(array, low, pivotIndex - 1);
    // Ordenamos recursivamente la parte derecha del pivote
    quickSort(array, pivotIndex + 1, high);
  }
  return array;
}

// Coloca el pivote en su posición correcta y devuelve su índice final
function partition(array, low, high) {
  const pivot = array[high]; // elegimos el último elemento como pivote
  let i = low - 1;           // i marcará la frontera de los menores que el pivote

  // Recorremos todos los elementos antes del pivote
  for (let j = low; j < high; j++) {
    if (array[j] <= pivot) { // si el elemento es menor o igual al pivote
      i++;
      // lo movemos a la zona de los menores (intercambio con posición i)
      const temp = array[i];
      array[i] = array[j];
      array[j] = temp;
    }
  }

  // Finalmente colocamos el pivote justo después de los menores
  const temp = array[i + 1];
  array[i + 1] = array[high];
  array[high] = temp;

  return i + 1; // índice final del pivote
}`,
  },
  5: {
    title: 'Merge Sort - El Constructor de Torres',
    description: 'La ciudad de construcción te espera. Divide los bloques en mitades, ordena cada mitad y fusiona las partes ordenadas comparando elementos. La belleza está en cómo se combinan en un todo perfecto.',
    steps: [
      'Selecciona dos bloques ADYACENTES del mismo tamaño (las torres de esmeralda)',
      'Haz clic en el segundo bloque para comenzar la fusión',
      'Elige siempre el MENOR valor disponible en la plataforma de fusión',
      'Repite hasta fusionar todos los valores de ese par de bloques',
      'Continúa fusionando bloques hasta tener una sola torre ordenada',
    ],
    code: `// Merge Sort: divide el arreglo y luego combina (merge) subarreglos ordenados
function mergeSort(array) {
  // Caso base: un solo elemento ya está ordenado
  if (array.length <= 1) return array;

  // 1) Dividimos el arreglo en dos mitades
  const mid = Math.floor(array.length / 2);
  const left = mergeSort(array.slice(0, mid));  // ordenamos recursivamente la mitad izquierda
  const right = mergeSort(array.slice(mid));    // ordenamos recursivamente la mitad derecha

  // 2) Combinamos ambas mitades ordenadas en un solo arreglo ordenado
  return merge(left, right);
}

// Combina dos arreglos ORDENADOS (left y right) en uno solo ordenado
function merge(left, right) {
  const result = [];
  let i = 0; // índice para left
  let j = 0; // índice para right

  // Mientras ambos tengan elementos
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) {
      // Tomamos el menor de los dos y avanzamos en left
      result.push(left[i]);
      i++;
    } else {
      // Tomamos el menor de los dos y avanzamos en right
      result.push(right[j]);
      j++;
    }
  }

  // Si aún quedan elementos en left o right, los concatenamos al final
  return result
    .concat(left.slice(i))
    .concat(right.slice(j));
}`,
  },
  6: {
    title: 'Shell Sort - Saltos en el Espacio',
    description: 'El vacío cuántico es tu último desafío. Ordena usando intervalos que se reducen gradualmente: saltos grandes primero, luego pequeños. Cada reducción acerca los elementos a sus posiciones finales.',
    steps: [
      'Observa el gap actual: ese es el salto con el que te mueves por el espacio',
      'El fragmento resaltado en cian es el que vas a reubicar con el salto actual',
      'Compara ese fragmento con el que está a "gap" posiciones a la izquierda (resaltado en rosa)',
      'Si el de la izquierda es MAYOR, presiona "Mover a la izquierda" para desplazarlo',
      'Cuando el fragmento ya esté en su lugar correcto, presiona "Siguiente comparación"',
      'El gap se reduce gradualmente; repite hasta que todos los fragmentos estén ordenados',
    ],
    code: `// Shell Sort: versión mejorada de Insertion Sort usando saltos (gaps) grandes primero
function shellSort(array) {
  // Empezamos con un gap grande y lo vamos reduciendo
  let gap = Math.floor(array.length / 2);

  while (gap > 0) {
    // Recorremos el arreglo aplicando insertion sort pero con saltos de tamaño "gap"
    for (let i = gap; i < array.length; i++) {
      const temp = array[i]; // elemento que queremos insertar
      let j = i;

      // Desplazamos hacia la derecha los elementos que sean mayores que temp
      // pero comparando posiciones separadas por "gap"
      while (j >= gap && array[j - gap] > temp) {
        array[j] = array[j - gap];
        j = j - gap;
      }

      // Colocamos temp en su posición correcta dentro de este subarreglo por gaps
      array[j] = temp;
    }

    // Reducimos el gap (hasta llegar a 1, que es un insertion sort normal)
    gap = Math.floor(gap / 2);
  }

  return array; // arreglo ordenado
}`,
  },
};

// Tiempo máximo (en segundos) para completar cada nivel
const LEVEL_TIME_LIMITS: Record<number, number> = {
  1: 105,  // Bubble Sort: 1:45 minutos
  2: 50,   // Insertion Sort: 50 segundos
  3: 50,   // Selection Sort: 50 segundos
  4: 50,   // Quick Sort: 50 segundos
  5: 60,   // Merge Sort: 60 segundos (1 minuto)
  6: 75,   // Shell Sort: 75 segundos (1:15 minutos)
};

const ADD_STATE_LABELS: Record<number, string> = {
  0: 'Aburrido',
  1: 'Flow',
  2: 'Estresado',
};

export default function GameLevelContainer({ levelId, difficulty, gameMode = 'normal', onComplete, onNextLevel, onGameOver }: GameLevelContainerProps) {
  const [showTutorial, setShowTutorial] = useState(true);
  const [gameComplete, setGameComplete] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [finalScore, setFinalScore] = useState<Score | null>(null);
  const [addBPM, setAddBPM] = useState<number>(0);
  const [addStateLabel, setAddStateLabel] = useState<string>('--');
  
  // Obtener playerId del localStorage
  const playerId = (() => {
    try {
      const playerData = JSON.parse(localStorage.getItem('playerData') || '{}');
      return playerData.id || 0;
    } catch {
      return 0;
    }
  })();

  // Resetear estado cuando cambia el levelId
  useEffect(() => {
    setShowTutorial(true);
    setGameComplete(false);
    setGameOver(false);
    setFinalScore(null);
  }, [levelId]);

  // Estado para tracking de vidas y flow state
  const livesRef = useRef<number>(3);
  const lastExtraLifeTimeRef = useRef<number>(0);
  const currentFlowStateRef = useRef<number>(1); // 0=bored, 1=flow, 2=stressed
  const lastExtraTimeRef = useRef<number>(0); // Para evitar dar tiempo extra muy seguido
  const dynamicTimeLimitRef = useRef<number>(LEVEL_TIME_LIMITS[levelId]); // Tiempo límite dinámico ajustado por DDA

  // Inicializar motor ADD si es modo ADD (solo una vez, en el primer nivel)
  useEffect(() => {
    if (gameMode === 'add') {
      // Obtener datos de calibración del localStorage
      try {
        const playerData = JSON.parse(localStorage.getItem('playerData') || '{}');
        if (playerData.flow || playerData.fCmin || playerData.fCmax) {
          initADDEngine({
            flow: playerData.flow,
            fCmin: playerData.fCmin,
            fCmax: playerData.fCmax
          });
          console.log('🎮 Motor ADD inicializado con calibración:', {
            flow: playerData.flow,
            fCmin: playerData.fCmin,
            fCmax: playerData.fCmax
          });
        }
      } catch (error) {
        console.warn('Error inicializando motor ADD:', error);
      }
    } else {
      // Modo normal: reproducir música normal
      playMusic(Music.GAME, true);
    }

    return () => {
      if (gameMode === 'add') {
        cleanupADDEngine();
      } else {
        stopMusic();
      }
    };
  }, [gameMode]);

  // Reset display ADD cuando no está en modo ADD
  useEffect(() => {
    if (gameMode !== 'add') {
      setAddBPM(0);
      setAddStateLabel('--');
    }
  }, [gameMode]);

  // Monitoreo continuo de flow state durante TODOS los niveles (solo modo ADD)
  useEffect(() => {
    if (gameMode !== 'add' || !getIsConnected()) {
      return;
    }

    // Inicializar tiempo límite dinámico con el valor base del nivel
    dynamicTimeLimitRef.current = LEVEL_TIME_LIMITS[levelId];

    // Iniciar música base
    playMusic(Music.FLOW_BALANCED, true);

    // Monitorear BPM cada 2 segundos y ajustar música/estado
    const flowMonitor = setInterval(async () => {
      const bpm = getCurrentBPM();
      
      if (bpm > 0) {
        setAddBPM(bpm);
        // Obtener el estado del motor ADD
        const addResult = updateDifficulty();
        
        if (addResult) {
          const state = addResult.state;
          currentFlowStateRef.current = state;
          setAddStateLabel(ADD_STATE_LABELS[state] ?? '--');
          
          // Cambiar música según el estado
          if (state === 0) {
            playMusicByState('bored'); // Aburrido: música animada
          } else if (state === 1) {
            playMusicByState('flow'); // Flow: música intermedia
          } else if (state === 2) {
            playMusicByState('stressed'); // Estresado: música relajante
          }
          
          // Aplicar ajustes de dificultad del DDA para facilitar el éxito cuando está estresado
          // Cuando está estresado, aumentar el tiempo límite dinámicamente
          const adjustments = addResult.adjustments;
          const baseTimeLimit = LEVEL_TIME_LIMITS[levelId];
          
          if (state === 2) {
            // Estresado: aumentar tiempo límite (hacer el juego más fácil)
            // El DDA ya calcula timeLimit, pero lo ajustamos más si está muy estresado
            const adjustedTimeLimit = Math.max(
              baseTimeLimit,
              baseTimeLimit + Math.round(adjustments.timeLimit - 60) // Agregar tiempo extra basado en el ajuste del DDA
            );
            dynamicTimeLimitRef.current = Math.min(adjustedTimeLimit, baseTimeLimit * 1.5); // Máximo 50% más tiempo
            
            console.log(`⏱️ DDA: Jugador estresado - Aumentando tiempo límite a ${dynamicTimeLimitRef.current}s (base: ${baseTimeLimit}s)`);
            
            // Notificar a los niveles sobre el nuevo tiempo límite
            window.dispatchEvent(new CustomEvent('timeLimitUpdated', {
              detail: { newTimeLimit: dynamicTimeLimitRef.current, reason: 'estresado' }
            }));
          } else if (state === 0) {
            // Aburrido: mantener o reducir ligeramente el tiempo (aumentar dificultad)
            dynamicTimeLimitRef.current = Math.max(
              baseTimeLimit * 0.9, // Reducir hasta 10%
              baseTimeLimit + Math.round(adjustments.timeLimit - 60)
            );
            
            window.dispatchEvent(new CustomEvent('timeLimitUpdated', {
              detail: { newTimeLimit: dynamicTimeLimitRef.current, reason: 'aburrido' }
            }));
          } else {
            // Flow: mantener tiempo base con ajustes del DDA
            dynamicTimeLimitRef.current = Math.max(
              baseTimeLimit * 0.95,
              baseTimeLimit + Math.round(adjustments.timeLimit - 60)
            );
          }
          
          // Guardar datos fisiológicos
          try {
            await savePhysiologicalData({
              playerId,
              timestamp: new Date().toISOString(),
              bpm,
              state: state === 0 ? 'aburrido' : state === 1 ? 'flow' : 'estresado',
              level: levelId
            });
          } catch (err) {
            console.warn('Error guardando datos fisiológicos:', err);
          }
        }
      }
    }, 2000);

    return () => {
      clearInterval(flowMonitor);
    };
  }, [gameMode, levelId, playerId]);

  // Sistema de tiempo extra de emergencia: si está estresado y le falta mucho tiempo
  useEffect(() => {
    if (gameMode !== 'add' || !getIsConnected()) {
      return;
    }

    const emergencyTimeCheck = setInterval(() => {
      const state = currentFlowStateRef.current;
      const now = Date.now();
      
      // Si está estresado y han pasado al menos 15 segundos desde la última vez que se dio tiempo extra
      if (state === 2 && (now - lastExtraTimeRef.current) > 15000) {
        // Obtener información del tiempo actual del nivel a través de un evento
        window.dispatchEvent(new CustomEvent('checkTimeEmergency', {
          detail: { 
            currentTimeLimit: dynamicTimeLimitRef.current,
            baseTimeLimit: LEVEL_TIME_LIMITS[levelId]
          }
        }));
        
        lastExtraTimeRef.current = now;
      }
    }, 5000); // Verificar cada 5 segundos

    return () => {
      clearInterval(emergencyTimeCheck);
    };
  }, [gameMode, levelId]);

  // Resetear tiempo límite dinámico cuando cambia el nivel
  useEffect(() => {
    dynamicTimeLimitRef.current = LEVEL_TIME_LIMITS[levelId];
    lastExtraTimeRef.current = 0;
  }, [levelId]);

  // Escuchar eventos de cambios de vidas desde los niveles
  useEffect(() => {
    const handleLivesUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ lives: number }>;
      if (customEvent.detail) {
        livesRef.current = customEvent.detail.lives;
      }
    };

    window.addEventListener('livesUpdated', handleLivesUpdate as EventListener);
    
    return () => {
      window.removeEventListener('livesUpdated', handleLivesUpdate as EventListener);
    };
  }, []);

  // Sistema de vida extra: si está estresado (state=2) y tiene 1 vida, darle vida extra
  // Funciona en TODOS los niveles (1-6) cuando está en modo ADD
  useEffect(() => {
    if (gameMode !== 'add' || !getIsConnected()) {
      return;
    }

    // Resetear el timer de vida extra al cambiar de nivel
    lastExtraLifeTimeRef.current = 0;

    const extraLifeCheck = setInterval(() => {
      const state = currentFlowStateRef.current;
      const currentLives = livesRef.current;
      
      // Si está estresado (state=2) y tiene solo 1 vida, darle vida extra
      // Pero solo una vez cada 30 segundos para evitar spam
      const now = Date.now();
      if (state === 2 && currentLives === 1 && (now - lastExtraLifeTimeRef.current) > 30000) {
        livesRef.current = 2;
        lastExtraLifeTimeRef.current = now;
        console.log(`💚 Vida extra otorgada en Nivel ${levelId}: El jugador estaba estresado con 1 vida`);
        
        // Notificar al nivel para actualizar las vidas y mostrar notificación
        window.dispatchEvent(new CustomEvent('extraLifeGranted', { 
          detail: { 
            newLives: 2,
            reason: 'estresado',
            levelId: levelId
          } 
        }));
        
        // Mostrar notificación visual global
        window.dispatchEvent(new CustomEvent('showExtraLifeNotification', {
          detail: { message: `💚 Vida extra otorgada (Nivel ${levelId}) - Estabas muy estresado` }
        }));
      }
    }, 5000); // Verificar cada 5 segundos

    return () => {
      clearInterval(extraLifeCheck);
    };
  }, [gameMode, levelId]); // Incluir levelId para reiniciar cuando cambia de nivel

  const handleGameComplete = async (score: Score) => {
    setGameComplete(true);
    // Calcular estrellas basadas en vidas: 3 vidas = 3 estrellas, 2 vidas = 2 estrellas, 1 vida = 1 estrella
    const stars = calculateStars(score, difficulty);
    const scoreWithStars = { ...score, stars };
    setFinalScore(scoreWithStars);
    await playComplete();
    
    // Mapeo de algoritmos por nivel
    const algorithmNames: Record<number, string> = {
      1: 'Bubble Sort',
      2: 'Insertion Sort',
      3: 'Selection Sort',
      4: 'Quick Sort',
      5: 'Merge Sort',
      6: 'Shell Sort'
    };
    
    // Guardar resultado con estrellas
    try {
      await saveGameResult({
        playerId,
        level: levelId,
        algorithm: algorithmNames[levelId] || `Nivel ${levelId}`,
        score: Math.max(100, 1500 - (score.moves || 0) * 10 - score.time * 5),
        lives: score.lives || 3,
        time: score.time,
        completed: true,
        stars: stars,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Error saving game result with stars:', err);
    }
    
    // Call onComplete with the score
    onComplete(levelId, scoreWithStars);
  };

  const handleGameOverCallback = async () => {
    setGameOver(true);
    
    // Mapeo de algoritmos por nivel
    const algorithmNames: Record<number, string> = {
      1: 'Bubble Sort',
      2: 'Insertion Sort',
      3: 'Selection Sort',
      4: 'Quick Sort',
      5: 'Merge Sort',
      6: 'Shell Sort'
    };
    
    // Guardar intento fallido para contar intentos
    try {
      await saveGameResult({
        playerId,
        level: levelId,
        algorithm: algorithmNames[levelId] || `Nivel ${levelId}`,
        score: 0,
        lives: 0,
        time: 0,
        completed: false,
        stars: 0,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Error saving failed attempt:', err);
    }
    
    onGameOver(levelId);
  };

  const handleRetry = () => {
    setShowTutorial(true);
    setGameComplete(false);
    setGameOver(false);
    setFinalScore(null);
  };

  const renderLevel = () => {
    // Usar tiempo límite dinámico si está en modo ADD, sino usar el tiempo base
    const timeLimit = (gameMode === 'add' && dynamicTimeLimitRef.current) 
      ? dynamicTimeLimitRef.current 
      : LEVEL_TIME_LIMITS[levelId];
    
    const commonProps = { playerId, levelId, maxTimeSeconds: timeLimit };
    switch (levelId) {
      case 1:
        return <BubbleSortLevel {...commonProps} onComplete={handleGameComplete} onGameOver={handleGameOverCallback} difficulty={difficulty} gameMode={gameMode} />;
      case 2:
        return <InsertionSortLevel {...commonProps} onComplete={handleGameComplete} onGameOver={handleGameOverCallback} difficulty={difficulty} gameMode={gameMode} />;
      case 3:
        return <SelectionSortLevel {...commonProps} onComplete={handleGameComplete} onGameOver={handleGameOverCallback} difficulty={difficulty} />;
      case 4:
        return <QuickSortLevel {...commonProps} onComplete={handleGameComplete} onGameOver={handleGameOverCallback} difficulty={difficulty} />;
      case 5:
        return <MergeSortLevel {...commonProps} onComplete={handleGameComplete} onGameOver={handleGameOverCallback} difficulty={difficulty} />;
      case 6:
        return <ShellSortLevel {...commonProps} onComplete={handleGameComplete} onGameOver={handleGameOverCallback} difficulty={difficulty} />;
      default:
        return null;
    }
  };

  const tutorial = TUTORIALS[levelId];
  if (!tutorial) return null;

  return (
    <div className="app-screen-bg min-h-screen">
      {/* Header bar cuando está en modo ADD - mismo diseño que modo normal (acorde) */}
      {gameMode === 'add' && (
        <div className="glass border-b border-white/10 px-4 py-4 shadow-lg">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-white/80 text-base uppercase tracking-widest font-medium">Modo ADD</p>
              <p className="text-white text-lg font-semibold">Dificultad adaptativa activa</p>
            </div>
            {getIsConnected() && (
              <div className="flex flex-wrap items-center gap-6 text-white/90">
                <div>
                  <p className="text-white/80 text-base font-medium">BPM</p>
                  <p className="text-2xl font-bold">{addBPM > 0 ? addBPM : '--'}</p>
                </div>
                <div>
                  <p className="text-white/80 text-base font-medium">Estado</p>
                  <p className="text-xl font-semibold">{addStateLabel}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto p-4 md:p-8">
        {showTutorial && (
          <Tutorial
            {...tutorial}
            levelId={levelId}
            onClose={() => setShowTutorial(false)}
            showCode={true}
          />
        )}

        {!showTutorial && !gameComplete && !gameOver && (
          <div className="relative">
            {renderLevel()}
          </div>
        )}

        {gameOver && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="app-panel rounded-2xl p-8 text-center border-red-500/30"
          >
            <motion.h3
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="text-4xl font-bold text-red-400 mb-4 drop-shadow-[0_0_20px_rgba(239,68,68,0.4)]"
            >
              💀 Nivel {levelId} Perdido
            </motion.h3>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-white/90 text-lg mb-6"
            >
              No te rindas, ¡inténtalo de nuevo!
            </motion.p>
            <motion.button
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleRetry}
              className="px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white rounded-xl font-semibold transition-all shadow-lg shadow-red-500/30"
            >
              Reintentar Nivel {levelId}
            </motion.button>
          </motion.div>
        )}

        {gameComplete && finalScore && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="app-panel rounded-3xl p-10 text-center max-w-md w-full mx-4 shadow-2xl border-2 border-amber-500/40"
            >
              {/* Insignia del nivel */}
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="mb-6"
              >
                <img
                  src={urlBadgeNivel(levelId)}
                  alt={`Insignia Nivel ${levelId}`}
                  className="w-56 h-56 mx-auto object-contain"
                />
              </motion.div>

              <motion.h3 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: "spring" }}
                className="text-5xl font-bold text-white mb-6 bg-gradient-to-r from-yellow-400 via-yellow-300 to-yellow-400 bg-clip-text text-transparent"
              >
                ¡Nivel {levelId} Completado!
              </motion.h3>
              
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
                className="flex justify-center items-center gap-3 mb-6"
              >
                {Array.from({ length: 3 }).map((_, i) => (
                  <motion.span
                    key={i}
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.6 + i * 0.1, type: "spring", stiffness: 200 }}
                    className={`text-6xl ${i < finalScore.stars ? 'text-yellow-400' : 'text-gray-600/30'}`}
                    style={{ 
                      filter: i < finalScore.stars ? 'drop-shadow(0 0 10px rgba(255, 215, 0, 0.8))' : 'none'
                    }}
                  >
                    ⭐
                  </motion.span>
                ))}
              </motion.div>
              
          <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9 }}
                className="app-card rounded-xl p-4 mb-6 space-y-2"
          >
                <p className="text-white text-lg">
                  <span className="font-semibold">⭐ Estrellas:</span> {finalScore.stars}/3
                </p>
                <p className="text-white text-lg">
                  <span className="font-semibold">🔄 Movimientos:</span> {finalScore.moves}
                </p>
                <p className="text-white text-lg">
                  <span className="font-semibold">⏱️ Tiempo:</span> {Math.floor(finalScore.time / 60)}:{(finalScore.time % 60).toString().padStart(2, '0')} ({Math.round(finalScore.time)}s)
            </p>
              </motion.div>
              
            <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onNextLevel}
                className="px-8 py-4 app-btn-primary text-white rounded-xl font-bold text-lg w-full"
            >
                {levelId < 6 ? 'Siguiente Nivel →' : 'Continuar →'}
            </motion.button>
          </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}

