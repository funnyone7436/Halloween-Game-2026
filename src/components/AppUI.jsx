import React, { useEffect, useRef, useState } from 'react'

export default function AppUI({ destroyedCount, hasPose }) {
  const audioRef = useRef(null);
  
  const [timeLeft, setTimeLeft] = useState(120); 
  const [isGameOver, setIsGameOver] = useState(false);

  // 🚨 NEW: Stores the frozen score once the timer runs out
  const [finalScore, setFinalScore] = useState(null);
  const destroyedCountRef = useRef(destroyedCount);

  // Keep the ref updated with the latest live score
  useEffect(() => {
    destroyedCountRef.current = destroyedCount;
  }, [destroyedCount]);

  useEffect(() => {
    // 🚀 FIX: Removed the leading '/' so GitHub Pages can find the music file!
    audioRef.current = new Audio('music/HalloweenMusic.mp3');
    audioRef.current.loop = true; 
    audioRef.current.volume = 0.4;

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    }
  }, []);

  useEffect(() => {
    if (hasPose && audioRef.current) {
      audioRef.current.play().catch(e => {
        console.warn("Browser blocked autoplay. Click the screen to allow audio.");
      });
    }
  }, [hasPose]);

  useEffect(() => {
    if (!hasPose || isGameOver) return;

    const timerId = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime <= 1) {
          clearInterval(timerId);
          setIsGameOver(true); 
          // 🚨 LOCK SCORE: Freeze the count at the exact moment the game ends
          setFinalScore(destroyedCountRef.current);
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [hasPose, isGameOver]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  // Use the frozen score when the game is over, otherwise show live count
  const displayCount = isGameOver && finalScore !== null ? finalScore : destroyedCount;

  return (
    <>
      <div className="hw-hud-stack">
        {/* The Disappeared GLB Counter */}
        <div className="hw-hud-card">
          🎃 Smashed: {displayCount}
        </div>

        {/* The Timer Display */}
        <div
          className="hw-hud-card"
          style={{
            color: timeLeft <= 10 ? '#ff3333' : 'white',
            borderColor: timeLeft <= 10 ? '#ff3333' : '#ff6600',
          }}
        >
          ⏱️ Time: {formattedTime}
        </div>
      </div>

      {/* Bottom Right: Source Link & No Worries */}
      <div className="hw-source-card">
        <div>🔐 No worries, just fun!</div>
        <a href="https://funnyone7436.github.io/Halloween-Game-2026/" target="_blank" rel="noreferrer" style={{ color: '#ff6600', textDecoration: 'none', fontWeight: 'bold' }}>
          🔍 View full source
        </a>
      </div>

      {/* Game Over Overlay Screen */}
      {isGameOver && (
        <div className="hw-gameover-overlay">
          <h1 className="hw-gameover-title">
            🎃 Time's Up! 🎃
          </h1>
          <h2 className="hw-gameover-score">
            You Smashed {displayCount} Items!
          </h2>
          <button
            type="button"
            className="hw-gameover-btn"
            onClick={() => window.location.reload()}
          >
            Play Again
          </button>
        </div>
      )}
    </>
  )
}