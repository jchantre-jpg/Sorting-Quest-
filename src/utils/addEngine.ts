import { getCurrentBPM, getRRHistory } from './polarConnect';
import { calculateQuickHRV, calculateFullHRV, type QuickHRVMetrics, type FullHRVMetrics } from './hrvAnalysis';

export interface DifficultyAdjustments {
  speed: number;
  timeLimit: number;
  distractors: number;
  musicTempo: number;
}

let flowState: number | null = null;
let fCmin: number | null = null; // BPM mínimo (aburrimiento)
let fCmax: number | null = null; // BPM máximo (estrés/motivación)
let currentDifficulty = 50; // Base difficulty (0-100)
let difficultyAdjustments: DifficultyAdjustments = {
  speed: 1.0,
  timeLimit: 60,
  distractors: 0,
  musicTempo: 1.0
};
let updateInterval: ReturnType<typeof setInterval> | null = null;

// HRV Cache para modo híbrido
interface HRVCache {
  sdnn: number;
  rmssd: number;
  meanHR: number;
  state: number;
  timestamp: number;
  needsAdjustment?: boolean;
  forced?: boolean;
}

let hrvCache: HRVCache | null = null;
let lastHRVValidation = 0;
let lastFullHRVValidation = 0;
let gameStartTime = 0;

// Nivel 2: Validación rápida con SDNN/RMSSD (cada 12 segundos)
const HRV_QUICK_VALIDATION_INTERVAL = 12000; // 12 segundos
const HRV_QUICK_WINDOW_SIZE = 15000; // 15 segundos de datos RR

// Nivel 3: Validación completa con HF/LF/LF/HF (cada 30 segundos, después de 60 segundos)
const HRV_FULL_VALIDATION_INTERVAL = 30000; // 30 segundos
const HRV_FULL_WINDOW_SIZE = 60000; // 60 segundos de datos RR
const FFT_ACTIVATION_DELAY = 60000; // Activar análisis completo después de 60 segundos

export function initADDEngine(playerProfile?: { flow?: number; fCmin?: number; fCmax?: number }): void {
  // Clear previous interval if exists
  if (updateInterval) {
    clearInterval(updateInterval);
    updateInterval = null;
  }
  
  // Reset difficulty on start
  resetDifficulty();
  
  // Reset HRV cache y timers
  hrvCache = null;
  lastHRVValidation = 0;
  lastFullHRVValidation = 0;
  gameStartTime = Date.now(); // Marcar inicio del juego para activar nivel 3 después de 60 seg
  
  // Obtener valores de calibración del perfil del jugador
  if (playerProfile) {
    // Obtener fCmin (BPM mínimo - aburrimiento)
    if (playerProfile.fCmin !== undefined) {
      fCmin = playerProfile.fCmin;
    } else if ((playerProfile as any).fcMin !== undefined) {
      fCmin = (playerProfile as any).fcMin; // Variante del nombre
    }
    
    // Obtener fCmax (BPM máximo - estrés/motivación)
    if (playerProfile.fCmax !== undefined) {
      fCmax = playerProfile.fCmax;
    } else if ((playerProfile as any).fcMax !== undefined) {
      fCmax = (playerProfile as any).fcMax; // Variante del nombre
    }
    
    // Obtener flowState (BPM óptimo - punto medio)
    if (playerProfile.flow !== undefined) {
      flowState = playerProfile.flow;
    } else if (fCmin !== null && fCmax !== null) {
      // Si no hay flowState pero sí hay fCmin y fCmax, calcularlo
      flowState = Math.round((fCmin + fCmax) / 2);
    }
  }
  
  // Si no hay calibración, usar valores por defecto
  if (!fCmin) fCmin = 70;
  if (!fCmax) fCmax = 90;
  if (!flowState) flowState = 80;
  
  console.log('🎮 Motor ADD Híbrido de 3 Niveles inicializado:');
  console.log(`   fCmin (Aburrimiento): ${fCmin} BPM`);
  console.log(`   fCmax (Estrés/Motivación): ${fCmax} BPM`);
  console.log(`   Flow State (Óptimo): ${flowState} BPM`);
  console.log(`   Nivel 1 (BPM): Cada 2 segundos`);
  console.log(`   Nivel 2 (SDNN/RMSSD): Cada ${HRV_QUICK_VALIDATION_INTERVAL / 1000} segundos`);
  console.log(`   Nivel 3 (HF/LF/LF/HF): Cada ${HRV_FULL_VALIDATION_INTERVAL / 1000} segundos (después de ${FFT_ACTIVATION_DELAY / 1000} seg)`);
  
  // Start ADD loop
  updateInterval = setInterval(updateDifficulty, 2000); // Update every 2 seconds
}

export function updateDifficulty(): { state: number; difficulty: number; adjustments: DifficultyAdjustments } | null {
  const currentBPM = getCurrentBPM();
  const currentTime = Date.now();
  
  if (!currentBPM || !flowState) {
    return null; // No BPM data or no flow state
  }
  
  // 1. DECISIÓN RÁPIDA CON BPM (cada 2 segundos)
  let state = determineState(currentBPM);
  
  // 2. REFINAR CON HRV CACHEADO (si existe y es reciente - menos de 20 segundos)
  if (hrvCache && (currentTime - hrvCache.timestamp) < 20000) {
    // HRV válido de hace menos de 20 segundos
    if (hrvCache.forced) {
      // Fue un conflicto fuerte, priorizar HRV
      state = hrvCache.state;
      console.log(`🔄 ADD: Usando estado forzado por HRV: ${getStateName(state)}`);
    } else if (hrvCache.needsAdjustment) {
      // Hay un conflicto pendiente, ajustar suavemente
      state = smoothTransition(state, hrvCache.state);
      console.log(`⚠️ ADD: Ajuste suave. BPM=${getStateName(state)}, HRV=${getStateName(hrvCache.state)}`);
    } else if (state === hrvCache.state) {
      // Coinciden, todo está bien
      // console.log('✅ ADD: Estado confirmado por HRV');
    }
  }
  
  // 3. VALIDACIÓN PERIÓDICA CON HRV - SISTEMA DE 3 NIVELES
  
  // Nivel 2: Validación rápida (SDNN/RMSSD) cada 12 segundos (desde el inicio)
  if (currentTime - lastHRVValidation > HRV_QUICK_VALIDATION_INTERVAL) {
    validateWithQuickHRV(currentTime, state);
    lastHRVValidation = currentTime;
  }
  
  // Nivel 3: Validación completa (HF/LF/LF/HF) cada 30 segundos (después de 60 segundos)
  const gameDuration = currentTime - gameStartTime;
  if (gameDuration > FFT_ACTIVATION_DELAY) {
    // Ya pasaron 60 segundos, activar análisis completo
    if (currentTime - lastFullHRVValidation > HRV_FULL_VALIDATION_INTERVAL) {
      validateWithFullHRV(currentTime, state);
      lastFullHRVValidation = currentTime;
    }
  }
  
  // 4. APLICAR AJUSTES INMEDIATAMENTE (sin esperar HRV)
  switch(state) {
    case 0: // Aburrido
      increaseDifficulty();
      break;
    case 1: // Flow
      maintainDifficulty();
      break;
    case 2: // Estresado
      decreaseDifficulty();
      break;
  }
  
  return {
    state,
    difficulty: currentDifficulty,
    adjustments: difficultyAdjustments
  };
}

function determineState(bpm: number): number {
  // Si no hay valores de calibración, usar umbral fijo
  if (!fCmin || !fCmax || !flowState) {
    const threshold = 5;
    if (bpm < (flowState || 80) - threshold) return 0; // Aburrido
    if (bpm > (flowState || 80) + threshold) return 2; // Estresado
    return 1; // Flow
  }
  
  // Calcular umbrales dinámicos basados en la calibración del jugador
  const totalRange = fCmax - fCmin;
  const flowRange = totalRange * 0.2; // 20% del rango total es la zona de flow
  const flowThreshold = Math.max(3, Math.min(flowRange, 8)); // Entre 3 y 8 BPM
  
  // Punto medio entre fCmin y flowState (zona de transición aburrimiento → flow)
  const minToFlowMidpoint = (fCmin + flowState) / 2;
  
  // Punto medio entre flowState y fCmax (zona de transición flow → estrés)
  const flowToMaxMidpoint = (flowState + fCmax) / 2;
  
  // Determinar estado basándose en la posición del BPM en el rango calibrado
  if (bpm < minToFlowMidpoint) {
    return 0; // Aburrido (BPM está más cerca de fCmin)
  } else if (bpm > flowToMaxMidpoint) {
    return 2; // Estresado (BPM está más cerca de fCmax)
  } else if (bpm >= flowState - flowThreshold && bpm <= flowState + flowThreshold) {
    return 1; // Flow (BPM está en la zona óptima)
  } else if (bpm < flowState) {
    return 0; // Más cerca del aburrimiento
  } else {
    return 2; // Más cerca del estrés
  }
}

function increaseDifficulty(): void {
  // Increase speed, reduce time, add distractors
  if (currentDifficulty < 100) {
    currentDifficulty = Math.min(100, currentDifficulty + 2);
  }
  
  difficultyAdjustments.speed = Math.min(2.0, difficultyAdjustments.speed + 0.05);
  difficultyAdjustments.timeLimit = Math.max(30, difficultyAdjustments.timeLimit - 1);
  difficultyAdjustments.distractors = Math.min(3, difficultyAdjustments.distractors + 0.1);
  difficultyAdjustments.musicTempo = Math.min(1.5, difficultyAdjustments.musicTempo + 0.02);
}

function decreaseDifficulty(): void {
  // Decrease speed, increase time, remove distractors
  if (currentDifficulty > 0) {
    currentDifficulty = Math.max(0, currentDifficulty - 2);
  }
  
  difficultyAdjustments.speed = Math.max(0.5, difficultyAdjustments.speed - 0.05);
  difficultyAdjustments.timeLimit = Math.min(90, difficultyAdjustments.timeLimit + 1);
  difficultyAdjustments.distractors = Math.max(0, difficultyAdjustments.distractors - 0.1);
  difficultyAdjustments.musicTempo = Math.max(0.7, difficultyAdjustments.musicTempo - 0.02);
}

function maintainDifficulty(): void {
  // Keep current parameters
}

// Nivel 2: Validación rápida con SDNN/RMSSD (cada 12 segundos)
function validateWithQuickHRV(currentTime: number, currentBPMState: number): void {
  try {
    const rrHistory = getRRHistory();
    
    // Obtener últimos intervalos R-R (últimos 15 segundos)
    const recentRR = rrHistory
      .filter(record => record.timestamp > currentTime - HRV_QUICK_WINDOW_SIZE)
      .map(record => record.rr);
    
    // Verificar que hay suficientes datos (mínimo 10 intervalos)
    if (recentRR.length < 10) {
      // No hay suficientes datos todavía
      return;
    }
    
    // Calcular métricas HRV rápidas (SDNN, RMSSD)
    const quickHRV = calculateQuickHRV(recentRR);
    if (!quickHRV) {
      return;
    }
    
    // Determinar estado con HRV rápido
    const hrvState = determineStateFromQuickHRV(quickHRV);
    
    // Comparar con el estado actual del BPM
    const difference = Math.abs(hrvState - currentBPMState);
    
    if (difference === 0) {
      // ✅ COINCIDEN: Alta confianza, todo está bien
      hrvCache = {
        sdnn: quickHRV.sdnn,
        rmssd: quickHRV.rmssd,
        meanHR: quickHRV.meanHR,
        state: hrvState,
        timestamp: currentTime,
        needsAdjustment: false,
        forced: false
      };
      console.log(`✅ ADD-HRV (Nivel 2): Validación confirmada. Estado=${getStateName(hrvState)}, RMSSD=${quickHRV.rmssd.toFixed(1)}ms`);
    } else if (difference === 1) {
      // ⚠️ CONFLICTO LEVE: Difieren por 1 nivel, ajuste suave en próximos ciclos
      hrvCache = {
        sdnn: quickHRV.sdnn,
        rmssd: quickHRV.rmssd,
        meanHR: quickHRV.meanHR,
        state: hrvState,
        timestamp: currentTime,
        needsAdjustment: true,
        forced: false
      };
      console.log(`⚠️ ADD-HRV (Nivel 2): Conflicto leve. BPM=${getStateName(currentBPMState)}, HRV=${getStateName(hrvState)}, RMSSD=${quickHRV.rmssd.toFixed(1)}ms`);
    } else {
      // ❌ CONFLICTO FUERTE: Difieren por 2 niveles, priorizar HRV inmediatamente
      hrvCache = {
        sdnn: quickHRV.sdnn,
        rmssd: quickHRV.rmssd,
        meanHR: quickHRV.meanHR,
        state: hrvState,
        timestamp: currentTime,
        needsAdjustment: false,
        forced: true
      };
      console.log(`❌ ADD-HRV (Nivel 2): Conflicto fuerte. BPM=${getStateName(currentBPMState)}, HRV=${getStateName(hrvState)}, RMSSD=${quickHRV.rmssd.toFixed(1)}ms, SDNN=${quickHRV.sdnn.toFixed(1)}ms. Priorizando HRV.`);
    }
  } catch (error) {
    console.warn('Error en validación HRV rápida:', error);
    // Continuar sin HRV si hay error
  }
}

// Nivel 3: Validación completa con análisis de dominio de frecuencia (cada 30 segundos, después de 60 segundos)
function validateWithFullHRV(currentTime: number, currentBPMState: number): void {
  try {
    const rrHistory = getRRHistory();
    
    // Obtener últimos intervalos R-R (últimos 60 segundos para análisis de frecuencia)
    const recentRR = rrHistory
      .filter(record => record.timestamp > currentTime - HRV_FULL_WINDOW_SIZE)
      .map(record => record.rr);
    
    // Verificar que hay suficientes datos para análisis de frecuencia (mínimo 30 intervalos)
    if (recentRR.length < 30) {
      // No hay suficientes datos todavía, no hacer nada (el nivel 2 seguirá funcionando)
      console.log(`⏳ ADD-HRV (Nivel 3): Esperando más datos (${recentRR.length}/30 intervalos)`);
      return;
    }
    
    // Calcular métricas HRV completas (SDNN, RMSSD, HF, LF, LF/HF)
    const fullHRV = calculateFullHRV(recentRR);
    if (!fullHRV) {
      return;
    }
    
    // Determinar estado con HRV completo (usa LF/HF como métrica principal)
    const hrvState = determineStateFromFullHRV(fullHRV);
    
    // Comparar con el estado actual del BPM
    const difference = Math.abs(hrvState - currentBPMState);
    
    if (difference === 0) {
      // ✅ COINCIDEN: Alta confianza, todo está bien
      hrvCache = {
        sdnn: fullHRV.sdnn,
        rmssd: fullHRV.rmssd,
        meanHR: fullHRV.meanHR,
        state: hrvState,
        timestamp: currentTime,
        needsAdjustment: false,
        forced: false
      };
      console.log(`✅ ADD-HRV (Nivel 3): Validación completa confirmada. Estado=${getStateName(hrvState)}, LF/HF=${fullHRV.lfHfRatio.toFixed(2)}, RMSSD=${fullHRV.rmssd.toFixed(1)}ms, HF=${fullHRV.hf.toFixed(1)}, LF=${fullHRV.lf.toFixed(1)}`);
    } else if (difference === 1) {
      // ⚠️ CONFLICTO LEVE: Difieren por 1 nivel, ajuste suave en próximos ciclos
      hrvCache = {
        sdnn: fullHRV.sdnn,
        rmssd: fullHRV.rmssd,
        meanHR: fullHRV.meanHR,
        state: hrvState,
        timestamp: currentTime,
        needsAdjustment: true,
        forced: false
      };
      console.log(`⚠️ ADD-HRV (Nivel 3): Conflicto leve detectado. BPM=${getStateName(currentBPMState)}, HRV=${getStateName(hrvState)}, LF/HF=${fullHRV.lfHfRatio.toFixed(2)}, RMSSD=${fullHRV.rmssd.toFixed(1)}ms`);
    } else {
      // ❌ CONFLICTO FUERTE: Difieren por 2 niveles, priorizar HRV inmediatamente
      hrvCache = {
        sdnn: fullHRV.sdnn,
        rmssd: fullHRV.rmssd,
        meanHR: fullHRV.meanHR,
        state: hrvState,
        timestamp: currentTime,
        needsAdjustment: false,
        forced: true
      };
      console.log(`❌ ADD-HRV (Nivel 3): Conflicto fuerte detectado. BPM=${getStateName(currentBPMState)}, HRV=${getStateName(hrvState)}, LF/HF=${fullHRV.lfHfRatio.toFixed(2)}, RMSSD=${fullHRV.rmssd.toFixed(1)}ms, SDNN=${fullHRV.sdnn.toFixed(1)}ms, HF=${fullHRV.hf.toFixed(1)}, LF=${fullHRV.lf.toFixed(1)}. Priorizando HRV completo.`);
    }
  } catch (error) {
    console.warn('Error en validación HRV completa:', error);
    // Continuar sin HRV completo si hay error (el nivel 2 seguirá funcionando)
  }
}

// Determinar estado emocional basándose en métricas HRV rápidas (Nivel 2: solo SDNN/RMSSD)
function determineStateFromQuickHRV(hrv: QuickHRVMetrics): number {
  // Estados basados en HRV:
  // - SDNN bajo (< 20) → Estrés/Ansiedad (2)
  // - SDNN alto (> 50) → Calma/Relajación → podría ser aburrimiento (0) o flow (1)
  // - RMSSD bajo (< 20) → Estrés/Ansiedad (2)
  // - RMSSD alto (> 50) → Relajación/Calma (0 o 1)
  
  let stressScore = 0;
  let calmScore = 0;
  
  // Análisis SDNN (variabilidad total)
  if (hrv.sdnn < 20) {
    stressScore += 2; // Baja variabilidad = estrés/agotamiento
  } else if (hrv.sdnn > 50) {
    calmScore += 1; // Alta variabilidad = buena adaptación/calma
  }
  
  // Análisis RMSSD (variación latido-latido, indicador parasimpático)
  if (hrv.rmssd < 20) {
    stressScore += 2; // RMSSD bajo = estrés, ansiedad, miedo
  } else if (hrv.rmssd > 50) {
    calmScore += 1; // RMSSD alto = emociones positivas, relajación, calma
  }
  
  // Decisión final basada en scores y BPM promedio
  if (stressScore >= 4) {
    return 2; // Estresado (evidencia fuerte de estrés)
  }
  
  if (calmScore >= 3) {
    // Alta calma, determinar si es aburrimiento o flow según BPM
    if (hrv.meanHR < (flowState || 80) - 3) {
      return 0; // Aburrido (calma + BPM bajo)
    } else if (hrv.meanHR >= (flowState || 80) - 5 && hrv.meanHR <= (flowState || 80) + 5) {
      return 1; // Flow (calma + BPM óptimo)
    } else {
      return 0; // Más relajado que flow, posible aburrimiento
    }
  }
  
  if (calmScore >= 2) {
    // Calma moderada
    if (hrv.meanHR < (flowState || 80)) {
      return 0; // Más cerca del aburrimiento
    } else {
      return 1; // Más cerca del flow
    }
  }
  
  // Por defecto, usar el estado basado en BPM promedio
  return determineState(hrv.meanHR);
}

// Determinar estado emocional basándose en métricas HRV completas (Nivel 3: incluye HF/LF/LF/HF)
function determineStateFromFullHRV(hrv: FullHRVMetrics): number {
  let stressScore = 0;
  let calmScore = 0;
  let flowScore = 0;
  
  // ===== MÉTRICAS DE TIEMPO =====
  
  // Análisis SDNN (variabilidad total)
  if (hrv.sdnn < 20) {
    stressScore += 2; // Baja variabilidad = estrés/agotamiento
  } else if (hrv.sdnn > 50) {
    calmScore += 1; // Alta variabilidad = buena adaptación/calma
  }
  
  // Análisis RMSSD (variación latido-latido, indicador parasimpático)
  if (hrv.rmssd < 20) {
    stressScore += 2; // RMSSD bajo = estrés, ansiedad, miedo
  } else if (hrv.rmssd > 50) {
    calmScore += 1; // RMSSD alto = emociones positivas, relajación, calma
  }
  
  // ===== MÉTRICAS DE DOMINIO DE FRECUENCIA =====
  
  // Análisis HF (Potencia Alta Frecuencia) - Respiración/Parasimpático
  // ⬆ HF → calma, relajación, seguridad, bienestar
  // ⬇ HF → ansiedad, miedo, preocupación
  if (hrv.hf < 100) {
    stressScore += 1; // HF bajo = ansiedad, miedo, preocupación
  } else if (hrv.hf > 500) {
    calmScore += 1; // HF alto = calma, relajación, bienestar
  } else {
    flowScore += 1; // HF moderado = estado balanceado (posible flow)
  }
  
  // Análisis LF (Potencia Baja Frecuencia) - Barorreceptores/Simpático
  // ⬆ LF → concentración, stress, interés
  if (hrv.lf < 100) {
    calmScore += 1; // LF muy bajo = posible pasividad/fatiga
  } else if (hrv.lf > 500) {
    // LF alto puede indicar concentración (flow) O estrés
    // Se evalúa junto con LF/HF ratio
    flowScore += 1;
  }
  
  // Análisis LF/HF Ratio (BALANCE AUTONÓMICO) - ⭐ MÉTRICA CLAVE
  // ⬆ LF/HF > 2.5 → ansiedad, ira, esfuerzo mental → ESTRESADO
  // LF/HF 0.5-2.5 → balance normal → FLOW
  // ⬇ LF/HF < 0.5 → relajación profunda, recuperación → ABURRIDO
  if (hrv.lfHfRatio > 2.5) {
    stressScore += 3; // Ansiedad, ira, esfuerzo mental fuerte
  } else if (hrv.lfHfRatio < 0.5) {
    calmScore += 2; // Relajación profunda
  } else {
    // Balance normal (0.5 - 2.5) → posible flow
    flowScore += 2;
  }
  
  // ===== DECISIÓN FINAL =====
  
  // Priorizar conflictos fuertes
  if (stressScore >= 5) {
    return 2; // Estresado (evidencia fuerte)
  }
  
  if (calmScore >= 4) {
    // Alta calma, determinar si es aburrimiento o flow
    if (hrv.meanHR < (flowState || 80) - 3) {
      return 0; // Aburrido (calma + BPM bajo)
    } else if (hrv.meanHR >= (flowState || 80) - 5 && hrv.meanHR <= (flowState || 80) + 5) {
      return 1; // Flow (calma + BPM óptimo)
    }
    return 0; // Más relajado, posible aburrimiento
  }
  
  // Si hay puntuación de flow y no hay conflicto fuerte
  if (flowScore >= 2 && stressScore < 3 && calmScore < 3) {
    return 1; // Flow (balance autonómico óptimo)
  }
  
  if (calmScore >= 2) {
    // Calma moderada
    if (hrv.meanHR < (flowState || 80)) {
      return 0; // Más cerca del aburrimiento
    }
    return 1; // Más cerca del flow
  }
  
  // Por defecto, usar estado basado en BPM promedio
  return determineState(hrv.meanHR);
}

// Transición suave entre estados cuando hay conflicto leve
function smoothTransition(currentState: number, hrvState: number): number {
  // Promedio ponderado: 70% estado actual (BPM), 30% HRV
  const weighted = Math.round(currentState * 0.7 + hrvState * 0.3);
  return Math.max(0, Math.min(2, weighted));
}

// Helper para obtener nombre del estado
function getStateName(state: number): string {
  const names: Record<number, string> = {
    0: 'Aburrido',
    1: 'Flow',
    2: 'Estresado'
  };
  return names[state] || 'Desconocido';
}

function resetDifficulty(): void {
  currentDifficulty = 50;
  difficultyAdjustments = {
    speed: 1.0,
    timeLimit: 60,
    distractors: 0,
    musicTempo: 1.0
  };
}

export function getDifficultyAdjustments(): DifficultyAdjustments {
  return { ...difficultyAdjustments };
}

export function getFlowState(): number | null {
  return flowState;
}

export function setFlowState(value: number): void {
  flowState = value;
}

export function cleanupADDEngine(): void {
  if (updateInterval) {
    clearInterval(updateInterval);
    updateInterval = null;
  }
}

