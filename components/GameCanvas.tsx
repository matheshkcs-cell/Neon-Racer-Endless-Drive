
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  GAME_WIDTH, 
  GAME_HEIGHT, 
  ROAD_WIDTH, 
  PLAYER_WIDTH, 
  PLAYER_HEIGHT, 
  OBSTACLE_WIDTH, 
  OBSTACLE_HEIGHT, 
  COIN_SIZE, 
  COLORS, 
  INITIAL_SPEED, 
  MAX_SPEED, 
  SPEED_INCREMENT,
  LANE_COUNT
} from '../constants';
import { GameStatus, Obstacle, Coin, Entity } from '../types';
import { soundManager } from '../services/SoundManager';

interface GameCanvasProps {
  status: GameStatus;
  onGameOver: (score: number) => void;
  onScoreUpdate: (score: number) => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ status, onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [playerX, setPlayerX] = useState(GAME_WIDTH / 2 - PLAYER_WIDTH / 2);
  const requestRef = useRef<number>();
  
  // Game state refs (to avoid closure issues in loop)
  const gameStateRef = useRef({
    playerX: GAME_WIDTH / 2 - PLAYER_WIDTH / 2,
    obstacles: [] as Obstacle[],
    coins: [] as Coin[],
    speed: INITIAL_SPEED,
    score: 0,
    roadOffset: 0,
    keys: {} as Record<string, boolean>,
    lastTime: 0
  });

  const resetGame = useCallback(() => {
    gameStateRef.current = {
      playerX: GAME_WIDTH / 2 - PLAYER_WIDTH / 2,
      obstacles: [],
      coins: [],
      speed: INITIAL_SPEED,
      score: 0,
      roadOffset: 0,
      keys: gameStateRef.current.keys,
      lastTime: performance.now()
    };
    setPlayerX(gameStateRef.current.playerX);
    onScoreUpdate(0);
  }, [onScoreUpdate]);

  useEffect(() => {
    if (status === GameStatus.PLAYING) {
      resetGame();
    }
  }, [status, resetGame]);

  const spawnObstacle = (speed: number) => {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const laneWidth = ROAD_WIDTH / LANE_COUNT;
    const x = (GAME_WIDTH - ROAD_WIDTH) / 2 + lane * laneWidth + (laneWidth - OBSTACLE_WIDTH) / 2;
    return {
      x,
      y: -OBSTACLE_HEIGHT - Math.random() * 200,
      width: OBSTACLE_WIDTH,
      height: OBSTACLE_HEIGHT,
      speed: speed * (0.8 + Math.random() * 0.4),
      color: COLORS.OBSTACLE,
      type: Math.random() > 0.8 ? 'cone' as const : 'car' as const
    };
  };

  const spawnCoin = () => {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const laneWidth = ROAD_WIDTH / LANE_COUNT;
    const x = (GAME_WIDTH - ROAD_WIDTH) / 2 + lane * laneWidth + (laneWidth - COIN_SIZE) / 2;
    return {
      x,
      y: -COIN_SIZE - Math.random() * 500,
      width: COIN_SIZE,
      height: COIN_SIZE,
      color: COLORS.COIN,
      collected: false
    };
  };

  const checkCollision = (a: Entity, b: Entity) => {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  };

  const update = (time: number) => {
    if (status !== GameStatus.PLAYING) return;

    const state = gameStateRef.current;
    const delta = (time - state.lastTime) / 16.67; // Normalized delta
    state.lastTime = time;

    // Movement
    const moveSpeed = 7 * delta;
    if (state.keys['ArrowLeft'] || state.keys['left']) {
      state.playerX = Math.max((GAME_WIDTH - ROAD_WIDTH) / 2, state.playerX - moveSpeed);
    }
    if (state.keys['ArrowRight'] || state.keys['right']) {
      state.playerX = Math.min((GAME_WIDTH + ROAD_WIDTH) / 2 - PLAYER_WIDTH, state.playerX + moveSpeed);
    }
    setPlayerX(state.playerX);

    // Speed up
    state.speed = Math.min(MAX_SPEED, state.speed + SPEED_INCREMENT * delta);
    
    // Scrolling
    state.roadOffset = (state.roadOffset + state.speed * delta) % 100;

    // Entities update
    state.obstacles.forEach(obs => {
      obs.y += state.speed * delta;
    });
    state.coins.forEach(coin => {
      coin.y += state.speed * delta;
    });

    // Filtering
    state.obstacles = state.obstacles.filter(obs => obs.y < GAME_HEIGHT);
    state.coins = state.coins.filter(coin => coin.y < GAME_HEIGHT && !coin.collected);

    // Spawning
    if (state.obstacles.length < 3 && Math.random() < 0.02) {
      state.obstacles.push(spawnObstacle(state.speed));
    }
    if (state.coins.length < 2 && Math.random() < 0.01) {
      state.coins.push(spawnCoin());
    }

    // Collisions
    const playerRect = { x: state.playerX, y: GAME_HEIGHT - 120, width: PLAYER_WIDTH, height: PLAYER_HEIGHT, color: '' };
    
    for (const obs of state.obstacles) {
      if (checkCollision(playerRect, obs)) {
        soundManager.playCrash();
        onGameOver(state.score);
        return;
      }
    }

    for (const coin of state.coins) {
      if (!coin.collected && checkCollision(playerRect, coin)) {
        coin.collected = true;
        state.score += 10;
        onScoreUpdate(state.score);
        soundManager.playCoin();
      }
    }

    draw();
    requestRef.current = requestAnimationFrame(update);
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = gameStateRef.current;

    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Draw Road
    const roadX = (GAME_WIDTH - ROAD_WIDTH) / 2;
    ctx.fillStyle = COLORS.ROAD;
    ctx.fillRect(roadX, 0, ROAD_WIDTH, GAME_HEIGHT);

    // Draw Road Lines
    ctx.strokeStyle = COLORS.ROAD_LINES;
    ctx.setLineDash([40, 40]);
    ctx.lineDashOffset = -state.roadOffset;
    ctx.lineWidth = 4;
    
    for (let i = 1; i < LANE_COUNT; i++) {
      const x = roadX + (ROAD_WIDTH / LANE_COUNT) * i;
      ctx.beginPath();
      ctx.moveTo(x, -100);
      ctx.lineTo(x, GAME_HEIGHT + 100);
      ctx.stroke();
    }

    // Road Edges
    ctx.setLineDash([]);
    ctx.strokeStyle = COLORS.ACCENT;
    ctx.lineWidth = 6;
    ctx.strokeRect(roadX, -10, ROAD_WIDTH, GAME_HEIGHT + 20);

    // Draw Player
    const pY = GAME_HEIGHT - 120;
    ctx.shadowBlur = 15;
    ctx.shadowColor = COLORS.PLAYER;
    ctx.fillStyle = COLORS.PLAYER;
    // Simple car body
    ctx.fillRect(state.playerX, pY, PLAYER_WIDTH, PLAYER_HEIGHT);
    // Detail
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(state.playerX + 5, pY + 10, PLAYER_WIDTH - 10, 20); // Windshield
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(state.playerX + 5, pY + PLAYER_HEIGHT - 10, 10, 5); // Tail lights
    ctx.fillRect(state.playerX + PLAYER_WIDTH - 15, pY + PLAYER_HEIGHT - 10, 10, 5);

    // Draw Obstacles
    state.obstacles.forEach(obs => {
      ctx.shadowBlur = 10;
      ctx.shadowColor = obs.color;
      ctx.fillStyle = obs.color;
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      
      if (obs.type === 'car') {
         ctx.fillStyle = 'rgba(255,255,255,0.2)';
         ctx.fillRect(obs.x + 5, obs.y + obs.height - 25, obs.width - 10, 15);
      }
    });

    // Draw Coins
    state.coins.forEach(coin => {
      if (!coin.collected) {
        ctx.shadowBlur = 20;
        ctx.shadowColor = COLORS.COIN;
        ctx.fillStyle = COLORS.COIN;
        ctx.beginPath();
        ctx.arc(coin.x + COIN_SIZE/2, coin.y + COIN_SIZE/2, COIN_SIZE/2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });

    ctx.shadowBlur = 0;
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      gameStateRef.current.keys[e.key] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      gameStateRef.current.keys[e.key] = false;
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Touch controls helper
    const handleTouchStart = (e: TouchEvent) => {
        const touch = e.touches[0];
        if (touch.clientX < window.innerWidth / 2) {
            gameStateRef.current.keys['left'] = true;
        } else {
            gameStateRef.current.keys['right'] = true;
        }
    };
    const handleTouchEnd = () => {
        gameStateRef.current.keys['left'] = false;
        gameStateRef.current.keys['right'] = false;
    };
    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchend', handleTouchEnd);

    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [status]);

  return (
    <div className="relative flex justify-center items-center h-full bg-slate-900 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={GAME_WIDTH}
        height={GAME_HEIGHT}
        className="max-h-full max-w-full shadow-2xl border-x-4 border-slate-700"
      />
    </div>
  );
};

export default GameCanvas;
