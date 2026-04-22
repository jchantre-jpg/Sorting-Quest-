import { motion } from 'framer-motion';

interface CalibrationResultsScreenProps {
  fCmin: number;
  fCmax: number;
  flow: number;
  onContinue: () => void;
}

export default function CalibrationResultsScreen({ 
  fCmin, 
  fCmax, 
  flow, 
  onContinue 
}: CalibrationResultsScreenProps) {
  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-2xl w-full text-center space-y-8"
      >
        <motion.h1
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-4xl font-bold text-white mb-8"
        >
          Calibración Completada
        </motion.h1>

        <div className="space-y-6">
          {/* Nivel Mínimo */}
          <motion.div
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="bg-blue-500/30 backdrop-blur-md rounded-xl p-6 border-2 border-blue-400/50"
          >
            <div className="text-white/80 text-lg mb-2">Nivel Mínimo (Aburrimiento)</div>
            <div className="text-5xl font-bold text-blue-200">{fCmin}</div>
            <div className="text-white/60 text-sm mt-2">BPM</div>
          </motion.div>

          {/* Nivel Máximo */}
          <motion.div
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="bg-red-500/30 backdrop-blur-md rounded-xl p-6 border-2 border-red-400/50"
          >
            <div className="text-white/80 text-lg mb-2">Nivel Máximo (Estrés/Entretenimiento)</div>
            <div className="text-5xl font-bold text-red-200">{fCmax}</div>
            <div className="text-white/60 text-sm mt-2">BPM</div>
          </motion.div>

          {/* Nivel Flow */}
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="bg-gradient-to-r from-green-500/30 to-emerald-500/30 backdrop-blur-md rounded-xl p-6 border-2 border-green-400/50"
          >
            <div className="text-white/80 text-lg mb-2">Nivel Flow (Calibrado)</div>
            <div className="text-5xl font-bold text-green-200">{flow}</div>
            <div className="text-white/60 text-sm mt-2">BPM</div>
            <div className="text-white/70 text-xs mt-3 italic">
              Punto óptimo calculado: ({fCmin} + {fCmax}) / 2 = {flow}
            </div>
          </motion.div>
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-white/80 text-lg mt-8"
        >
          Estos valores se utilizarán durante el juego para ajustar la dificultad
          y mantenerte en tu estado de flujo óptimo.
        </motion.p>

        <motion.button
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1.2 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onContinue}
          className="mt-8 px-10 py-4 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-xl font-semibold text-xl shadow-lg shadow-green-500/30"
        >
          Continuar
        </motion.button>
      </motion.div>
    </div>
  );
}

