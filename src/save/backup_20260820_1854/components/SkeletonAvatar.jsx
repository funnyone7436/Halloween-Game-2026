import React from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

export default function SkeletonAvatar({ poseRef, position = [0, -1.5, 0], scale = 1.5 }) {
  const { scene, nodes } = useGLTF('/glb/skeleton.glb')

  const GROUP_Y_OFFSET = Math.PI / 8 + Math.PI / 12; 
  const BONE_Y_OFFSET = 0; 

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

    applyRotation(nodes.Neck, riggedPose.Neck)
    applyRotation(nodes.Head, riggedPose.Head)

    // Legs
    const legMult = { x: 1, y: 1, z: 1 }
    const upperLegOffset = { x: Math.PI, y: 0, z: 0 } 
    applyRotation(nodes.LeftUpperLeg, riggedPose.LeftUpperLeg, legMult, upperLegOffset)
    applyRotation(nodes.RightUpperLeg, riggedPose.RightUpperLeg, legMult, upperLegOffset)

    const lowerLegOffset = { x: 0, y: 0, z: 0 }
    applyRotation(nodes.LeftLowerLeg, riggedPose.LeftLowerLeg, legMult, lowerLegOffset)
    applyRotation(nodes.RightLowerLeg, riggedPose.RightLowerLeg, legMult, lowerLegOffset)

    // Arms
    const armMult = { x: 1, y: 1, z: 1 }
    
    // 🚨 ARM FIX: Adding/Subtracting exactly 90 degrees (Math.PI / 2) to the Z-axis
    const leftArmOffset = { x: 0, y: 0, z: -Math.PI / 2 }
    const rightArmOffset = { x: 0, y: 0, z: Math.PI / 2 }

    // Apply the 90-degree fix ONLY to the Upper Arms so they drop down
    applyRotation(nodes.LeftUpperArm, riggedPose.RightUpperArm, armMult, leftArmOffset)
    applyRotation(nodes.RightUpperArm, riggedPose.LeftUpperArm, armMult, rightArmOffset)

    // Keep the elbows and hands at 0 offset so they bend normally from the new shoulder position
    const lowerArmOffset = { x: 0, y: 0, z: 0 }
    applyRotation(nodes.LeftLowerArm, riggedPose.RightLowerArm, armMult, lowerArmOffset)
    applyRotation(nodes.LeftHand, riggedPose.RightHand, armMult, lowerArmOffset)
    
    applyRotation(nodes.RightLowerArm, riggedPose.LeftLowerArm, armMult, lowerArmOffset)
    applyRotation(nodes.RightHand, riggedPose.LeftHand, armMult, lowerArmOffset)
  })

  return (
    <group position={position} scale={scale} rotation={[0, GROUP_Y_OFFSET, 0]}>
      <primitive object={scene} />
    </group>
  )
}

useGLTF.preload('/glb/skeleton.glb')