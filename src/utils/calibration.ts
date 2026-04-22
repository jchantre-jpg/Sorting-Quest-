// Calibración fisiológica (FC en reposo / máx / flow).
import { getCurrentBPM, getBPMHistory } from './polarConnect';
import { savePhysiologicalData } from './storage';
import { playMusic, stopMusic, Music } from './audio';

export interface CalibrationData {
  fCmin: number;
  fCmax: number;
  flow: number;
}

let calibrationData: CalibrationData = {
  fCmin: 0,
  fCmax: 0,
  flow: 0
};

let phase1BPMs: number[] = [];
let phase2BPMs: number[] = [];
let phase1TimeRemaining = 90;
let phase2TimeRemaining = 90;

export function initCalibration(): void {
  startPhase1();
}

function startPhase1(): void {
  phase1BPMs = [];
  phase1TimeRemaining = 90;
  
  playMusic(Music.AMBIENT_CALM, true);
  
  const bpmInterval = setInterval(async () => {
    const bpm = getCurrentBPM();
    if (bpm > 0) {
      phase1BPMs.push(bpm);
      updatePhase1Display(bpm);
      
      await savePhysiologicalData({
        playerId: 0,
        timestamp: new Date().toISOString(),
        bpm,
        state: 'calibracion_fase1_aburrimiento'
      });
    }
  }, 1000);
  
  const timerInterval = setInterval(() => {
    phase1TimeRemaining--;
    if (phase1TimeRemaining <= 0) {
      clearInterval(timerInterval);
      clearInterval(bpmInterval);
      finishPhase1();
    }
  }, 1000);
}

function updatePhase1Display(bpm: number): void {
  if (phase1BPMs.length > 0) {
    const avg = phase1BPMs.reduce((a, b) => a + b, 0) / phase1BPMs.length;
    // Update UI if needed
  }
}

function finishPhase1(): void {
  const avg = phase1BPMs.length > 0
    ? phase1BPMs.reduce((a, b) => a + b, 0) / phase1BPMs.length
    : 70;
  
  calibrationData.fCmin = Math.round(avg);
  
  const playerData = JSON.parse(localStorage.getItem('playerData') || '{}');
  if (playerData) {
    playerData.fCmin = calibrationData.fCmin;
    localStorage.setItem('playerData', JSON.stringify(playerData));
  }
  
  stopMusic();
  startPhase2();
}

function startPhase2(): void {
  phase2BPMs = [];
  phase2TimeRemaining = 90;
  
  playMusic(Music.TENSION, true);
  
  const bpmInterval = setInterval(async () => {
    const bpm = getCurrentBPM();
    if (bpm > 0) {
      phase2BPMs.push(bpm);
      updatePhase2Display(bpm);
      
      await savePhysiologicalData({
        playerId: 0,
        timestamp: new Date().toISOString(),
        bpm,
        state: 'calibracion_fase2_desafio'
      });
    }
  }, 1000);
  
  const timerInterval = setInterval(() => {
    phase2TimeRemaining--;
    if (phase2TimeRemaining <= 0) {
      clearInterval(timerInterval);
      clearInterval(bpmInterval);
      finishPhase2();
    }
  }, 1000);
}

function updatePhase2Display(bpm: number): void {
  const max = Math.max(...phase2BPMs, bpm);
  // Update UI if needed
}

function finishPhase2(): void {
  const max = phase2BPMs.length > 0
    ? Math.max(...phase2BPMs)
    : 100;
  
  calibrationData.fCmax = max;
  calibrationData.flow = Math.round((calibrationData.fCmin + calibrationData.fCmax) / 2);
  
  const playerData = JSON.parse(localStorage.getItem('playerData') || '{}');
  if (playerData) {
    playerData.fCmax = calibrationData.fCmax;
    playerData.flow = calibrationData.flow;
    localStorage.setItem('playerData', JSON.stringify(playerData));
  }
  
  stopMusic();
}

export function getCalibrationData(): CalibrationData {
  return { ...calibrationData };
}

export function setCalibrationData(data: CalibrationData): void {
  calibrationData = { ...data };
}

