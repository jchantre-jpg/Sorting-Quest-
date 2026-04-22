// Firestore storage management - Cloud database sync
import { 
  collection, 
  doc, 
  addDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy,
  Timestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { PlayerProfile, PhysiologicalData, GameResult, TestResult, HRVMetrics, ImportedStudent, CompletePlayerData } from '../types';

// Helper to convert Firestore Timestamp to ISO string
const toISOString = (value: any): string => {
  if (value?.toDate) {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value || new Date().toISOString();
};

// Helper to convert data for Firestore (remove undefined and convert dates)
const prepareForFirestore = (data: any): any => {
  const prepared: any = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      if (value instanceof Date) {
        prepared[key] = Timestamp.fromDate(value);
      } else if (typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)) {
        prepared[key] = prepareForFirestore(value);
      } else {
        prepared[key] = value;
      }
    }
  }
  return prepared;
};

// Player Profiles
export async function savePlayerProfileToFirestore(profile: Omit<PlayerProfile, 'id'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'playerProfiles'), {
      ...prepareForFirestore(profile),
      timestamp: Timestamp.now()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving player profile to Firestore:', error);
    throw error;
  }
}

export async function getPlayerProfileFromFirestore(id: string): Promise<PlayerProfile | null> {
  try {
    const docRef = doc(db, 'playerProfiles', id);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        ...data,
        id: parseInt(docSnap.id) || 0,
        timestamp: toISOString(data.timestamp)
      } as PlayerProfile;
    }
    return null;
  } catch (error) {
    console.error('Error getting player profile from Firestore:', error);
    throw error;
  }
}

export async function getAllPlayerProfilesFromFirestore(): Promise<PlayerProfile[]> {
  try {
    const q = query(collection(db, 'playerProfiles'), orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map((doc) => ({
      ...doc.data(),
      id: parseInt(doc.id) || 0,
      timestamp: toISOString(doc.data()?.timestamp)
    })) as PlayerProfile[];
  } catch (error) {
    console.error('Error getting all player profiles from Firestore:', error);
    throw error;
  }
}

// Physiological Data
export async function savePhysiologicalDataToFirestore(data: Omit<PhysiologicalData, 'id'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'physiologicalData'), {
      ...prepareForFirestore(data),
      timestamp: Timestamp.now()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving physiological data to Firestore:', error);
    throw error;
  }
}

export async function getAllPhysiologicalDataFromFirestore(playerId: number): Promise<PhysiologicalData[]> {
  try {
    const q = query(
      collection(db, 'physiologicalData'),
      where('playerId', '==', playerId),
      orderBy('timestamp', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        id: parseInt(doc.id) || 0,
        timestamp: toISOString(data.timestamp)
      } as PhysiologicalData;
    });
  } catch (error) {
    console.error('Error getting physiological data from Firestore:', error);
    throw error;
  }
}

// Game Results
export async function saveGameResultToFirestore(result: Omit<GameResult, 'id'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'gameResults'), {
      ...prepareForFirestore(result),
      timestamp: Timestamp.now()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving game result to Firestore:', error);
    throw error;
  }
}

export async function getAllGameResultsFromFirestore(playerId: number): Promise<GameResult[]> {
  try {
    const q = query(
      collection(db, 'gameResults'),
      where('playerId', '==', playerId),
      orderBy('timestamp', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        id: parseInt(doc.id) || 0,
        timestamp: toISOString(data.timestamp)
      } as GameResult;
    });
  } catch (error) {
    console.error('Error getting game results from Firestore:', error);
    throw error;
  }
}

// Test Results
export async function saveTestResultToFirestore(result: Omit<TestResult, 'id'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'testResults'), {
      ...prepareForFirestore(result),
      timestamp: Timestamp.now()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving test result to Firestore:', error);
    throw error;
  }
}

export async function getAllTestResultsFromFirestore(playerId: number): Promise<TestResult[]> {
  try {
    const q = query(
      collection(db, 'testResults'),
      where('playerId', '==', playerId),
      orderBy('timestamp', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        id: parseInt(doc.id) || 0,
        timestamp: toISOString(data.timestamp)
      } as TestResult;
    });
  } catch (error) {
    console.error('Error getting test results from Firestore:', error);
    throw error;
  }
}

// HRV Metrics
export async function saveHRVMetricsToFirestore(metrics: Omit<HRVMetrics, 'id'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'hrvMetrics'), {
      ...prepareForFirestore(metrics),
      timestamp: Timestamp.now()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving HRV metrics to Firestore:', error);
    throw error;
  }
}

// Imported Students
export async function saveImportedStudentToFirestore(student: Omit<ImportedStudent, 'id'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'importedStudents'), {
      ...prepareForFirestore(student),
      timestamp: Timestamp.now()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving imported student to Firestore:', error);
    throw error;
  }
}

export async function getAllImportedStudentsFromFirestore(): Promise<ImportedStudent[]> {
  try {
    const q = query(collection(db, 'importedStudents'), orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        id: parseInt(doc.id) || 0,
        timestamp: toISOString(data.timestamp)
      } as ImportedStudent;
    });
  } catch (error) {
    console.error('Error getting imported students from Firestore:', error);
    throw error;
  }
}

// Mapeo de campos en inglés a español para Firebase
const mapToSpanishFields = (data: Omit<CompletePlayerData, 'id'>): any => {
  return {
    idJugador: data.playerId,
    nombre: data.username || 'Sin nombre', // Asegurar que siempre haya nombre
    edad: data.age || 0, // Asegurar que siempre haya edad
    respuestaPrimeraPregunta: data.firstQuestionAnswer || 'No especificado',
    respuestaSegundaPregunta: data.secondQuestionAnswer || 'No especificado',
    otroMetodo: data.otherMethod || '',
    resultadosNiveles: (data.levelResults || []).map(lr => ({
      nivel: lr.level,
      algoritmo: lr.algorithm,
      estrellas: lr.stars,
      tiempo: lr.time,
      intentos: lr.attempts,
      completado: lr.completed,
      fecha: lr.timestamp
    })),
    respuestasEncuestaFinal: (data.finalSurveyAnswers || []).map(fa => ({
      indicePregunta: fa.questionIndex,
      respuesta: fa.answer || '',
      escalasIMI: {
        interes: fa.imiScores?.interest || 0,
        esfuerzo: fa.imiScores?.effort || 0,
        presion: fa.imiScores?.pressure || 0
      }
    })),
    fechaRegistro: data.timestamp || new Date().toISOString()
  };
};

// Complete Player Data - Guarda todos los datos consolidados del jugador
export async function saveCompletePlayerDataToFirestore(data: Omit<CompletePlayerData, 'id'>): Promise<string> {
  try {
    const spanishData = mapToSpanishFields(data);
    
    console.log('🔥 Guardando en Firebase - Colección: completePlayerData');
    console.log('📋 Datos en español:', {
      idJugador: spanishData.idJugador,
      nombre: spanishData.nombre,
      edad: spanishData.edad,
      niveles: spanishData.resultadosNiveles?.length || 0,
      respuestas: spanishData.respuestasEncuestaFinal?.length || 0
    });
    
    const docRef = await addDoc(collection(db, 'completePlayerData'), {
      ...prepareForFirestore(spanishData),
      timestamp: Timestamp.now()
    });
    
    console.log('✅ Documento guardado exitosamente en completePlayerData');
    console.log('📄 ID del documento:', docRef.id);
    console.log('🔗 Ver en Firebase Console: https://console.firebase.google.com/project/sorting-b207d/firestore/data/~2FcompletePlayerData~2F' + docRef.id);
    
    return docRef.id;
  } catch (error) {
    console.error('❌ ERROR guardando complete player data en Firestore:', error);
    console.error('Detalles del error:', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    throw error;
  }
}

// Mapeo de campos en español a inglés para leer desde Firebase
const mapFromSpanishFields = (data: any): CompletePlayerData => {
  return {
    id: data.id,
    playerId: data.idJugador || data.playerId,
    username: data.nombre || data.username,
    age: data.edad || data.age,
    firstQuestionAnswer: data.respuestaPrimeraPregunta || data.firstQuestionAnswer,
    secondQuestionAnswer: data.respuestaSegundaPregunta || data.secondQuestionAnswer,
    otherMethod: data.otroMetodo || data.otherMethod,
    levelResults: (data.resultadosNiveles || data.levelResults || []).map((lr: any) => ({
      level: lr.nivel || lr.level,
      algorithm: lr.algoritmo || lr.algorithm,
      stars: lr.estrellas !== undefined ? lr.estrellas : lr.stars,
      time: lr.tiempo !== undefined ? lr.tiempo : lr.time,
      attempts: lr.intentos !== undefined ? lr.intentos : lr.attempts,
      completed: lr.completado !== undefined ? lr.completado : lr.completed,
      timestamp: lr.fecha || lr.timestamp
    })),
    finalSurveyAnswers: (data.respuestasEncuestaFinal || data.finalSurveyAnswers || []).map((fa: any) => ({
      questionIndex: fa.indicePregunta !== undefined ? fa.indicePregunta : fa.questionIndex,
      answer: fa.respuesta || fa.answer,
      imiScores: fa.escalasIMI ? {
        interest: fa.escalasIMI.interes !== undefined ? fa.escalasIMI.interes : fa.escalasIMI.interest,
        effort: fa.escalasIMI.esfuerzo !== undefined ? fa.escalasIMI.esfuerzo : fa.escalasIMI.effort,
        pressure: fa.escalasIMI.presion !== undefined ? fa.escalasIMI.presion : fa.escalasIMI.pressure
      } : fa.imiScores
    })),
    timestamp: data.fechaRegistro || data.timestamp || toISOString(data.timestamp)
  };
};

export async function getCompletePlayerDataFromFirestore(playerId: number): Promise<CompletePlayerData | null> {
  try {
    // Intentar buscar por idJugador (español) primero
    try {
      const q = query(
        collection(db, 'completePlayerData'),
        where('idJugador', '==', playerId),
        orderBy('timestamp', 'desc')
      );
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.docs.length > 0) {
        const doc = querySnapshot.docs[0];
        return mapFromSpanishFields({
          ...doc.data(),
          id: doc.id
        });
      }
    } catch (error) {
      // Si falla (por ejemplo, índice no creado), continuar con el fallback
      console.warn('Error searching by idJugador, trying fallback:', error);
    }
    
    // Fallback: buscar por playerId (inglés) para compatibilidad con datos antiguos
    try {
      const q2 = query(
        collection(db, 'completePlayerData'),
        where('playerId', '==', playerId),
        orderBy('timestamp', 'desc')
      );
      const querySnapshot2 = await getDocs(q2);
      
      if (querySnapshot2.docs.length > 0) {
        const doc = querySnapshot2.docs[0];
        return mapFromSpanishFields({
          ...doc.data(),
          id: doc.id
        });
      }
    } catch (error) {
      console.warn('Error searching by playerId:', error);
    }
    
    return null;
  } catch (error) {
    console.error('Error getting complete player data from Firestore:', error);
    throw error;
  }
}

export async function getAllCompletePlayerDataFromFirestore(): Promise<CompletePlayerData[]> {
  try {
    const q = query(collection(db, 'completePlayerData'), orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => mapFromSpanishFields({
      ...doc.data(),
      id: doc.id
    }));
  } catch (error) {
    console.error('Error getting all complete player data from Firestore:', error);
    throw error;
  }
}

