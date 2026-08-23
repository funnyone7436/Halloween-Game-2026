import React, { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

export default function SkeletonAvatar({ poseRef, landmarksRef, position = [0, -1.5, 0], scale = 1.5 }) {
  const { scene, nodes } = useGLTF('/glb/skeleton.glb')
  const groupRef = useRef()
  const lastY = useRef(0.5) 
  
  // 🚨 NEW: Auto-calibrates your floor height so you never disappear again!
  const baselineY = useRef(null)

  const GROUP_Y_OFFSET = Math.PI / 8 + Math.PI / 12; 
  const BONE_Y_OFFSET = 0; 
  
  const MOVE_X_SCALE = 10; 
  const JUMP_Y_SCALE = 20; 
  
  // You can leave this at 0 now because the auto-calibrator does the heavy lifting!
  const HIPS_Y_OFFSET = 0; 

  const SKULL_SCALE = 2.5; 
  useEffect(() => {
    if (nodes && nodes.Head) {
      nodes.Head.scale.set(SKULL_SCALE, SKULL_SCALE, SKULL_SCALE);
    }
  }, [nodes]);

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
        // 🚨 AUTO-CALIBRATOR: Locks in your starting height on the first frame
        if (baselineY.current === null) {
          baselineY.current = cameraY;
        }

        if (lastY.current - cameraY > 0.015) {
          const calculatedHeight = ((cameraY - baselineY.current) * -1 * JUMP_Y_SCALE) + HIPS_Y_OFFSET;
          console.log(`🚀 JUMP! Raw Y: ${cameraY.toFixed(3)} | Avatar Y: ${calculatedHeight.toFixed(3)}`);
        }
        lastY.current = cameraY; 
        
        // Jumps are now calculated perfectly from YOUR specific baseline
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

useGLTF.preload('/glb/skeleton.glb')