import React, { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useAnimations } from '@react-three/drei' 
import * as THREE from 'three'

export default function SkeletonAvatar({ poseRef, landmarksRef, position = [0, -1.5, 0], scale = 1.5 }) {
  const { scene, nodes, animations } = useGLTF('/glb/skeleton0.glb')
  const groupRef = useRef()
  
  const { actions } = useAnimations(animations, groupRef)

  useEffect(() => {
    if (actions && Object.keys(actions).length > 0) {
      const actionName = Object.keys(actions)[0]
      actions[actionName].play()
    }
  }, [actions])

  const lastY = useRef(0.5) 
  const baselineY = useRef(null)

  // 🚨 NEW: Track wrist positions and the current scale of the head
  const lastLeftWrist = useRef({ x: 0, y: 0 })
  const lastRightWrist = useRef({ x: 0, y: 0 })
  const currentHeadScale = useRef(1.0) 

  const GROUP_Y_OFFSET = Math.PI / 8 + Math.PI / 12; 
  const BONE_Y_OFFSET = 0; 
  
  const MOVE_X_SCALE = 10; 
  const JUMP_Y_SCALE = 20; 
  const HIPS_Y_OFFSET = -2; 

  // ==========================================
  // 🚨 DYNAMIC SKULL DIALS
  // ==========================================
  const NORMAL_SKULL_SCALE = 1.0; 
  const BIG_SKULL_SCALE = 6.0; 
  
  // Lower numbers make it easier to trigger the big head!
  const JUMP_SENSITIVITY = 0.015; 
  const WAVE_SENSITIVITY = 0.04; 

  const applyRotation = (bone, kalidoRotation, mult = { x: 1, y: 1, z: 1 }, offset = { x: 0, y: 0, z: 0 }) => {
    if (!bone || !kalidoRotation || kalidoRotation.x === undefined) return;
    const euler = new THREE.Euler(
      (kalidoRotation.x * mult.x) + offset.x, 
      (kalidoRotation.y * mult.y) + offset.y + BONE_Y_OFFSET, 
      (kalidoRotation.z * mult.z) + offset.z
    )
    const quaternion = new THREE.Quaternion().setFromEuler(euler)
    bone.quaternion.slerp(quaternion, 0.3) 
  }

  useFrame(() => {
    if (!poseRef.current || !nodes) return
    const riggedPose = poseRef.current
    const rawLandmarks = riggedPose.raw2DLandmarks;

    if (groupRef.current && riggedPose.Hips?.position && riggedPose.Hips.position.x !== undefined) {
      const kalidoX = riggedPose.Hips.position.x;
      
      let cameraY = null; 
      if (rawLandmarks && rawLandmarks[23] && rawLandmarks[24]) {
        cameraY = (rawLandmarks[23].y + rawLandmarks[24].y) / 2;
      }

      if (cameraY !== null) {
        if (baselineY.current === null) {
          baselineY.current = cameraY;
        }

        const movementSpeed = Math.abs(cameraY - baselineY.current);

        if (movementSpeed < 0.02) {
          baselineY.current += (cameraY - baselineY.current) * 0.1;
        } else {
          baselineY.current += (cameraY - baselineY.current) * 0.005;
        }

        // ==========================================
        // 🚨 DYNAMIC SKULL SCALING LOGIC
        // ==========================================
        let isMovingFast = false;

        // 1. Did you jump? 
        const jumpVelocity = Math.abs(cameraY - lastY.current);
        if (jumpVelocity > JUMP_SENSITIVITY) {
          isMovingFast = true;
        }

        // 2. Are you waving your arms? (MediaPipe Wrists are landmarks 15 & 16)
        if (rawLandmarks[15] && rawLandmarks[16]) {
          const leftWrist = rawLandmarks[15];
          const rightWrist = rawLandmarks[16];

          // Calculate how far the wrists moved since the last frame
          const leftWaveSpeed = Math.abs(leftWrist.x - lastLeftWrist.current.x) + Math.abs(leftWrist.y - lastLeftWrist.current.y);
          const rightWaveSpeed = Math.abs(rightWrist.x - lastRightWrist.current.x) + Math.abs(rightWrist.y - lastRightWrist.current.y);

          if (leftWaveSpeed > WAVE_SENSITIVITY || rightWaveSpeed > WAVE_SENSITIVITY) {
            isMovingFast = true;
          }

          // Save wrist positions for the next frame
          lastLeftWrist.current = { x: leftWrist.x, y: leftWrist.y };
          lastRightWrist.current = { x: rightWrist.x, y: rightWrist.y };
        }

        // 3. Smoothly inflate or deflate the head
        const targetScale = isMovingFast ? BIG_SKULL_SCALE : NORMAL_SKULL_SCALE;
        
        // THREE.MathUtils.lerp prevents snapping, creating a smooth, bouncy balloon effect
        currentHeadScale.current = THREE.MathUtils.lerp(currentHeadScale.current, targetScale, 0.15);

        if (nodes.Head) {
          nodes.Head.scale.set(currentHeadScale.current, currentHeadScale.current, currentHeadScale.current);
        }
        // ==========================================

        lastY.current = cameraY; 
        
        const jumpHeight = (cameraY - baselineY.current) * -1 * JUMP_Y_SCALE;

        const targetPos = new THREE.Vector3(
          kalidoX * MOVE_X_SCALE, 
          jumpHeight + HIPS_Y_OFFSET, 
          0 
        );
        
        groupRef.current.position.lerp(targetPos, 0.3); 
      }
    }
    
    applyRotation(nodes.Neck, riggedPose.Neck)
    applyRotation(nodes.Head, riggedPose.Head)

    const legMult = { x: 1, y: 1, z: -1 }
    const upperLegOffset = { x: Math.PI, y: 0, z: 0 } 
    applyRotation(nodes.LeftUpperLeg, riggedPose.RightUpperLeg, legMult, upperLegOffset)
    applyRotation(nodes.RightUpperLeg, riggedPose.LeftUpperLeg, legMult, upperLegOffset)

    const lowerLegOffset = { x: 0, y: 0, z: 0 }
    applyRotation(nodes.LeftLowerLeg, riggedPose.RightLowerLeg, legMult, lowerLegOffset)
    applyRotation(nodes.RightLowerLeg, riggedPose.LeftLowerLeg, legMult, lowerLegOffset)

    const armMult = { x: 1, y: 1, z: 1 }
    const leftArmOffset = { x: 0, y: 0, z: -Math.PI / 2 }
    const rightArmOffset = { x: 0, y: 0, z: Math.PI / 2 }
    applyRotation(nodes.LeftUpperArm, riggedPose.RightUpperArm, armMult, leftArmOffset)
    applyRotation(nodes.RightUpperArm, riggedPose.LeftUpperArm, armMult, rightArmOffset)

    const lowerArmOffset = { x: 0, y: 0, z: 0 }
    applyRotation(nodes.LeftLowerArm, riggedPose.RightLowerArm, armMult, lowerArmOffset)
    applyRotation(nodes.LeftHand, riggedPose.RightHand, armMult, lowerArmOffset)
    
    applyRotation(nodes.RightLowerArm, riggedPose.LeftLowerArm, armMult, lowerArmOffset)
    applyRotation(nodes.RightHand, riggedPose.LeftHand, armMult, lowerArmOffset)
  })

  return (
    <group position={position} rotation={[0, GROUP_Y_OFFSET, 0]}>
      <group ref={groupRef}>
        <group scale={scale}>
          <primitive object={scene} />
        </group>
      </group>
    </group>
  )
}

useGLTF.preload('/glb/skeleton0.glb')