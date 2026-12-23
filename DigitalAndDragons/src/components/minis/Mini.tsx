import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { RapierRigidBody, RigidBody } from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import { Euler, MathUtils, type Mesh, type MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import type { GLTF } from 'three-stdlib'

import { SQUARE_SIZE, TABLE_HALF_SIZE } from '../../scene/Table'

const MINIS_MODEL_PATH = '/models/minis.glb'

const MOVE_SPEED = 10 // how fast the mini slides to its next square, in units per second
const TURN_SPEED = 15 // how fast the mini turns to face where it's going, in radians per second
const UP = new Vector3(0, 1, 0)

// [x, z] direction in squares. These are key positions, so on AZERTY the same keys are ZQSD
const MOVE_KEYS: Record<string, [number, number]> = {
  KeyW: [0, -1],
  KeyA: [-1, 0],
  KeyS: [0, 1],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowRight: [1, 0],
}

type MiniGLTF = GLTF & {
  nodes: {
    Base: Mesh
    Hat: Mesh
    Nose: Mesh
  }
  materials: {
    base: MeshStandardMaterial
    hat: MeshStandardMaterial
    nose: MeshStandardMaterial
  }
}

type MiniProps = {
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
}

const Mini = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }: MiniProps) => {
  const { nodes, materials } = useGLTF(MINIS_MODEL_PATH) as unknown as MiniGLTF
  const body = useRef<RapierRigidBody>(null)
  const current = useRef(new Vector3(...position)) // where the mini is now
  const target = useRef(new Vector3(...position)) // the square it's moving to
  const currentRotation = useRef(new Quaternion().setFromEuler(new Euler(...rotation)))
  const targetRotation = useRef(new Quaternion().setFromEuler(new Euler(...rotation)))

  useEffect(() => {
    const limit = TABLE_HALF_SIZE - SQUARE_SIZE / 2 // middle of the outermost square

    const handleKeyDown = (event: KeyboardEvent) => {
      const direction = MOVE_KEYS[event.code]
      // repeat: holding a key still moves only one square
      if (!direction || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof HTMLInputElement) return // typing in the Leva panel

      // the nose points to +z in the model, so that's an angle of 0
      targetRotation.current.setFromAxisAngle(UP, Math.atan2(direction[0], direction[1]))

      const { x, z } = target.current
      target.current.x = MathUtils.clamp(x + direction[0] * SQUARE_SIZE, -limit, limit)
      target.current.z = MathUtils.clamp(z + direction[1] * SQUARE_SIZE, -limit, limit)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useFrame((_, delta) => {
    const step = target.current.clone().sub(current.current).clampLength(0, MOVE_SPEED * delta)
    current.current.add(step)
    body.current?.setNextKinematicTranslation(current.current)

    currentRotation.current.rotateTowards(targetRotation.current, TURN_SPEED * delta) // takes the shortest way round
    body.current?.setNextKinematicRotation(currentRotation.current)
  })

  return (
    // kinematicPosition: we move the mini ourselves, it pushes dice away but dice can't move it
    // hull: each part (base, hat, nose) gets its own convex hitbox that follows its shape
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders="hull"
      position={position}
      rotation={rotation}
      scale={scale}
      friction={0.8}
    >
      <mesh
        geometry={nodes.Base.geometry}
        material={materials.base}
        position={nodes.Base.position}
      />
      <mesh
        geometry={nodes.Hat.geometry}
        material={materials.hat}
        position={nodes.Hat.position}
      />
      <mesh
        geometry={nodes.Nose.geometry}
        material={materials.nose}
        position={nodes.Nose.position}
        quaternion={nodes.Nose.quaternion}
        scale={nodes.Nose.scale}
      />
    </RigidBody>
  )
}

useGLTF.preload(MINIS_MODEL_PATH)

export default Mini
