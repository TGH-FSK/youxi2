import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GameState } from './types';
import { Heart, Activity } from 'lucide-react';

interface HUDProps {
  gameState: GameState;
  onReset: () => void;
}

export const HUD: React.FC<HUDProps> = ({ gameState, onReset }) => {
  const healthColor = gameState.health < 30 ? '#ff0044' : '#00ffcc';
  
  return (
    <div className="fixed inset-0 pointer-events-none p-6 md:p-10 flex flex-col justify-between overflow-hidden">
      {/* Top Section */}
      <div className="flex justify-between items-start">
        {/* Score */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-left"
        >
          <div className="text-[10px] uppercase tracking-[0.4em] text-white/50 mb-1 font-mono">Quantum Score</div>
          <div className="text-4xl md:text-5xl font-black text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.8)] font-sans italic">
            {Math.floor(gameState.score).toLocaleString().padStart(6, '0')}
          </div>
        </motion.div>

        {/* Health */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative flex flex-col items-end"
        >
          <div className="text-[10px] uppercase tracking-[0.4em] text-white/50 mb-1 font-mono mr-2">Integrity</div>
          <div className="relative w-24 h-24 flex items-center justify-center">
            {/* Background circle */}
            <svg className="w-full h-full -rotate-90">
              <circle
                cx="48"
                cy="48"
                r="40"
                fill="transparent"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="4"
              />
              {/* Health circle */}
              <motion.circle
                cx="48"
                cy="48"
                r="40"
                fill="transparent"
                stroke={healthColor}
                strokeWidth="4"
                strokeDasharray="251.2"
                animate={{ 
                  strokeDashoffset: 251.2 - (251.2 * gameState.health) / 100,
                  stroke: healthColor,
                }}
                transition={{ type: 'spring', damping: 15 }}
                className={gameState.health < 30 ? 'animate-pulse' : ''}
                style={{ filter: `drop-shadow(0 0 8px ${healthColor})` }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-white font-mono">{Math.ceil(gameState.health)}%</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Middle Center: NEON FLOW Title */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <motion.h1 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 0.15, scale: 1 }}
          className="text-[12vw] md:text-[10vw] font-black text-white italic select-none pointer-events-none tracking-tighter"
        >
          NEON FLOW
        </motion.h1>
      </div>

      {/* Bottom Section: Overlay for Game Over */}
      <AnimatePresence>
        {gameState.isGameOver && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-xl flex flex-col items-center justify-center pointer-events-auto"
          >
            <motion.h2 
              animate={{ 
                color: ['#fff', '#ff00ff', '#00ffff', '#fff'],
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-6xl md:text-8xl font-black mb-4 italic tracking-tighter"
            >
              FLOW TERMINATED
            </motion.h2>
            <p className="text-white/60 mb-8 font-mono tracking-widest uppercase">System Crash Detected @ Score {Math.floor(gameState.score)}</p>
            <button 
              onClick={onReset}
              className="px-12 py-4 bg-white text-black font-black uppercase tracking-[0.3em] hover:bg-cyan-400 transition-colors cursor-pointer text-xl skew-x-[-12deg]"
            >
              Restart Session
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Start Instruction */}
      {!gameState.isGameOver && gameState.score === 0 && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute bottom-12 left-1/2 -translate-x-1/2 text-white/40 font-mono tracking-[0.5em] text-[10px] uppercase animate-pulse"
        >
          Drag to navigate • Avoid collisions
        </motion.div>
      )}
    </div>
  );
};
