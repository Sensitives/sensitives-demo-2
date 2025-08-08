
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useWallet } from './App';

const GRID_SIZE = 25; // 5x5

function genMines(num) {
  const s = new Set();
  while (s.size < num) s.add(Math.floor(Math.random() * GRID_SIZE));
  return s;
}

export default function Dynamite() {
  const { wallet, selectedCurrency, updateWallet } = useWallet();
  const containerRef = useRef(null);
  const [fullscreen, setFullscreen] = useState(false);

  const [numMines, setNumMines] = useState(3);
  const [bet, setBet] = useState(10);
  const [started, setStarted] = useState(false);
  const [mines, setMines] = useState(new Set());
  const [revealed, setRevealed] = useState(new Set());
  const [gameOver, setGameOver] = useState(false);
  const [lost, setLost] = useState(false);
  const [multiplier, setMultiplier] = useState(1);

  const minMines = 1;
  const maxMines = 24;

  function calcMultiplier(minesCount, safeRevealed) {
    const safeTotal = GRID_SIZE - minesCount;
    if (!started) return 1;
    const base = Math.max(1.05, (GRID_SIZE / (safeTotal || 1)) * 0.8);
    const growth = 0.22;
    return +(base + safeRevealed * growth).toFixed(2);
  }

  useEffect(() => {
    setMultiplier(calcMultiplier(numMines, revealed.size));
  }, [numMines, revealed.size, started]);

  const profit = useMemo(() => {
    if (!started) return 0;
    return Math.max(0, Math.floor(bet * multiplier) - bet);
  }, [bet, multiplier, started]);

  function startGame() {
    if (bet <= 0 || bet > wallet[selectedCurrency]) {
      alert('Invalid bet or insufficient balance.');
      return;
    }
    updateWallet(-bet);
    setMines(genMines(numMines));
    setRevealed(new Set());
    setGameOver(false);
    setLost(false);
    setStarted(true);
  }

  function reveal(i) {
    if (!started || gameOver || revealed.has(i)) return;
    if (mines.has(i)) {
      setLost(true);
      setGameOver(true);
      return;
    }
    const next = new Set(revealed);
    next.add(i);
    setRevealed(next);
  }

  function cashOut() {
    if (!started || gameOver) return;
    const win = Math.floor(bet * multiplier);
    updateWallet(win);
    setGameOver(true);
  }

  function reset() {
    setStarted(false);
    setGameOver(false);
    setLost(false);
    setRevealed(new Set());
    setMines(new Set());
    setMultiplier(1);
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
        setFullscreen(true);
      } else {
        await document.exitFullscreen();
        setFullscreen(false);
      }
    } catch (e) {
      console.warn('Fullscreen failed', e);
    }
  }

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-80px)] p-4">
      <div
        ref={containerRef}
        className="relative rounded-2xl border border-white/15 bg-white/5 p-4"
        style={{ width: '40vw', minWidth: 320, maxWidth: 720 }}
      >
        <button
          onClick={toggleFullscreen}
          className="absolute right-3 top-3 text-xs px-2 py-1 rounded bg-white/10 border border-white/20 hover:bg-white/20"
          title="Toggle Fullscreen"
        >
          {fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
        </button>

        <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">🧨 Dynamite</h2>

        <div className="mb-3 grid grid-cols-2 gap-3">
          <label className="text-sm">
            Bet
            <input
              type="number"
              min="1"
              max={wallet[selectedCurrency]}
              value={bet}
              onChange={(e) => setBet(Number(e.target.value))}
              className="mt-1 w-full p-2 rounded text-black"
              disabled={started && !gameOver}
            />
          </label>
          <label className="text-sm">
            Bombs
            <input
              type="number"
              min={1}
              max={24}
              value={numMines}
              onChange={(e) => setNumMines(Number(e.target.value))}
              className="mt-1 w-full p-2 rounded text-black"
              disabled={started && !gameOver}
            />
          </label>
        </div>

        {started && (
          <div className="mb-3 text-sm">
            <div>Multiplier: <span className="font-mono">{multiplier.toFixed(2)}x</span></div>
            <div className="text-white/70">Profit: <span className="font-mono">{profit}</span> {selectedCurrency}</div>
          </div>
        )}

        <div className="grid grid-cols-5 gap-1 mb-3">
          {[...Array(GRID_SIZE)].map((_, i) => {
            const isRevealed = revealed.has(i);
            const isMine = gameOver && mines.has(i);
            const canClick = started && !gameOver && !isRevealed;
            const classes = isMine
              ? 'bg-red-700'
              : isRevealed
              ? 'bg-green-600'
              : 'bg-white/5 hover:bg-white/20';

            return (
              <button
                key={i}
                onClick={() => canClick && reveal(i)}
                disabled={!canClick}
                className={`aspect-square rounded border border-white/10 flex items-center justify-center text-lg font-bold ${classes}`}
                aria-label={isMine ? 'Mine' : isRevealed ? 'Safe' : 'Hidden'}
              >
                {isMine ? '💥' : isRevealed ? '✔️' : ''}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          {!started || gameOver ? (
            <button
              onClick={startGame}
              className="flex-1 bg-[#38b6ff] text-[#001f2b] font-semibold py-2 rounded hover:bg-[#1a84d0] transition"
            >
              {started && gameOver ? 'New Game' : 'Start Game'}
            </button>
          ) : (
            <button
              onClick={cashOut}
              className="flex-1 bg-green-600 hover:bg-green-700 py-2 rounded text-white font-semibold transition"
            >
              Cash Out
            </button>
          )}
          {started && !gameOver && (
            <button
              onClick={reset}
              className="px-3 py-2 rounded bg-gray-600 hover:bg-gray-700 font-semibold"
            >
              Reset
            </button>
          )}
        </div>

        {gameOver && (
          <div className={`mt-3 text-center font-semibold ${lost ? 'text-red-400' : 'text-green-400'}`}>
            {lost ? 'Boom! You hit dynamite and lost your bet.' : `Cashed out for ${Math.floor(bet * multiplier)} ${selectedCurrency}.`}
          </div>
        )}
      </div>
    </div>
  );
}
