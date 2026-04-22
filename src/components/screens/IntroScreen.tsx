import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { playSound, Sounds } from '../../utils/audio';
import { ALGORITHM_INSTRUCTIONS } from '../../constants/algorithms';
import { getCurrentBPM, getBPMHistory } from '../../utils/polarConnect';
import { savePhysiologicalData } from '../../utils/syncStorage';
import { playMusic, stopMusic, Music } from '../../utils/audio';

interface IntroScreenProps {
  onComplete: (calibrationData?: { fCmin: number; fCmax: number; flow: number }) => void;
  gameMode?: 'normal' | 'add';
}

export default function IntroScreen({ onComplete, gameMode = 'normal' }: IntroScreenProps) {
  const [currentAlgorithm, setCurrentAlgorithm] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(90);
  const [hasReadAll, setHasReadAll] = useState(false);
  const [timerStarted, setTimerStarted] = useState(false);
  const [currentBPM, setCurrentBPM] = useState<number>(0);
  const [bpmReadings, setBpmReadings] = useState<number[]>([]); // Lecturas locales para mostrar
  const calibrationStartTimeRef = useRef<number | null>(null); // Tiempo de inicio de calibración

  useEffect(() => {
    if (!timerStarted) {
      setTimerStarted(true);
    }
    
    // Si es modo 'add', iniciar captura de BPM para calibración (fCmin - aburrimiento)
    if (gameMode === 'add') {
      playMusic(Music.AMBIENT_CALM, true);
      
      // Marcar el tiempo de inicio de la calibración
      calibrationStartTimeRef.current = Date.now();
      
      const bpmInterval = setInterval(async () => {
        const bpm = getCurrentBPM();
        if (bpm > 0) {
          setCurrentBPM(bpm);
          setBpmReadings(prev => [...prev, bpm]);
          
          await savePhysiologicalData({
            playerId: 0, // Will be updated
            timestamp: new Date().toISOString(),
            bpm,
            state: 'calibracion_aburrimiento'
          });
        }
      }, 1000);
      
      return () => {
        clearInterval(bpmInterval);
        stopMusic();
      };
    }
  }, [timerStarted, gameMode]);

  useEffect(() => {
    if (!timerStarted) return;
    
    const interval = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(interval);
  }, [timerStarted]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const canContinue = timeRemaining <= 0 && hasReadAll;

  const handleNext = () => {
    playSound(Sounds.SELECT_BUTTON);
    if (currentAlgorithm < ALGORITHM_INSTRUCTIONS.length - 1) {
      setCurrentAlgorithm(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    playSound(Sounds.SELECT_BUTTON);
    if (currentAlgorithm > 0) {
      setCurrentAlgorithm(prev => prev - 1);
    }
  };

  const handleContinue = () => {
    playSound(Sounds.SELECT_BUTTON);
    
    // Si es modo 'add', calcular fCmin (MÍNIMO BPM detectado - aburrimiento)
    if (gameMode === 'add') {
      // Obtener el historial completo del Polar H10 desde que empezó la calibración
      const allBPMHistory = getBPMHistory();
      
      // Filtrar solo los BPM desde que empezó esta calibración
      const calibrationStartTime = calibrationStartTimeRef.current || Date.now();
      const calibrationBPMs = allBPMHistory
        .filter(record => record.timestamp >= calibrationStartTime)
        .map(record => record.bpm);
      
      // Si no hay datos del historial global, usar las lecturas locales
      const allReadings = calibrationBPMs.length > 0 ? calibrationBPMs : bpmReadings;
      
      // Calcular el MÍNIMO BPM exacto que reportó el Polar H10
      const minBPM = allReadings.length > 0
        ? Math.min(...allReadings)
        : 70;
      
      const fCmin = Math.round(minBPM);
      
      console.log('📊 Calibración Fase 1 (Aburrimiento):');
      console.log('   fCmin =', fCmin, 'BPM (mínimo exacto del Polar H10)');
      console.log('   Todas las lecturas BPM:', allReadings);
      console.log('   Mínimo detectado:', minBPM);
      
      onComplete({ fCmin, fCmax: 0, flow: 0 });
    } else {
      onComplete();
    }
  };


  if (currentAlgorithm >= ALGORITHM_INSTRUCTIONS.length) {
    onComplete();
    return null;
  }

  const algorithm = ALGORITHM_INSTRUCTIONS[currentAlgorithm];

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto overflow-x-hidden"
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        <style>{`
          .glass::-webkit-scrollbar {
            display: none;
          }
          .intro-content,
          .intro-content *,
          .intro-content h3,
          .intro-content p,
          .intro-content span,
          .intro-content div {
            color: white !important;
          }
          .intro-content p {
            text-align: justify !important;
          }
        `}</style>
        
        <div className="flex justify-between items-start mb-6">
          <h2 className="text-3xl font-bold text-white mb-2">
            Introducción al Juego
          </h2>
        </div>

        <div className="text-center mb-4">
          <p className="text-white text-lg">
            Tiempo restante: <span className="text-white font-bold">{formatTime(timeRemaining)}</span>
          </p>
          {gameMode === 'add' && currentBPM > 0 && (
            <p className="text-white text-sm mt-2">
              BPM actual (Polar H10): <span className="text-white font-bold">{currentBPM}</span>
            </p>
          )}
        </div>

        <div className="mb-4">
          <h3 className="text-2xl font-bold text-white mb-4">
            {algorithm.name} ({currentAlgorithm + 1}/{ALGORITHM_INSTRUCTIONS.length})
          </h3>
          <div
            className="bg-black/20 rounded-lg p-4 max-h-[50vh] overflow-y-auto text-white intro-content"
            style={{ color: 'white' }}
            dangerouslySetInnerHTML={{ __html: algorithm.longInstructions }}
          />
        </div>

        <div className="app-card rounded-lg p-4 mb-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hasReadAll}
              onChange={(e) => setHasReadAll(e.target.checked)}
              className="w-5 h-5"
            />
            <span className="text-white">
              He leído todas las instrucciones y pasos de todos los algoritmos
            </span>
          </label>
        </div>

        <div className="flex justify-center gap-4">
          {currentAlgorithm > 0 && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handlePrev}
              className="app-btn-secondary px-6 py-2 rounded-lg"
            >
              ← Anterior
            </motion.button>
          )}
          
          {currentAlgorithm < ALGORITHM_INSTRUCTIONS.length - 1 ? (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleNext}
              className="app-btn-secondary px-6 py-2 rounded-lg"
            >
              Siguiente →
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleContinue}
              disabled={!canContinue}
              className={`px-6 py-2 rounded-lg font-semibold ${
                canContinue
                  ? 'app-btn-primary text-white'
                  : 'bg-white/10 text-white/50 cursor-not-allowed'
              }`}
            >
              Continuar al Juego
            </motion.button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

