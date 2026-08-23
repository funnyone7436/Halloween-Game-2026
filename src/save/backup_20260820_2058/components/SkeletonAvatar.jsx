import React from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

export default function SkeletonAvatar({ poseRef, position = [0, -1.5, 0] }) {
  const { scene, nodes } = useGLTF('/glb/skeleton.glb')

  const GROUP_Y_OFFSET = Math.PI / 8 + Math.PI / 12; 
  const BONE_Y_OFFSET = 0; 
  
  const POSITION_SCALE = 10; 
  const HIPS_Y_OFFSET = 0; 

  // ==========================================
  // 🚨 ENTIRE SKELETON SCALING
  // Change this number to make the whole body bigger or smaller!
  // (Try 2.5, 3.0, or 4.0)
  // ==========================================
  const SKELETON_SCALE = 3; 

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

  const applyPosition = (bone, kalidoPosition) => {
    if (!bone || !kalidoPosition || kalidoPosition.x === undefined) return;
    
    const targetPosition = new THREE.Vector3(
      kalidoPosition.x * POSITION_SCALE, 
      (kalidoPosition.y * -1 * POSITION_SCALE) + HIPS_Y_OFFSET,
      kalidoPosition.z * POSITION_SCALE
    );
    bone.position.lerp(targetPosition, 0.3); 
  }

  useFrame(() => {
    if (!poseRef.current || !nodes) return
    const riggedPose = poseRef.current

    applyPosition(nodes.Hips, riggedPose.Hips?.position)
    
    applyRotation(nodes.Neck, riggedPose.Neck)
    applyRotation(nodes.Head, riggedPose.Head)

    const legMult = { x: -1, y: 1, z: 1 }
    const upperLegOffset = { x: Math.PI, y: 0, z: 0 } 
    
    applyRotation(nodes.LeftUpperLeg, riggedPose.RightUpperLeg, legMult, upperLegOffset)
    applyRotation(nodes.RightUpperLeg, riggedPose.LeftUpperLeg, legMult, upperLegOffset)

    const lowerLegOffset = { x: 0, y: 0, z: 0 }
    applyRotation(nodes.LeftLowerLeg, riggedPose.RightLowerLeg, legMult, lowerLegOffset)
    applyRotation(nodes.RightLowerLeg, riggedPose.LeftLowerLeg, legMult, lowerLegOffset)

    // Arms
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
    // 🚨 We pass the SKELETON_SCALE directly into the main group here
    <group position={position} scale={SKELETON_SCALE} rotation={[0, GROUP_Y_OFFSET, 0]}>
      <primitive object={scene} />
    </group>
  )
}

useGLTF.preload('/glb/skeleton.glb')