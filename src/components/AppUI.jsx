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
      <div style={{
        position: 'absolute',
        top: 20,
        left: 20, 
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
      }}>
        {/* The Disappeared GLB Counter */}
        <div style={{
          backgroundColor: 'rgba(0,0,0,0.8)',
          color: 'white',
          padding: '8px 16px', 
          borderRadius: '8px', 
          fontSize: '18px', 
          fontWeight: 'bold',
          border: '2px solid #ff6600',
          boxShadow: '0 4px 12px rgba(255, 102, 0, 0.3)',
          textAlign: 'center'
        }}>
          🎃 Smashed: {displayCount}
        </div>

        {/* The Timer Display */}
        <div style={{
          backgroundColor: 'rgba(0,0,0,0.8)',
          color: timeLeft <= 10 ? '#ff3333' : 'white', 
          padding: '8px 16px',
          borderRadius: '8px',
          fontSize: '18px',
          fontWeight: 'bold',
          border: '2px solid',
          borderColor: timeLeft <= 10 ? '#ff3333' : '#ff6600',
          boxShadow: '0 4px 12px rgba(255, 102, 0, 0.3)',
          textAlign: 'center'
        }}>
          ⏱️ Time: {formattedTime}
        </div>
      </div>

{/* Bottom Right: Source Link & No Worries */}
      <div style={{
        position: 'absolute',
        bottom: 20,
        right: 20,
        backgroundColor: 'rgba(0,0,0,0.6)',
        color: 'white',
        padding: '8px 12px',
        borderRadius: '8px',
        fontSize: '14px',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start', // 🚨 This forces the emojis to line up perfectly on the left!
        gap: '6px'
      }}>
        <div>🔐 No worries, just fun!</div>
        <a href="https://funnyone7436.github.io/Halloween-Game-2026/" target="_blank" rel="noreferrer" style={{ color: '#ff6600', textDecoration: 'none', fontWeight: 'bold' }}>
          🔍 View full source
        </a>
      </div>

      {/* Game Over Overlay Screen */}
      {isGameOver && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          zIndex: 10000,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          color: 'white'
        }}>
          <h1 style={{ fontSize: '64px', color: '#ff6600', margin: '0 0 20px 0', textShadow: '2px 2px 8px #000' }}>
            🎃 Time's Up! 🎃
          </h1>
          <h2 style={{ fontSize: '36px', margin: '0 0 40px 0' }}>
            You Smashed {displayCount} Items!
          </h2>
          <button 
            onClick={() => window.location.reload()}
            style={{
              padding: '16px 32px',
              fontSize: '24px',
              backgroundColor: '#ff6600',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              fontWeight: 'bold',
              boxShadow: '0 4px 12px rgba(255, 102, 0, 0.5)'
            }}
          >
            Play Again
          </button>
        </div>
      )}
    </>
  )
}