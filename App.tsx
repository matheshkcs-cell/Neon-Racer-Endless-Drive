
import React, { useState, useEffect, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import { GameStatus } from './types';
import { soundManager } from './services/SoundManager';

const App: React.FC = () => {
  const [status, setStatus] = useState<GameStatus>(GameStatus.START);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  useEffect(() => {
    const saved = localStorage.getItem('neon_racer_highscore');
    if (saved) setHighScore(parseInt(saved));
  }, []);

  const handleGameOver = useCallback((finalScore: number) => {
    setStatus(GameStatus.GAMEOVER);
    setScore(finalScore);
    if (finalScore > highScore) {
      setHighScore(finalScore);
      localStorage.setItem('neon_racer_highscore', finalScore.toString());
    }
  }, [highScore]);

  const startGame = () => {
    soundManager.playStart();
    setStatus(GameStatus.PLAYING);
    setScore(0);
  };

  return (
    <div className="relative w-full h-screen bg-slate-950 flex flex-col items-center justify-center font-sans select-none overflow-hidden">
      {/* HUD */}
      <div className="absolute top-4 left-0 right-0 z-20 flex justify-between px-8 text-white pointer-events-none">
        <div className="bg-slate-900/50 backdrop-blur-md px-4 py-2 rounded-lg border border-slate-700">
          <p className="text-xs uppercase tracking-widest text-slate-400">Score</p>
          <p className="text-2xl font-bold font-mono text-cyan-400">{score}</p>
        </div>
        <div className="bg-slate-900/50 backdrop-blur-md px-4 py-2 rounded-lg border border-slate-700 text-right">
          <p className="text-xs uppercase tracking-widest text-slate-400">Best</p>
          <p className="text-2xl font-bold font-mono text-amber-400">{highScore}</p>
        </div>
      </div>

      <GameCanvas 
        status={status} 
        onGameOver={handleGameOver} 
        onScoreUpdate={setScore} 
      />

      {/* Start Screen */}
      {status === GameStatus.START && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm p-6 text-center">
          <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-cyan-400 to-blue-600 italic tracking-tighter mb-2">
            NEON RACER
          </h1>
          <p className="text-slate-400 mb-8 max-w-xs">
            Dodge traffic, collect coins, and survive the endless highway.
          </p>
          <button 
            onClick={startGame}
            className="group relative px-8 py-4 bg-cyan-500 text-slate-950 font-bold text-xl rounded-full hover:bg-cyan-400 transition-all active:scale-95 shadow-[0_0_30px_-5px_rgba(34,211,238,0.6)]"
          >
            START ENGINE
          </button>
          <div className="mt-12 text-slate-500 text-sm grid grid-cols-2 gap-8">
            <div className="flex flex-col items-center">
              <div className="flex gap-1 mb-2">
                <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-600 text-slate-300">←</kbd>
                <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-600 text-slate-300">→</kbd>
              </div>
              <span>Move Car</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-10 h-6 bg-slate-800 rounded-full border border-slate-600 mb-2 flex items-center justify-center">
                <div className="w-2 h-2 bg-slate-400 rounded-full"></div>
              </div>
              <span>Touch Support</span>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Screen */}
      {status === GameStatus.GAMEOVER && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-rose-950/40 backdrop-blur-md p-6 text-center animate-in fade-in duration-500">
          <h2 className="text-5xl font-black text-rose-500 mb-2 italic">WASTED</h2>
          <div className="bg-slate-900 border border-slate-700 p-8 rounded-2xl shadow-2xl mb-8 transform scale-110">
            <div className="mb-4">
              <p className="text-slate-400 text-sm uppercase tracking-widest">Final Distance</p>
              <p className="text-5xl font-mono font-bold text-white">{score}</p>
            </div>
            {score >= highScore && score > 0 && (
              <p className="text-amber-400 font-bold animate-bounce">NEW PERSONAL BEST!</p>
            )}
          </div>
          <button 
            onClick={startGame}
            className="px-8 py-4 bg-white text-slate-900 font-bold text-xl rounded-full hover:bg-slate-200 transition-all active:scale-95 shadow-xl"
          >
            TRY AGAIN
          </button>
        </div>
      )}

      {/* Mobile Controls Overlay (only show during play on mobile-like widths) */}
      {status === GameStatus.PLAYING && (
          <div className="absolute inset-0 pointer-events-none flex justify-between px-4 pb-12 items-end md:hidden">
            <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
               <span className="text-white/20 text-4xl">←</span>
            </div>
            <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
               <span className="text-white/20 text-4xl">→</span>
            </div>
          </div>
      )}
    </div>
  );
};

export default App;
