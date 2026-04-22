// Test Screen - Updated to show one question per screen with IMI scale
import { useState } from 'react';
import { motion } from 'framer-motion';
import { saveTestResult } from '../../utils/syncStorage';
import type { PlayerProfile } from '../../types';
import { selectRandomQuestions, type Question } from '../../constants/questions';

interface TestScreenProps {
  playerData: PlayerProfile;
  questions: Question[]; // Mantener compatibilidad pero no se usa directamente
  onSubmit: (answers: Record<string, string>, totalCorrect: number, imiScores: { interest: number; effort: number; pressure: number }, detailedAnswers?: Array<{ questionIndex: number; answer: string; imiScores: { interest: number; effort: number; pressure: number } }>) => void;
}

interface IMIScore {
  interest?: number;
  effort?: number;
  pressure?: number;
}

export default function TestScreen({ playerData, questions, onSubmit }: TestScreenProps) {
  // Seleccionar 6 preguntas aleatorias (una de cada categoría)
  const [selectedQuestions] = useState<Question[]>(() => selectRandomQuestions());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [imiScores, setImiScores] = useState<Record<number, IMIScore>>({});
  const [currentQuestion, setCurrentQuestion] = useState(0);

  const handleAnswer = (questionIndex: number, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionIndex]: answer
    }));
  };

  const handleIMIChange = (questionIndex: number, type: 'interest' | 'effort' | 'pressure', value: number) => {
    setImiScores(prev => {
      const current = prev[questionIndex] || {};
      return {
        ...prev,
        [questionIndex]: {
          ...current,
          [type]: value,
        }
      };
    });
  };

  const handleNext = () => {
    if (currentQuestion < selectedQuestions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    let totalCorrect = 0;
    selectedQuestions.forEach((q, idx) => {
      if (answers[idx] === q.correct) {
        totalCorrect++;
      }
    });

    // Calcular promedios IMI (solo de los valores que fueron seleccionados)
    const allImiScores = Object.values(imiScores);
    const interestValues = allImiScores.map(s => s.interest).filter((v): v is number => v !== undefined);
    const effortValues = allImiScores.map(s => s.effort).filter((v): v is number => v !== undefined);
    const pressureValues = allImiScores.map(s => s.pressure).filter((v): v is number => v !== undefined);
    
    const avgInterest = interestValues.length > 0 
      ? Math.round(interestValues.reduce((sum, v) => sum + v, 0) / interestValues.length)
      : 3;
    const avgEffort = effortValues.length > 0
      ? Math.round(effortValues.reduce((sum, v) => sum + v, 0) / effortValues.length)
      : 3;
    const avgPressure = pressureValues.length > 0
      ? Math.round(pressureValues.reduce((sum, v) => sum + v, 0) / pressureValues.length)
      : 3;

    const finalImiScores = {
      interest: avgInterest,
      effort: avgEffort,
      pressure: avgPressure,
    };

    // Crear respuestas detalladas por pregunta con sus escalas IMI
    const detailedAnswers = selectedQuestions.map((q, idx) => ({
      questionIndex: idx,
      answer: answers[idx] || '',
      imiScores: {
        interest: imiScores[idx]?.interest || 0,
        effort: imiScores[idx]?.effort || 0,
        pressure: imiScores[idx]?.pressure || 0,
      }
    }));

    // Guardar primero en IndexedDB
    await saveTestResult({
      playerId: playerData.id || 0,
      answers,
      totalCorrect,
      imiScores: finalImiScores,
      detailedAnswers,
      timestamp: new Date().toISOString()
    });

    // Llamar onSubmit con las respuestas detalladas para que se guarde inmediatamente en Firebase
    onSubmit(answers, totalCorrect, finalImiScores, detailedAnswers);
  };

  const currentQ = selectedQuestions[currentQuestion];
  const currentAnswer = answers[currentQuestion];
  const currentIMI = imiScores[currentQuestion] || {};
  
  // Verificar si la pregunta actual tiene respuesta y los 3 valores IMI completados
  const currentQuestionComplete = currentAnswer !== undefined && 
    currentIMI.interest !== undefined && 
    currentIMI.effort !== undefined && 
    currentIMI.pressure !== undefined;
  
  const allAnswered = selectedQuestions.every((_, idx) => answers[idx] !== undefined);
  const allIMICompleted = selectedQuestions.every((_, idx) => {
    const imi = imiScores[idx];
    return imi && imi.interest !== undefined && imi.effort !== undefined && imi.pressure !== undefined;
  });

  if (!currentQ) {
    return (
      <div className="app-screen-bg flex items-center justify-center">
        <div className="text-white text-xl">Cargando preguntas...</div>
      </div>
    );
  }

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-4xl w-full"
      >
        <div className="mb-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-2">
            Test Evaluativo Final
          </h2>
          <div className="text-white/70 text-lg">
            Pregunta {currentQuestion + 1} de {selectedQuestions.length}
          </div>
          <div className="mt-4 w-full bg-white/20 rounded-full h-2">
            <motion.div
              className="bg-blue-400 h-2 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${((currentQuestion + 1) / selectedQuestions.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        <div className="bg-black/20 rounded-lg p-6 mb-6">
          <h3 className="text-xl font-semibold text-blue-400 mb-4">{currentQ.category}</h3>
          <p className="text-white text-lg mb-6">{currentQ.question}</p>
          
          <div className="space-y-3">
            {currentQ.options.map((option: { value: string; text: string }) => (
              <label
                key={option.value}
                className={`flex items-center gap-3 p-4 rounded-lg cursor-pointer transition-all ${
                  currentAnswer === option.value
                    ? 'bg-blue-500/40 border-2 border-blue-400 shadow-lg'
                    : 'bg-white/10 hover:bg-white/20 border-2 border-transparent'
                }`}
              >
                <input
                  type="radio"
                  name={`question-${currentQuestion}`}
                  value={option.value}
                  checked={currentAnswer === option.value}
                  onChange={() => handleAnswer(currentQuestion, option.value)}
                  className="w-5 h-5"
                />
                <span className="text-white text-base">{option.text}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Escala IMI */}
        <div className="bg-black/20 rounded-lg p-6 mb-6">
          <h3 className="text-xl font-semibold text-yellow-400 mb-4">
            Escala IMI - Inventario de Motivación Intrínseca
          </h3>
          <p className="text-white/80 text-sm mb-4">
            Evalúa tu nivel de motivación y emoción con esta pregunta (1 = muy bajo, 5 = muy alto):
          </p>
          
          <div className="space-y-6">
            {/* Interés/Disfrute */}
            <div>
              <label className="block text-white mb-3 font-semibold text-lg">
                Interés/Disfrute {currentIMI.interest !== undefined ? `(${currentIMI.interest})` : '(Selecciona)'}
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => {
                  const emojis = ['😴', '😑', '😐', '😊', '😄']; // De aburrido a emocionado
                  const isSelected = currentIMI.interest !== undefined && currentIMI.interest === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleIMIChange(currentQuestion, 'interest', value)}
                      className={`flex-1 py-4 rounded-lg font-bold text-xl transition-all ${
                        isSelected
                          ? 'bg-green-500 text-white scale-110 shadow-lg ring-4 ring-green-300'
                          : 'bg-white/10 text-white/70 hover:bg-white/20 hover:scale-105'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-3xl">{emojis[value - 1]}</span>
                        <span className="text-sm">{value}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-between text-sm text-white/70 mt-2">
                <span>1 = Muy bajo interés</span>
                <span>5 = Muy alto interés</span>
              </div>
            </div>

            {/* Esfuerzo/Importancia */}
            <div>
              <label className="block text-white mb-3 font-semibold text-lg">
                Esfuerzo/Importancia {currentIMI.effort !== undefined ? `(${currentIMI.effort})` : '(Selecciona)'}
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => {
                  const emojis = ['😓', '😰', '😐', '💪', '🚀']; // De sin esfuerzo a máximo esfuerzo
                  const isSelected = currentIMI.effort !== undefined && currentIMI.effort === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleIMIChange(currentQuestion, 'effort', value)}
                      className={`flex-1 py-4 rounded-lg font-bold text-xl transition-all ${
                        isSelected
                          ? 'bg-blue-500 text-white scale-110 shadow-lg ring-4 ring-blue-300'
                          : 'bg-white/10 text-white/70 hover:bg-white/20 hover:scale-105'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-3xl">{emojis[value - 1]}</span>
                        <span className="text-sm">{value}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-between text-sm text-white/70 mt-2">
                <span>1 = Muy bajo esfuerzo</span>
                <span>5 = Muy alto esfuerzo</span>
              </div>
            </div>

            {/* Presión/Tensión */}
            <div>
              <label className="block text-white mb-3 font-semibold text-lg">
                Presión/Tensión {currentIMI.pressure !== undefined ? `(${currentIMI.pressure})` : '(Selecciona)'}
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => {
                  const emojis = ['😌', '😊', '😐', '😟', '😰']; // De relajado a muy tenso
                  const isSelected = currentIMI.pressure !== undefined && currentIMI.pressure === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleIMIChange(currentQuestion, 'pressure', value)}
                      className={`flex-1 py-4 rounded-lg font-bold text-xl transition-all ${
                        isSelected
                          ? 'bg-red-500 text-white scale-110 shadow-lg ring-4 ring-red-300'
                          : 'bg-white/10 text-white/70 hover:bg-white/20 hover:scale-105'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-3xl">{emojis[value - 1]}</span>
                        <span className="text-sm">{value}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-between text-sm text-white/70 mt-2">
                <span>1 = Muy relajado</span>
                <span>5 = Muy tenso</span>
              </div>
            </div>
          </div>
        </div>

        {/* Mensaje de validación */}
        {!currentQuestionComplete && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 bg-yellow-500/20 border-2 border-yellow-500/50 rounded-lg"
          >
            <p className="text-yellow-300 text-sm text-center">
              {!currentAnswer && currentIMI.interest === undefined && currentIMI.effort === undefined && currentIMI.pressure === undefined
                ? '⚠️ Por favor responde la pregunta y completa los 3 valores de la escala IMI para continuar'
                : !currentAnswer
                ? '⚠️ Por favor responde la pregunta para continuar'
                : '⚠️ Por favor completa los 3 valores de la escala IMI (Interés, Esfuerzo y Presión) para continuar'}
            </p>
          </motion.div>
        )}

        {/* Navegación */}
        <div className="flex justify-between items-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handlePrevious}
            disabled={currentQuestion === 0}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              currentQuestion === 0
                ? 'bg-white/10 text-white/30 cursor-not-allowed'
                : 'bg-white/20 hover:bg-white/30 text-white'
            }`}
          >
            ← Anterior
          </motion.button>

          {currentQuestion < selectedQuestions.length - 1 ? (
            <motion.button
              whileHover={currentQuestionComplete ? { scale: 1.05 } : {}}
              whileTap={currentQuestionComplete ? { scale: 0.95 } : {}}
              onClick={handleNext}
              disabled={!currentQuestionComplete}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                !currentQuestionComplete
                  ? 'bg-white/10 text-white/30 cursor-not-allowed'
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
              }`}
            >
              Siguiente →
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSubmit}
              disabled={!allAnswered || !allIMICompleted}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                allAnswered && allIMICompleted
                  ? 'bg-green-500 hover:bg-green-600 text-white'
                  : 'bg-white/10 text-white/30 cursor-not-allowed'
              }`}
            >
              Enviar Respuestas
            </motion.button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
