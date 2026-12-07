import React, { useState, useRef } from 'react' 
import { Canvas } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'

import CameraController from './components/CameraController'
import HalloweenCircle from './components/HalloweenCircle'
import PoseMotionValueDetector from './components/PoseMotionValueDetector' 
import SkeletonAvatar from './components/SkeletonAvatar' 
import AppUI from './components/AppUI' 

export default function App() {
  const [isAutoMode] = useState(false)
  const [destroyedCount, setDestroyedCount] = useState(0)
  const [hasPose, setHasPose] = useState(false)

  const poseLandmarksRef = useRef(null)
  
  // 🚨 FIX 1: Add a ref to act as an instant lock
  const hasTriggeredMusicRef = useRef(false) 

  return (
    <div style={{ width: '100vw', height: '100dvh', minHeight: '100%', position: 'relative', touchAction: 'none' }}>
      
      <AppUI destroyedCount={destroyedCount} hasPose={hasPose} />
      
      <PoseMotionValueDetector 
        onPoseUpdate={(poseData) => { 
          poseLandmarksRef.current = poseData;
          
          // 🚨 FIX 2: Check the REF instead of the STATE to prevent the infinite freeze!
          if (!hasTriggeredMusicRef.current && poseData?.raw2DLandmarks?.length > 0) {
            hasTriggeredMusicRef.current = true; // Lock it instantly!
            setHasPose(true); // Tell the UI to start the music once
          }
        }} 
      />

      <Canvas>
        <color attach="background" args={['grey']} />
        <PerspectiveCamera makeDefault fov={75} position={[1.763, 0.5, 5]} far={2000} />
        
        <ambientLight intensity={0.6} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} />

        <SkeletonAvatar poseRef={poseLandmarksRef} position={[0, -1.5, 0]} scale={1.5} />

        <HalloweenCircle 
          poseLandmarksRef={poseLandmarksRef} 
          setDestroyedCount={setDestroyedCount} 
        />
        
        <CameraController 
          speed={0.01} 
          initialAngle={0.2 * Math.PI} 
          isAutoMode={isAutoMode}
          poseLandmarksRef={poseLandmarksRef} 
        />
      </Canvas>
    </div>
  )
}