import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getPlayerProfile, updatePlayerProfile } from '../../utils/syncStorage';
import type { PlayerProfile } from '../../types';

interface EditUserScreenProps {
  userId: number;
  onSave: () => void;
  onCancel: () => void;
}

export default function EditUserScreen({ userId, onSave, onCancel }: EditUserScreenProps) {
  const [formData, setFormData] = useState({
    username: '',
    age: '',
    studyTime: '1',
    studyMethod: '1',
    otherMethod: ''
  });
  const [showOtherMethod, setShowOtherMethod] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserData();
  }, [userId]);

  const loadUserData = async () => {
    setLoading(true);
    try {
      const user = await getPlayerProfile(userId);
      if (user) {
        setFormData({
          username: user.username || '',
          age: user.age?.toString() || '',
          studyTime: user.studyTime || '1',
          studyMethod: user.studyMethod || '1',
          otherMethod: user.otherMethod || ''
        });
        setShowOtherMethod(user.studyMethod === '7');
      }
    } catch (error) {
      console.error('Error loading user:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await updatePlayerProfile(userId, {
        username: formData.username,
        age: parseInt(formData.age),
        studyTime: formData.studyTime,
        studyMethod: formData.studyMethod,
        otherMethod: formData.studyMethod === '7' ? formData.otherMethod : undefined
      });
      
      // Update localStorage if it's the current user
      const currentPlayerData = JSON.parse(localStorage.getItem('playerData') || '{}');
      if (currentPlayerData.id === userId) {
        Object.assign(currentPlayerData, {
          username: formData.username,
          age: parseInt(formData.age),
          studyTime: formData.studyTime,
          studyMethod: formData.studyMethod,
          otherMethod: formData.studyMethod === '7' ? formData.otherMethod : undefined
        });
        localStorage.setItem('playerData', JSON.stringify(currentPlayerData));
      }
      
      alert('✅ Usuario actualizado correctamente');
      onSave();
    } catch (error) {
      console.error('Error updating user:', error);
      alert('❌ Error al actualizar usuario');
    }
  };

  if (loading) {
    return (
      <div className="app-screen-bg flex items-center justify-center">
        <div className="text-white text-xl">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-md w-full"
      >
        <h2 className="text-3xl font-bold text-white mb-6 text-center">Editar Datos de Usuario</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="edit-username" className="block text-white/80 mb-2">
              Nombre de Usuario:
            </label>
            <input
              type="text"
              id="edit-username"
              required
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          <div>
            <label htmlFor="edit-age" className="block text-white/80 mb-2">
              Edad:
            </label>
            <input
              type="number"
              id="edit-age"
              required
              min="1"
              max="120"
              value={formData.age}
              onChange={(e) => setFormData({ ...formData, age: e.target.value })}
              className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          <div>
            <label htmlFor="edit-study-time" className="block text-white/80 mb-2">
              Tiempo de Estudio (1-5):
            </label>
            <select
              id="edit-study-time"
              required
              value={formData.studyTime}
              onChange={(e) => setFormData({ ...formData, studyTime: e.target.value })}
              className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="1">1 - Menos de 1 hora</option>
              <option value="2">2 - 1-2 horas</option>
              <option value="3">3 - 2-3 horas</option>
              <option value="4">4 - 3-4 horas</option>
              <option value="5">5 - Más de 4 horas</option>
            </select>
          </div>

          <div>
            <label htmlFor="edit-study-method" className="block text-white/80 mb-2">
              Método de Estudio (1-7):
            </label>
            <select
              id="edit-study-method"
              required
              value={formData.studyMethod}
              onChange={(e) => {
                setFormData({ ...formData, studyMethod: e.target.value });
                setShowOtherMethod(e.target.value === '7');
              }}
              className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="1">1 - Lectura</option>
              <option value="2">2 - Resúmenes</option>
              <option value="3">3 - Mapas mentales</option>
              <option value="4">4 - Práctica con ejercicios</option>
              <option value="5">5 - Videos educativos</option>
              <option value="6">6 - Grupos de estudio</option>
              <option value="7">7 - Otro</option>
            </select>
          </div>

          {showOtherMethod && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
            >
              <label htmlFor="edit-other-method" className="block text-white/80 mb-2">
                Especificar otro método:
              </label>
              <input
                type="text"
                id="edit-other-method"
                value={formData.otherMethod}
                onChange={(e) => setFormData({ ...formData, otherMethod: e.target.value })}
                className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400"
                placeholder="Describe tu método"
              />
            </motion.div>
          )}

          <div className="flex gap-4 pt-4">
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onCancel}
              className="flex-1 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold transition-colors"
            >
              Cancelar
            </motion.button>
            <motion.button
              type="submit"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors"
            >
              Guardar Cambios
            </motion.button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

