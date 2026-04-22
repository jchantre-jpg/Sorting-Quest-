import { useState } from 'react';
import { motion } from 'framer-motion';
import { playSound, Sounds } from '../../utils/audio';
import type { PlayerProfile } from '../../types';

interface RegisterScreenProps {
  onRegister: (profile: Omit<PlayerProfile, 'id' | 'timestamp'>) => void;
  onTeacherLogin: () => void;
}

export default function RegisterScreen({ onRegister, onTeacherLogin }: RegisterScreenProps) {
  const [formData, setFormData] = useState({
    username: '',
    age: '',
    studyTime: '',
    studyMethod: '',
    otherMethod: ''
  });

  const [showOtherMethod, setShowOtherMethod] = useState(false);

  const handleNameChange = (value: string) => {
    const sanitized = value.replace(/[^a-zA-ZÀ-ÿ\s]/g, '');
    setFormData((prev) => ({ ...prev, username: sanitized }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validar que ambos dropdowns estén seleccionados
    if (!formData.studyTime || !formData.studyMethod) {
      return;
    }
    
    playSound(Sounds.SELECT_BUTTON);
    
    const profile: Omit<PlayerProfile, 'id' | 'timestamp'> = {
      username: formData.username,
      age: parseInt(formData.age),
      studyTime: formData.studyTime,
      studyMethod: formData.studyMethod,
      otherMethod: formData.studyMethod === '7' ? formData.otherMethod : undefined
    };

    onRegister(profile);
  };

  // Validar si el formulario está completo
  const isFormValid = formData.username.trim() !== '' && 
                      formData.age !== '' && 
                      parseInt(formData.age) > 0 &&
                      formData.studyTime !== '' && 
                      formData.studyMethod !== '' &&
                      (formData.studyMethod !== '7' || formData.otherMethod.trim() !== '');

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 100, damping: 15 }}
        className="app-panel rounded-2xl p-8 max-w-md w-full"
      >
        <div className="text-center mb-6">
          <span className="text-4xl mb-3 block">⚔️</span>
          <h2 className="app-banner text-center block">Registro del Jugador</h2>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-white/90 mb-2 font-medium">
              Nombre del jugador:
            </label>
            <input
              type="text"
              id="username"
              required
              value={formData.username}
              onChange={(e) => handleNameChange(e.target.value)}
              className="app-form-input"
              placeholder="Ingresa tu nombre"
            />
          </div>

          <div>
            <label htmlFor="age" className="block text-white/90 mb-2 font-medium">
              Edad:
            </label>
            <input
              type="number"
              id="age"
              required
              min="1"
              max="120"
              value={formData.age}
              onChange={(e) => setFormData({ ...formData, age: e.target.value })}
              className="app-form-input"
              placeholder="Tu edad"
            />
          </div>

          <div>
            <label htmlFor="study-time" className="block text-white/90 mb-2 font-medium">
              ¿Cuánto tiempo emplea para estudiar en la semana?
            </label>
            <select
              id="study-time"
              required
              value={formData.studyTime}
              onChange={(e) => setFormData({ ...formData, studyTime: e.target.value })}
              className="app-form-input"
            >
              <option value="">Selecciona una opción</option>
              <option value="1">1 = No estudio</option>
              <option value="2">2 = Menos de 1 hora</option>
              <option value="3">3 = Entre 1 y 3 horas</option>
              <option value="4">4 = Entre 4 y 6 horas</option>
              <option value="5">5 = Más de 6 horas</option>
            </select>
          </div>

          <div>
            <label htmlFor="study-method" className="block text-white/90 mb-2 font-medium">
              ¿Qué método utiliza para estudiar?
            </label>
            <select
              id="study-method"
              required
              value={formData.studyMethod}
              onChange={(e) => {
                setFormData({ ...formData, studyMethod: e.target.value });
                setShowOtherMethod(e.target.value === '7');
              }}
              className="app-form-input"
            >
              <option value="">Selecciona una opción</option>
              <option value="1">1 = No uso ningún método</option>
              <option value="2">2 = Repaso apuntes rápidamente</option>
              <option value="3">3 = Resuelvo ejercicios prácticos</option>
              <option value="4">4 = Consulto material adicional o videos</option>
              <option value="5">5 = Combino varios métodos de estudio de forma planificada</option>
              <option value="6">6 = Juegos educativos o de algoritmos</option>
              <option value="7">7 = Otro</option>
            </select>
          </div>

          {showOtherMethod && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
            >
              <label htmlFor="other-method" className="block text-white/90 mb-2 font-medium">
                Especifique otro método:
              </label>
              <input
                type="text"
                id="other-method"
                value={formData.otherMethod}
                onChange={(e) => setFormData({ ...formData, otherMethod: e.target.value })}
                className="app-form-input"
                placeholder="Describe tu método"
              />
            </motion.div>
          )}

          <motion.button
            type="submit"
            disabled={!isFormValid}
            whileHover={isFormValid ? { scale: 1.05 } : {}}
            whileTap={isFormValid ? { scale: 0.95 } : {}}
            className={`w-full px-6 py-3 rounded-lg font-semibold transition-all ${
              isFormValid 
                ? 'app-btn-primary cursor-pointer' 
                : 'bg-gray-600 text-gray-400 cursor-not-allowed opacity-50'
            }`}
          >
            Continuar →
          </motion.button>
        </form>

        <div className="mt-4 text-center">
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onTeacherLogin}
            className="app-btn-secondary px-4 py-2 rounded-lg"
          >
            Ingreso Docente
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

