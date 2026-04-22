import { useState } from 'react';
import { motion } from 'framer-motion';
import { playSound, Sounds } from '../../utils/audio';
import { initPolarConnection } from '../../utils/polarConnect';

interface ModeSelectionScreenProps {
  onModeSelected: (mode: 'normal' | 'add') => void;
  onBack: () => void;
}

export default function ModeSelectionScreen({ onModeSelected, onBack }: ModeSelectionScreenProps) {
  const [isConnecting, setIsConnecting] = useState(false);

  const handleNormalMode = () => {
    playSound(Sounds.SELECT_BUTTON);
    onModeSelected('normal');
  };

  const handleADDMode = async () => {
    playSound(Sounds.SELECT_BUTTON);
    setIsConnecting(true);
    
    try {
      const connected = await initPolarConnection();
      if (connected) {
        onModeSelected('add');
      } else {
        alert('No se pudo conectar con Polar H10. Por favor, intente nuevamente.');
        setIsConnecting(false);
      }
    } catch (error) {
      console.error('Error connecting to Polar:', error);
      alert('Error al conectar con Polar H10. Por favor, intente nuevamente.');
      setIsConnecting(false);
    }
  };

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-2xl w-full"
      >
        <h2 className="app-banner mb-8 text-center block">
          Selecciona el Modo de Juego
        </h2>
        
        <div className="grid md:grid-cols-2 gap-6">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleNormalMode}
            className="app-card p-6 rounded-xl text-left"
          >
            <h3 className="text-2xl font-bold text-white mb-2">Modo Normal</h3>
            <p className="text-white/80 mb-2">Sin ajuste dinámico de dificultad</p>
            <p className="text-sm text-white/60">No requiere conexión con Polar H10</p>
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleADDMode}
            disabled={isConnecting}
            className="app-card p-6 rounded-xl text-left disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <h3 className="text-2xl font-bold text-white mb-2">Modo con ADD</h3>
            <p className="text-white/80 mb-2">Con ajuste dinámico adaptativo</p>
            <p className="text-sm text-white/60">
              {isConnecting ? 'Conectando...' : 'Requiere conexión con Polar H10'}
            </p>
          </motion.button>
        </div>
        
        <div className="mt-6 text-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBack}
            className="app-btn-secondary px-6 py-2 rounded-lg"
          >
            Volver
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

