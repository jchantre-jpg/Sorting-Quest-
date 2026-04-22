import { motion } from 'framer-motion';

interface PreGameScreenProps {
  onStartGame: () => void;
}

export default function PreGameScreen({ onStartGame }: PreGameScreenProps) {
  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-3xl w-full text-center space-y-6"
      >
        <h2 className="text-4xl font-bold text-white drop-shadow-lg">¿Listo para iniciar el juego?</h2>
        <p className="text-white/90 text-lg max-w-2xl mx-auto leading-relaxed">
          Respira profundo y prepárate. Cuando estés listo, da clic en el botón de abajo para comenzar tu aventura
          en el Sorting Quest. ¡Demuestra tus habilidades con los algoritmos!
        </p>

        <div className="flex justify-center">
          <motion.div
            whileHover={{ scale: 1.15, rotate: 5 }}
            whileTap={{ scale: 0.9 }}
            className="relative w-72 h-72 cursor-pointer"
            onClick={onStartGame}
          >
            {/* Anillo exterior animado */}
            <motion.div
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.5, 0, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute inset-0 bg-gradient-to-br from-violet-400 via-fuchsia-400 to-purple-600 rounded-full blur-xl"
            />
            
            {/* Anillo medio */}
            <motion.div
              animate={{
                scale: [1, 1.1, 1],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute inset-2 bg-gradient-to-br from-blue-500/30 to-purple-500/30 rounded-full"
            />
            
            {/* Botón principal con gradiente brillante */}
            <div className="absolute inset-4 bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-700 rounded-full shadow-2xl shadow-violet-500/50 flex items-center justify-center overflow-hidden border-2 border-violet-400/30">
              {/* Efecto de brillo animado */}
              <motion.div
                animate={{
                  x: ['-100%', '200%'],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "linear"
                }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              />
              
              {/* Triángulo de play con sombra */}
              <div className="relative z-10 flex items-center justify-center">
                <svg
                  width="100"
                  height="100"
                  viewBox="0 0 100 100"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="drop-shadow-2xl"
                >
                  <path
                    d="M35 25L35 75L70 50L35 25Z"
                    fill="white"
                    stroke="rgba(255,255,255,0.8)"
                    strokeWidth="3"
                    className="drop-shadow-lg"
                  />
                </svg>
              </div>
            </div>
          </motion.div>
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onStartGame}
          className="app-btn-success px-10 py-4 text-xl rounded-xl"
        >
          Iniciar Juego
        </motion.button>
      </motion.div>
    </div>
  );
}


