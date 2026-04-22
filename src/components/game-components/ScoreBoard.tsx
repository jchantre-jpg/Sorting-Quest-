import { motion } from 'framer-motion';

interface ScoreBoardProps {
  moves: number;
  time: number;
  // Tiempo máximo permitido para el nivel (segundos). Si se pasa, hay game over por tiempo.
  timeLimitSeconds?: number;
  comparisons?: number;
  swaps?: number;
  lives?: number;
  onPause?: () => void;
  onHint?: () => void;
}

export default function ScoreBoard({ 
  moves, 
  time, 
  timeLimitSeconds,
  comparisons, 
  swaps,
  lives,
  onPause,
  onHint 
}: ScoreBoardProps) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="glass rounded-xl p-4 mb-6 border border-violet-500/20 shadow-lg shadow-violet-900/20"
    >
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="flex-1 flex justify-around items-center gap-4">
          <div className="text-center flex-1">
            <div className="text-white/80 text-base font-medium">Movimientos</div>
            <div className="text-white text-2xl font-bold">{moves}</div>
          </div>
          <div className="text-center flex-1">
            <div className="text-white/80 text-base font-medium">
              {timeLimitSeconds ? 'Tiempo (usado / restante)' : 'Tiempo'}
            </div>
            <div className="text-white text-2xl font-bold">
              {timeLimitSeconds
                ? `${formatTime(time)} / ${formatTime(Math.max(0, timeLimitSeconds - time))}`
                : formatTime(time)}
            </div>
          </div>
          {comparisons !== undefined && (
            <div className="text-center flex-1">
              <div className="text-white/80 text-base font-medium">Comparaciones</div>
              <div className="text-white text-2xl font-bold">{comparisons}</div>
            </div>
          )}
          {swaps !== undefined && (
            <div className="text-center flex-1">
              <div className="text-white/80 text-base font-medium">Intercambios</div>
              <div className="text-white text-2xl font-bold">{swaps}</div>
            </div>
          )}
          {lives !== undefined && (
            <div className="text-center flex-1">
              <div className="text-white/80 text-base font-medium">Vidas</div>
              <div className="text-white text-2xl font-bold flex items-center justify-center gap-1">
                {Array.from({ length: 3 }).map((_, i) => (
                  <motion.span 
                    key={i} 
                    className={i < lives ? 'text-red-500' : 'text-red-500/20'}
                    animate={i < lives ? { scale: [1, 1.2, 1], opacity: 1 } : { opacity: 0.2 }}
                    transition={{ duration: 0.3 }}
                    style={{ fontSize: '1.5rem' }}
                  >
                    ❤️
                  </motion.span>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-2">
          {onHint && (
            <button
              onClick={onHint}
              className="px-4 py-2 bg-violet-500 hover:bg-violet-600 text-white rounded-lg transition-all hover:shadow-lg hover:shadow-violet-500/30"
            >
              💡 Ayuda
            </button>
          )}
          {onPause && (
            <button
              onClick={onPause}
              className="px-4 py-2 bg-slate-600 hover:bg-slate-500 text-white rounded-lg transition-all"
            >
              ⏸️ Pausa
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

