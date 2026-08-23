import React, { useEffect, useMemo } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import { SkeletonUtils } from 'three-stdlib' 
import TouchableModel from './TouchableModel' 

const HALLOWEEN_MODELS = [
  { id: 'Bat', path: '/glb/Bat.glb', scale: 1.6, yRotationOffset: 0 },
  { id: 'Broom', path: '/glb/Broom.glb', scale: 1.3, yRotationOffset: 0 },
  { id: 'Cauldron', path: '/glb/Cauldron.glb', scale: 1.8, yRotationOffset: 0 },
  { id: 'Cranium', path: '/glb/Cranium.glb', scale: 2.0, yRotationOffset: 0 },
  { id: 'Ghost1', path: '/glb/Ghost1.glb', scale: 1.6, yRotationOffset: 0 },
  { id: 'Ghost2', path: '/glb/Ghost2.glb', scale: 2.0, yRotationOffset: 0 },
  { id: 'PotionBottle', path: '/glb/PotionBottle.glb', scale: 1.0, yRotationOffset: Math.PI },
  { id: 'PumpkinBody', path: '/glb/PumpkinBody.glb', scale: 3.0, yRotationOffset: 0 },
  { id: 'PumpkinBody1', path: '/glb/PumpkinBody1.glb', scale: 3.0, yRotationOffset: 0 },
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

// 🚨 1. Accept poseLandmarksRef here
function CircleModel({ path, position, yRotationOffset, scale, poseLandmarksRef }) {
  const { scene, animations } = useGLTF(path)
  
  const clonedScene = useMemo(() => SkeletonUtils.clone(scene), [scene])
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
      // 🚨 2. Pass it into TouchableModel
      poseLandmarksRef={poseLandmarksRef}
      // Optional: Since your radius is massive (75+), the objects are very far away. 
      // You might need a slightly larger hit threshold to register touches accurately.
      hitThreshold={0.2} 
    >
      <primitive object={clonedScene} />
    </TouchableModel>
  )
}

// 🚨 3. Accept poseLandmarksRef here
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
            // 🚨 4. Pass it down to CircleModel
            poseLandmarksRef={poseLandmarksRef}
          />
        )
      })}
    </group>
  )
}

// 🚨 5. Accept poseLandmarksRef in the main export
export default function HalloweenCircle({ poseLandmarksRef }) {
  return (
    <group>
      {RING_CONFIGS.map((config) => (
        <SingleRing 
          key={config.id} 
          radius={config.radius} 
          heightOffset={config.heightOffset} 
          angleOffset={config.angleOffset} 
          // 🚨 6. Pass it down to SingleRing
          poseLandmarksRef={poseLandmarksRef}
        />
      ))}
    </group>
  )
}

HALLOWEEN_MODELS.forEach(model => useGLTF.preload(model.path))