// Hybrid storage: IndexedDB (local) + Firestore (cloud sync)
// This allows offline functionality with cloud backup
import * as localStorage from './storage';
import * as firestoreStorage from './firestoreStorage';

const USE_FIRESTORE = true; // Set to true to enable Firestore sync

// Player Profiles
export async function savePlayerProfile(profile: Omit<import('../types').PlayerProfile, 'id'>): Promise<number> {
  // Always save locally first (for offline support)
  const localId = await localStorage.savePlayerProfile(profile);
  
  // NO guardar en Firestore aquí - todo se guarda en completePlayerData al final
  // Los datos se consolidan y guardan en completePlayerData cuando se completa el test
  
  return localId;
}

export async function getAllPlayerProfiles(): Promise<import('../types').PlayerProfile[]> {
  // Try Firestore first if enabled, fallback to local
  if (USE_FIRESTORE) {
    try {
      const firestoreProfiles = await firestoreStorage.getAllPlayerProfilesFromFirestore();
      return firestoreProfiles;
    } catch (error) {
      console.warn('Failed to get from Firestore, using local storage:', error);
    }
  }
  
  return await localStorage.getAllPlayerProfiles();
}

// Physiological Data
export async function savePhysiologicalData(data: Omit<import('../types').PhysiologicalData, 'id'>): Promise<number> {
  const localId = await localStorage.savePhysiologicalData(data);
  
  // NO guardar en Firestore aquí - los datos fisiológicos no se incluyen en completePlayerData
  // Se mantienen solo en IndexedDB local para análisis si es necesario
  
  return localId;
}

// Game Results
export async function saveGameResult(result: Omit<import('../types').GameResult, 'id'>): Promise<number> {
  const localId = await localStorage.saveGameResult(result);
  
  // NO guardar en Firestore aquí - todo se guarda en completePlayerData al final
  // Los datos se consolidan y guardan en completePlayerData cuando se completa el test
  
  return localId;
}

// Test Results
export async function saveTestResult(result: Omit<import('../types').TestResult, 'id'>): Promise<number> {
  const localId = await localStorage.saveTestResult(result);
  
  // NO guardar en Firestore aquí - todo se guarda en completePlayerData al final
  // Los datos se consolidan y guardan en completePlayerData cuando se completa el test
  
  return localId;
}

// Re-export all local storage functions for compatibility
export * from './storage';

