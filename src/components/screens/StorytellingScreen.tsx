import { motion } from 'framer-motion';

interface StorytellingScreenProps {
  onComplete: () => void;
}

export default function StorytellingScreen({ onComplete }: StorytellingScreenProps) {
  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-6xl w-full relative max-h-[90vh] overflow-y-auto"
      >
        {/* Botón X para cerrar en la esquina superior derecha */}
        <button
          onClick={onComplete}
          className="absolute top-4 right-4 text-white/70 hover:text-white text-3xl font-bold z-10 bg-black/20 hover:bg-black/40 rounded-full w-10 h-10 flex items-center justify-center transition-all"
          aria-label="Cerrar"
        >
          ✕
        </button>

        <h1 className="text-4xl font-bold text-white mb-8 text-center">Historia de Sorting Quest</h1>
        
        <div className="grid grid-cols-2 gap-6 mb-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
            <motion.div
              key={num}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (num - 1) * 0.1 }}
              className="relative"
            >
              <div 
                className="absolute top-4 left-4 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 text-gray-900 w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-lg z-10 border-2 border-amber-300"
                style={{
                  boxShadow: '0 2px 10px rgba(212, 175, 55, 0.5), 0 0 15px rgba(255, 215, 0, 0.3)'
                }}
              >
                {num}
              </div>
              <img
                src={`/storytelling/${num}.jpg`}
                alt={`Historia parte ${num}`}
                className="w-full h-auto rounded-xl shadow-2xl"
              />
            </motion.div>
          ))}
        </div>

        {/* Botón Siguiente abajo */}
        <div className="flex justify-center mt-8">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onComplete}
            className="px-10 py-4 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-xl font-semibold text-xl shadow-lg shadow-green-500/30"
          >
            Continuar al Juego
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

