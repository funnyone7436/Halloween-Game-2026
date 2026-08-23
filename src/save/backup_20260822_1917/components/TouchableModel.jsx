import React, { useState, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function TouchableModel({ 
  children, 
  poseLandmarksRef, 
  hitThreshold = 0.1, 
  onHit, // 🚨 ADDED: So we can tell the parent to teleport the object
  ...props 
}) {
  const groupRef = useRef()
  const [visible, setVisible] = useState(true)

  // 🚨 ADDED: 5-Second Respawn Timer
  useEffect(() => {
    let timer;
    if (!visible) {
      // Bring the object back after 5 seconds
      timer = setTimeout(() => {
        setVisible(true);
      }, 5000);
    }
    return () => clearTimeout(timer);
  }, [visible]);

  useFrame(({ camera }) => {
    if (!visible || !poseLandmarksRef?.current || !groupRef.current) return;

    // Grab all 33 points of the skeleton directly!
    const lm = poseLandmarksRef.current.raw2DLandmarks;
    
    // 1. Find where the 3D model currently is on the 2D screen
    const screenPos = new THREE.Vector3();
    groupRef.current.getWorldPosition(screenPos);
    screenPos.project(camera); 

    // If the object is behind the camera, don't trigger
    if (screenPos.z > 1) return;

    const SKELETON_SCALE = 0.3;

    // 2. Check distance between the model and EVERY body joint
    for (let point of lm) {
      if (point && point.visibility > 0.5) {
        
        // Convert MediaPipe coords and apply the visual scale
        const jointX = (point.x * 2 - 1) * SKELETON_SCALE;
        const jointY = (-(point.y * 2) + 1) * SKELETON_SCALE;
        
        // Calculate the distance between the joint and the model
        const distance = Math.hypot(screenPos.x - jointX, screenPos.y - jointY);
        
        // Hide the model if ANY joint gets close enough
        if (distance < hitThreshold) {
          setVisible(false);
          // 🚨 ADDED: Tell the parent component it was hit so it can teleport!
          if (onHit) onHit();
          break; // Stop checking once hit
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