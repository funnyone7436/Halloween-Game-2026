import React, { useEffect, useMemo } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import { SkeletonUtils } from 'three-stdlib' 
import * as THREE from 'three' 
import TouchableModel from './TouchableModel' 

// 🚨 1. Simplified targetMeshes to just the base names so they match regardless of how Blender exported the numbers
const HALLOWEEN_MODELS = [
  { id: 'Bat', path: '/glb/Bat.glb', scale: 1.6, yRotationOffset: 0 },
  { id: 'Broom', path: '/glb/Broom.glb', scale: 1.3, yRotationOffset: 0 },
  { id: 'Cauldron', path: '/glb/Cauldron.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'Cranium', path: '/glb/Cranium.glb', scale: 2.0, yRotationOffset: 0 },
  { id: 'Ghost1', path: '/glb/Ghost1.glb', scale: 1.6, yRotationOffset: 0, emissionColor: '#888888', emissionIntensity: 2.0, targetMeshes: ['Ghost'] }, 
  { id: 'Ghost2', path: '/glb/Ghost2.glb', scale: 2.0, yRotationOffset: 0, emissionColor: '#888888', emissionIntensity: 2.0, targetMeshes: ['Ghost'] }, 
  { id: 'PotionBottle', path: '/glb/PotionBottle.glb', scale: 1.0, yRotationOffset: Math.PI },
  { id: 'PumpkinBody', path: '/glb/PumpkinBody.glb', scale: 3.0, yRotationOffset: 0, emissionColor: '#ff6600', emissionIntensity: 2.0, targetMeshes: ['PumpkinBody'] }, 
  { id: 'PumpkinBody1', path: '/glb/PumpkinBody1.glb', scale: 3.0, yRotationOffset: 0, emissionColor: '#ff6600', emissionIntensity: 2.0, targetMeshes: ['PumpkinBody'] }, 
  { id: 'SpiderBody', path: '/glb/SpiderBody.glb', scale: 1.0, yRotationOffset: 0 },
  { id: 'SpiderWeb', path: '/glb/SpiderWeb.glb', scale: 1.0, yRotationOffset: 0 },
  { id: 'WitHat', path: '/glb/witHat.glb', scale: 1.0, yRotationOffset: 0 }
]

const BASE_ANGLE = (Math.PI * 2) / HALLOWEEN_MODELS.length;
const OFFSET_STEP = BASE_ANGLE / 2; 

const RING_CONFIGS = [
  { id: 'ring-1', radius: 76, heightOffset: 0, angleOffset: 0 },
  { id: 'ring-2', radius: 75, heightOffset: 8, angleOffset: OFFSET_STEP * 1 }, 
  { id: 'ring-3', radius: 77, heightOffset: -8, angleOffset: OFFSET_STEP * 2 },  
  { id: 'ring-4', radius: 78, heightOffset: 16, angleOffset: OFFSET_STEP * 3 },  
  { id: 'ring-5', radius: 79, heightOffset: 24, angleOffset: OFFSET_STEP * 4 }, 
  { id: 'ring-6', radius: 75, heightOffset: -16, angleOffset: OFFSET_STEP * 5 }  
]

const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function CircleModel({ path, position, yRotationOffset, scale, poseLandmarksRef, emissionColor, emissionIntensity, targetMeshes }) {
  const { scene, animations } = useGLTF(path)
  
  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene)
    
    if (emissionColor && targetMeshes) {
      clone.traverse((child) => {
        // 🚨 2. NEW MATCHING LOGIC: Uses `.some()` and `.includes()` to check if the child name contains the target word.
        const isTargetMesh = targetMeshes.some((targetName) => child.name.includes(targetName));

        if (child.isMesh && child.material && isTargetMesh) {
          child.material = child.material.clone()
          child.material.emissive = new THREE.Color(emissionColor)
          child.material.emissiveIntensity = emissionIntensity || 1.0
        }
      })
    }
    
    return clone
  }, [scene, emissionColor, emissionIntensity, targetMeshes])
  
  const { actions, names } = useAnimations(animations, clonedScene)

  useEffect(() => {
    if (names.length > 0) actions[names[0]].reset().fadeIn(0.5).play();
    return () => { if (names.length > 0) actions[names[0]].fadeOut(0.5); }
  }, [actions, names]);

  return (
    <TouchableModel 
      position={position} 
      rotation={[0, yRotationOffset, 0]} 
      scale={scale} 
      poseLandmarksRef={poseLandmarksRef}
      hitThreshold={0.2} 
    >
      <primitive object={clonedScene} />
    </TouchableModel>
  )
}

function SingleRing({ radius, heightOffset, angleOffset, poseLandmarksRef }) {
  const shuffledModels = useMemo(() => shuffleArray(HALLOWEEN_MODELS), []);
  const totalModels = shuffledModels.length;

  return (
    <group>
      {shuffledModels.map((model, index) => {
        const angle = ((index / totalModels) * Math.PI * 2) + angleOffset;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const angleToCenter = Math.atan2(-x, -z);
        const finalYRotation = angleToCenter + model.yRotationOffset;

        return (
          <CircleModel 
            key={`${model.id}-${index}`} 
            path={model.path} 
            position={[x, heightOffset, z]} 
            yRotationOffset={finalYRotation} 
            scale={model.scale} 
            poseLandmarksRef={poseLandmarksRef}
            emissionColor={model.emissionColor}
            emissionIntensity={model.emissionIntensity}
            targetMeshes={model.targetMeshes}
          />
        )
      })}
    </group>
  )
}

export default function HalloweenCircle({ poseLandmarksRef }) {
  return (
    <group>
      {RING_CONFIGS.map((config) => (
        <SingleRing 
          key={config.id} 
          radius={config.radius} 
          heightOffset={config.heightOffset} 
          angleOffset={config.angleOffset} 
          poseLandmarksRef={poseLandmarksRef}
        />
      ))}
    </group>
  )
}

HALLOWEEN_MODELS.forEach(model => useGLTF.preload(model.path))