import { motion } from 'framer-motion';
import { playSound, Sounds } from '../../utils/audio';

interface TeacherPanelProps {
  onViewUsers: () => void;
  onViewCharts: () => void;
  onImportData: () => void;
  onBack: () => void;
}

export default function TeacherPanel({ onViewUsers, onViewCharts, onImportData, onBack }: TeacherPanelProps) {
  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-4xl w-full"
      >
        <h2 className="app-banner mb-8 text-center block">Panel de Docente</h2>
        
        <div className="grid md:grid-cols-3 gap-6 mb-6">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              playSound(Sounds.SELECT_BUTTON);
              onViewUsers();
            }}
            className="app-card p-6 rounded-xl text-left"
          >
            <h3 className="text-xl font-bold text-white mb-2">Usuarios Registrados</h3>
            <p className="text-white/70 text-sm">Ver lista de usuarios y sus datos detallados</p>
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              playSound(Sounds.SELECT_BUTTON);
              onViewCharts();
            }}
            className="app-card p-6 rounded-xl text-left"
          >
            <h3 className="text-xl font-bold text-white mb-2">Ver Gráficas y Cálculos Generales</h3>
            <p className="text-white/70 text-sm">Visualizar análisis comparativo de todos los usuarios</p>
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              playSound(Sounds.SELECT_BUTTON);
              onImportData();
            }}
            className="app-card p-6 rounded-xl text-left"
          >
            <h3 className="text-xl font-bold text-white mb-2">Importar Datos de Evaluaciones</h3>
            <p className="text-white/70 text-sm">Subir datos de evaluaciones en papel (CSV/Excel)</p>
          </motion.button>
        </div>
        
        <div className="text-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              playSound(Sounds.SELECT_BUTTON);
              onBack();
            }}
            className="app-btn-secondary px-6 py-2 rounded-lg"
          >
            Volver al Registro
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

