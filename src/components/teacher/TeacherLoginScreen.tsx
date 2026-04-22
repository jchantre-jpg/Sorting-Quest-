import { useState } from 'react';
import { motion } from 'framer-motion';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../config/firebase';
import { playSound, Sounds } from '../../utils/audio';

const ALLOWED_TEACHER_EMAILS = [
  'jchantre@unimayor.edu.co',
  'manuelegarda@unicauca.edu.co'
];

interface TeacherLoginScreenProps {
  onLogin: () => void;
  onBack: () => void;
}

export default function TeacherLoginScreen({ onLogin, onBack }: TeacherLoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playSound(Sounds.SELECT_BUTTON);
    setError('');

    // Modo desarrollo local: si estás en localhost, permitir acceso directo sin Firebase
    if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
      setLoading(true);
      try {
        console.log('🔐 Login docente en modo LOCAL: acceso directo sin Firebase Auth');
        onLogin();
        return;
      } finally {
        setLoading(false);
      }
    }
    
    // Validar que el email sea uno de los permitidos
    const normalizedEmail = email.trim().toLowerCase();
    const isAllowed = ALLOWED_TEACHER_EMAILS.some(
      allowedEmail => allowedEmail.toLowerCase() === normalizedEmail
    );
    
    if (!isAllowed) {
      setError('Correo no autorizado. Solo se permite acceso a cuentas docentes registradas.');
      return;
    }
    
    setLoading(true);
    
    try {
      await signInWithEmailAndPassword(auth, normalizedEmail, password);
      // Login exitoso
      setError('');
      onLogin();
    } catch (error: any) {
      console.error('Error de autenticación:', error);
      if (error.code === 'auth/user-not-found') {
        setError('Usuario no encontrado. El correo no está registrado en el sistema.');
      } else if (error.code === 'auth/wrong-password') {
        setError('Contraseña incorrecta. Verifica tu contraseña.');
      } else if (error.code === 'auth/invalid-email') {
        setError('Correo electrónico inválido');
      } else if (error.code === 'auth/invalid-credential') {
        setError('Credenciales incorrectas. Verifica tu correo y contraseña.');
      } else {
        setError('Error al iniciar sesión: ' + (error.message || 'Verifica tus credenciales.'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 100, damping: 15 }}
        className="app-panel rounded-2xl p-8 max-w-md w-full"
      >
        <div className="text-center mb-6">
          <span className="text-4xl mb-3 block">📋</span>
          <h2 className="app-banner text-center block">Ingreso Docente</h2>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="teacher-email" className="block text-white/80 mb-2">
              Correo Electrónico:
            </label>
            <input
              type="email"
              id="teacher-email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ingresa tu correo electrónico"
              className="app-form-input"
            />
          </div>

          <div>
            <label htmlFor="teacher-password" className="block text-white/80 mb-2">
              Contraseña:
            </label>
            <input
              type="password"
              id="teacher-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu contraseña"
              className="app-form-input"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}

          <div className="flex gap-4 pt-4">
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onBack}
              className="app-btn-secondary flex-1 px-4 py-2 rounded-lg"
            >
              Volver
            </motion.button>
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.05 }}
              whileTap={{ scale: loading ? 1 : 0.95 }}
              className={`flex-1 px-4 py-2 rounded-lg app-btn-primary ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {loading ? 'Ingresando...' : 'Ingresar'}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

