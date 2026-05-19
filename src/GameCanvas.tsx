import React, { useEffect, useRef, useState } from 'react';
import { GameState, Point } from './types';
import { audioService } from './services/audioService';

interface GameCanvasProps {
  onUpdate: (update: Partial<GameState> | ((prev: GameState) => Partial<GameState>)) => void;
  gameState: GameState;
}

class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;

  constructor(x: number, y: number, color: string, speedMult = 1, size = 2) {
    this.x = x;
    this.y = y;
    const angle = Math.random() * Math.PI * 2;
    const speed = (Math.random() * 2 + 1) * speedMult;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.maxLife = 3000; // 3 seconds
    this.life = this.maxLife;
    this.color = color;
    this.size = size;
  }

  update(dt: number) {
    this.x += this.vx;
    this.y += this.vy;
    this.life -= dt;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

class Enemy {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;

  constructor(canvasWidth: number, canvasHeight: number, speedMult = 1) {
    const side = Math.floor(Math.random() * 4);
    switch (side) {
      case 0: // Top
        this.x = Math.random() * canvasWidth;
        this.y = -20;
        break;
      case 1: // Right
        this.x = canvasWidth + 20;
        this.y = Math.random() * canvasHeight;
        break;
      case 2: // Bottom
        this.x = Math.random() * canvasWidth;
        this.y = canvasHeight + 20;
        break;
      case 3: // Left
      default:
        this.x = -20;
        this.y = Math.random() * canvasHeight;
        break;
    }

    const targetX = canvasWidth / 2 + (Math.random() - 0.5) * 200;
    const targetY = canvasHeight / 2 + (Math.random() - 0.5) * 200;
    const angle = Math.atan2(targetY - this.y, targetX - this.x);
    const speed = (Math.random() * 2 + 1) * speedMult;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.size = 10 + Math.random() * 15;
    
    const colors = ['#00f2ff', '#ff00ff', '#f0f', '#0ff', '#fff'];
    this.color = colors[Math.floor(Math.random() * colors.length)];
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.shadowBlur = 15;
    ctx.shadowColor = this.color;
    ctx.fillStyle = this.color + 'aa'; // Semi-transparent
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    
    // Core
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * 0.4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
  }
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ onUpdate, gameState }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef<Point>({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const enemiesRef = useRef<Enemy[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const trailRef = useRef<Particle[]>([]);
  const [flash, setFlash] = useState(0);
  const requestRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);
  const bgHueRef = useRef<number>(280); // Purple start
  
  // Sync gameState to a ref to avoid stale closures in the animation loop
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const handlePointerMove = (e: React.PointerEvent | PointerEvent) => {
    playerRef.current = { x: e.clientX, y: e.clientY };
  };

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove);
    handleResize();
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const animate = (time: number) => {
    if (!lastTimeRef.current) lastTimeRef.current = time;
    const dt = time - lastTimeRef.current;
    lastTimeRef.current = time;

    // Use fresh values from ref
    const { isPaused, isGameOver } = gameStateRef.current;
    if (!isPaused && !isGameOver) {
      update(dt);
    }
    render();
    requestRef.current = requestAnimationFrame(animate);
  };

  const update = (dt: number) => {
    const currentScore = gameStateRef.current.score;
    // Background color animation
    bgHueRef.current = (bgHueRef.current + 0.05 * dt) % 360;

    // Trail
    const playerSize = 15;
    const rainbowColors = ['#ff0000', '#ff7f00', '#ffff00', '#00ff00', '#0000ff', '#4b0082', '#8b00ff'];
    const trailColor = rainbowColors[Math.floor(Date.now() / 50) % rainbowColors.length];
    trailRef.current.push(new Particle(playerRef.current.x, playerRef.current.y, trailColor, 0.2, 3));
    if (trailRef.current.length > 200) trailRef.current.shift();
    trailRef.current.forEach(p => p.update(dt));
    trailRef.current = trailRef.current.filter(p => p.life > 0);

    // Particles
    particlesRef.current.forEach(p => p.update(dt));
    particlesRef.current = particlesRef.current.filter(p => p.life > 0);

    // Enemies
    spawnTimerRef.current += dt;
    const spawnRate = Math.max(200, 1000 - currentScore * 5);
    if (spawnTimerRef.current > spawnRate) {
      enemiesRef.current.push(new Enemy(window.innerWidth, window.innerHeight, 1 + currentScore / 500));
      spawnTimerRef.current = 0;
    }

    enemiesRef.current.forEach(enemy => {
      enemy.update();
      // Collision detection
      const dx = enemy.x - playerRef.current.x;
      const dy = enemy.y - playerRef.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < enemy.size + playerSize) {
        handleCollision(enemy);
      }
    });

    // Filter off-screen enemies
    enemiesRef.current = enemiesRef.current.filter(e => {
        return e.x > -100 && e.x < window.innerWidth + 100 && e.y > -100 && e.y < window.innerHeight + 100;
    });

    // Score based on time/survival - use functional update to be safe
    onUpdate(prev => ({ score: prev.score + 0.01 * dt }));
  };

  const handleCollision = (enemy: Enemy) => {
    audioService.playCollision();
    setFlash(1);
    setTimeout(() => setFlash(0), 100);

    // Explosion particles
    for (let i = 0; i < 50; i++) {
      particlesRef.current.push(new Particle(playerRef.current.x, playerRef.current.y, enemy.color, 3, 4));
      particlesRef.current.push(new Particle(playerRef.current.x, playerRef.current.y, '#ffffff', 5, 2));
    }

    const newHealth = Math.max(0, gameStateRef.current.health - 15);
    onUpdate({ health: newHealth });
    
    // Remove the enemy we hit
    enemiesRef.current = enemiesRef.current.filter(e => e !== enemy);

    if (newHealth <= 0) {
      onUpdate({ isGameOver: true });
    }
  };

  const render = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background fluid gradient
    const colorCycle = (bgHueRef.current / 360);
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    const c1 = `hsl(${bgHueRef.current}, 70%, 15%)`;
    const c2 = `hsl(${(bgHueRef.current + 60) % 360}, 70%, 10%)`;
    const c3 = `hsl(${(bgHueRef.current + 120) % 360}, 70%, 20%)`;
    grad.addColorStop(0, c1);
    grad.addColorStop(0.5, c2);
    grad.addColorStop(1, c3);
    
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${flash})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Trail
    trailRef.current.forEach(p => p.draw(ctx));

    // Particles
    particlesRef.current.forEach(p => p.draw(ctx));

    // Enemies
    enemiesRef.current.forEach(e => e.draw(ctx));

    // Player
    ctx.save();
    ctx.shadowBlur = 25;
    ctx.shadowColor = '#fff';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(playerRef.current.x, playerRef.current.y, 15, 0, Math.PI * 2);
    ctx.fill();
    
    // Inner flow effect for player
    const pGrad = ctx.createRadialGradient(playerRef.current.x, playerRef.current.y, 0, playerRef.current.x, playerRef.current.y, 15);
    pGrad.addColorStop(0, '#fff');
    pGrad.addColorStop(1, `hsla(${bgHueRef.current}, 100%, 70%, 0.5)`);
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.restore();
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState.isPaused, gameState.isGameOver]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 touch-none block"
      id="game-canvas"
    />
  );
};
