import { getCurrentBPM } from './polarConnect';
import { updateDifficulty, getFlowState, setFlowState } from './addEngine';

// Automata states: 0 = Aburrido, 1 = Flow, 2 = Estresado
let currentState = 1;
let stateHistory: number[] = [];
let updateInterval: ReturnType<typeof setInterval> | null = null;

export function initAutomata(playerProfile?: { flow?: number }): void {
  // Clear previous interval if exists
  if (updateInterval) {
    clearInterval(updateInterval);
    updateInterval = null;
  }
  
  // Reset state
  resetAutomata();
  
  // Sync flowState with add_engine
  let flowStateValue: number;
  if (playerProfile && playerProfile.flow) {
    flowStateValue = playerProfile.flow;
  } else {
    flowStateValue = 80;
  }
  
  // Sync with add_engine
  setFlowState(flowStateValue);
  
  // Update state every 2 seconds
  updateInterval = setInterval(() => {
    updateAutomataState();
  }, 2000);
}

function updateAutomataState(): number {
  const bpm = getCurrentBPM();
  const flowStateValue = getFlowState();
  
  if (!bpm || !flowStateValue) {
    return currentState;
  }
  
  // Determine new state based on BPM
  let newState: number;
  
  if (bpm < flowStateValue - 5) {
    newState = 0; // Aburrido
  } else if (bpm > flowStateValue + 5) {
    newState = 2; // Estresado
  } else {
    newState = 1; // Flow
  }
  
  // Apply cellular automata rules (simplified)
  // Rule: If previous state was different, add some inertia
  if (stateHistory.length > 0) {
    const lastState = stateHistory[stateHistory.length - 1];
    
    // If state change is abrupt, apply smoothing
    if (newState !== lastState) {
      // Check if it's a persistent change (last 3 states)
      const recentStates = stateHistory.slice(-2);
      const allSame = recentStates.every(s => s === newState);
      
      if (!allSame) {
        // Maintain previous state with slight bias
        newState = lastState;
      }
    }
  }
  
  currentState = newState;
  stateHistory.push(newState);
  
  // Keep only last 30 states (1 minute of history)
  if (stateHistory.length > 30) {
    stateHistory.shift();
  }
  
  // Update difficulty based on state
  updateDifficulty();
  
  return currentState;
}

export function getCurrentState(): number {
  return currentState;
}

export function getStateName(): string {
  const names: Record<number, string> = {
    0: 'Aburrido',
    1: 'Flow',
    2: 'Estresado'
  };
  return names[currentState] || 'Desconocido';
}

export function getStateHistory(): number[] {
  return [...stateHistory];
}

function resetAutomata(): void {
  currentState = 1;
  stateHistory = [];
}

export function cleanupAutomata(): void {
  if (updateInterval) {
    clearInterval(updateInterval);
    updateInterval = null;
  }
  resetAutomata();
}

