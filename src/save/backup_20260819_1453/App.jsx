import React, { useState, useRef } from 'react' // 🚨 ADDED useRef
import { Canvas } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { Leva } from 'leva' 

import CameraController from './components/CameraController'
import HalloweenCircle from './components/HalloweenCircle'
import PoseMotionValueDetector from './components/PoseMotionValueDetector' 

export default function App() {
  const [isAutoMode] = useState(true)
  const HIDE_DEBUG_PANEL = true 

  // 🚨 NEW: This invisible ref acts as the bridge holding the skeleton data
  const poseLandmarksRef = useRef(null)

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>

      <Leva hidden={HIDE_DEBUG_PANEL} />
      
      {/* 🚨 NEW: Catch the pose data and save it into the ref */}
      <PoseMotionValueDetector 
        onPoseDetected={(lm) => { poseLandmarksRef.current = lm }} 
      />

      {/* 3D Canvas Background */}
      <Canvas>
        <color attach="background" args={['white']} />

        <PerspectiveCamera makeDefault fov={75} position={[1.763, 0.5, 5]} far={2000} />
        
        <ambientLight intensity={0.6} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} />

        {/* 🚨 NEW: Pass the ref into your 3D circles so they know where your hands are */}
        <HalloweenCircle poseLandmarksRef={poseLandmarksRef} />
        
        <CameraController 
          speed={0.01} 
          initialAngle={0.2 * Math.PI} 
          isAutoMode={isAutoMode}
        />
      </Canvas>
    </div>
  )
}