import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { createStarfield } from '../../utils/ui';
import { playMusic, stopMusic, Music, playSound, Sounds } from '../../utils/audio';

interface StartScreenProps {
  onComplete: () => void;
}

export default function StartScreen({ onComplete }: StartScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadingBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize audio
    setTimeout(() => {
      playMusic(Music.AMBIENT_CALM, true);
      
      setTimeout(() => {
        playSound(Sounds.LOADING_BAR);
      }, 300);
    }, 100);
    
    // Start loading animation
    startLoadingAnimation();
    
    return () => {
      stopMusic();
    };
  }, []);

  useEffect(() => {
    if (canvasRef.current) {
      createStarfield('starfield-start');
    }
  }, []);

  function startLoadingAnimation(): void {
    const loadingBar = loadingBarRef.current;
    if (!loadingBar) {
      setTimeout(() => {
        stopMusic();
        onComplete();
      }, 2000);
      return;
    }
    
    // Ensure bar starts at 0%
    loadingBar.style.width = '0%';
    
    let progress = 0;
    const interval = setInterval(() => {
      progress += 2;
      if (loadingBar) {
        loadingBar.style.width = progress + '%';
      }
      
      if (progress >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          stopMusic();
          onComplete();
        }, 500);
      }
    }, 50);
  }

  return (
    <div className="app-screen-bg relative overflow-hidden">
      <canvas
        id="starfield-start"
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
      />
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen p-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center"
        >
          <motion.h1
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 100 }}
            className="text-6xl md:text-7xl font-bold mb-4 bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(251,191,36,0.5)]"
          >
            Sorting Quest
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-xl text-white/90 mb-8 font-medium tracking-wide"
          >
            Juego educativo adaptativo de algoritmos y emociones
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="w-full max-w-md mx-auto"
          >
            <div className="rounded-full h-4 overflow-hidden bg-slate-800/60 border border-violet-500/30 shadow-inner">
              <div
                ref={loadingBarRef}
                className="h-full rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-purple-500 transition-all duration-300 shadow-[0_0_20px_rgba(167,139,250,0.6)]"
                style={{ width: '0%' }}
              />
            </div>
            <p className="text-white/80 mt-4 text-sm animate-pulse">Cargando aventura...</p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

