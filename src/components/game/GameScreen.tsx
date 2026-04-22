import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { getCurrentBPM, getIsConnected } from '../../utils/polarConnect';
import {
  updateDifficulty,
  getDifficultyAdjustments,
  cleanupADDEngine,
  initADDEngine,
} from '../../utils/addEngine';
import { getCurrentState, getStateName, cleanupAutomata, initAutomata } from '../../utils/automata';
import { savePhysiologicalData, saveGameResult } from '../../utils/syncStorage';
import { playSound, playMusic, Music, playMusicByState, Sounds } from '../../utils/audio';
import type { PlayerProfile } from '../../types';

interface GameScreenProps {
  playerData: PlayerProfile;
  gameMode: 'normal' | 'add';
  onLevelComplete: (level: number, score: number) => void;
  onGameComplete: (finalScore: number, finalLives: number) => void;
  onGameOver: (score: number, level: number) => void;
}

interface GameNumber {
  value: number;
  x: number;
  y: number;
  targetY: number;
  falling: boolean;
  selected: boolean;
  jumpOffset: number;
  jumpTime: number;
}

const ALGORITHMS = [
  { name: 'Bubble Sort', description: 'Intercambia números adyacentes hasta que estén ordenados' },
  { name: 'Insertion Sort', description: 'Coloca cada número en su posición correcta dentro del conjunto ya ordenado' },
  { name: 'Selection Sort', description: 'Encuentra el menor elemento y ponlo en su posición' },
  { name: 'Quick Sort', description: 'Elige un pivote, separa menores a la izquierda y mayores a la derecha' },
  { name: 'Merge Sort', description: 'Divide la lista en mitades y luego combina en orden' },
  { name: 'Shell Sort', description: 'Ordena comparando elementos separados por un salto (gap) que se va reduciendo' }
];

export default function GameScreen({ playerData, gameMode, onLevelComplete, onGameComplete, onGameOver }: GameScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameState, setGameState] = useState<'playing' | 'paused' | 'completed'>('playing');
  const [numbers, setNumbers] = useState<GameNumber[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [currentBPM, setCurrentBPM] = useState<number>(0);
  const [currentState, setCurrentState] = useState<string>('--');
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    if (gameMode === 'add' && getIsConnected()) {
      initADDEngine(playerData);
      initAutomata(playerData);
      
      const bpmMonitor = setInterval(async () => {
        const bpm = getCurrentBPM();
        const state = getCurrentState();
        const stateName = getStateName();
        
        if (bpm > 0) {
          setCurrentBPM(bpm);
          setCurrentState(stateName);
          
          // Change music based on state
          if (state === 0) {
            playMusicByState('bored');
          } else if (state === 1) {
            playMusicByState('flow');
          } else if (state === 2) {
            playMusicByState('stressed');
          }
          
          await savePhysiologicalData({
            playerId: playerData.id || 0,
            timestamp: new Date().toISOString(),
            bpm,
            state: stateName
          });
        }
      }, 2000);
      
      return () => {
        clearInterval(bpmMonitor);
        cleanupADDEngine();
        cleanupAutomata();
      };
    } else {
      playMusic(Music.GAME, true);
    }
  }, [gameMode, playerData.id, playerData.flow, playerData.fCmin, playerData.fCmax]);

  const startLevel = (level: number) => {
    if (level > 6) {
      onGameComplete(score, lives);
      return;
    }

    setCurrentLevel(level);
    const size = 4 + level;
    const sequence = generateRandomSequence(size);
    setNumbers(sequence);
    setSelectedIndices([]);
    
    // Start game loop
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    gameLoop();
  };

  const generateRandomSequence = (size: number): GameNumber[] => {
    const sequence: number[] = [];
    for (let i = 1; i <= size; i++) {
      sequence.push(i);
    }
    
    // Shuffle
    for (let i = sequence.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [sequence[i], sequence[j]] = [sequence[j], sequence[i]];
    }
    
    const canvas = canvasRef.current;
    const width = canvas?.width || 800;
    
    return sequence.map((num, idx) => ({
      value: num,
      x: (width / (size + 1)) * (idx + 1),
      y: 100,
      targetY: 100,
      falling: false,
      selected: false,
      jumpOffset: 0,
      jumpTime: 0
    }));
  };

  const gameLoop = () => {
    if (gameState !== 'playing') return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw numbers
    numbers.forEach((num, idx) => {
      const isSelected = selectedIndices.includes(idx);
      const y = num.y + num.jumpOffset;
      
      // Draw circle
      ctx.beginPath();
      ctx.arc(num.x, y, 30, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#60a5fa' : '#3b82f6';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Draw number
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(num.value.toString(), num.x, y);
    });
    
    animationRef.current = requestAnimationFrame(gameLoop);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameState !== 'playing' || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    
    // Find clicked number
    let closestIdx = -1;
    let closestDistance = Infinity;
    
    numbers.forEach((num, idx) => {
      const distance = Math.sqrt((x - num.x) ** 2 + (y - num.y) ** 2);
      if (distance < 30 && distance < closestDistance) {
        closestDistance = distance;
        closestIdx = idx;
      }
    });
    
    if (closestIdx >= 0) {
      handleNumberClick(closestIdx);
    }
  };

  const handleNumberClick = (index: number) => {
    // Game logic based on current level
    // This would implement the specific algorithm logic
    playSound(Sounds.SELECT_BUTTON);
  };

  const isSorted = (): boolean => {
    for (let i = 0; i < numbers.length - 1; i++) {
      if (numbers[i].value > numbers[i + 1].value) {
        return false;
      }
    }
    return true;
  };

  const loseLife = () => {
    setLives(prev => {
      const newLives = prev - 1;
      if (newLives <= 0) {
        onGameOver(score, currentLevel);
      }
      return newLives;
    });
    playSound(Sounds.LOSER);
  };

  const completeLevel = async () => {
    playSound(Sounds.CORRECT);
    const newScore = score + 100;
    setScore(newScore);
    
    await saveGameResult({
      playerId: playerData.id || 0,
      level: currentLevel,
      algorithm: ALGORITHMS[currentLevel - 1].name,
      score: newScore,
      lives,
      completed: true,
      timestamp: new Date().toISOString()
    });
    
    onLevelComplete(currentLevel, newScore);
    
    if (currentLevel < 6) {
      setTimeout(() => {
        startLevel(currentLevel + 1);
      }, 2000);
    } else {
      onGameComplete(newScore, lives);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const resizeCanvas = () => {
        const container = canvas.parentElement;
        if (!container) return;
        
        const containerWidth = container.clientWidth;
        const containerHeight = window.innerHeight - 280;
        const aspectRatio = 5 / 3;
        let newWidth = Math.min(containerWidth * 0.95, 1000);
        let newHeight = newWidth / aspectRatio;
        
        if (newHeight > containerHeight) {
          newHeight = containerHeight * 0.9;
          newWidth = newHeight * aspectRatio;
        }
        
        canvas.width = newWidth;
        canvas.height = newHeight;
      };
      
      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);
      
      return () => window.removeEventListener('resize', resizeCanvas);
    }
  }, []);

  useEffect(() => {
    startLevel(1);
  }, []);

  return (
    <div className="app-screen-bg min-h-screen">
      {/* Game Header */}
      <div className="bg-black/30 p-4">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-2xl font-bold text-white">
            {ALGORITHMS[currentLevel - 1]?.name.toUpperCase() || 'GAME'}
          </h2>
        </div>
        <div className="flex justify-between items-center">
          <div className="flex gap-4 text-white">
            <span>Nivel: <span className="font-bold">{currentLevel}</span>/6</span>
            <span>Vidas: <span className="font-bold">{lives}</span></span>
            <span>Puntuación: <span className="font-bold">{score}</span></span>
          </div>
          {gameMode === 'add' && getIsConnected() && (
            <div className="flex gap-4 text-white">
              <span>BPM: <span className="font-bold">{currentBPM || '--'}</span></span>
              <span>Estado: <span className="font-bold">{currentState}</span></span>
            </div>
          )}
        </div>
      </div>

      {/* Game Area */}
      <div className="flex justify-center p-4">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="border-2 border-white/20 rounded-lg bg-slate-900/95"
        />
      </div>

      {/* Instructions */}
      <div className="text-center text-white/80 mb-4">
        <p>{ALGORITHMS[currentLevel - 1]?.description}</p>
      </div>

      {/* Controls */}
      <div className="flex justify-center gap-4 p-4">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setGameState(gameState === 'playing' ? 'paused' : 'playing')}
          className="px-6 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold"
        >
          {gameState === 'playing' ? 'Pausa' : 'Continuar'}
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="px-6 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold"
        >
          Pista
        </motion.button>
      </div>
    </div>
  );
}

