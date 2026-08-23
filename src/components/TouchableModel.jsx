import React, { useState, useRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function TouchableModel({ 
  children, poseLandmarksRef, hitThreshold = 0.1, onHit, ...props 
}) {
  const groupRef = useRef()
  const [visible, setVisible] = useState(true)

  const screenPos = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    let timer;
    if (!visible) {
      timer = setTimeout(() => setVisible(true), 5000);
    }
    return () => clearTimeout(timer);
  }, [visible]);

  useFrame(({ camera }) => {
    if (!visible || !poseLandmarksRef?.current || !groupRef.current) return;
    const lm = poseLandmarksRef.current.raw2DLandmarks;
    
    groupRef.current.getWorldPosition(screenPos);
    screenPos.project(camera); 

    if (screenPos.z > 1) return;
    
    // Keeps your reach spanning the full screen
    const SKELETON_SCALE = 1.0;

    const activeJoints = [0, 15, 16, 27, 28];

    for (let index of activeJoints) {
      const point = lm[index];
      if (point && point.visibility > 0.5) {
        
        const jointX = (point.x * 2 - 1) * SKELETON_SCALE;
        const jointY = (-(point.y * 2) + 1) * SKELETON_SCALE;
        
        const distance = Math.hypot(screenPos.x - jointX, screenPos.y - jointY);
        
        // ==========================================
        // 🚨 DIFFICULTY DIALS 
        // 0.1 is very hard (tiny dot), 1.0 is the whole screen
        // ==========================================
        const HEAD_HITBOX = 0.25; // Down from 0.6. Big enough for the giant skull, but not a screen-wiper!
        const LIMB_HITBOX = 0.12; // Down from 0.3. Requires actual aiming with your hands/feet!
        
        const dynamicThreshold = index === 0 ? HEAD_HITBOX : LIMB_HITBOX;
        
        if (distance < dynamicThreshold) {
          setVisible(false);
          if (onHit) onHit();
          break; 
        }
      }
    }
  })

  if (!visible) return null; 
  return <group ref={groupRef} {...props}>{children}</group>
}