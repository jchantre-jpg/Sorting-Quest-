import { getRRHistory } from './polarConnect';
import { getAllPhysiologicalData } from './storage';

export interface HRVMetrics {
  meanRR: number;
  meanHR: number;
  sdnn: number;
  rmssd: number;
  pnn50: number;
  vlf: number;
  lf: number;
  hf: number;
  lfHfRatio: number;
  tp: number;
  sampleSize: number;
  timestamp: string;
}

export interface HRVInterpretation {
  meanRR: string;
  meanHR: string;
  sdnn: string;
  rmssd: string;
  pnn50: string;
  lf: string;
  hf: string;
  lfHfRatio: string;
  tp: string;
  overall: string;
}

function calculateMeanRR(rrIntervals: number[]): number | null {
  if (!rrIntervals || rrIntervals.length === 0) return null;
  const sum = rrIntervals.reduce((a, b) => a + b, 0);
  return sum / rrIntervals.length;
}

function calculateMeanHR(meanRR: number | null): number | null {
  if (!meanRR) return null;
  return 60000 / meanRR;
}

function calculateSDNN(rrIntervals: number[], meanRR: number | null): number | null {
  if (!rrIntervals || rrIntervals.length < 2 || !meanRR) return null;
  const variance = rrIntervals.reduce((sum, rr) => {
    return sum + Math.pow(rr - meanRR, 2);
  }, 0) / (rrIntervals.length - 1);
  return Math.sqrt(variance);
}

function calculateRMSSD(rrIntervals: number[]): number | null {
  if (!rrIntervals || rrIntervals.length < 2) return null;
  let sumSquaredDiffs = 0;
  for (let i = 0; i < rrIntervals.length - 1; i++) {
    const diff = rrIntervals[i + 1] - rrIntervals[i];
    sumSquaredDiffs += diff * diff;
  }
  return Math.sqrt(sumSquaredDiffs / (rrIntervals.length - 1));
}

function calculatePNN50(rrIntervals: number[]): number | null {
  if (!rrIntervals || rrIntervals.length < 2) return null;
  let nn50 = 0;
  for (let i = 0; i < rrIntervals.length - 1; i++) {
    if (Math.abs(rrIntervals[i + 1] - rrIntervals[i]) > 50) {
      nn50++;
    }
  }
  return (nn50 / (rrIntervals.length - 1)) * 100;
}

function calculateFrequencyMetrics(rrIntervals: number[]): { lf: number; hf: number; vlf: number; lfHfRatio: number } {
  if (!rrIntervals || rrIntervals.length < 10) {
    return { lf: 0, hf: 0, vlf: 0, lfHfRatio: 0 };
  }
  
  const timeSeries: Array<{ time: number; value: number }> = [];
  let currentTime = 0;
  rrIntervals.forEach(rr => {
    timeSeries.push({ time: currentTime, value: rr });
    currentTime += rr / 1000;
  });
  
  const totalDuration = currentTime;
  const samplingRate = rrIntervals.length / totalDuration;
  const n = rrIntervals.length;
  const meanRR = calculateMeanRR(rrIntervals);
  
  if (!meanRR) return { lf: 0, hf: 0, vlf: 0, lfHfRatio: 0 };
  
  const detrended = rrIntervals.map(rr => rr - meanRR);
  const windowed = detrended.map((value, i) => {
    const window = 0.5 * (1 - Math.cos(2 * Math.PI * i / (n - 1)));
    return value * window;
  });
  
  let vlfPower = 0;
  let lfPower = 0;
  let hfPower = 0;
  
  const windowSize = Math.max(64, Math.floor(n / 4));
  const overlap = windowSize / 2;
  
  for (let start = 0; start < n - windowSize; start += overlap) {
    const window = windowed.slice(start, start + windowSize);
    
    for (let k = 0; k < windowSize / 2; k++) {
      const freq = (k * samplingRate) / windowSize;
      if (freq > 0.4) break;
      
      let real = 0, imag = 0;
      for (let j = 0; j < window.length; j++) {
        const angle = 2 * Math.PI * k * j / windowSize;
        real += window[j] * Math.cos(angle);
        imag += window[j] * Math.sin(angle);
      }
      
      const power = (real * real + imag * imag) / windowSize;
      
      if (freq >= 0.0033 && freq < 0.04) {
        vlfPower += power;
      } else if (freq >= 0.04 && freq < 0.15) {
        lfPower += power;
      } else if (freq >= 0.15 && freq <= 0.4) {
        hfPower += power;
      }
    }
  }
  
  const normalizationFactor = 2 / (windowSize * windowSize);
  vlfPower *= normalizationFactor;
  lfPower *= normalizationFactor;
  hfPower *= normalizationFactor;
  
  const lfHfRatio = hfPower > 0 ? lfPower / hfPower : 0;
  
  return { vlf: vlfPower, lf: lfPower, hf: hfPower, lfHfRatio };
}

function calculateTP(sdnn: number | null, vlf: number, lf: number, hf: number): number {
  if (sdnn !== null && sdnn !== undefined) {
    return sdnn * sdnn;
  }
  return (vlf || 0) + (lf || 0) + (hf || 0);
}

// Función rápida para calcular HRV en tiempo real (solo métricas de dominio del tiempo)
export interface QuickHRVMetrics {
  sdnn: number;
  rmssd: number;
  meanHR: number;
  meanRR: number;
  sampleSize: number;
}

export function calculateQuickHRV(rrIntervals: number[]): QuickHRVMetrics | null {
  if (!rrIntervals || rrIntervals.length < 10) {
    return null;
  }
  
  // Filtrar valores válidos (300-2000 ms)
  const validRR = rrIntervals.filter(rr => rr >= 300 && rr <= 2000);
  if (validRR.length < 10) {
    return null;
  }
  
  // Calcular Mean RR y Mean HR (rápido)
  const meanRR = calculateMeanRR(validRR);
  if (!meanRR) return null;
  const meanHR = calculateMeanHR(meanRR);
  if (!meanHR) return null;
  
  // Calcular SDNN (rápido)
  const sdnn = calculateSDNN(validRR, meanRR);
  if (!sdnn) return null;
  
  // Calcular RMSSD (rápido)
  const rmssd = calculateRMSSD(validRR);
  if (!rmssd) return null;
  
  return {
    sdnn: parseFloat(sdnn.toFixed(2)),
    rmssd: parseFloat(rmssd.toFixed(2)),
    meanHR: parseFloat(meanHR.toFixed(2)),
    meanRR: parseFloat(meanRR.toFixed(2)),
    sampleSize: validRR.length
  };
}

// Interfaz extendida para análisis completo (incluye dominio de frecuencia)
export interface FullHRVMetrics extends QuickHRVMetrics {
  vlf: number;
  lf: number;
  hf: number;
  lfHfRatio: number;
  tp: number;
}

// Función para calcular HRV completo (tiempo + frecuencia) - Nivel 3
export function calculateFullHRV(rrIntervals: number[]): FullHRVMetrics | null {
  // Necesita mínimo 30 intervalos (aproximadamente 30-40 segundos)
  if (!rrIntervals || rrIntervals.length < 30) {
    return null;
  }
  
  const validRR = rrIntervals.filter(rr => rr >= 300 && rr <= 2000);
  if (validRR.length < 30) {
    return null;
  }
  
  // Calcular métricas de tiempo (rápido)
  const meanRR = calculateMeanRR(validRR);
  if (!meanRR) return null;
  const meanHR = calculateMeanHR(meanRR);
  if (!meanHR) return null;
  const sdnn = calculateSDNN(validRR, meanRR);
  if (!sdnn) return null;
  const rmssd = calculateRMSSD(validRR);
  if (!rmssd) return null;
  
  // Calcular métricas de dominio de frecuencia (lento - requiere FFT)
  const freqMetrics = calculateFrequencyMetrics(validRR);
  
  // Calcular TP (Potencia Total)
  const tp = calculateTP(sdnn, freqMetrics.vlf, freqMetrics.lf, freqMetrics.hf);
  
  return {
    sdnn: parseFloat(sdnn.toFixed(2)),
    rmssd: parseFloat(rmssd.toFixed(2)),
    meanHR: parseFloat(meanHR.toFixed(2)),
    meanRR: parseFloat(meanRR.toFixed(2)),
    sampleSize: validRR.length,
    vlf: parseFloat(freqMetrics.vlf.toFixed(2)),
    lf: parseFloat(freqMetrics.lf.toFixed(2)),
    hf: parseFloat(freqMetrics.hf.toFixed(2)),
    lfHfRatio: parseFloat(freqMetrics.lfHfRatio.toFixed(2)),
    tp: parseFloat(tp.toFixed(2))
  };
}

export function calculateHRVMetrics(rrIntervals: number[]): HRVMetrics | null {
  const validRR = rrIntervals.filter(rr => rr >= 300 && rr <= 2000);
  
  if (!validRR || validRR.length < 10) {
    return null;
  }
  
  const meanRR = calculateMeanRR(validRR);
  if (!meanRR) return null;
  
  const meanHR = calculateMeanHR(meanRR);
  if (!meanHR) return null;
  
  const sdnn = calculateSDNN(validRR, meanRR);
  if (!sdnn) return null;
  
  const rmssd = calculateRMSSD(validRR);
  if (!rmssd) return null;
  
  const pnn50 = calculatePNN50(validRR);
  if (!pnn50) return null;
  
  const freqMetrics = calculateFrequencyMetrics(validRR);
  const tp = calculateTP(sdnn, freqMetrics.vlf, freqMetrics.lf, freqMetrics.hf);
  
  return {
    meanRR: parseFloat(meanRR.toFixed(2)),
    meanHR: parseFloat(meanHR.toFixed(2)),
    sdnn: parseFloat(sdnn.toFixed(2)),
    rmssd: parseFloat(rmssd.toFixed(2)),
    pnn50: parseFloat(pnn50.toFixed(2)),
    vlf: parseFloat(freqMetrics.vlf.toFixed(2)),
    lf: parseFloat(freqMetrics.lf.toFixed(2)),
    hf: parseFloat(freqMetrics.hf.toFixed(2)),
    lfHfRatio: parseFloat(freqMetrics.lfHfRatio.toFixed(2)),
    tp: parseFloat(tp.toFixed(2)),
    sampleSize: validRR.length,
    timestamp: new Date().toISOString()
  };
}

export function analyzeHRVRealTime(): { metrics: HRVMetrics; interpretation: HRVInterpretation } | null {
  const rrHistory = getRRHistory();
  
  if (rrHistory.length < 10) {
    return null;
  }
  
  const rrIntervals = rrHistory
    .map(record => record.rr)
    .filter(rr => rr >= 300 && rr <= 2000);
  
  if (rrIntervals.length < 10) {
    return null;
  }
  
  const metrics = calculateHRVMetrics(rrIntervals);
  if (!metrics) return null;
  
  const interpretation = interpretHRV(metrics);
  
  return {
    metrics,
    interpretation
  };
}

export async function analyzeHRVFromStorage(): Promise<{
  metrics: HRVMetrics;
  interpretation: HRVInterpretation;
  rawData: any[];
  rrIntervals: number[];
  timestamp: string;
} | null> {
  try {
    const playerData = JSON.parse(localStorage.getItem('playerData') || '{}');
    const playerId = playerData.id || 0;
    
    const allData = await getAllPhysiologicalData(playerId);
    
    if (!allData || allData.length < 10) {
      return null;
    }
    
    const rrData = allData
      .filter(record => (record as any).rr && (record as any).rr > 0)
      .map(record => (record as any).rr);
    
    let rrIntervals = rrData;
    if (rrIntervals.length < 10) {
      rrIntervals = allData
        .filter(record => record.bpm && record.bpm > 30 && record.bpm < 200)
        .map(record => 60000 / record.bpm);
    }
    
    if (rrIntervals.length < 10) {
      return null;
    }
    
    const metrics = calculateHRVMetrics(rrIntervals);
    if (!metrics) return null;
    
    const interpretation = interpretHRV(metrics);
    
    return {
      metrics,
      interpretation,
      rawData: allData,
      rrIntervals,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error analizando HRV desde almacenamiento:', error);
    return null;
  }
}

function interpretHRV(metrics: HRVMetrics): HRVInterpretation {
  const interpretation: HRVInterpretation = {
    meanRR: '',
    meanHR: '',
    sdnn: '',
    rmssd: '',
    pnn50: '',
    lf: '',
    hf: '',
    lfHfRatio: '',
    tp: '',
    overall: ''
  };
  
  if (metrics.meanHR < 60) {
    interpretation.meanHR = 'Frecuencia cardíaca baja - estado de reposo/relajación';
  } else if (metrics.meanHR < 100) {
    interpretation.meanHR = 'Frecuencia cardíaca normal - actividad moderada';
  } else {
    interpretation.meanHR = 'Frecuencia cardíaca elevada - alta activación';
  }
  
  if (metrics.sdnn < 20) {
    interpretation.sdnn = 'Baja variabilidad - posible fatiga o agotamiento';
  } else if (metrics.sdnn < 50) {
    interpretation.sdnn = 'Variabilidad moderada - sistema funcionando normalmente';
  } else {
    interpretation.sdnn = 'Alta variabilidad - buena adaptación emocional y salud';
  }
  
  if (metrics.rmssd < 20) {
    interpretation.rmssd = 'Bajo RMSSD - posible agotamiento o tensión';
  } else if (metrics.rmssd < 50) {
    interpretation.rmssd = 'RMSSD moderado - estado intermedio';
  } else {
    interpretation.rmssd = 'Alto RMSSD - relajación y emociones positivas';
  }
  
  if (metrics.pnn50 < 5) {
    interpretation.pnn50 = 'Bajo pNN50 - posible estrés o ansiedad';
  } else if (metrics.pnn50 < 20) {
    interpretation.pnn50 = 'pNN50 moderado - estado normal';
  } else {
    interpretation.pnn50 = 'Alto pNN50 - estado de calma y relajación';
  }
  
  if (metrics.lf < 100) {
    interpretation.lf = 'LF bajo - posible pasividad o fatiga';
  } else if (metrics.lf < 500) {
    interpretation.lf = 'LF moderado - alerta y control normal';
  } else {
    interpretation.lf = 'LF alto - alta concentración y esfuerzo mental';
  }
  
  if (metrics.hf < 100) {
    interpretation.hf = 'HF bajo - posible preocupación o miedo';
  } else if (metrics.hf < 500) {
    interpretation.hf = 'HF moderado - bienestar normal';
  } else {
    interpretation.hf = 'HF alto - calma y bienestar elevado';
  }
  
  if (metrics.lfHfRatio < 0.5) {
    interpretation.lfHfRatio = 'Ratio bajo - dominancia parasimpática (relajación)';
  } else if (metrics.lfHfRatio < 2.0) {
    interpretation.lfHfRatio = 'Ratio equilibrado - balance simpático-parasimpático';
  } else {
    interpretation.lfHfRatio = 'Ratio alto - dominancia simpática (activación/estrés)';
  }
  
  if (metrics.tp < 500) {
    interpretation.tp = 'Baja potencia total - sistema nervioso con poca energía';
  } else if (metrics.tp < 2000) {
    interpretation.tp = 'Potencia total moderada - energía normal';
  } else {
    interpretation.tp = 'Alta potencia total - sistema nervioso muy activo';
  }
  
  if (metrics.sdnn > 50 && metrics.rmssd > 50 && metrics.pnn50 > 20 && metrics.lfHfRatio < 2.0) {
    interpretation.overall = 'Estado óptimo - equilibrio emocional y físico excelente';
  } else if (metrics.sdnn < 30 || metrics.rmssd < 20 || metrics.lfHfRatio > 3.0) {
    interpretation.overall = 'Estado de fatiga o estrés - considerar descanso';
  } else {
    interpretation.overall = 'Estado moderado - sistema funcionando normalmente';
  }
  
  return interpretation;
}

export function generateHRVReport(): { metrics: HRVMetrics; interpretation: HRVInterpretation; timestamp: string } | { error: string } {
  const analysis = analyzeHRVRealTime();
  
  if (!analysis) {
    return {
      error: 'No hay suficientes datos HRV para el análisis'
    };
  }
  
  return {
    metrics: analysis.metrics,
    interpretation: analysis.interpretation,
    timestamp: analysis.metrics.timestamp
  };
}

