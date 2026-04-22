import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { createStarfield } from '../../utils/ui';
import { playSound, Sounds } from '../../utils/audio';

interface LoserScreenProps {
  score: number;
  level: number;
  onRetry: () => void;
  onContinue: () => void;
}

export default function LoserScreen({ score, level, onRetry, onContinue }: LoserScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) {
      createStarfield('starfield-loser');
    }
    playSound(Sounds.LOSER);
  }, []);

  return (
    <div className="app-screen-bg relative overflow-hidden">
      <canvas
        id="starfield-loser"
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
      />
      <div className="relative z-10 flex items-center justify-center min-h-screen p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 100, damping: 15 }}
          className="app-panel rounded-2xl p-8 max-w-2xl w-full text-center border-red-500/30"
        >
          <motion.h1
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-5xl font-bold text-purple-400 mb-4 drop-shadow-lg"
          >
            💫 Inténtalo de Nuevo
          </motion.h1>
          <motion.h2
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-3xl font-bold text-white mb-8"
          >
            Has perdido todas tus vidas
          </motion.h2>
          
          <div className="space-y-4 mb-8">
            <div className="app-card rounded-lg p-4">
              <span className="text-white/90 text-base font-medium">Puntuación:</span>
              <span className="text-yellow-400 font-bold text-2xl ml-2">{score}</span>
            </div>
            <div className="app-card rounded-lg p-4">
              <span className="text-white/90 text-base font-medium">Nivel Alcanzado:</span>
              <span className="text-blue-400 font-bold text-2xl ml-2">{level}</span>
            </div>
          </div>
          
          <p className="text-white/90 mb-8 text-lg">
            No te rindas. ¡La práctica hace al maestro! Inténtalo de nuevo.
          </p>
          
          <div className="flex gap-4 justify-center flex-wrap">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                playSound(Sounds.SELECT_BUTTON);
                onRetry();
              }}
              className="px-8 py-3 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white rounded-xl font-semibold transition-all shadow-lg shadow-red-500/30"
            >
              Reintentar
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                playSound(Sounds.SELECT_BUTTON);
                onContinue();
              }}
              className="app-btn-secondary px-8 py-3 rounded-xl"
            >
              Continuar al Test
            </motion.button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

