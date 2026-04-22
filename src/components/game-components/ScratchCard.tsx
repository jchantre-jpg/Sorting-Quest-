import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ScratchCardProps {
  onReveal: () => void;
  revealed: boolean;
  code: string;
  title?: string;
}

export default function ScratchCard({ onReveal, revealed, code, title = 'Pseudocódigo' }: ScratchCardProps) {
  const [scratched, setScratched] = useState(false);
  const [scratchProgress, setScratchProgress] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isScratchingRef = useRef(false);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const container = containerRef.current;
    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#FFD700');
    gradient.addColorStop(0.5, '#FFA500');
    gradient.addColorStop(1, '#FFD700');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    for (let i = 0; i < canvas.width; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, canvas.height);
      ctx.stroke();
    }

    ctx.fillStyle = '#8B4513';
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎫 RASPA Y GANA 🎫', canvas.width / 2, canvas.height / 2);

    const handleScratch = (e: MouseEvent | TouchEvent) => {
      if (revealed) return;
      
      isScratchingRef.current = true;
      const rect = canvas.getBoundingClientRect();
      const x = (e instanceof MouseEvent ? e.clientX : e.touches[0].clientX) - rect.left;
      const y = (e instanceof MouseEvent ? e.clientY : e.touches[0].clientY) - rect.top;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.fill();

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = imageData.data;
      let transparentPixels = 0;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] < 255) transparentPixels++;
      }
      const progress = (transparentPixels / (pixels.length / 4)) * 100;
      setScratchProgress(progress);

      if (progress > 20 && !scratched) {
        setScratched(true);
        onReveal();
      }
    };

    const handleStop = () => {
      isScratchingRef.current = false;
    };

    canvas.addEventListener('mousedown', handleScratch);
    canvas.addEventListener('mousemove', (e) => {
      if (isScratchingRef.current) handleScratch(e);
    });
    canvas.addEventListener('mouseup', handleStop);
    canvas.addEventListener('mouseleave', handleStop);
    canvas.addEventListener('touchstart', handleScratch);
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (isScratchingRef.current) handleScratch(e);
    });
    canvas.addEventListener('touchend', handleStop);

    return () => {
      canvas.removeEventListener('mousedown', handleScratch);
      canvas.removeEventListener('mousemove', handleScratch);
      canvas.removeEventListener('mouseup', handleStop);
      canvas.removeEventListener('mouseleave', handleStop);
      canvas.removeEventListener('touchstart', handleScratch);
      canvas.removeEventListener('touchmove', handleScratch);
      canvas.removeEventListener('touchend', handleStop);
    };
  }, [revealed, scratched, onReveal]);

  return (
    <div className="relative w-full max-w-4xl mx-auto">
      <div
        ref={containerRef}
        className="relative rounded-xl p-6 shadow-2xl border-4 border-amber-400 overflow-hidden shadow-amber-500/20"
        style={{
          background: revealed 
            ? 'linear-gradient(135deg, #1e1b4b 0%, #4c1d95 50%, #312e81 100%)'
            : 'linear-gradient(135deg, #fef3c7 0%, #fcd34d 30%, #f59e0b 60%, #d97706 100%)',
          minHeight: '500px',
          position: 'relative'
        }}
      >
        {!revealed && (
          <div 
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage: 'url(https://images.unsplash.com/photo-1606092195730-5d7b9af1efc5?w=1200&q=80)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        )}
        {!revealed && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 cursor-crosshair rounded-xl"
            style={{ touchAction: 'none' }}
          />
        )}
        
        <AnimatePresence>
          {revealed && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="relative z-10"
            >
              <div className="bg-slate-900/95 rounded-xl p-6 overflow-x-auto border border-violet-500/30">
                <h3 className="text-amber-400 text-2xl font-bold mb-4 text-center drop-shadow-sm">
                  🎯 {title}
                </h3>
                <pre className="text-emerald-300 text-base leading-relaxed font-mono">
                  {code}
                </pre>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!revealed && scratchProgress > 0 && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-yellow-800 font-bold text-lg">
            {Math.round(scratchProgress)}% raspado
          </div>
        )}
      </div>
    </div>
  );
}

