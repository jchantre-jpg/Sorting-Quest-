// Utility functions to consolidate and save complete player data to Firebase
import type { PlayerProfile, GameResult, TestResult, CompletePlayerData } from '../types';
import { saveCompletePlayerDataToFirestore } from './firestoreStorage';
import { getAllGameResults } from './storage';

// Contar intentos por nivel desde los resultados guardados
export async function getAttemptsForLevel(playerId: number, level: number): Promise<number> {
  try {
    const allResults = await getAllGameResults(playerId);
    // Contar todos los intentos (completados y no completados) para este nivel
    const levelResults = allResults.filter(r => r.level === level);
    return levelResults.length;
  } catch (error) {
    console.error('Error getting attempts for level:', error);
    return 1; // Si hay error, asumir que es el primer intento
  }
}

// Consolidar todos los datos del jugador y guardarlos en Firebase
export async function consolidateAndSavePlayerData(
  playerProfile: PlayerProfile,
  gameResults: GameResult[],
  testResult: TestResult | null
): Promise<string> {
  try {
    // Organizar resultados por nivel
    const levelResultsMap = new Map<number, GameResult[]>();
    gameResults.forEach(result => {
      if (!levelResultsMap.has(result.level)) {
        levelResultsMap.set(result.level, []);
      }
      levelResultsMap.get(result.level)!.push(result);
    });

    // Crear array de resultados por nivel con intentos
    // SIEMPRE incluir los 6 niveles, incluso si no fueron completados
    const levelResults: CompletePlayerData['levelResults'] = [];
    
    // Mapeo de algoritmos por nivel
    const algorithmNames: Record<number, string> = {
      1: 'Bubble Sort',
      2: 'Insertion Sort',
      3: 'Selection Sort',
      4: 'Quick Sort',
      5: 'Merge Sort',
      6: 'Shell Sort'
    };
    
    for (let level = 1; level <= 6; level++) {
      const levelAttempts = levelResultsMap.get(level) || [];
      
      // El último intento completado exitosamente
      const completedAttempt = levelAttempts
        .filter(r => r.completed)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
      
      if (completedAttempt) {
        // Nivel completado exitosamente
        levelResults.push({
          level,
          algorithm: completedAttempt.algorithm,
          stars: completedAttempt.stars || 0,
          time: completedAttempt.time,
          attempts: levelAttempts.length, // Total de intentos (completados y no completados)
          completed: true,
          timestamp: completedAttempt.timestamp
        });
      } else if (levelAttempts.length > 0) {
        // Nivel intentado pero no completado - usar el último intento (fallido)
        const lastAttempt = levelAttempts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
        levelResults.push({
          level,
          algorithm: lastAttempt.algorithm || algorithmNames[level] || `Nivel ${level}`,
          stars: 0, // No completado = 0 estrellas
          time: lastAttempt.time || 0, // Tiempo hasta que perdió
          attempts: levelAttempts.length, // Total de intentos fallidos
          completed: false,
          timestamp: lastAttempt.timestamp
        });
      } else {
        // Nivel nunca intentado - incluir con valores por defecto
        levelResults.push({
          level,
          algorithm: algorithmNames[level] || `Nivel ${level}`,
          stars: 0,
          time: 0,
          attempts: 0,
          completed: false,
          timestamp: new Date().toISOString() // Usar timestamp actual
        });
      }
    }

    // Procesar respuestas de la encuesta final
    const finalSurveyAnswers: CompletePlayerData['finalSurveyAnswers'] = [];
    
    if (testResult && testResult.detailedAnswers) {
      // Usar las respuestas detalladas si están disponibles
      testResult.detailedAnswers.forEach(detail => {
        finalSurveyAnswers.push({
          questionIndex: detail.questionIndex,
          answer: detail.answer,
          imiScores: detail.imiScores
        });
      });
    } else if (testResult) {
      // Si no hay respuestas detalladas, intentar reconstruirlas desde answers e imiScores
      // Nota: Esto es menos preciso, pero mantiene compatibilidad
      Object.entries(testResult.answers).forEach(([, answer], index) => {
        finalSurveyAnswers.push({
          questionIndex: index,
          answer,
          imiScores: testResult.imiScores || {
            interest: 0,
            effort: 0,
            pressure: 0
          }
        });
      });
    }

    // Crear el objeto consolidado
    // Asegurar que siempre haya nombre y edad
    const completeData: Omit<CompletePlayerData, 'id'> = {
      playerId: playerProfile.id || 0,
      username: playerProfile.username || 'Sin nombre',
      age: playerProfile.age || 0,
      firstQuestionAnswer: playerProfile.studyTime || 'No especificado', // Primera pregunta: tiempo de estudio
      secondQuestionAnswer: playerProfile.studyMethod || 'No especificado', // Segunda pregunta: método de estudio
      otherMethod: playerProfile.otherMethod || '',
      levelResults,
      finalSurveyAnswers,
      timestamp: new Date().toISOString()
    };
    
    // Log para verificar datos antes de guardar
    console.log('📦 Datos consolidados antes de guardar en Firebase:', {
      idJugador: completeData.playerId,
      nombre: completeData.username,
      edad: completeData.age,
      niveles: completeData.levelResults.length,
      respuestasEncuesta: completeData.finalSurveyAnswers.length
    });

    // Guardar en Firebase
    const docId = await saveCompletePlayerDataToFirestore(completeData);
    console.log('Complete player data saved to Firestore with ID:', docId);
    
    return docId;
  } catch (error) {
    console.error('Error consolidating and saving player data:', error);
    throw error;
  }
}

