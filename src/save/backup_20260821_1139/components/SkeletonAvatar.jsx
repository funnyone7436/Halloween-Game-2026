import React, { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

export default function SkeletonAvatar({ poseRef, position = [0, -1.5, 0], scale = 1.5 }) {
  const { scene, nodes } = useGLTF('/glb/skeleton.glb')
  const groupRef = useRef()

  const GROUP_Y_OFFSET = Math.PI / 8 + Math.PI / 12; 
  const BONE_Y_OFFSET = 0; 
  
  // ==========================================
  // 🚨 MOVEMENT & JUMPING DIALS
  // ==========================================
  const MOVE_X_SCALE = 10; 
  
  // Crank this up to 20, 30, or even 40 if the jump is too weak!
  const JUMP_Y_SCALE = 20; 
  
  // Adjust this number (e.g., 5, 10, -5) to pull the skeleton down so the head is visible!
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

    if (groupRef.current && riggedPose.Hips?.position && riggedPose.Hips.position.x !== undefined) {
      const kalidoPos = riggedPose.Hips.position;
      
      // 🚨 LOCAL MOVEMENT: This moves relative to the aligned parent group!
      const targetPos = new THREE.Vector3(
        kalidoPos.x * MOVE_X_SCALE, 
        (kalidoPos.y * -1 * JUMP_Y_SCALE) + HIPS_Y_OFFSET,
        // The Z-axis is strictly 0. It can never drift closer or further away again!
        0 
      );
      
      groupRef.current.position.lerp(targetPos, 0.3); 
    }
    
    applyRotation(nodes.Neck, riggedPose.Neck)
    applyRotation(nodes.Head, riggedPose.Head)

    const legMult = { x: -1, y: 1, z: 1 }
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
    // 1. CAMERA ALIGNMENT: Rotates the local world to match your camera angle
    <group position={position} rotation={[0, GROUP_Y_OFFSET, 0]}>
      
      {/* 2. MOVEMENT: Slides perfectly parallel on that newly aligned plane */}
      <group ref={groupRef}>
        
        {/* 3. VISUALS: Handles the base scale of the 3D model */}
        <group scale={scale}>
          <primitive object={scene} />
        </group>
        
      </group>
    </group>
  )
}

useGLTF.preload('/glb/skeleton.glb')