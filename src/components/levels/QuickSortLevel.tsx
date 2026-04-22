import React, { useState, useEffect } from 'react';
import type { DragEvent as ReactDragEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ScoreBoard from '../game-components/ScoreBoard';
import { generateRandomArray, getDifficultySize, isSorted } from '../../utils/sortingAlgorithms';
import { playBattleMove, playSuccess, playError } from '../../utils/soundEffects';
import { playSound, Sounds } from '../../utils/audio';
import { saveGameResult } from '../../utils/storage';
import type { Difficulty, Score } from '../../types/game.types';

interface QuickSortLevelProps {
  onComplete: (score: Score) => void;
  onGameOver?: () => void;
  difficulty: Difficulty;
  playerId?: number;
  levelId?: number;
  maxTimeSeconds?: number;
}

interface PartitionGroup {
  id: string;
  elements: number[];
  pivot: number | null;
  left: number[];
  right: number[];
  sorted: number[]; // Zona de ordenamiento arriba
  completed: boolean;
  level: number;
}

export default function QuickSortLevel({ onComplete, onGameOver, difficulty, playerId = 0, levelId = 4, maxTimeSeconds }: QuickSortLevelProps) {
  const size = getDifficultySize(difficulty);
  const [originalArray] = useState<number[]>(() => generateRandomArray(size, 1, 50));
  const [groups, setGroups] = useState<PartitionGroup[]>([{
    id: 'group-0',
    elements: [...originalArray],
    pivot: null,
    left: [],
    right: [],
    sorted: [],
    completed: false,
    level: 0,
  }]);
  const [currentGroupId, setCurrentGroupId] = useState<string>('group-0');
  const [fallingElements, setFallingElements] = useState<{ value: number; id: string; progress: number }[]>([]);
  const [pendingElements, setPendingElements] = useState<number[]>([]);
  const [score, setScore] = useState(0);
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

  const [time, setTime] = useState(0);

  // Escuchar ajustes dinámicos de tiempo límite del DDA
  useEffect(() => {
    // QuickSortLevel no tiene gameMode en props, pero puede detectarlo desde GameLevelContainer
    // Asumimos que si está en modo ADD, se usará dynamicMaxTimeSeconds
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
  const [partitions, setPartitions] = useState(0);
  const [comparisons, setComparisons] = useState(0);
  const [pivotQuality, setPivotQuality] = useState<number[]>([]); // Track pivot choices for stars
  const [isCompleting, setIsCompleting] = useState(false); // Prevenir múltiples llamadas a onComplete
  const [highlightIndex, setHighlightIndex] = useState<number | null>(null); // Para indicadores de inserción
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
    // No incrementar tiempo si el nivel está completado
    if (isCompleting) return;
    
    const timer = setInterval(() => {
      setTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isCompleting]);

  // Límite de tiempo para el nivel (usar tiempo dinámico si está en modo ADD)
  // Nota: QuickSortLevel no tiene gameMode prop, así que usamos dynamicMaxTimeSeconds si ha sido actualizado
  const effectiveMaxTime = dynamicMaxTimeSeconds > (maxTimeSeconds || 50) ? dynamicMaxTimeSeconds : (maxTimeSeconds || 50);
  
  useEffect(() => {
    if (!effectiveMaxTime || !onGameOver || isCompleting) return;
    if (time >= effectiveMaxTime) {
      onGameOver();
    }
  }, [time, effectiveMaxTime, onGameOver, isCompleting]);

  useEffect(() => {
    // Prevenir múltiples llamadas
    if (isCompleting) return;
    
      const totalElements = originalArray.length;
    const currentGroup = groups.find(g => g.id === currentGroupId) || groups[0];
    
    if (!currentGroup) return;
    
    // CONDICIÓN DE VICTORIA SIMPLIFICADA:
    // Si todos los elementos están en sorted, left/right/elements están vacíos, y sorted está ordenado -> GANAR
    
    const sortedArray = currentGroup.sorted;
    const leftRightEmpty = currentGroup.left.length === 0 && currentGroup.right.length === 0;
    const elementsEmpty = currentGroup.elements.length === 0;
      
    // Verificar: sorted debe tener TODOS los elementos originales
    const hasAllElements = sortedArray.length === totalElements && totalElements > 0;
    
    // DEBUG: Log detallado para ver qué está pasando
    if (hasAllElements || sortedArray.length >= totalElements - 1) {
      console.log('🔍 Victory check in useEffect:', {
        hasAllElements,
        leftRightEmpty,
        elementsEmpty,
        sortedLength: sortedArray.length,
        totalElements,
        sorted: sortedArray,
        original: originalArray,
        left: currentGroup.left.length,
        right: currentGroup.right.length,
        elements: currentGroup.elements.length,
        pivot: currentGroup.pivot,
        pivotInSorted: currentGroup.pivot !== null ? sortedArray.includes(currentGroup.pivot) : null
      });
    }
    
    // Si todas las zonas están vacías y sorted tiene todos los elementos y está ordenado -> GANAR
    if (hasAllElements && leftRightEmpty && elementsEmpty && sortedArray.length > 0) {
      const isOrdered = isSorted(sortedArray);
      
      // Verificar que contiene todos los elementos originales (maneja duplicados)
      const sortedCopy = [...sortedArray].sort((a, b) => a - b);
        const originalCopy = [...originalArray].sort((a, b) => a - b);
      const matchesOriginal = sortedCopy.length === originalCopy.length &&
        sortedCopy.every((val, idx) => val === originalCopy[idx]);
        
      if (isOrdered && matchesOriginal) {
        console.log('✅✅✅ Level completion detected in useEffect!', {
          sortedLength: sortedArray.length,
            totalElements,
          sorted: sortedArray,
          original: originalArray,
          isOrdered,
          matchesOriginal,
          left: currentGroup.left.length,
          right: currentGroup.right.length,
          elements: currentGroup.elements.length,
          pivot: currentGroup.pivot
          });
          
          setIsCompleting(true);
        
          setTimeout(() => {
            const score: Score = {
              moves: partitions,
              time,
              stars: 0,
              efficiency: 0,
              lives,
            };
            
            saveGameResult({
              playerId,
              level: levelId,
              algorithm: 'Quick Sort',
              score: Math.max(100, 1500 - partitions * 10 - time * 5),
              lives,
              time,
              completed: true,
              timestamp: new Date().toISOString(),
            }).catch(err => console.error('Error saving game result:', err));
            
            onComplete(score);
        }, 100);
          return;
        } else {
        console.log('❌ Completion check failed in useEffect:', {
          sortedLength: sortedArray.length,
          totalElements,
          isOrdered,
          matchesOriginal,
          sortedCopy,
            originalCopy,
          sortedArray,
          originalArray
        });
      }
    }
    
    // Método alternativo: verificar mediante flattenGroups (para grupos múltiples)
      const finalArray = flattenGroups();
      if (finalArray.length === originalArray.length && isSorted(finalArray)) {
      // Verificar que contiene todos los elementos
      const sortedFinal = [...finalArray].sort((a, b) => a - b);
      const originalSorted = [...originalArray].sort((a, b) => a - b);
      const matches = sortedFinal.length === originalSorted.length &&
        sortedFinal.every((val, idx) => val === originalSorted[idx]);
      
      if (matches) {
        console.log('✅ Level completion detected via flattenGroups!', {
          finalArray,
          originalArray,
          isSorted: isSorted(finalArray),
          matches
        });
        
        setIsCompleting(true);
        
        setTimeout(() => {
          const score: Score = {
            moves: partitions,
            time,
            stars: 0,
            efficiency: 0,
            lives,
          };
          
          saveGameResult({
            playerId,
            level: levelId,
            algorithm: 'Quick Sort',
            score: Math.max(100, 1500 - partitions * 10 - time * 5),
            lives,
            time,
            completed: true,
            timestamp: new Date().toISOString(),
          }).catch(err => console.error('Error saving game result:', err));
          
          onComplete(score);
        }, 100);
      }
    }
  }, [groups, currentGroupId, partitions, time, size, onComplete, originalArray, isCompleting, lives, playerId, levelId]);

  useEffect(() => {
    // Prevenir ejecución si está completando
    if (isCompleting) return;
    
    // Prepare queue when pivot is selected
    const currentGroup = groups.find(g => g.id === currentGroupId);
    if (!currentGroup || currentGroup.pivot === null) return;

    const toFall = currentGroup.elements.filter(e => e !== currentGroup.pivot);

    if (fallingElements.length === 0 && pendingElements.length === 0 && toFall.length > 0) {
      const [first, ...rest] = toFall;
      setFallingElements([{
        value: first,
        id: `falling-${first}-0-${Date.now()}`,
        progress: 0,
      }]);
      setPendingElements(rest);
    }
  }, [groups, currentGroupId, fallingElements.length, pendingElements.length, isCompleting]);

  // When an element finishes, start the next queued element
  useEffect(() => {
    if (isCompleting) return;
    if (fallingElements.length === 0 && pendingElements.length > 0) {
      const [next, ...rest] = pendingElements;
      setFallingElements([{
        value: next,
        id: `falling-${next}-${Date.now()}`,
        progress: 0,
      }]);
      setPendingElements(rest);
    }
  }, [fallingElements.length, pendingElements, isCompleting]);

  // Función para cambiar al grupo seleccionado
  const selectGroup = (groupId: string) => {
    const group = groups.find(g => g.id === groupId);
    if (group && !group.completed && group.elements.length > 1) {
      setCurrentGroupId(groupId);
      setFallingElements([]);
      setPendingElements([]);
    }
  };

  useEffect(() => {
    // Prevenir animación si está completando
    if (isCompleting) return;
    
    // Animate falling elements - slower for more time
    if (fallingElements.length > 0) {
      const interval = setInterval(() => {
        setFallingElements(prev => {
          const updated = prev.map(el => ({
            ...el,
            progress: Math.min(el.progress + 0.8, 100), // Slower: 0.8% per update
          }));
          // Remove elements that reached bottom without being placed
          const reachedBottom = updated.filter(el => el.progress >= 100);
          if (reachedBottom.length > 0) {
            reachedBottom.forEach(() => {
              loseLife();
              playError();
              playSound(Sounds.INCORRECT);
            });
          }
          return updated.filter(el => el.progress < 100);
        });
      }, 100); // Slower interval: 100ms
      return () => clearInterval(interval);
    }
  }, [fallingElements.length, isCompleting]);

  const flattenGroups = (): number[] => {
    const result: number[] = [];
    const processGroup = (group: PartitionGroup) => {
      // Si el grupo tiene elementos en sorted y están ordenados, usar esos
      if (group.sorted.length > 0 && isSorted(group.sorted)) {
        group.sorted.forEach(val => result.push(val));
        return;
      }
      
      // Si el grupo está completado, usar left + pivot + right
      if (group.completed) {
        if (group.left.length > 0) {
          group.left.forEach(val => result.push(val));
        }
        if (group.pivot !== null) {
          result.push(group.pivot);
        }
        if (group.right.length > 0) {
          group.right.forEach(val => result.push(val));
        }
      } else if (group.elements.length === 1) {
        // Grupo con un solo elemento (ya ordenado)
        result.push(group.elements[0]);
      } else if (group.sorted.length > 0) {
        // Si hay elementos en sorted pero no están todos, usar sorted + left + pivot + right
        group.sorted.forEach(val => result.push(val));
        if (group.left.length > 0) {
          group.left.forEach(val => result.push(val));
        }
        if (group.pivot !== null) {
          result.push(group.pivot);
        }
        if (group.right.length > 0) {
          group.right.forEach(val => result.push(val));
        }
      }
    };
    groups.forEach(processGroup);
    return result.length > 0 ? result : originalArray;
  };

  const selectPivot = async (value: number) => {
    const currentGroup = groups.find(g => g.id === currentGroupId);
    if (!currentGroup || currentGroup.pivot !== null) return;

    // Calculate pivot quality (how balanced the split will be)
    const smaller = currentGroup.elements.filter(e => e < value).length;
    const larger = currentGroup.elements.filter(e => e > value).length;
    const balance = Math.min(smaller, larger) / Math.max(smaller, larger);
    setPivotQuality(prev => [...prev, balance]);

    const newGroups = groups.map(g => 
      g.id === currentGroupId ? { ...g, pivot: value } : g
    );
    setGroups(newGroups);
    await playBattleMove();
  };

  const handleDrop = async (side: 'left' | 'right', value: number, elementId: string) => {
    const currentGroup = groups.find(g => g.id === currentGroupId);
    if (!currentGroup || currentGroup.pivot === null) {
      setFallingElements(prev => prev.filter(el => el.id !== elementId));
      return;
    }

    const pivotValue = currentGroup.pivot;

    const alreadyInLeft = currentGroup.left.includes(value);
    const alreadyInRight = currentGroup.right.includes(value);

    if (alreadyInLeft || alreadyInRight) {
      setFallingElements(prev => prev.filter(el => el.id !== elementId));
      return;
    }

    const isCorrect =
      (side === 'left' && value < pivotValue) ||
      (side === 'right' && value >= pivotValue);

    // PERMITIR colocar en cualquier lado
    const newGroups = groups.map(g => {
      if (g.id === currentGroupId) {
        const newLeft = side === 'left' ? [...g.left, value] : g.left;
        const newRight = side === 'right' ? [...g.right, value] : g.right;
        return { ...g, left: newLeft, right: newRight };
      }
      return g;
    });
    setGroups(newGroups);
    setFallingElements(prev => prev.filter(el => el.id !== elementId));

    if (isCorrect) {
      // Colocación correcta - remover de elements del grupo
      const updatedGroups = newGroups.map(g => {
        if (g.id === currentGroupId) {
          const newElements = g.elements.filter(e => e !== value);
          return { ...g, elements: newElements };
        }
        return g;
      });
      setGroups(updatedGroups);
      setScore(prev => prev + 10);
      setComparisons(prev => prev + 1);
      await playSuccess();
      playSound(Sounds.CORRECT);
    } else {
      // Colocación incorrecta - PERMITIR pero con error
      // Revertir la colocación después de mostrar el error
      setTimeout(() => {
        setGroups(prevGroups => prevGroups.map(g => {
          if (g.id === currentGroupId) {
            const newLeft = side === 'left' ? g.left.filter(v => v !== value) : g.left;
            const newRight = side === 'right' ? g.right.filter(v => v !== value) : g.right;
            return { ...g, left: newLeft, right: newRight };
          }
          return g;
        }));
        // Mantener el elemento en elements (unsorted) para que pueda intentar de nuevo
        setPendingElements(prev => [value, ...prev]);
      }, 700);
      await playError();
      playSound(Sounds.INCORRECT);
      loseLife();
    }
  };

  const handleReturnFromZone = (value: number, origin: 'left' | 'right') => {
    const currentGroup = groups.find(g => g.id === currentGroupId);
    if (!currentGroup || currentGroup.pivot === null) return;

    setGroups(groups.map(g => {
      if (g.id !== currentGroupId) return g;
      const newLeft = origin === 'left' ? removeOne(g.left, value) : g.left;
      const newRight = origin === 'right' ? removeOne(g.right, value) : g.right;
      return { ...g, left: newLeft, right: newRight };
    }));

    if (fallingElements.length === 0) {
      setFallingElements([{
        value,
        id: `return-${value}-${Date.now()}`,
        progress: 0,
      }]);
    } else {
      setPendingElements(prev => [value, ...prev]);
    }
  };

  const removeOne = (arr: number[], value: number) => {
    const index = arr.indexOf(value);
    if (index === -1) return arr;
    return [...arr.slice(0, index), ...arr.slice(index + 1)];
  };

  // Validar si una inserción en una posición específica mantiene el orden
  const isValidInsertionPosition = (value: number, insertIndex: number, sorted: number[]): boolean => {
    if (sorted.length === 0) return true; // Puede insertarse en cualquier posición si está vacío
    
    if (insertIndex === 0) {
      // Insertar al inicio: el valor debe ser <= al primer elemento
      return value <= sorted[0];
    } else if (insertIndex === sorted.length) {
      // Insertar al final: el valor debe ser >= al último elemento
      return value >= sorted[sorted.length - 1];
    } else {
      // Insertar en medio: el valor debe estar entre el anterior y el siguiente
      const leftNeighbor = sorted[insertIndex - 1];
      const rightNeighbor = sorted[insertIndex];
      return value >= leftNeighbor && value <= rightNeighbor;
    }
  };

  // Mover elemento desde left/right hacia la zona de ordenamiento en una posición específica
  const handleMoveToSorted = async (value: number, origin: 'left' | 'right', insertIndex?: number) => {
    const currentGroup = groups.find(g => g.id === currentGroupId);
    if (!currentGroup || currentGroup.pivot === null) return;

    // Si no se especifica insertIndex, usar el final
    const targetIndex = insertIndex !== undefined ? insertIndex : currentGroup.sorted.length;

    // Validar que la inserción en esta posición mantiene el orden
    const isValidPosition = isValidInsertionPosition(value, targetIndex, currentGroup.sorted);
    
    if (!isValidPosition) {
      // No se puede insertar aquí porque rompería el orden - solo tocar error
      // El elemento permanece en left/right (unsorted)
      await playError();
      playSound(Sounds.INCORRECT);
      loseLife();
      return;
    }

    // Crear nuevo array sorted insertando el elemento en la posición especificada
    const newSorted = [...currentGroup.sorted];
    newSorted.splice(targetIndex, 0, value);

    // Verificar que el array completo esté ordenado (doble verificación)
    const isCorrect = isSorted(newSorted);

    if (isCorrect) {
      // Ordenamiento correcto - mover permanentemente desde left/right
      const updatedGroups = groups.map(g => {
        if (g.id !== currentGroupId) return g;
        const newLeft = origin === 'left' ? removeOne(g.left, value) : g.left;
        const newRight = origin === 'right' ? removeOne(g.right, value) : g.right;
        return { ...g, left: newLeft, right: newRight, sorted: newSorted };
      });
      setGroups(updatedGroups);
      
      // Verificar inmediatamente si el nivel está completo después de este movimiento
      setTimeout(() => {
        const updatedGroup = updatedGroups.find(g => g.id === currentGroupId);
        if (updatedGroup && !isCompleting) {
          const totalElements = originalArray.length;
          const sortedArray = updatedGroup.sorted;
          const pivot = updatedGroup.pivot;
          const pivotInSorted = pivot !== null ? sortedArray.includes(pivot) : true;
          const allInSorted = sortedArray.length === totalElements && pivotInSorted;
          const leftRightEmpty = updatedGroup.left.length === 0 && updatedGroup.right.length === 0;
          const elementsEmpty = updatedGroup.elements.length === 0;
          
          if (allInSorted && leftRightEmpty && elementsEmpty && isSorted(sortedArray)) {
            const sortedCopy = [...sortedArray].sort((a, b) => a - b);
            const originalCopy = [...originalArray].sort((a, b) => a - b);
            const hasAllElements = sortedCopy.length === originalCopy.length &&
              sortedCopy.every((val, idx) => val === originalCopy[idx]);
            
            if (hasAllElements) {
              setIsCompleting(true);
              setTimeout(() => {
                const score: Score = {
                  moves: partitions,
                  time,
                  stars: 0,
                  efficiency: 0,
                  lives,
                };
                
                saveGameResult({
                  playerId,
                  level: levelId,
                  algorithm: 'Quick Sort',
                  score: Math.max(100, 1500 - partitions * 10 - time * 5),
                  lives,
                  time,
                  completed: true,
                  timestamp: new Date().toISOString(),
                }).catch(err => console.error('Error saving game result:', err));
                
                onComplete(score);
              }, 100);
            }
          }
        }
      }, 50);
      
      await playSuccess();
      playSound(Sounds.CORRECT);
    } else {
      // Ordenamiento incorrecto - NO mover, solo tocar error
      // El elemento permanece en left/right (unsorted)
      await playError();
      playSound(Sounds.INCORRECT);
      loseLife();
    }
  };

  // Reordenar elementos en la zona sorted
  const handleReorderInSorted = async (fromIndex: number, toIndex: number) => {
    const currentGroup = groups.find(g => g.id === currentGroupId);
    if (!currentGroup) return;

    const newSorted = [...currentGroup.sorted];
    const [moved] = newSorted.splice(fromIndex, 1);
    newSorted.splice(toIndex, 0, moved);

    // Verificar si está ordenado correctamente
    const isCorrect = isSorted(newSorted);

    if (isCorrect) {
      const updatedGroups = groups.map(g => 
        g.id === currentGroupId ? { ...g, sorted: newSorted } : g
      );
      setGroups(updatedGroups);
      
      // Verificar inmediatamente si el nivel está completo después de reordenar
      setTimeout(() => {
        const updatedGroup = updatedGroups.find(g => g.id === currentGroupId);
        if (updatedGroup && !isCompleting) {
          const totalElements = originalArray.length;
          const sortedArray = updatedGroup.sorted;
          const pivot = updatedGroup.pivot;
          const pivotInSorted = pivot !== null ? sortedArray.includes(pivot) : true;
          const allInSorted = sortedArray.length === totalElements && pivotInSorted;
          const leftRightEmpty = updatedGroup.left.length === 0 && updatedGroup.right.length === 0;
          const elementsEmpty = updatedGroup.elements.length === 0;
          
          if (allInSorted && leftRightEmpty && elementsEmpty && isSorted(sortedArray)) {
            const sortedCopy = [...sortedArray].sort((a, b) => a - b);
            const originalCopy = [...originalArray].sort((a, b) => a - b);
            const hasAllElements = sortedCopy.length === originalCopy.length &&
              sortedCopy.every((val, idx) => val === originalCopy[idx]);
            
            if (hasAllElements) {
              setIsCompleting(true);
              setTimeout(() => {
                const score: Score = {
                  moves: partitions,
                  time,
                  stars: 0,
                  efficiency: 0,
                  lives,
                };
                
                saveGameResult({
                  playerId,
                  level: levelId,
                  algorithm: 'Quick Sort',
                  score: Math.max(100, 1500 - partitions * 10 - time * 5),
                  lives,
                  time,
                  completed: true,
                  timestamp: new Date().toISOString(),
                }).catch(err => console.error('Error saving game result:', err));
                
                onComplete(score);
              }, 100);
            }
          }
        }
      }, 50);
      
      await playSuccess();
      playSound(Sounds.CORRECT);
    } else {
      // Mostrar temporalmente y luego revertir
      setGroups(groups.map(g => 
        g.id === currentGroupId ? { ...g, sorted: newSorted } : g
      ));
      await playError();
      playSound(Sounds.INCORRECT);
      loseLife();
      setTimeout(() => {
        setGroups(groups.map(g => 
          g.id === currentGroupId ? { ...g, sorted: currentGroup.sorted } : g
        ));
      }, 700);
    }
  };

  // La función completePartition fue eliminada - el completado ahora es automático
  // cuando todos los elementos están ordenados en la zona sorted


  const calculateStars = (): number => {
    if (pivotQuality.length === 0) return 0;
    const avgQuality = pivotQuality.reduce((a, b) => a + b, 0) / pivotQuality.length;
    if (avgQuality > 0.7) return 3;
    if (avgQuality > 0.4) return 2;
    return 1;
  };

  const currentGroup = groups.find(g => g.id === currentGroupId);

  useEffect(() => {
    if (lives === 0 && onGameOver) {
      onGameOver();
    }
  }, [lives, onGameOver]);

  if (lives === 0) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] p-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="app-panel rounded-2xl p-8 text-center border-red-500/30 max-w-md w-full"
        >
          <h2 className="text-4xl font-bold text-red-400 mb-4 drop-shadow-[0_0_20px_rgba(239,68,68,0.4)]">
            💀 Nivel {levelId} Perdido
          </h2>
          <p className="text-white/90 text-lg mb-4">
            No te rindas, ¡inténtalo de nuevo!
          </p>
          <p className="text-white/70 text-sm">
            Puntuación: {score} · Tiempo: {Math.floor(time / 60)}:{(time % 60).toString().padStart(2, '0')}
          </p>
        </motion.div>
      </div>
    );
  }

  if (!currentGroup || (currentGroup.completed && currentGroup.elements.length <= 1)) {
    const allDone = groups.every(g => g.completed || g.elements.length <= 1);
    if (allDone) {
      return (
        <div className="text-center text-white">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="glass rounded-xl p-8"
          >
            <h2 className="text-4xl mb-4">🎉 ¡Completado!</h2>
            <p className="text-xl mb-2">Puntuación: {score}</p>
            <p className="text-lg mb-2">Estrellas: {'⭐'.repeat(calculateStars())}</p>
            <p className="text-lg">Tiempo: {Math.floor(time / 60)}:{(time % 60).toString().padStart(2, '0')}</p>
          </motion.div>
        </div>
      );
    }
  }

  if (!currentGroup) return null;

  // La lógica de completado automático está en el useEffect que detecta cuando todos los elementos están ordenados

  return (
    <div className="battle-level-bg">
      <div className="battle-level-flash" aria-hidden />
      <div className="relative max-w-6xl mx-auto pt-20 pb-10 px-4">
        <div className="text-center mb-6">
          <h2 className="battle-level-banner mb-2">Nivel 4: El guerrero dividiendo</h2>
          <p className="text-slate-200/90 text-base max-w-2xl mx-auto leading-relaxed">
            En el campo de batalla, la estrategia es dividir y vencer. Elige un pivote (tu vara de poder) y coloca los elementos menores a la izquierda y los mayores a la derecha.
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
        moves={partitions}
        time={time}
        timeLimitSeconds={maxTimeSeconds}
        comparisons={comparisons}
        lives={lives}
      />

      <div className="glass rounded-2xl p-6 mb-6 bg-gradient-to-b from-slate-900/90 via-slate-800/80 to-slate-950/90 border-2 border-slate-600/50 shadow-2xl">
        <div className="text-center mb-6">
          <div className="flex justify-center items-center gap-6 mb-4">
            <div className="text-center">
              <p className="text-yellow-300 text-2xl font-bold">{score}</p>
              <p className="text-white/80 text-sm font-medium">Puntos</p>
            </div>
            <div className="text-center">
              <p className="text-red-300 text-2xl font-bold">❤️ {lives}</p>
              <p className="text-white/80 text-sm font-medium">Vidas</p>
            </div>
            <div className="text-center">
              <p className="text-blue-300 text-xl font-bold">Nivel {currentGroup.level}</p>
            </div>
          </div>
          <p className="text-white/80 text-base">
            Particiones: {partitions} | Comparaciones: {comparisons}
          </p>
        </div>

        {/* Mostrar grupos disponibles para navegar */}
        {groups.length > 1 && (
          <div className="mb-4 p-3 bg-purple-500/20 rounded-lg">
            <p className="text-white/80 text-sm mb-2 font-medium">Grupos disponibles:</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {groups.map((group) => {
                if (group.completed || group.elements.length <= 1) return null;
                const isActive = group.id === currentGroupId;
                return (
                  <motion.button
                    key={group.id}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => selectGroup(group.id)}
                    className={`px-3 py-1 rounded-lg text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-yellow-500 text-white'
                        : 'bg-purple-500/50 text-white/70 hover:bg-purple-500/70'
                    }`}
                  >
                    Nivel {group.level} ({group.elements.length} elementos)
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        {/* Mostrar elementos que aún están en unsorted (elements) */}
        {currentGroup.pivot !== null && currentGroup.elements.length > 1 && (
          <div className="mb-4 p-3 bg-gray-500/20 rounded-lg">
            <p className="text-white/80 text-sm mb-2 font-medium">Elementos por ordenar:</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {currentGroup.elements
                .filter(e => e !== currentGroup.pivot)
                .map((value, index) => (
                  <motion.div
                    key={`unsorted-${value}-${index}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-12 h-12 bg-gradient-to-br from-gray-500 to-gray-700 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg"
                  >
                    {value}
                  </motion.div>
                ))}
            </div>
          </div>
        )}

        {/* Pivot Selection Phase */}
        {currentGroup.pivot === null && (
          <div className="text-center mb-6">
            <h3 className="text-sky-200 text-xl mb-4 font-bold">⚔️ Elige tu Pivote (tu vara de poder)</h3>
            <p className="text-sky-100/90 text-base mb-4">
              Toca cualquier número para elegirlo como pivote. ¡Divide y vencerás!
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {currentGroup.elements.map((value, index) => (
                <motion.button
                  key={`pivot-${value}-${index}`}
                  initial={{ scale: 0, y: 50 }}
                  animate={{ scale: 1, y: 0 }}
                  whileHover={{ scale: 1.1, y: -5 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => selectPivot(value)}
                  className="battle-pivot-option w-20 h-20 rounded-full flex items-center justify-center font-bold text-xl cursor-pointer"
                >
                  {value}
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* Partition Phase */}
        {currentGroup.pivot !== null && (
          <>
            {/* Pivot Display - Ahora se puede mover a sorted */}
            <div className="text-center mb-6">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="inline-block"
              >
                {currentGroup.sorted.includes(currentGroup.pivot!) ? (
                  <div className="battle-warrior-sorted w-24 h-24 rounded-full flex items-center justify-center font-bold text-3xl relative mx-auto">
                    {currentGroup.pivot}
                    <span className="absolute -top-2 -right-2 text-3xl">✅</span>
                  </div>
                ) : (
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={async () => {
                      // Mover pivot a sorted en la posición correcta
                      const pivotValue = currentGroup.pivot!;
                      const sorted = currentGroup.sorted;
                      let insertIndex = sorted.length;
                      
                      // Encontrar la posición correcta para insertar el pivot
                      for (let i = 0; i < sorted.length; i++) {
                        if (pivotValue <= sorted[i]) {
                          insertIndex = i;
                          break;
                        }
                      }
                      
                      const newSorted = [...sorted];
                      newSorted.splice(insertIndex, 0, pivotValue);
                      
                      if (isSorted(newSorted)) {
                        // Remover pivot de elements si está ahí
                        const updatedGroups = groups.map(g => {
                          if (g.id !== currentGroupId) return g;
                          const newElements = g.elements.filter(e => e !== pivotValue);
                          return { ...g, sorted: newSorted, elements: newElements };
                        });
                        setGroups(updatedGroups);
                        await playSuccess();
                        playSound(Sounds.CORRECT);
                        
                        // Verificar inmediatamente si está completo usando el estado actualizado
                        const updatedGroup = updatedGroups.find(g => g.id === currentGroupId);
                        if (updatedGroup && !isCompleting) {
                          const totalElements = originalArray.length;
                          const finalSorted = updatedGroup.sorted;
                          const allInSorted = finalSorted.length === totalElements;
                          const leftRightEmpty = updatedGroup.left.length === 0 && updatedGroup.right.length === 0;
                          const elementsEmpty = updatedGroup.elements.length === 0;
                          
                          console.log('🔍 Checking victory after pivot move:', {
                            allInSorted,
                            leftRightEmpty,
                            elementsEmpty,
                            sortedLength: finalSorted.length,
                            totalElements,
                            sorted: finalSorted,
                            original: originalArray
                          });
                          
                          if (allInSorted && leftRightEmpty && elementsEmpty && finalSorted.length > 0) {
                            const isOrdered = isSorted(finalSorted);
                            const sortedCopy = [...finalSorted].sort((a, b) => a - b);
                            const originalCopy = [...originalArray].sort((a, b) => a - b);
                            const hasAllElements = sortedCopy.length === originalCopy.length &&
                              sortedCopy.every((val, idx) => val === originalCopy[idx]);
                            
                            console.log('✅ Victory check:', {
                              isOrdered,
                              hasAllElements,
                              sortedCopy,
                              originalCopy
                            });
                            
                            if (isOrdered && hasAllElements) {
                              console.log('🎉 VICTORY DETECTED! Calling onComplete...');
                              setIsCompleting(true);
                              
                              // Usar un pequeño delay para asegurar que el estado se actualice
                              setTimeout(() => {
                                const score: Score = {
                                  moves: partitions,
                                  time,
                                  stars: 0,
                                  efficiency: 0,
                                  lives,
                                };
                                
                                saveGameResult({
                                  playerId,
                                  level: levelId,
                                  algorithm: 'Quick Sort',
                                  score: Math.max(100, 1500 - partitions * 10 - time * 5),
                                  lives,
                                  time,
                                  completed: true,
                                  timestamp: new Date().toISOString(),
                                }).catch(err => console.error('Error saving game result:', err));
                                
                                onComplete(score);
                              }, 200);
                              return; // Salir temprano para evitar más procesamiento
                            }
                          }
                        }
                        
                        // Forzar una verificación adicional después de que React actualice el estado
                        setTimeout(() => {
                          // El useEffect debería detectar el cambio, pero por si acaso verificamos aquí también
                          const checkGroup = updatedGroups.find(g => g.id === currentGroupId);
                          if (checkGroup && !isCompleting) {
                            const totalElements = originalArray.length;
                            const sorted = checkGroup.sorted;
                            if (sorted.length === totalElements && 
                                checkGroup.left.length === 0 && 
                                checkGroup.right.length === 0 && 
                                checkGroup.elements.length === 0 &&
                                isSorted(sorted)) {
                              const sortedCopy = [...sorted].sort((a, b) => a - b);
                              const originalCopy = [...originalArray].sort((a, b) => a - b);
                              if (sortedCopy.length === originalCopy.length &&
                                  sortedCopy.every((val, idx) => val === originalCopy[idx])) {
                                console.log('🎉 VICTORY DETECTED in delayed check!');
                                setIsCompleting(true);
                                setTimeout(() => {
                                  const score: Score = {
                                    moves: partitions,
                                    time,
                                    stars: 0,
                                    efficiency: 0,
                                    lives,
                                  };
                                  
                                  saveGameResult({
                                    playerId,
                                    level: levelId,
                                    algorithm: 'Quick Sort',
                                    score: Math.max(100, 1500 - partitions * 10 - time * 5),
                                    lives,
                                    time,
                                    completed: true,
                                    timestamp: new Date().toISOString(),
                                  }).catch(err => console.error('Error saving game result:', err));
                                  
                                  onComplete(score);
                                }, 100);
                              }
                            }
                          }
                        }, 100);
                      } else {
                        await playError();
                        playSound(Sounds.INCORRECT);
                        loseLife();
                      }
                    }}
                    className="battle-warrior-pivot w-24 h-24 rounded-full flex items-center justify-center font-bold text-3xl relative mx-auto cursor-pointer transition-all"
                    title="Haz clic para mover el pivot a la zona de ordenamiento"
                  >
                  {currentGroup.pivot}
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                    className="absolute -top-2 -right-2 text-3xl"
                  >
                    👑
                  </motion.span>
                  </motion.button>
                )}
                <p className="text-yellow-300 text-base mt-2 font-semibold">
                  {currentGroup.sorted.includes(currentGroup.pivot!) ? 'PIVOTE ORDENADO' : 'PIVOTE ELEGIDO - Haz clic para ordenarlo'}
                </p>
              </motion.div>
            </div>

            {/* Zona de Ordenamiento Arriba - Solo aparece cuando ya no hay elementos cayendo y ya se separaron números */}
            {(currentGroup.left.length > 0 || currentGroup.right.length > 0) && 
             fallingElements.length === 0 && 
             pendingElements.length === 0 && (
              <div className="battle-sorted-zone mb-6 p-4 rounded-xl">
                <h4 className="text-emerald-300 text-center mb-4 font-bold text-lg">
                  ⚔️ Zona de Ordenamiento (victoria)
                </h4>
                <p className="text-white/80 text-sm text-center mb-3">
                  Arrastra elementos desde las zonas izquierda/derecha aquí para ordenarlos
                </p>
                <div className="flex flex-wrap justify-center items-center gap-0 min-h-[80px]">
                  <AnimatePresence>
                    {/* Indicador de posición al inicio (antes de la primera bola) */}
                    {currentGroup.sorted.length > 0 && (
                      <motion.div
                        key="drop-indicator-start"
                        className={`
                          w-6 h-16 rounded transition-all duration-200 cursor-pointer
                          ${highlightIndex === 0 ? 'bg-blue-400/80' : 'bg-blue-400/0 hover:bg-blue-400/30'}
                        `}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setHighlightIndex(0);
                        }}
                        onDrop={(e: ReactDragEvent<HTMLDivElement>) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const data = e.dataTransfer.getData('text/plain');
                          if (data.startsWith('left-') || data.startsWith('right-')) {
                            const parts = data.split('-');
                            const value = parseInt(parts[1]);
                            const origin = parts[0] as 'left' | 'right';
                            if (!isNaN(value)) {
                              handleMoveToSorted(value, origin, 0);
                            }
                          }
                          setHighlightIndex(null);
                        }}
                      />
                    )}
                    {currentGroup.sorted.map((value, index) => (
                      <React.Fragment key={`sorted-${value}-${index}`}>
                        {/* Indicador de inserción a la izquierda de esta bola */}
                        <motion.div
                          key={`indicator-left-${index}`}
                          className={`
                            w-6 h-16 rounded transition-all duration-200 cursor-pointer
                            ${highlightIndex === index ? 'bg-blue-400/80' : 'bg-blue-400/0 hover:bg-blue-400/30'}
                          `}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setHighlightIndex(index);
                          }}
                          onDrop={(e: ReactDragEvent<HTMLDivElement>) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const data = e.dataTransfer.getData('text/plain');
                            if (data.startsWith('left-') || data.startsWith('right-')) {
                              const parts = data.split('-');
                              const value = parseInt(parts[1]);
                              const origin = parts[0] as 'left' | 'right';
                              if (!isNaN(value)) {
                                handleMoveToSorted(value, origin, index);
                              }
                            } else if (data.startsWith('sorted-')) {
                              const parts = data.split('-');
                              const fromIndex = parseInt(parts[2]);
                              if (!isNaN(fromIndex) && fromIndex !== index) {
                                handleReorderInSorted(fromIndex, index);
                              }
                            }
                            setHighlightIndex(null);
                          }}
                        />
                        {/* Bola ordenada */}
                        <motion.div
                          key={`ball-${value}-${index}`}
                          initial={{ scale: 0, y: -20 }}
                          animate={{ scale: 1, y: 0 }}
                          exit={{ scale: 0, y: -20 }}
                        >
                          <div
                            draggable
                            onDragStart={(e: ReactDragEvent<HTMLDivElement>) => {
                              e.dataTransfer.setData('text/plain', `sorted-${value}-${index}`);
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragOver={(e: ReactDragEvent<HTMLDivElement>) => {
                              e.preventDefault();
                              e.dataTransfer.dropEffect = 'move';
                            }}
                            className="battle-warrior-sorted w-16 h-16 rounded-full flex items-center justify-center font-bold text-lg cursor-move hover:scale-110 transition-transform"
                          >
                            {value}
                          </div>
                        </motion.div>
                        {/* Indicador de inserción a la derecha de esta bola */}
                        <motion.div
                          key={`indicator-right-${index}`}
                          className={`
                            w-6 h-16 rounded transition-all duration-200 cursor-pointer
                            ${highlightIndex === index + 1 ? 'bg-blue-400/80' : 'bg-blue-400/0 hover:bg-blue-400/30'}
                          `}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setHighlightIndex(index + 1);
                          }}
                          onDrop={(e: ReactDragEvent<HTMLDivElement>) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const data = e.dataTransfer.getData('text/plain');
                            if (data.startsWith('left-') || data.startsWith('right-')) {
                              const parts = data.split('-');
                              const value = parseInt(parts[1]);
                              const origin = parts[0] as 'left' | 'right';
                              if (!isNaN(value)) {
                                handleMoveToSorted(value, origin, index + 1);
                              }
                            } else if (data.startsWith('sorted-')) {
                              const parts = data.split('-');
                              const fromIndex = parseInt(parts[2]);
                              if (!isNaN(fromIndex) && fromIndex !== index + 1) {
                                handleReorderInSorted(fromIndex, index + 1);
                              }
                            }
                            setHighlightIndex(null);
                          }}
                        />
                      </React.Fragment>
                    ))}
                  </AnimatePresence>
                  {currentGroup.sorted.length === 0 && (
                    <p className="text-white/50 text-center w-full mt-8">
                      Arrastra elementos aquí para ordenarlos
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Arena Layout */}
            <div className="grid grid-cols-3 gap-4 mb-6 min-h-[400px] relative">
              {/* Left Zone - Ejército oscuro */}
              <div
                className="battle-left-zone min-h-[400px] rounded-xl p-4 relative"
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  const e = event as ReactDragEvent<HTMLDivElement>;
                  const data = e.dataTransfer.getData('text/plain');
                  if (!data) return;
                  const parts = data.split('-');
                  if (parts.length >= 2) {
                    const value = parseInt(parts[0]);
                    const id = parts.slice(1).join('-');
                    if (!isNaN(value)) {
                      handleDrop('left', value, id);
                    }
                  }
                }}
              >
                <h4 className="text-slate-300 text-center mb-4 font-bold text-lg">
                  Menores que {currentGroup.pivot}
                </h4>
                <div className="flex flex-wrap justify-center gap-2 min-h-[300px]">
                  <AnimatePresence>
                    {currentGroup.left.map((value, idx) => (
                      <motion.div
                        key={`left-${value}-${idx}`}
                        initial={{ scale: 0, x: -100, rotate: -180 }}
                        animate={{ scale: 1, x: 0, rotate: 0 }}
                        exit={{ scale: 0, x: -100 }}
                        whileHover={{ scale: 1.05 }}
                      >
                        <button
                          type="button"
                          draggable
                          onDragStart={(e: ReactDragEvent<HTMLButtonElement>) => {
                            e.dataTransfer.setData('text/plain', `left-${value}-${idx}`);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onClick={() => handleMoveToSorted(value, 'left')}
                          className="battle-warrior-left w-16 h-16 rounded-full flex items-center justify-center font-bold text-lg cursor-grab active:cursor-grabbing"
                          title="Arrastra hacia arriba para ordenar o haz clic para mover a zona de ordenamiento"
                        >
                          {value}
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>

              {/* Center - Línea divisoria eléctrica */}
              <div className="battle-divider-center flex flex-col items-center justify-center relative min-h-[400px]">
                <AnimatePresence>
                  {fallingElements.map((element) => (
                    <motion.div
                      key={element.id}
                      initial={{ y: -50, opacity: 1 }}
                      animate={{ 
                        y: element.progress * 3.5, // Convert percentage to pixels
                        opacity: element.progress > 90 ? 0.5 : 1,
                      }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="absolute w-16 h-16 z-10"
                      style={{ 
                        left: '50%',
                        transform: 'translateX(-50%)',
                      }}
                    >
                      <div
                        draggable
                        onDragStart={(e: ReactDragEvent<HTMLDivElement>) => {
                          e.dataTransfer.setData('text/plain', `${element.value}-${element.id}`);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        className="battle-warrior-pivot w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg cursor-grab active:cursor-grabbing"
                    >
                      {element.value}
                      <motion.span
                        animate={{ rotate: [0, 360] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="absolute -top-2 text-xl"
                      >
                        👾
                      </motion.span>
                      {/* Progress bar - only show if falling */}
                      {element.progress < 100 && (
                        <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 w-20 h-1.5 bg-red-500/50 rounded-full overflow-hidden">
                          <motion.div
                            className="h-full bg-red-600 rounded-full"
                            initial={{ width: '100%' }}
                            animate={{ width: `${100 - element.progress}%` }}
                            transition={{ duration: 0.1 }}
                          />
                        </div>
                      )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {fallingElements.length === 0 && pendingElements.length > 0 && (
                  <p className="text-white/70 text-sm">Preparando siguiente elemento...</p>
                )}
              </div>

              {/* Right Zone - Ejército dorado */}
              <div
                className="battle-right-zone min-h-[400px] rounded-xl p-4 relative"
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  const e = event as ReactDragEvent<HTMLDivElement>;
                  const data = e.dataTransfer.getData('text/plain');
                  if (!data) return;
                  const parts = data.split('-');
                  if (parts.length >= 2) {
                    const value = parseInt(parts[0]);
                    const id = parts.slice(1).join('-');
                    if (!isNaN(value)) {
                      handleDrop('right', value, id);
                    }
                  }
                }}
              >
                <h4 className="text-amber-200 text-center mb-4 font-bold text-lg">
                  Mayores que {currentGroup.pivot}
                </h4>
                <div className="flex flex-wrap justify-center gap-2 min-h-[300px]">
                  <AnimatePresence>
                    {currentGroup.right.map((value, idx) => (
                      <motion.div
                        key={`right-${value}-${idx}`}
                        initial={{ scale: 0, x: 100, rotate: 180 }}
                        animate={{ scale: 1, x: 0, rotate: 0 }}
                        exit={{ scale: 0, x: 100 }}
                        whileHover={{ scale: 1.05 }}
                      >
                        <button
                          type="button"
                          draggable
                          onDragStart={(e: ReactDragEvent<HTMLButtonElement>) => {
                            e.dataTransfer.setData('text/plain', `right-${value}-${idx}`);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onClick={() => handleMoveToSorted(value, 'right')}
                          className="battle-warrior-right w-16 h-16 rounded-full flex items-center justify-center font-bold text-lg cursor-grab active:cursor-grabbing"
                          title="Arrastra hacia arriba para ordenar o haz clic para mover a zona de ordenamiento"
                        >
                          {value}
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>


            <div className="mt-6 text-center">
              <p className="text-sky-200/90 text-sm mb-2">
                ⚔️ Arrastra los números que caen a la zona correcta: menores (izquierda), mayores (derecha)
              </p>
              <p className="text-emerald-300/90 text-sm mb-2">
                ✅ Divide y vencerás: solo separa. No importa el orden dentro de cada grupo.
              </p>
              {fallingElements.length > 0 && (
                <p className="text-amber-300 text-base mt-2">
                  ⚡ {fallingElements.length} número(s) cayendo - ¡Actúa!
                </p>
              )}
              {currentGroup && currentGroup.pivot !== null && (
                <p className="text-slate-300 text-sm mt-2">
                  Colocados: {currentGroup.left.length + currentGroup.right.length} / {currentGroup.elements.length - 1}
                </p>
              )}
            </div>

          </>
        )}

        <div className="battle-level-instruction mt-6">
          <p>
            El campo de batalla te enseña la estrategia más poderosa: dividir y vencer. Selecciona un pivote y divide los elementos: menores a la izquierda, mayores a la derecha, luego ordena los números de menor a mayor.
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}

