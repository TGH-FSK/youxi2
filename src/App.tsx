import React, { useState } from 'react';
import { GameCanvas } from './GameCanvas';
import { HUD } from './HUD';
import { GameState } from './types';

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    health: 100,
    isGameOver: false,
    isPaused: false,
  });

  const handleUpdate = (update: Partial<GameState> | ((prev: GameState) => Partial<GameState>)) => {
    setGameState(prev => {
      const newState = typeof update === 'function' ? update(prev) : update;
      return { ...prev, ...newState };
    });
  };

  const handleReset = () => {
    setGameState({
      score: 0,
      health: 100,
      isGameOver: false,
      isPaused: false,
    });
  };

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden font-sans">
      <GameCanvas 
        onUpdate={handleUpdate} 
        gameState={gameState} 
      />
      <HUD 
        gameState={gameState} 
        onReset={handleReset} 
      />
    </div>
  );
}
