import React, { useEffect, useRef } from 'react'

export default function AppUI({ destroyedCount, hasPose }) {
  const audioRef = useRef(null);

  useEffect(() => {
    // Initialize the background music
    audioRef.current = new Audio('/music/HalloweenMusic.mp3');
    audioRef.current.loop = true; 
    audioRef.current.volume = 0.4;

    // Cleanup when component unmounts
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    }
  }, []);

  // 🚨 NEW: Listen for the camera to detect your posture!
  useEffect(() => {
    if (hasPose && audioRef.current) {
      audioRef.current.play().catch(e => {
        console.warn("Browser blocked autoplay. Click the screen to allow audio.");
      });
    }
  }, [hasPose]);

  return (
    <>
      <div style={{
        position: 'absolute',
        top: 20,
        left: 20, 
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {/* The Disappeared GLB Counter */}
        <div style={{
          backgroundColor: 'rgba(0,0,0,0.8)',
          color: 'white',
          padding: '12px 24px',
          borderRadius: '12px',
          fontSize: '24px',
          fontWeight: 'bold',
          border: '2px solid #ff6600',
          boxShadow: '0 4px 12px rgba(255, 102, 0, 0.3)',
          textAlign: 'center'
        }}>
          🎃 Smashed: {destroyedCount}
        </div>
      </div>
    </>
  )
}