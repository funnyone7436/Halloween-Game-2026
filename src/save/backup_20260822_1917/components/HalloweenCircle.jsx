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
  // --- Original Models ---
  { id: 'Bat', path: '/glb/Bat.glb', scale: 1.6, yRotationOffset: 0 },
  { id: 'Broom', path: '/glb/Broom.glb', scale: 1.3, yRotationOffset: 0 },
  { id: 'Cauldron', path: '/glb/Cauldron.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'Cranium', path: '/glb/Cranium.glb', scale: 2.0, yRotationOffset: 0 },
  { id: 'Ghost1', path: '/glb/Ghost1.glb', scale: 1.2, yRotationOffset: 0, emissionColor: '#888888', emissionIntensity: 1.0, targetMeshes: ['Ghost'] }, 
  { id: 'Ghost2', path: '/glb/Ghost2.glb', scale: 3.0, yRotationOffset: 0, emissionColor: '#888888', emissionIntensity: 1.0, targetMeshes: ['Ghost'] }, 
  { id: 'PotionBottle', path: '/glb/PotionBottle.glb', scale: 1.0, yRotationOffset: Math.PI },
  { id: 'PumpkinBody', path: '/glb/PumpkinBody.glb', scale: 3.0, yRotationOffset: 0, emissionColor: '#ff6600', emissionIntensity: 1.0, targetMeshes: ['PumpkinBody'] }, 
  { id: 'PumpkinBody1', path: '/glb/PumpkinBody1.glb', scale: 3.0, yRotationOffset: 0, emissionColor: '#ff6600', emissionIntensity: 1.0, targetMeshes: ['PumpkinBody'] }, 
  { id: 'SpiderBody', path: '/glb/SpiderBody.glb', scale: 1.0, yRotationOffset: 0 },
  { id: 'SpiderWeb', path: '/glb/SpiderWeb.glb', scale: 1.0, yRotationOffset: 0 },
  { id: 'WitHat', path: '/glb/witHat.glb', scale: 1.0, yRotationOffset: 0 },
  
  // --- New Models Added ---
  { 
    id: 'MoonBase', 
    path: '/glb/MoonBase.glb', 
    scale: 2.5, 
    yRotationOffset: 0,
    emissionColor: '#ff6600', 
    emissionIntensity: 1.0, 
    targetMeshes: ['MoonBase'] 
  },
  { id: 'Cat_Base', path: '/glb/Cat_Base.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'PuffyCross', path: '/glb/PuffyCross.glb', scale: 1.2, yRotationOffset: 0 },
  { id: 'PuffyStar', path: '/glb/PuffyStar.glb', scale: 1.2, yRotationOffset: 0 },
  { 
    id: 'CartoonLeaf', 
    path: '/glb/CartoonLeaf.glb', 
    scale: 1.0, 
    yRotationOffset: 0, 
    emissionColor: '#ff6600', // The classic Halloween orange hex code
    emissionIntensity: 1.0, 
    targetMeshes: ['CartoonLeaf'] // Tells the code exactly which child mesh to make glow
  },
  { id: 'PurpleCandy', path: '/glb/PurpleCandy.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'GreenCandy', path: '/glb/GreenCandy.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'SpookyCoffin', path: '/glb/SpookyCoffin.glb', scale: 5.0, yRotationOffset: 0 },
  // --- New Bone Models Added ---
  { id: 'CartoonBone', path: '/glb/CartoonBone.glb', scale: 1.5, yRotationOffset: 0 },
  { id: 'CartoonBone1', path: '/glb/CartoonBone1.glb', scale: 1.5, yRotationOffset: 0 }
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
// 🚨 NEW: CONTROLLED RANDOM SOUND GENERATOR
// ==========================================
let lastSoundTime = 0; // Global variable to track when the last sound played
const SOUND_COOLDOWN = 500; // Minimum milliseconds between sounds

const playRandomSmashSound = () => {
  const now = Date.now();
  
  // 1. COOLDOWN CHECK: If a sound played less than 200ms ago, skip this one!
  if (now - lastSoundTime < SOUND_COOLDOWN) return; 
  
  // 2. RANDOM CHANCE: Only play a sound 50% of the time (change to 0.3 for 30%, etc.)
  if (Math.random() > 0.5) return; 

  // If it passes the tests, lock in the new time and play the sound!
  lastSoundTime = now;

  const randomIndex = Math.floor(Math.random() * 16); 
  const sound = new Audio(`/music/sound_${randomIndex}.mp3`);
  sound.volume = 0.5; 
  sound.play().catch(e => console.warn("Audio play blocked by browser:", e));
}

// ==========================================
// 3. SINGLE WANDERING MODEL COMPONENT
// ==========================================

function SphereModel({ modelConfig, initialOffset, poseLandmarksRef, setDestroyedCount }) {
  const { scene, animations } = useGLTF(modelConfig.path)
  const movementRef = useRef()

  // Give every model a totally random unique direction to move in!
  const axis = useMemo(() => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), [])
  // Randomize their speed so they don't look robotic
  const speedMultiplier = useMemo(() => (Math.random() * 0.5) + 0.5, []) 
  
  // Store the current position on the sphere surface
  const currentOffset = useRef(initialOffset.clone())
  
  // 🚨 NEW: Track the center of the sphere so it can glide smoothly
  const currentCenter = useRef(new THREE.Vector3(0, 0, 0))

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

    // 🚨 THE CHASE LOGIC
    const targetCenter = camera.position.clone();
    
    // Find the skull (nose landmark 0) and pull the center of the sphere towards it
    if (poseLandmarksRef?.current?.raw2DLandmarks) {
      const nose = poseLandmarksRef.current.raw2DLandmarks[0];
      if (nose && nose.visibility > 0.5) {
        // Map the 2D nose coordinate to your 3D world space
        // You can increase '25' if you want them to swing wider when you move!
        const skullX = (nose.x * 2 - 1) * 35; 
        const skullY = (-(nose.y * 2) + 1) * 35; 
        
        targetCenter.x += skullX;
        targetCenter.y += skullY;
        
        // Push the sphere slightly backward on the Z axis so the models wrap around the skeleton
        targetCenter.z -= 15; 
      }
    }

    // Smoothly lerp the sphere's center towards the skull so it doesn't snap jittery
    currentCenter.current.lerp(targetCenter, 0.05);

    // 1. Mathematically glide the offset point along the sphere's surface (Keeps the sphere path!)
    currentOffset.current.applyAxisAngle(axis, delta * MOVE_SPEED * speedMultiplier);

    // 2. Lock the object to the NEW moving center!
    const fixedPosition = currentCenter.current.clone().add(currentOffset.current);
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
        onHit={() => {
          setDestroyedCount(prev => prev + 1);
          // This flips the coordinates so it respawns behind the camera view!
          currentOffset.current.negate();
          
          // 🚨 NEW: Play a random smash sound!
          playRandomSmashSound();
        }} 
      >
        <primitive object={clonedScene} />
      </TouchableModel>
    </group>
  )
}
// ==========================================
// 4. MAIN EXPORT
// ==========================================
export default function HalloweenCircle({ poseLandmarksRef, setDestroyedCount }) {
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
          modelConfig={fullyShuffledModels[index]} 
          initialOffset={offset} 
          poseLandmarksRef={poseLandmarksRef}
          // 🚨 NEW: Pass it into the SphereModel!
          setDestroyedCount={setDestroyedCount} 
        />
      ))}
    </group>
  )
}

HALLOWEEN_MODELS.forEach(model => useGLTF.preload(model.path))