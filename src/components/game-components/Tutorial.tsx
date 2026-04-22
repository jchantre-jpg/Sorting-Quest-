import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import ScratchCard from './ScratchCard';
import TutorialStepVisual from './TutorialStepVisual';

interface TutorialProps {
  title: string;
  description: string;
  steps: string[];
  stepImages?: string[];
  levelId?: number;
  onClose: () => void;
  showCode?: boolean;
  code?: string;
}

const TUTORIAL_THEMES: Record<number, string> = {
  1: 'tutorial-modal-bubble',
  2: 'tutorial-modal-cards',
  3: 'tutorial-modal-treasure',
  4: 'tutorial-modal-battle',
  5: 'tutorial-modal-tower',
  6: 'tutorial-modal-space',
};

const STEP_CIRCLE_CLASS: Record<number, string> = {
  1: 'bg-cyan-500',
  2: 'bg-purple-500',
  3: 'bg-amber-500',
  4: 'bg-sky-400',
  5: 'bg-teal-500',
  6: 'bg-fuchsia-500',
};

const BUTTON_GRADIENT_CLASS: Record<number, string> = {
  1: 'from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700',
  2: 'from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700',
  3: 'from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700',
  4: 'from-sky-400 to-blue-600 hover:from-sky-500 hover:to-blue-700',
  5: 'from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700',
  6: 'from-fuchsia-500 to-purple-600 hover:from-fuchsia-600 hover:to-purple-700',
};

export default function Tutorial({ title, description, steps, stepImages, levelId, onClose, showCode, code }: TutorialProps) {
  const [showCodeView, setShowCodeView] = useState(false);
  const [scratchRevealed, setScratchRevealed] = useState(false);
  const themeClass = levelId ? TUTORIAL_THEMES[levelId] || '' : '';
  const stepCircleClass = levelId ? STEP_CIRCLE_CLASS[levelId] || 'bg-blue-500' : 'bg-blue-500';
  const buttonClass = levelId ? BUTTON_GRADIENT_CLASS[levelId] || 'from-blue-500 to-purple-500' : 'from-blue-500 to-purple-500';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
        className={`glass hide-scrollbar rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto overflow-x-hidden ${themeClass}`}
      >
        <div className="flex justify-between items-start mb-6">
          <h2 className="text-3xl font-bold text-white mb-2">{title}</h2>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white hover:scale-110 text-2xl transition-transform w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <p className="text-white/90 text-lg mb-6">{description}</p>

        <div className="space-y-4 mb-6">
          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: index * 0.1 }}
              className="space-y-2"
            >
              <div className="flex gap-4">
              <div className={`flex-shrink-0 w-8 h-8 rounded-full ${stepCircleClass} text-white flex items-center justify-center font-bold shadow-lg`}>
                {index + 1}
              </div>
              <p className="text-white/90 text-base flex-1 leading-relaxed">{step}</p>
              </div>
              {levelId && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 + 0.2 }}
                >
                  <TutorialStepVisual levelId={levelId} stepIndex={index} />
                </motion.div>
              )}
              {!levelId && stepImages && stepImages[index] && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 + 0.2 }}
                  className="ml-12 mt-2 rounded-lg overflow-hidden border-2 border-white/20 shadow-lg bg-black/20"
                >
                  <img 
                    src={stepImages[index]} 
                    alt={`Paso ${index + 1}: ${step}`}
                    className="w-full h-auto object-contain"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const container = target.parentElement;
                      if (container) {
                        container.style.display = 'none';
                      }
                    }}
                  />
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>

        {showCode && code && (
          <div className="mb-6">
            <motion.button
              onClick={() => setShowCodeView(!showCodeView)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-6 py-3 bg-gradient-to-r from-yellow-400 via-orange-400 to-yellow-400 text-yellow-900 font-bold rounded-xl shadow-lg hover:shadow-xl transition-all relative overflow-hidden border-2 border-yellow-500 mb-4 w-full"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {showCodeView ? '🎫 Ocultar' : '🎫 Toca el Raspa y Gana para Ver Pista'} Pseudocódigo
              </span>
              {!showCodeView && (
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                  animate={{
                    x: ['-100%', '200%'],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 2,
                    ease: 'linear'
                  }}
                />
              )}
            </motion.button>
            <AnimatePresence>
              {showCodeView && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <ScratchCard
                    onReveal={() => setScratchRevealed(true)}
                    revealed={scratchRevealed}
                    code={code}
                    title={`🎯 Pseudocódigo - ${title.split(' - ')[0]}`}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        <motion.button
          onClick={onClose}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={`w-full px-6 py-3 bg-gradient-to-r ${buttonClass} text-white rounded-lg font-semibold transition-all shadow-lg`}
        >
          ¡Empezar!
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

