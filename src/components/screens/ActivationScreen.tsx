// Activation Game Screen - Exactamente como el HTML proporcionado
import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { playSound, Sounds } from '../../utils/audio';
import { getCurrentBPM, getBPMHistory } from '../../utils/polarConnect';
import { savePhysiologicalData } from '../../utils/syncStorage';
import { playMusic, stopMusic, Music } from '../../utils/audio';

interface ActivationScreenProps {
  gameMode: 'normal' | 'add';
  onComplete: (calibrationData?: { fCmin: number; fCmax: number; flow: number }, fCmin?: number) => void;
  fCmin?: number;
}

interface Ball {
  x: number;
  y: number;
  radius: number;
  color: string;
  number: number;
  vy: number;
  vx: number;
}

// Colores más intensos y saturados para mejor visibilidad
const COLORS = ['#ff0000', '#0066ff', '#00ff00', '#ffaa00', '#aa00ff', '#ff00aa'];
const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export default function ActivationScreen({ gameMode, onComplete, fCmin }: ActivationScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [timeRemaining, setTimeRemaining] = useState(90);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState(0);
  const [targetColor, setTargetColor] = useState<string>(COLORS[0]);
  const [targetNumber, setTargetNumber] = useState<number>(7);
  const [gameStarted, setGameStarted] = useState(false);
  const [currentObjectiveIndex, setCurrentObjectiveIndex] = useState(0);
  const [objectives, setObjectives] = useState<Array<{ color: string; number: number }>>([]);
  const [currentBPM, setCurrentBPM] = useState<number>(0);
  const [isBlinking, setIsBlinking] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null); // Para la cuenta regresiva 3, 2, 1
  
  const animationRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const bpmIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const targetBallSpawnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const gameStartTimeRef = useRef<number>(0);
  const fallSpeedRef = useRef<number>(0.5);
  const ballsRef = useRef<Ball[]>([]);
  const bpmBufferRef = useRef<number[]>([]);
  const targetColorRef = useRef<string>(COLORS[0]);
  const targetNumberRef = useRef<number>(7);
  const BPM_BUFFER_SIZE = 5;
  const maxBPMRef = useRef<number>(0); // Máximo BPM detectado durante la activación
  const activationStartTimeRef = useRef<number | null>(null); // Tiempo de inicio de activación

  const getColorName = (colorCode: string): string => {
    const colorMap: Record<string, string> = {
      '#ff0000': 'Rojo',
      '#0066ff': 'Azul',
      '#00ff00': 'Verde',
      '#ffaa00': 'Amarillo',
      '#aa00ff': 'Morado',
      '#ff00aa': 'Rosa'
    };
    return colorMap[colorCode] || colorCode;
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Función helper para verificar si una posición está demasiado cerca de otras bolas
  const isPositionTooClose = (x: number, y: number, existingBalls: Ball[], minDistance: number = 80): boolean => {
    for (const ball of existingBalls) {
      const distance = Math.sqrt((x - ball.x) ** 2 + (y - ball.y) ** 2);
      if (distance < minDistance) {
        return true;
      }
    }
    return false;
  };

  // Función para encontrar una posición válida que no se superponga
  const findValidPosition = (startFromTop: boolean, existingBalls: Ball[], maxAttempts: number = 20): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    const width = canvas?.width || 800;
    const height = canvas?.height || 600;
    const minDistance = 80; // Distancia mínima entre bolas (2 * radius + espacio)
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const x = Math.random() * (width - 80) + 40;
      const y = startFromTop ? -50 : Math.random() * (height / 2);
      
      if (!isPositionTooClose(x, y, existingBalls, minDistance)) {
        return { x, y };
      }
    }
    
    // Si no se encuentra una posición válida después de varios intentos, usar posición aleatoria
    return {
      x: Math.random() * (width - 80) + 40,
      y: startFromTop ? -50 : Math.random() * (height / 2)
    };
  };

  const createBall = (startFromTop: boolean, targetColor?: string, targetNumber?: number, avoidColors?: string[], avoidNumbers?: number[]): Ball => {
    const canvas = canvasRef.current;
    const width = canvas?.width || 800;
    const height = canvas?.height || 600;
    
    let color: string;
    let number: number;
    
    if (targetColor && targetNumber) {
      // Si es bola objetivo, usar esos valores
      color = targetColor;
      number = targetNumber;
    } else {
      // Para bolas normales, asegurar variedad evitando colores/números recientes
      const availableColors = avoidColors && avoidColors.length > 0 
        ? COLORS.filter(c => !avoidColors.includes(c))
        : COLORS;
      const availableNumbers = avoidNumbers && avoidNumbers.length > 0
        ? NUMBERS.filter(n => !avoidNumbers.includes(n))
        : NUMBERS;
      
      // Si no hay disponibles, usar todos
      color = availableColors.length > 0 
        ? availableColors[Math.floor(Math.random() * availableColors.length)]
        : COLORS[Math.floor(Math.random() * COLORS.length)];
      number = availableNumbers.length > 0
        ? availableNumbers[Math.floor(Math.random() * availableNumbers.length)]
        : NUMBERS[Math.floor(Math.random() * NUMBERS.length)];
    }
    
    // Encontrar una posición válida que no se superponga
    const validPosition = findValidPosition(startFromTop, ballsRef.current);
    const position = validPosition || {
      x: Math.random() * (width - 80) + 40,
      y: startFromTop ? -50 : Math.random() * (height / 2)
    };
    
    return {
      x: position.x,
      y: position.y,
      radius: 35,
      color,
      number,
      vy: fallSpeedRef.current + Math.random() * 0.1,
      vx: (Math.random() - 0.5) * 0.5
    };
  };

  const changeObjective = (newIndex: number) => {
    if (newIndex >= objectives.length) return;
    setCurrentObjectiveIndex(newIndex);
    const newTarget = objectives[newIndex];
    setTargetColor(newTarget.color);
    setTargetNumber(newTarget.number);
    // Actualizar refs inmediatamente para que el juego use los nuevos valores
    targetColorRef.current = newTarget.color;
    targetNumberRef.current = newTarget.number;
    playSound(Sounds.SELECT_BUTTON);
  };

  useEffect(() => {
    // Generar 3 objetivos únicos
    const usedColors: string[] = [];
    const usedNumbers: number[] = [];
    const newObjectives: Array<{ color: string; number: number }> = [];

    for (let i = 0; i < 3; i++) {
      let color: string;
      let number: number;
      
      do {
        color = COLORS[Math.floor(Math.random() * COLORS.length)];
      } while (usedColors.includes(color));
      usedColors.push(color);
      
      do {
        number = NUMBERS[Math.floor(Math.random() * NUMBERS.length)];
      } while (usedNumbers.includes(number));
      usedNumbers.push(number);
      
      newObjectives.push({ color, number });
    }

    setObjectives(newObjectives);
    setTargetColor(newObjectives[0].color);
    setTargetNumber(newObjectives[0].number);
    // Inicializar refs
    targetColorRef.current = newObjectives[0].color;
    targetNumberRef.current = newObjectives[0].number;
  }, []);

  useEffect(() => {
    if (!gameStarted || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Inicializar bolas solo una vez al inicio
    if (ballsRef.current.length === 0) {
      const initialBalls: Ball[] = [];
      for (let i = 0; i < 8; i++) {
        initialBalls.push(createBall(false));
      }
      for (let i = 0; i < 2; i++) {
        initialBalls.push(createBall(false, targetColor, targetNumber));
      }
      ballsRef.current = initialBalls;
    }

    // Si es modo 'add', iniciar captura de BPM
    if (gameMode === 'add') {
      playMusic(Music.TENSION, true);
      
      // Marcar el tiempo de inicio de la activación
      activationStartTimeRef.current = Date.now();
      maxBPMRef.current = 0;
      
      bpmIntervalRef.current = setInterval(async () => {
        const bpm = getCurrentBPM();
        if (bpm > 0) {
          setCurrentBPM(bpm);
          
          // Actualizar el máximo si este BPM es mayor
          if (bpm > maxBPMRef.current) {
            maxBPMRef.current = bpm;
          }
          
          bpmBufferRef.current.push(bpm);
          
          if (bpmBufferRef.current.length >= BPM_BUFFER_SIZE) {
            const latestBPM = bpmBufferRef.current[bpmBufferRef.current.length - 1];
            await savePhysiologicalData({
              playerId: 0,
              timestamp: new Date().toISOString(),
              bpm: latestBPM,
              state: 'calibracion_estres_maximo'
            }).catch(err => {
              console.warn('Error guardando (no crítico):', err);
            });
            bpmBufferRef.current = [];
          }
        }
      }, 1000);
    }

    // Timer para generar bolas objetivo cada 4 segundos (menos frecuente)
    targetBallSpawnTimerRef.current = setInterval(() => {
      // Agregar solo 1 bola objetivo cada 4 segundos, evitando superposiciones
      const validPosition = findValidPosition(true, ballsRef.current);
      if (validPosition) {
        const newBall: Ball = {
          x: validPosition.x,
          y: validPosition.y,
          radius: 35,
          color: targetColorRef.current,
          number: targetNumberRef.current,
          vy: fallSpeedRef.current + Math.random() * 0.1,
          vx: (Math.random() - 0.5) * 0.3
        };
        ballsRef.current.push(newBall);
      }
    }, 4000); // Cada 4 segundos

    // Timer principal
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        const newTime = prev - 1;
        const elapsed = 90 - newTime;
        
        // Activar cuenta regresiva 3 segundos antes del cambio (a los 27s, 57s)
        if (elapsed === 27 && currentObjectiveIndex === 0) {
          setIsBlinking(true);
          setCountdown(3);
          // Cuenta regresiva 3, 2, 1
          setTimeout(() => setCountdown(2), 1000);
          setTimeout(() => setCountdown(1), 2000);
          setTimeout(() => {
            setCountdown(null);
            setIsBlinking(false);
            // Cambiar objetivo exactamente a los 30 segundos
            if (elapsed >= 30) {
              changeObjective(1);
            }
          }, 3000);
        } else if (elapsed === 30 && currentObjectiveIndex === 0) {
          // Cambiar al segundo objetivo exactamente a los 30 segundos
          changeObjective(1);
        } else if (elapsed === 57 && currentObjectiveIndex === 1) {
          setIsBlinking(true);
          setCountdown(3);
          // Cuenta regresiva 3, 2, 1
          setTimeout(() => setCountdown(2), 1000);
          setTimeout(() => setCountdown(1), 2000);
          setTimeout(() => {
            setCountdown(null);
            setIsBlinking(false);
            // Cambiar objetivo exactamente a los 60 segundos
            if (elapsed >= 60) {
              changeObjective(2);
            }
          }, 3000);
        } else if (elapsed === 60 && currentObjectiveIndex === 1) {
          // Cambiar al tercer objetivo exactamente a los 60 segundos
          changeObjective(2);
        }
        
        if (newTime <= 0) {
          finishGame();
          return 0;
        }
        return newTime;
      });
    }, 1000);

    // Game loop
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.98)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ballsRef.current.forEach(ball => {
        if (!ball || typeof ball.number === 'undefined' || !ball.color) return;

        // Sombra
        ctx.beginPath();
        ctx.arc(ball.x + 2, ball.y + 2, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fill();

        // Verificar si es la bola objetivo (usar refs para evitar dependencias)
        const isTarget = ball.color === targetColorRef.current && ball.number === targetNumberRef.current;
        
        // Bola con color más intenso
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        
        // Si es objetivo, agregar brillo/glow más pronunciado
        if (isTarget) {
          // Brillo exterior más fuerte para bolas objetivo
          ctx.shadowColor = ball.color;
          ctx.shadowBlur = 20;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
        }
        
        ctx.fillStyle = ball.color || '#ff0000';
        ctx.fill();
        
        // Resetear sombra
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        // Borde blanco grueso para mejor visibilidad
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = isTarget ? 6 : 5; // Borde más grueso
        ctx.stroke();
        
        // Borde negro adicional para contraste (como el 6 de la imagen)
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = isTarget ? 3 : 2;
        ctx.stroke();

        // Número con borde negro grueso (como el 6 de la imagen)
        const numberText = ball.number.toString();
        ctx.font = 'bold 40px Arial'; // Número más grande
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Dibujar borde negro grueso alrededor del número (stroke text)
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 6; // Borde negro muy grueso
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.strokeText(numberText, ball.x, ball.y);
        
        // Dibujar el número en blanco encima
        ctx.fillStyle = '#ffffff';
        ctx.fillText(numberText, ball.x, ball.y);
      });
    };

    const update = () => {
      const elapsedSeconds = (Date.now() - gameStartTimeRef.current) / 1000;
      
      // Velocidad ajustada: más rápida a partir del segundo objetivo (30s) pero no tanto
      if (elapsedSeconds <= 30) {
        // Primeros 30 segundos: velocidad moderada
        const progress = elapsedSeconds / 30;
        fallSpeedRef.current = 1.8 + progress * 0.6; // De 1.8 a 2.4 (moderado)
      } else if (elapsedSeconds <= 60) {
        // A partir del segundo objetivo (30-60): aumenta pero más suave
        const progress = (elapsedSeconds - 30) / 30;
        fallSpeedRef.current = 2.4 + progress * 0.5; // De 2.4 a 2.9 (reducido de 0.8 a 0.5)
      } else {
        // Últimos 30 segundos (60-90): aumenta moderadamente
        const progress = (elapsedSeconds - 60) / 30;
        fallSpeedRef.current = 2.9 + progress * 0.5; // De 2.9 a 3.4 (reducido de 0.7 a 0.5)
      }

      for (let i = ballsRef.current.length - 1; i >= 0; i--) {
        const ball = ballsRef.current[i];
        
        // Actualizar velocidad vertical con la nueva velocidad de caída (SIEMPRE actualizar para TODAS las bolas)
        // Asegurar que la velocidad sea siempre positiva y use la velocidad actual
        const newVy = Math.abs(fallSpeedRef.current + (Math.random() - 0.5) * 0.1);
        ball.vy = Math.max(newVy, fallSpeedRef.current * 0.8); // Mínimo 80% de la velocidad base
        
        // Actualizar posición
        ball.x += ball.vx;
        ball.y += ball.vy;

        if (ball.y > canvas.height + ball.radius) {
          // Verificar si es una bola objetivo que se pasó sin tocar
          const isTarget = ball.color === targetColorRef.current && ball.number === targetNumberRef.current;
          if (isTarget) {
            // Bola objetivo que se pasó - marcar como incorrecta
            setMissed(prev => prev + 1);
            playSound(Sounds.INCORRECT);
          }
          
          ballsRef.current.splice(i, 1);
          // Al crear nueva bola, evitar los últimos colores/números para variedad
          const recentColors = ballsRef.current.slice(-3).map(b => b.color);
          const recentNumbers = ballsRef.current.slice(-3).map(b => b.number);
          ballsRef.current.push(createBall(true, undefined, undefined, recentColors, recentNumbers));
          continue;
        }

        if (ball.x < ball.radius) {
          ball.x = ball.radius;
          ball.vx *= -0.8;
        } else if (ball.x > canvas.width - ball.radius) {
          ball.x = canvas.width - ball.radius;
          ball.vx *= -0.8;
        }
      }

      // Obtener colores y números actuales en pantalla para asegurar variedad
      const currentColors = ballsRef.current.map(b => b.color);
      const currentNumbers = ballsRef.current.map(b => b.number);
      
      // Mantener mínimo 8 bolas con variedad
      while (ballsRef.current.length < 8) {
        // Obtener los últimos 3 colores/números para evitar repetición inmediata
        const recentColors = currentColors.slice(-3);
        const recentNumbers = currentNumbers.slice(-3);
        const newBall = createBall(true, undefined, undefined, recentColors, recentNumbers);
        ballsRef.current.push(newBall);
        // Actualizar listas para la próxima iteración
        currentColors.push(newBall.color);
        currentNumbers.push(newBall.number);
      }

      // Asegurar que haya al menos 1 bola objetivo en pantalla (mínimo muy bajo)
      const targetBalls = ballsRef.current.filter(ball => 
        ball.color === targetColorRef.current && ball.number === targetNumberRef.current
      );
      
      // Solo agregar si NO hay ninguna bola objetivo en pantalla, evitando superposiciones
      if (targetBalls.length === 0) {
        const validPosition = findValidPosition(true, ballsRef.current);
        if (validPosition) {
          const newBall: Ball = {
            x: validPosition.x,
            y: validPosition.y,
            radius: 35,
            color: targetColorRef.current,
            number: targetNumberRef.current,
            vy: fallSpeedRef.current + Math.random() * 0.1,
            vx: (Math.random() - 0.5) * 0.3
          };
          ballsRef.current.push(newBall);
        }
      }

      // Balls are updated in ballsRef, no need to set state
      draw();
    };

    const gameLoop = () => {
      if (timeRemaining <= 0) {
        return;
      }
      update();
      animationRef.current = requestAnimationFrame(gameLoop);
    };

    gameStartTimeRef.current = Date.now();
    fallSpeedRef.current = 1.8; // Inicia más rápido pero tocable
    animationRef.current = requestAnimationFrame(gameLoop);
    draw();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (bpmIntervalRef.current) clearInterval(bpmIntervalRef.current);
      if (targetBallSpawnTimerRef.current) clearInterval(targetBallSpawnTimerRef.current);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (gameMode === 'add') {
        stopMusic();
      }
    };
  }, [gameStarted, gameMode]); // Solo dependemos de gameStarted y gameMode, NO de targetColor/targetNumber para evitar reinicios

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (timeRemaining <= 0 || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (let i = ballsRef.current.length - 1; i >= 0; i--) {
      const ball = ballsRef.current[i];
      const dist = Math.sqrt((x - ball.x) ** 2 + (y - ball.y) ** 2);

      if (dist < ball.radius) {
        const isTarget = ball.color === targetColor && ball.number === targetNumber;

        if (isTarget) {
          setScore(prev => prev + 1);
          playSound(Sounds.CORRECT);
        } else {
          setMissed(prev => prev + 1);
          playSound(Sounds.INCORRECT);
        }

          playSound(Sounds.CLICK_BALL);
          ballsRef.current.splice(i, 1);
          // Al crear nueva bola, evitar los últimos colores/números para variedad
          const recentColors = ballsRef.current.slice(-3).map(b => b.color);
          const recentNumbers = ballsRef.current.slice(-3).map(b => b.number);
          ballsRef.current.push(createBall(true, undefined, undefined, recentColors, recentNumbers));
          // Balls are updated in ballsRef, no need to set state
          break;
      }
    }
  };

  const finishGame = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (bpmIntervalRef.current) clearInterval(bpmIntervalRef.current);
    if (targetBallSpawnTimerRef.current) clearInterval(targetBallSpawnTimerRef.current);
    if (animationRef.current) cancelAnimationFrame(animationRef.current);

    if (gameMode === 'add') {
      stopMusic();
      if (bpmBufferRef.current.length > 0) {
        const latestBPM = bpmBufferRef.current[bpmBufferRef.current.length - 1];
        await savePhysiologicalData({
          playerId: 0,
          timestamp: new Date().toISOString(),
          bpm: latestBPM,
          state: 'calibracion_fase2_desafio'
        }).catch(err => {
          console.warn('Error guardando datos finales:', err);
        });
        bpmBufferRef.current = [];
      }

      // Calcular fCmax (MÁXIMO BPM detectado - estrés/motivación)
      // Obtener el historial completo del Polar H10 desde que empezó la activación
      const allBPMHistory = getBPMHistory();
      
      // Filtrar solo los BPM desde que empezó esta activación
      const activationStartTime = activationStartTimeRef.current || Date.now();
      const activationBPMs = allBPMHistory
        .filter(record => record.timestamp >= activationStartTime)
        .map(record => record.bpm);
      
      // Usar el máximo del historial global o el máximo local, el que sea mayor
      const maxFromHistory = activationBPMs.length > 0 ? Math.max(...activationBPMs) : 0;
      const maxDetected = Math.max(maxBPMRef.current, maxFromHistory);
      
      // Si no hay datos, usar un valor por defecto
      const fCmax = maxDetected > 0 ? Math.round(maxDetected) : 100;
      
      // Calcular flow state (punto medio entre fCmin y fCmax)
      const fCminValue = fCmin || 70;
      const flow = Math.round((fCminValue + fCmax) / 2);
      
      console.log('📊 Calibración Fase 2 (Estrés/Motivación):');
      console.log('   fCmax =', fCmax, 'BPM (máximo exacto del Polar H10)');
      console.log('   Todas las lecturas BPM durante activación:', activationBPMs);
      console.log('   Máximo detectado:', maxDetected);
      console.log('📊 Calibración Completa:');
      console.log('   fCmin (Aburrimiento):', fCminValue, 'BPM');
      console.log('   fCmax (Estrés/Motivación):', fCmax, 'BPM');
      console.log('   Flow State (Óptimo):', flow, 'BPM');
      
      setTimeout(() => {
        onComplete({ fCmin: fCminValue, fCmax, flow });
      }, 1000);
    } else {
      setTimeout(() => {
        onComplete();
      }, 1000);
    }
  };

  const [showTutorial, setShowTutorial] = useState(true);

  const tutorialSteps = [
    {
      step: 'Observa el objetivo en la parte superior. Debes hacer clic solo en las bolas que tengan el color y número indicados.',
      visual: (
        <div className="ml-12 mt-3 p-4 bg-black/20 rounded-lg w-full">
          <p className="text-white/70 text-sm mb-3 text-center">Objetivo: Bola <strong className="text-red-400">Roja</strong> con número <strong className="text-blue-400">5</strong></p>
          <div className="flex justify-center gap-4 flex-wrap">
            {[
              { color: '#ff0000', number: 5, isTarget: true },
              { color: '#0066ff', number: 3, isTarget: false },
              { color: '#ff0000', number: 7, isTarget: false },
              { color: '#00ff00', number: 5, isTarget: false },
              { color: '#ff0000', number: 5, isTarget: true },
            ].map((ball, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0, y: -50 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ delay: i * 0.2, type: 'spring', stiffness: 200 }}
                className={`w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg relative ${
                  ball.isTarget
                    ? 'ring-4 ring-green-400 ring-offset-2 ring-offset-slate-900'
                    : 'opacity-60'
                }`}
                style={{ backgroundColor: ball.color }}
              >
                <span className="text-white font-bold text-xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{ball.number}</span>
                {ball.isTarget && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-green-400 rounded-full flex items-center justify-center text-xs font-bold"
                  >
                    ✓
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },
    {
      step: 'Las bolas caen continuamente. Debes estar atento y hacer clic en las que coincidan con el objetivo.',
      visual: (
        <div className="ml-12 mt-3 p-4 bg-black/20 rounded-lg w-full relative h-48 overflow-hidden">
          <p className="text-white/70 text-sm mb-3 text-center">Simulación de caída</p>
          {[
            { color: '#ff0000', number: 5, y: 20, x: 50, isTarget: true },
            { color: '#0066ff', number: 3, y: 80, x: 200, isTarget: false },
            { color: '#ff0000', number: 5, y: 140, x: 350, isTarget: true },
            { color: '#00ff00', number: 2, y: 200, x: 500, isTarget: false },
          ].map((ball, i) => (
            <motion.div
              key={i}
              initial={{ y: -50, x: ball.x }}
              animate={{ y: ball.y }}
              transition={{ 
                duration: 2,
                repeat: Infinity,
                repeatDelay: 0.5,
                ease: 'linear'
              }}
              className={`absolute w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg ${
                ball.isTarget
                  ? 'ring-2 ring-green-400'
                  : 'opacity-70'
              }`}
              style={{ 
                backgroundColor: ball.color,
                left: `${ball.x}px`
              }}
            >
              <span className="text-white font-bold text-lg drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{ball.number}</span>
            </motion.div>
          ))}
        </div>
      ),
    },
    {
      step: 'El juego tiene 3 objetivos diferentes. Cada 30 segundos verás una cuenta regresiva y el objetivo cambiará.',
      visual: (
        <div className="ml-12 mt-3 p-4 bg-gradient-to-br from-red-500/30 to-orange-500/30 border-2 border-red-400 rounded-xl">
          <p className="text-white text-center font-semibold mb-3">
            ⚠️ Tu objetivo cambiará en 3, 2, 1...
          </p>
          <div className="flex justify-center gap-6 mb-4">
            <div className="text-center">
              <p className="text-white/70 text-sm mb-2">Objetivo Actual</p>
              <div className="w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg mx-auto" style={{ backgroundColor: '#ff0000' }}>
                <span className="text-white font-bold text-xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">5</span>
              </div>
              <p className="text-white/70 text-xs mt-2">Rojo - 5</p>
            </div>
            <div className="flex items-center text-white text-2xl">→</div>
            <div className="text-center">
              <p className="text-white/70 text-sm mb-2">Nuevo Objetivo</p>
              <div className="w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg mx-auto ring-4 ring-yellow-400" style={{ backgroundColor: '#0066ff' }}>
                <span className="text-white font-bold text-xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">3</span>
              </div>
              <p className="text-white/70 text-xs mt-2">Azul - 3</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      step: 'Cada acierto suma puntos. Si haces clic en una bola incorrecta o dejas pasar una bola objetivo, se cuenta como error.',
      visual: (
        <div className="ml-12 mt-3 p-4 bg-black/20 rounded-lg w-full">
          <div className="flex justify-center gap-8 mb-4">
            <div className="text-center">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center text-white font-bold text-2xl shadow-lg mx-auto mb-2"
              >
                +1
              </motion.div>
              <p className="text-white/70 text-sm">Acierto</p>
            </div>
            <div className="text-center">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1.5, delay: 0.5 }}
                className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-white font-bold text-2xl shadow-lg mx-auto mb-2"
              >
                -1
              </motion.div>
              <p className="text-white/70 text-sm">Error</p>
            </div>
          </div>
          <div className="text-center text-white/80 text-sm">
            <p>• Haz clic en bolas objetivo = +1 punto</p>
            <p>• Haz clic en bolas incorrectas = Error</p>
            <p>• Dejas pasar una bola objetivo = Error</p>
          </div>
        </div>
      ),
    },
  ];

  const startGame = () => {
    setGameStarted(true);
  };

  if (!gameStarted) {
    return (
      <div className="app-screen-bg flex items-center justify-center p-4">
        {showTutorial ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="app-panel rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-3xl font-bold text-white mb-2">Minijuego de Activación</h2>
              <button
                onClick={() => {
                  setShowTutorial(false);
                  startGame();
                }}
                className="text-white/70 hover:text-white text-2xl"
              >
                ✕
              </button>
            </div>

            <p className="text-white/90 text-lg mb-6">
              Toca las bolas que coincidan con el color y número objetivo. Las bolas caen constantemente y los objetivos cambian cada 30 segundos.
            </p>

            <div className="space-y-6 mb-6">
              {tutorialSteps.map((tutorialStep, index) => (
                <motion.div
                  key={index}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="space-y-2"
                >
                  <div className="flex gap-4">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold">
                      {index + 1}
                    </div>
                    <p className="text-white/80 flex-1">{tutorialStep.step}</p>
                  </div>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 + 0.2 }}
                  >
                    {tutorialStep.visual}
                  </motion.div>
                </motion.div>
              ))}
            </div>

            <button
              onClick={() => {
                setShowTutorial(false);
                startGame();
              }}
              className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white rounded-lg font-semibold transition-all"
            >
              ¡Empezar!
            </button>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="app-panel rounded-2xl p-8 max-w-4xl w-full text-center"
          >
            <h2 className="text-3xl font-bold text-white mb-4">Minijuego de Activación</h2>
            <p className="text-white/70 mb-6">Haz clic en el botón para comenzar</p>
            <div className="flex justify-center gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowTutorial(true)}
                className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold"
              >
                Ver Instrucciones
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={startGame}
                className="px-8 py-4 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold text-lg"
              >
                Iniciar Juego
              </motion.button>
            </div>
          </motion.div>
        )}
      </div>
    );
  }

  return (
    <div className="app-screen-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="app-panel rounded-2xl p-8 max-w-4xl w-full"
      >
        <h2 className="text-3xl font-bold text-white mb-4 text-center">
          Minijuego de Activación
        </h2>
        
        <div className="text-center mb-4">
          {isBlinking && countdown !== null ? (
            <motion.div
              key={countdown}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: [1, 1.2, 1], opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 0.3 }}
              className="bg-red-500/40 border-3 border-red-500 rounded-lg p-6 mb-2"
            >
              <motion.p
                key={countdown}
                initial={{ scale: 0 }}
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 0.5 }}
                className="text-red-400 font-bold text-4xl mb-2"
              >
                {countdown}
              </motion.p>
              <p className="text-white font-semibold text-sm">
                Tu objetivo cambiará en {countdown}...
              </p>
            </motion.div>
          ) : (
            <p className="text-blue-400 text-lg font-bold mb-2">
              Haz clic solo en las bolas{' '}
              <strong style={{ color: targetColor }}>
                {getColorName(targetColor)}
              </strong>{' '}
              con número{' '}
              <strong className="text-blue-400">{targetNumber}</strong>
            </p>
          )}
        </div>
        
        <div className="flex justify-center mb-4">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="border-2 border-slate-500 rounded-lg bg-slate-900/95 cursor-pointer"
            width={800}
            height={600}
          />
        </div>
        
        <div className="flex justify-center gap-8 text-white mb-4">
          <span>Tiempo: <span className="text-purple-400 font-bold">{formatTime(timeRemaining)}</span></span>
          <span>Puntuación: <span className="text-green-400 font-bold">{score}</span></span>
          <span>Incorrectas: <span className="text-red-400 font-bold">{missed}</span></span>
          {gameMode === 'add' && currentBPM > 0 && (
            <>
              <span>BPM actual: <span className="text-yellow-400 font-bold">{currentBPM}</span></span>
              <span>BPM máximo: <span className="text-red-400 font-bold">{maxBPMRef.current || currentBPM}</span></span>
            </>
          )}
        </div>

      </motion.div>
    </div>
  );
}
