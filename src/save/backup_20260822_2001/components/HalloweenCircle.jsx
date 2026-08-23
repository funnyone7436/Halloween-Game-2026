import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useAnimations } from '@react-three/drei'
import { SkeletonUtils } from 'three-stdlib' 
import * as THREE from 'three' 
import TouchableModel from './TouchableModel' 

const TOTAL_MODELS_COUNT = 800;  
const SPHERE_RADIUS = 70;       
const MOVE_SPEED = 0.15; 

// 🚀 FIX: Removed the leading '/' from all paths so GitHub Pages can find them!
const HALLOWEEN_MODELS = [
  { id: 'Bat', path: 'glb/Bat.glb', scale: 1.6, yRotationOffset: 0 },
  { id: 'Broom', path: 'glb/Broom.glb', scale: 1.3, yRotationOffset: 0 },
  { id: 'Cauldron', path: 'glb/Cauldron.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'Cranium', path: 'glb/Cranium.glb', scale: 2.0, yRotationOffset: 0 },
  { id: 'Ghost1', path: 'glb/Ghost1.glb', scale: 1.2, yRotationOffset: 0, emissionColor: '#888888', emissionIntensity: 1.0, targetMeshes: ['Ghost'] }, 
  { id: 'Ghost2', path: 'glb/Ghost2.glb', scale: 3.0, yRotationOffset: 0, emissionColor: '#888888', emissionIntensity: 1.0, targetMeshes: ['Ghost'] }, 
  { id: 'PotionBottle', path: 'glb/PotionBottle.glb', scale: 1.0, yRotationOffset: Math.PI },
  { id: 'PumpkinBody', path: 'glb/PumpkinBody.glb', scale: 3.0, yRotationOffset: 0, emissionColor: '#ff6600', emissionIntensity: 1.0, targetMeshes: ['PumpkinBody'] }, 
  { id: 'PumpkinBody1', path: 'glb/PumpkinBody1.glb', scale: 3.0, yRotationOffset: 0, emissionColor: '#ff6600', emissionIntensity: 1.0, targetMeshes: ['PumpkinBody'] }, 
  { id: 'SpiderBody', path: 'glb/SpiderBody.glb', scale: 1.0, yRotationOffset: 0 },
  { id: 'SpiderWeb', path: 'glb/SpiderWeb.glb', scale: 1.0, yRotationOffset: 0 },
  { id: 'WitHat', path: 'glb/witHat.glb', scale: 1.0, yRotationOffset: 0 },
  { id: 'MoonBase', path: 'glb/MoonBase.glb', scale: 2.5, yRotationOffset: 0, emissionColor: '#ff6600', emissionIntensity: 1.0, targetMeshes: ['MoonBase'] },
  { id: 'Cat_Base', path: 'glb/Cat_Base.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'PuffyCross', path: 'glb/PuffyCross.glb', scale: 1.2, yRotationOffset: 0 },
  { id: 'PuffyStar', path: 'glb/PuffyStar.glb', scale: 1.2, yRotationOffset: 0 },
  { id: 'CartoonLeaf', path: 'glb/CartoonLeaf.glb', scale: 1.0, yRotationOffset: 0, emissionColor: '#ff6600', emissionIntensity: 1.0, targetMeshes: ['CartoonLeaf'] },
  { id: 'PurpleCandy', path: 'glb/PurpleCandy.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'GreenCandy', path: 'glb/GreenCandy.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'SpookyCoffin', path: 'glb/SpookyCoffin.glb', scale: 5.0, yRotationOffset: 0 },
  { id: 'CartoonBone', path: 'glb/CartoonBone.glb', scale: 1.5, yRotationOffset: 0 },
  { id: 'CartoonBone1', path: 'glb/CartoonBone1.glb', scale: 1.5, yRotationOffset: 0 }
]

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

let lastSoundTime = 0; 
const SOUND_COOLDOWN = 500; 

const playRandomSmashSound = () => {
  const now = Date.now();
  if (now - lastSoundTime < SOUND_COOLDOWN) return; 
  if (Math.random() > 0.5) return; 
  lastSoundTime = now;
  const randomIndex = Math.floor(Math.random() * 16); 
  // 🚀 FIX: Removed the leading '/' from the music path!
  const sound = new Audio(`music/sound_${randomIndex}.mp3`);
  sound.volume = 0.5; 
  sound.play().catch(e => console.warn("Audio play blocked by browser:", e));
}

function SphereModel({ modelConfig, initialOffset, poseLandmarksRef, setDestroyedCount }) {
  const { scene, animations } = useGLTF(modelConfig.path)
  const movementRef = useRef()

  const axis = useMemo(() => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), [])
  const speedMultiplier = useMemo(() => (Math.random() * 0.5) + 0.5, []) 
  const currentOffset = useRef(initialOffset.clone())
  const currentCenter = useRef(new THREE.Vector3(0, 0, 0))
  
  // 🚀 OPTIMIZATION: Pre-allocate targetCenter to stop massive memory leaks!
  const targetCenter = useMemo(() => new THREE.Vector3(), [])
  const fixedPosition = useMemo(() => new THREE.Vector3(), [])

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

    // Reuse the pre-allocated vector instead of cloning 800 times a frame!
    targetCenter.copy(camera.position);
    
    if (poseLandmarksRef?.current?.raw2DLandmarks) {
      const nose = poseLandmarksRef.current.raw2DLandmarks[0];
      if (nose && nose.visibility > 0.5) {
        const skullX = (nose.x * 2 - 1) * 35; 
        const skullY = (-(nose.y * 2) + 1) * 35; 
        targetCenter.x += skullX;
        targetCenter.y += skullY;
        targetCenter.z -= 15; 
      }
    }

    currentCenter.current.lerp(targetCenter, 0.05);
    currentOffset.current.applyAxisAngle(axis, delta * MOVE_SPEED * speedMultiplier);
    
    // Reuse this vector as well
    fixedPosition.copy(currentCenter.current).add(currentOffset.current);
    movementRef.current.position.copy(fixedPosition);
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
          currentOffset.current.negate();
          playRandomSmashSound();
        }} 
      >
        <primitive object={clonedScene} />
      </TouchableModel>
    </group>
  )
}

export default function HalloweenCircle({ poseLandmarksRef, setDestroyedCount }) {
  const sphereOffsets = useMemo(() => getFibonacciSpherePoints(TOTAL_MODELS_COUNT, SPHERE_RADIUS), []);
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
          setDestroyedCount={setDestroyedCount} 
        />
      ))}
    </group>
  )
}

HALLOWEEN_MODELS.forEach(model => useGLTF.preload(model.path))