import type { PlayerProfile, PhysiologicalData, GameResult, TestResult, HRVMetrics, ImportedStudent } from '../types';

let db: IDBDatabase | null = null;
const DB_NAME = 'SortingSpaceDB';
const DB_VERSION = 2;

export async function initStorage(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };
    
    request.onupgradeneeded = (event) => {
      const target = event.target as IDBOpenDBRequest;
      db = target.result;
      
      // Object stores
      if (!db.objectStoreNames.contains('playerProfiles')) {
        const profileStore = db.createObjectStore('playerProfiles', { keyPath: 'id', autoIncrement: true });
        profileStore.createIndex('username', 'username', { unique: false });
        profileStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('physiologicalData')) {
        const physioStore = db.createObjectStore('physiologicalData', { keyPath: 'id', autoIncrement: true });
        physioStore.createIndex('timestamp', 'timestamp', { unique: false });
        physioStore.createIndex('playerId', 'playerId', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('gameResults')) {
        const gameStore = db.createObjectStore('gameResults', { keyPath: 'id', autoIncrement: true });
        gameStore.createIndex('playerId', 'playerId', { unique: false });
        gameStore.createIndex('level', 'level', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('testResults')) {
        const testStore = db.createObjectStore('testResults', { keyPath: 'id', autoIncrement: true });
        testStore.createIndex('playerId', 'playerId', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('hrvMetrics')) {
        const hrvStore = db.createObjectStore('hrvMetrics', { keyPath: 'id', autoIncrement: true });
        hrvStore.createIndex('timestamp', 'timestamp', { unique: false });
        hrvStore.createIndex('playerId', 'playerId', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('importedStudents')) {
        const importedStore = db.createObjectStore('importedStudents', { keyPath: 'id', autoIncrement: true });
        importedStore.createIndex('studentId', 'studentId', { unique: false });
        importedStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };
  });
}

export async function savePlayerProfile(profile: Omit<PlayerProfile, 'id'>): Promise<number> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['playerProfiles'], 'readwrite');
    const store = transaction.objectStore('playerProfiles');
    const request = store.add({ ...profile, timestamp: new Date().toISOString() });
    
    request.onsuccess = () => resolve(request.result as number);
    request.onerror = () => reject(request.error);
  });
}

export async function getPlayerProfile(id: number): Promise<PlayerProfile | null> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['playerProfiles'], 'readonly');
    const store = transaction.objectStore('playerProfiles');
    const request = store.get(id);
    
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllPlayerProfiles(): Promise<PlayerProfile[]> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['playerProfiles'], 'readonly');
    const store = transaction.objectStore('playerProfiles');
    const request = store.getAll();
    
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function savePhysiologicalData(data: Omit<PhysiologicalData, 'id'>): Promise<number> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['physiologicalData'], 'readwrite');
    const store = transaction.objectStore('physiologicalData');
    const request = store.add({ ...data, timestamp: new Date().toISOString() });
    
    request.onsuccess = () => resolve(request.result as number);
    request.onerror = () => reject(request.error);
  });
}

export async function saveGameResult(result: Omit<GameResult, 'id'>): Promise<number> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['gameResults'], 'readwrite');
    const store = transaction.objectStore('gameResults');
    const request = store.add({ ...result, timestamp: new Date().toISOString() });
    
    request.onsuccess = () => resolve(request.result as number);
    request.onerror = () => reject(request.error);
  });
}

export async function saveTestResult(result: Omit<TestResult, 'id'>): Promise<number> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['testResults'], 'readwrite');
    const store = transaction.objectStore('testResults');
    const request = store.add({ ...result, timestamp: new Date().toISOString() });
    
    request.onsuccess = () => resolve(request.result as number);
    request.onerror = () => reject(request.error);
  });
}

export async function saveHRVMetrics(metrics: Omit<HRVMetrics, 'id'>): Promise<number> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['hrvMetrics'], 'readwrite');
    const store = transaction.objectStore('hrvMetrics');
    const request = store.add({ ...metrics, timestamp: new Date().toISOString() });
    
    request.onsuccess = () => resolve(request.result as number);
    request.onerror = () => reject(request.error);
  });
}

export async function saveImportedStudent(student: Omit<ImportedStudent, 'id'>): Promise<number> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['importedStudents'], 'readwrite');
    const store = transaction.objectStore('importedStudents');
    const request = store.add({ ...student, timestamp: new Date().toISOString() });
    
    request.onsuccess = () => resolve(request.result as number);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllImportedStudents(): Promise<ImportedStudent[]> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['importedStudents'], 'readonly');
    const store = transaction.objectStore('importedStudents');
    const request = store.getAll();
    
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteAllImportedStudents(): Promise<void> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['importedStudents'], 'readwrite');
    const store = transaction.objectStore('importedStudents');
    const request = store.clear();
    
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function updatePlayerProfile(id: number, updates: Partial<PlayerProfile>): Promise<void> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['playerProfiles'], 'readwrite');
    const store = transaction.objectStore('playerProfiles');
    const getRequest = store.get(id);
    
    getRequest.onsuccess = () => {
      const profile = getRequest.result;
      if (profile) {
        const updated = { ...profile, ...updates, updatedAt: new Date().toISOString() };
        const putRequest = store.put(updated);
        putRequest.onsuccess = () => resolve();
        putRequest.onerror = () => reject(putRequest.error);
      } else {
        reject(new Error('Profile not found'));
      }
    };
    
    getRequest.onerror = () => reject(getRequest.error);
  });
}

export async function deletePlayerProfile(id: number): Promise<void> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['playerProfiles'], 'readwrite');
    const store = transaction.objectStore('playerProfiles');
    const request = store.delete(id);
    
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getAllPhysiologicalData(playerId: number): Promise<PhysiologicalData[]> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['physiologicalData'], 'readonly');
    const store = transaction.objectStore('physiologicalData');
    const index = store.index('playerId');
    const request = index.getAll(playerId);
    
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllGameResults(playerId: number): Promise<GameResult[]> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['gameResults'], 'readonly');
    const store = transaction.objectStore('gameResults');
    const index = store.index('playerId');
    const request = index.getAll(playerId);
    
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllTestResults(playerId: number): Promise<TestResult[]> {
  if (!db) await initStorage();
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction(['testResults'], 'readonly');
    const store = transaction.objectStore('testResults');
    const index = store.index('playerId');
    const request = index.getAll(playerId);
    
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function exportToCSV(): Promise<void> {
  try {
    const playerData = JSON.parse(localStorage.getItem('playerData') || '{}');
    const playerId = playerData.id || 0;
    
    const [profiles, gameResults, testResults, physiologicalData] = await Promise.all([
      getAllPlayerProfiles(),
      getAllGameResults(playerId),
      getAllTestResults(playerId),
      getAllPhysiologicalData(playerId)
    ]);
    
    // Generate CSV content
    let csv = 'ID,Username,Age,StudyTime,StudyMethod,Score,Lives,TestScore,Timestamp\n';
    
    profiles.forEach(profile => {
      const gameResult = gameResults.find(r => r.playerId === profile.id);
      const testResult = testResults.find(r => r.playerId === profile.id);
      
      csv += `${profile.id || ''},${profile.username || ''},${profile.age || ''},${profile.studyTime || ''},${profile.studyMethod || ''},${gameResult?.score || 0},${gameResult?.lives || 0},${testResult?.totalCorrect || 0},${profile.timestamp || ''}\n`;
    });
    
    // Download CSV
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sorting-space-data-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting CSV:', error);
    throw error;
  }
}

export async function exportToJSON(includeProcessed = true): Promise<void> {
  try {
    const playerData = JSON.parse(localStorage.getItem('playerData') || '{}');
    const playerId = playerData.id || 0;
    
    const [profiles, gameResults, testResults, physiologicalData] = await Promise.all([
      getAllPlayerProfiles(),
      getAllGameResults(playerId),
      getAllTestResults(playerId),
      getAllPhysiologicalData(playerId)
    ]);
    
    const exportData: any = {
      metadata: {
        playerId,
        username: playerData.username || '',
        exportDate: new Date().toISOString(),
        totalRecords: physiologicalData.length
      },
      profiles,
      gameResults,
      testResults,
      rawData: physiologicalData.map(record => ({
        timestamp: record.timestamp,
        hr: record.bpm || null,
        rr: (record as any).rr || null,
        fase: record.level ? `nivel ${record.level}` : (record.state || ''),
        estado: record.state || null
      }))
    };
    
    if (includeProcessed) {
      try {
        // Import dinámico para evitar dependencia circular (storage ↔ hrvAnalysis).
        const { analyzeHRVFromStorage } = await import('./hrvAnalysis');
        const hrvAnalysis = await analyzeHRVFromStorage();
        if (hrvAnalysis && hrvAnalysis.metrics) {
          exportData.processedMetrics = {
            meanRR: hrvAnalysis.metrics.meanRR,
            meanHR: hrvAnalysis.metrics.meanHR,
            SDNN: hrvAnalysis.metrics.sdnn,
            RMSSD: hrvAnalysis.metrics.rmssd,
            pNN50: hrvAnalysis.metrics.pnn50,
            LF: hrvAnalysis.metrics.lf,
            HF: hrvAnalysis.metrics.hf,
            'LF/HF': hrvAnalysis.metrics.lfHfRatio,
            TP: hrvAnalysis.metrics.tp,
            timestamp: hrvAnalysis.timestamp
          };
          if (hrvAnalysis.interpretation) {
            exportData.interpretation = hrvAnalysis.interpretation;
          }
        }
      } catch (error) {
        console.warn('Could not include processed metrics:', error);
      }
    }
    
    const json = JSON.stringify(exportData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sorting-space-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting JSON:', error);
    throw error;
  }
}

// Exportar datos de BPM agrupados por sección
export async function exportBPMDataBySection(): Promise<void> {
  try {
    const playerData = JSON.parse(localStorage.getItem('playerData') || '{}');
    const playerId = playerData.id || 0;
    
    // Obtener todos los datos fisiológicos
    const allPhysiologicalData = await getAllPhysiologicalData(playerId);
    
    // Agrupar datos por sección
    const bpmData: {
      introduccion: Array<{ timestamp: string; bpm: number; state?: string }>;
      activacion: Array<{ timestamp: string; bpm: number; state?: string }>;
      nivel1: Array<{ timestamp: string; bpm: number; state?: string }>;
      nivel2: Array<{ timestamp: string; bpm: number; state?: string }>;
      nivel3: Array<{ timestamp: string; bpm: number; state?: string }>;
      nivel4: Array<{ timestamp: string; bpm: number; state?: string }>;
      nivel5: Array<{ timestamp: string; bpm: number; state?: string }>;
      nivel6: Array<{ timestamp: string; bpm: number; state?: string }>;
      otros: Array<{ timestamp: string; bpm: number; state?: string; level?: number }>;
    } = {
      introduccion: [],
      activacion: [],
      nivel1: [],
      nivel2: [],
      nivel3: [],
      nivel4: [],
      nivel5: [],
      nivel6: [],
      otros: []
    };
    
    // Clasificar cada registro según su sección
    allPhysiologicalData.forEach(record => {
      const bpmRecord = {
        timestamp: record.timestamp,
        bpm: record.bpm,
        state: record.state || undefined
      };
      
      // Introducción (calibración aburrimiento)
      if (record.state === 'calibracion_aburrimiento') {
        bpmData.introduccion.push(bpmRecord);
      }
      // Activación (calibración estrés)
      else if (record.state === 'calibracion_estres_maximo' || 
               record.state === 'calibracion_fase2_desafio' ||
               record.state === 'calibracion_estres') {
        bpmData.activacion.push(bpmRecord);
      }
      // Niveles del juego
      else if (record.level !== undefined) {
        switch (record.level) {
          case 1:
            bpmData.nivel1.push(bpmRecord);
            break;
          case 2:
            bpmData.nivel2.push(bpmRecord);
            break;
          case 3:
            bpmData.nivel3.push(bpmRecord);
            break;
          case 4:
            bpmData.nivel4.push(bpmRecord);
            break;
          case 5:
            bpmData.nivel5.push(bpmRecord);
            break;
          case 6:
            bpmData.nivel6.push(bpmRecord);
            break;
          default:
            bpmData.otros.push({
              ...bpmRecord,
              level: record.level
            });
        }
      }
      // Otros datos
      else {
        bpmData.otros.push(bpmRecord);
      }
    });
    
    // Crear objeto de exportación con metadatos
    const exportData = {
      metadata: {
        playerId,
        username: playerData.username || '',
        exportDate: new Date().toISOString(),
        totalRecords: allPhysiologicalData.length,
        summary: {
          introduccion: {
            count: bpmData.introduccion.length,
            avgBPM: bpmData.introduccion.length > 0
              ? Math.round(bpmData.introduccion.reduce((sum, r) => sum + r.bpm, 0) / bpmData.introduccion.length)
              : null,
            minBPM: bpmData.introduccion.length > 0
              ? Math.min(...bpmData.introduccion.map(r => r.bpm))
              : null,
            maxBPM: bpmData.introduccion.length > 0
              ? Math.max(...bpmData.introduccion.map(r => r.bpm))
              : null
          },
          activacion: {
            count: bpmData.activacion.length,
            avgBPM: bpmData.activacion.length > 0
              ? Math.round(bpmData.activacion.reduce((sum, r) => sum + r.bpm, 0) / bpmData.activacion.length)
              : null,
            minBPM: bpmData.activacion.length > 0
              ? Math.min(...bpmData.activacion.map(r => r.bpm))
              : null,
            maxBPM: bpmData.activacion.length > 0
              ? Math.max(...bpmData.activacion.map(r => r.bpm))
              : null
          },
          nivel1: { count: bpmData.nivel1.length },
          nivel2: { count: bpmData.nivel2.length },
          nivel3: { count: bpmData.nivel3.length },
          nivel4: { count: bpmData.nivel4.length },
          nivel5: { count: bpmData.nivel5.length },
          nivel6: { count: bpmData.nivel6.length }
        }
      },
      datos: bpmData
    };
    
    // Descargar JSON
    const json = JSON.stringify(exportData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `datos-bpm-${playerData.username || 'jugador'}-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting BPM data:', error);
    throw error;
  }
}


