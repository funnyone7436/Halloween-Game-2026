import React, { useState, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function TouchableModel({ 
  children, 
  poseLandmarksRef, 
  hitThreshold = 0.2, // Passed down from HalloweenCircle
  onHit, // 🚨 NEW: Accept the onHit function
  ...props 
}) {
  const groupRef = useRef()
  const [visible, setVisible] = useState(true)

  useFrame(({ camera }) => {
    if (!visible || !poseLandmarksRef?.current || !groupRef.current) return;

    // 🚨 FIX 1: Grab all 33 points so ANY part of the body can trigger it!
    const lm = poseLandmarksRef.current.raw2DLandmarks;
    
    // 1. Find where the 3D model's center currently is on the 2D screen
    const screenPos = new THREE.Vector3();
    groupRef.current.getWorldPosition(screenPos);
    screenPos.project(camera); 

    // If the object is behind the camera, don't trigger
    if (screenPos.z > 1) return;

    // 🚨 FIX 2: Dynamically scale the hitbox based on the model's scale!
    // This solves the "near/huge objects won't disappear" bug.
    const modelScale = Array.isArray(props.scale) ? props.scale[0] : (props.scale || 1);
    const dynamicThreshold = hitThreshold * Math.max(1, modelScale * 0.25);

    // 2. Check distance between the model's center and EVERY body joint
    for (let point of lm) {
      if (point && point.visibility > 0.5) {
        
        // Convert MediaPipe coords directly to full screen [-1, 1]
        // (Removed the old SKELETON_SCALE so it correctly maps to your full webcam frame)
        const jointX = (point.x * 2 - 1);
        const jointY = (-(point.y * 2) + 1);
        
        // Calculate the distance
        const distance = Math.hypot(screenPos.x - jointX, screenPos.y - jointY);
        
        // Hide the model if ANY joint hits the new dynamic threshold radius
        if (distance < dynamicThreshold) {
          setVisible(false);
          // 🚨 NEW: Tell the app that we scored a hit!
          if (onHit) onHit();
          break; // Stop checking once hit
        }
      }
    }
  })

  // If hit, remove the entire model from the scene
  if (!visible) return null; 

  return (
    <group ref={groupRef} {...props}>
      {children}
    </group>
  )
}