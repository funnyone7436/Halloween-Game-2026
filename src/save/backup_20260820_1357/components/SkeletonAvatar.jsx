import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

export default function SkeletonAvatar({ poseRef, position = [0, -1, 0], scale = 1.5 }) {
  // 1. Load the exported cartoon skeleton
  const { scene, nodes } = useGLTF('/glb/skeleton.glb')
  const avatarRef = useRef()

  // 2. Helper function to smoothly apply Kalidokit math to Three.js bones
  const applyRotation = (bone, kalidoRotation) => {
    if (bone && kalidoRotation) {
      // Convert Kalidokit's Euler angles to a Quaternion for smooth, glitch-free rotation
      const euler = new THREE.Euler(kalidoRotation.x, kalidoRotation.y, kalidoRotation.z)
      const quaternion = new THREE.Quaternion().setFromEuler(euler)
      
      // 'slerp' interpolates the movement so the skeleton doesn't snap or jitter
      bone.quaternion.slerp(quaternion, 0.3) 
    }
  }

  // 3. The Animation Loop
  useFrame(() => {
    if (!poseRef.current || !nodes) return

    // This is the Kalidokit data coming from your PoseMotionValueDetector
    const riggedPose = poseRef.current

    // Map the Kalidokit tracking data directly to the bone names we created in Blender!
    
    // Core
    applyRotation(nodes.Hips, riggedPose.Hips)
    applyRotation(nodes.Spine, riggedPose.Spine)
    applyRotation(nodes.Neck, riggedPose.Neck)
    applyRotation(nodes.Head, riggedPose.Head)

    // Left Arm
    applyRotation(nodes.LeftUpperArm, riggedPose.LeftUpperArm)
    applyRotation(nodes.LeftLowerArm, riggedPose.LeftLowerArm)
    applyRotation(nodes.LeftHand, riggedPose.LeftHand)

    // Right Arm
    applyRotation(nodes.RightUpperArm, riggedPose.RightUpperArm)
    applyRotation(nodes.RightLowerArm, riggedPose.RightLowerArm)
    applyRotation(nodes.RightHand, riggedPose.RightHand)

    // Legs
    applyRotation(nodes.LeftUpperLeg, riggedPose.LeftUpperLeg)
    applyRotation(nodes.LeftLowerLeg, riggedPose.LeftLowerLeg)
    applyRotation(nodes.RightUpperLeg, riggedPose.RightUpperLeg)
    applyRotation(nodes.RightLowerLeg, riggedPose.RightLowerLeg)
  })

  return (
    <group ref={avatarRef} position={position} scale={scale}>
      <primitive object={scene} />
    </group>
  )
}

// Preload the model so it doesn't pop in late
useGLTF.preload('/glb/skeleton.glb')