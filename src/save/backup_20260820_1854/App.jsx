import React, { useState, useRef } from 'react' 
import { Canvas } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { Leva } from 'leva' 

import CameraController from './components/CameraController'
import HalloweenCircle from './components/HalloweenCircle'
import PoseMotionValueDetector from './components/PoseMotionValueDetector' 

// 🚨 1. IMPORT THE NEW AVATAR COMPONENT
import SkeletonAvatar from './components/SkeletonAvatar' 

export default function App() {
  const [isAutoMode] = useState(false)
  const HIDE_DEBUG_PANEL = true 

  // This invisible ref acts as the bridge holding the Kalidokit skeleton data
  const poseLandmarksRef = useRef(null)

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>

      <Leva hidden={HIDE_DEBUG_PANEL} />
      
      {/* 🚨 2. UPDATE DETECTOR PROP: 
          Change 'onPoseDetected' to 'onPoseUpdate' so it correctly catches 
          the Kalidokit 3D math instead of just the 2D green skeleton lines. */}
      <PoseMotionValueDetector 
        onPoseUpdate={(poseData) => { poseLandmarksRef.current = poseData }} 
      />

      {/* 3D Canvas Background */}
      <Canvas>
        <color attach="background" args={['white']} />

        <PerspectiveCamera makeDefault fov={75} position={[1.763, 0.5, 5]} far={2000} />
        
        <ambientLight intensity={0.6} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} />

        {/* 🚨 3. ADD THE AVATAR: Place your Blender skeleton inside the 3D scene! */}
        <SkeletonAvatar poseRef={poseLandmarksRef} position={[0, -1.5, 0]} scale={1.5} />

        <HalloweenCircle poseLandmarksRef={poseLandmarksRef} />
        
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