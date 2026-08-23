import React, { useState, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function TouchableModel({ 
  children, 
  poseLandmarksRef, 
  // You can adjust this threshold. 0.1 means you have to get pretty close.
  hitThreshold = 0.1, 
  ...props 
}) {
  const groupRef = useRef()
  const [visible, setVisible] = useState(true)

  useFrame(({ camera }) => {
    if (!visible || !poseLandmarksRef?.current || !groupRef.current) return;

    const lm = poseLandmarksRef.current;
    
    // We now include ALL facial points (0-10) and ALL hand points (15-22)
    const hitTargets = [
      lm[0], lm[1], lm[2], lm[3], lm[4], lm[5], lm[6], lm[7], lm[8], lm[9], lm[10], // Entire Head/Face
      lm[15], lm[17], lm[19], lm[21], // Left Hand (Wrist, Pinky, Index, Thumb)
      lm[16], lm[18], lm[20], lm[22]  // Right Hand (Wrist, Pinky, Index, Thumb)
    ];
    
    // 1. Find where the 3D model currently is on the 2D screen
    const screenPos = new THREE.Vector3();
    groupRef.current.getWorldPosition(screenPos);
    screenPos.project(camera); 

    // If the object is behind the camera, don't trigger
    if (screenPos.z > 1) return;

    // 🚨 CRITICAL FIX: This MUST match the SKELETON_SCALE you set in PoseMotionValueDetector!
    const SKELETON_SCALE = 0.3;

    // 2. Check distance between the model and the body joints
    for (let point of hitTargets) {
      if (point && point.visibility > 0.5) {
        
        // Convert MediaPipe coords and apply the exact same 0.3 visual scale!
        const jointX = (point.x * 2 - 1) * SKELETON_SCALE;
        const jointY = (-(point.y * 2) + 1) * SKELETON_SCALE;
        
        // Calculate the distance between the joint and the model
        const distance = Math.hypot(screenPos.x - jointX, screenPos.y - jointY);
        
        // Hide the model if the joint is close enough
        if (distance < hitThreshold) {
          setVisible(false);
          break; // Stop checking joints once hit
        }
      }
    }
  })

  // If hit, remove the entire model from the scene
  if (!visible) return null; 

  // Otherwise, render the model wrapped in a tracked group
  return (
    <group ref={groupRef} {...props}>
      {children}
    </group>
  )
}