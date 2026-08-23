import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useAnimations } from '@react-three/drei'
import { SkeletonUtils } from 'three-stdlib' 
import * as THREE from 'three' 
import TouchableModel from './TouchableModel' 

// ==========================================
// 1. CONFIGURATION SECTION
// ==========================================
const TOTAL_MODELS_COUNT = 800;  
const SPHERE_RADIUS = 70;       
const MOVE_SPEED = 0.15; // 🚨 NEW: Controls how fast they wander around the sphere

const HALLOWEEN_MODELS = [
  { id: 'Bat', path: '/glb/Bat.glb', scale: 1.6, yRotationOffset: 0 },
  { id: 'Broom', path: '/glb/Broom.glb', scale: 1.3, yRotationOffset: 0 },
  { id: 'Cauldron', path: '/glb/Cauldron.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'Cranium', path: '/glb/Cranium.glb', scale: 2.0, yRotationOffset: 0 },
  { id: 'Ghost1', path: '/glb/Ghost1.glb', scale: 1.6, yRotationOffset: 0, emissionColor: '#888888', emissionIntensity: 1.0, targetMeshes: ['Ghost'] }, 
  { id: 'Ghost2', path: '/glb/Ghost2.glb', scale: 2.0, yRotationOffset: 0, emissionColor: '#888888', emissionIntensity: 1.0, targetMeshes: ['Ghost'] }, 
  { id: 'PotionBottle', path: '/glb/PotionBottle.glb', scale: 1.0, yRotationOffset: Math.PI },
  { id: 'PumpkinBody', path: '/glb/PumpkinBody.glb', scale: 3.0, yRotationOffset: 0, emissionColor: '#ff6600', emissionIntensity: 1.0, targetMeshes: ['PumpkinBody'] }, 
  { id: 'PumpkinBody1', path: '/glb/PumpkinBody1.glb', scale: 3.0, yRotationOffset: 0, emissionColor: '#ff6600', emissionIntensity: 1.0, targetMeshes: ['PumpkinBody'] }, 
  { id: 'SpiderBody', path: '/glb/SpiderBody.glb', scale: 1.0, yRotationOffset: 0 },
  { id: 'SpiderWeb', path: '/glb/SpiderWeb.glb', scale: 1.0, yRotationOffset: 0 },
  { id: 'WitHat', path: '/glb/witHat.glb', scale: 1.0, yRotationOffset: 0 }
]

// ==========================================
// 2. FIBONACCI SPHERE GENERATOR
// ==========================================
const getFibonacciSpherePoints = (samples, radius) => {
  const points = [];
  const phi = Math.PI * (3 - Math.sqrt(5)); 
  for (let i = 0; i < samples; i++) {
    const y = 1 - (i / (samples - 1)) * 2; 
    const r = Math.sqrt(1 - y * y); 
    const theta = phi * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    points.push(new THREE.Vector3(x * radius, y * radius, z * radius));
  }
  return points;
}

const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// ==========================================
// 3. SINGLE WANDERING MODEL COMPONENT
// ==========================================
function SphereModel({ modelConfig, initialOffset, poseLandmarksRef }) {
  const { scene, animations } = useGLTF(modelConfig.path)
  const movementRef = useRef()

  // 🚨 NEW: Give every model a totally random unique direction to move in!
  const axis = useMemo(() => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), [])
  // 🚨 NEW: Randomize their speed so they don't look robotic
  const speedMultiplier = useMemo(() => (Math.random() * 0.5) + 0.5, []) 
  
  // Store the current position on the sphere surface
  const currentOffset = useRef(initialOffset.clone())

  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene)
    if (modelConfig.emissionColor && modelConfig.targetMeshes) {
      clone.traverse((child) => {
        const isTargetMesh = modelConfig.targetMeshes.some((targetName) => child.name.includes(targetName));
        if (child.isMesh && child.material && isTargetMesh) {
          child.material = child.material.clone()
          child.material.emissive = new THREE.Color(modelConfig.emissionColor)
          child.material.emissiveIntensity = modelConfig.emissionIntensity || 1.0
        }
      })
    }
    return clone
  }, [scene, modelConfig])
  
  const { actions, names } = useAnimations(animations, clonedScene)

  useEffect(() => {
    if (names.length > 0) actions[names[0]].reset().fadeIn(0.5).play();
    return () => { if (names.length > 0) actions[names[0]].fadeOut(0.5); }
  }, [actions, names]);

  useFrame(({ camera }, delta) => {
    if (!movementRef.current) return;

    // 1. Mathematically glide the offset point along the sphere's surface
    currentOffset.current.applyAxisAngle(axis, delta * MOVE_SPEED * speedMultiplier);

    // 2. Lock the object to its new moving coordinate around the camera
    const fixedPosition = camera.position.clone().add(currentOffset.current);
    movementRef.current.position.copy(fixedPosition);

    // 3. Always face the camera perfectly
    movementRef.current.lookAt(camera.position);
  })

  return (
    <group ref={movementRef}>
      <TouchableModel 
        rotation={[0, modelConfig.yRotationOffset, 0]} 
        scale={modelConfig.scale} 
        poseLandmarksRef={poseLandmarksRef}
        hitThreshold={0.2} 
      >
        <primitive object={clonedScene} />
      </TouchableModel>
    </group>
  )
}

// ==========================================
// 4. MAIN EXPORT
// ==========================================
export default function HalloweenCircle({ poseLandmarksRef }) {
  // Generate the 3D sphere coordinates
  const sphereOffsets = useMemo(() => getFibonacciSpherePoints(TOTAL_MODELS_COUNT, SPHERE_RADIUS), []);

  // 🚨 NEW: Create a massive, fully shuffled array of exactly 80 random models
  const fullyShuffledModels = useMemo(() => {
    const pool = [];
    for (let i = 0; i < TOTAL_MODELS_COUNT; i++) {
      pool.push(HALLOWEEN_MODELS[i % HALLOWEEN_MODELS.length]);
    }
    return shuffleArray(pool);
  }, []);

  return (
    <group>
      {sphereOffsets.map((offset, index) => (
        <SphereModel 
          key={`sphere-item-${index}`} 
          // Pull from the shuffled pool so they are randomized!
          modelConfig={fullyShuffledModels[index]} 
          initialOffset={offset} // Pass in the initial spawn point
          poseLandmarksRef={poseLandmarksRef}
        />
      ))}
    </group>
  )
}

HALLOWEEN_MODELS.forEach(model => useGLTF.preload(model.path))