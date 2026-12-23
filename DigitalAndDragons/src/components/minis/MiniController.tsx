import { useFrame } from '@react-three/fiber'
import { RapierRigidBody, RigidBody } from '@react-three/rapier'
import { type ReactNode, useEffect, useRef } from 'react'
import { Euler, MathUtils, Quaternion, Vector3 } from 'three'

import { SQUARE_SIZE, TABLE_HALF_SIZE } from '../../scene/Table'
import { isSquareBlocked, type Square, useGridStore } from './gridStore'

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

export type MiniControllerProps = {
  position?: [number, number, number]
  rotation?: [number, number, number] // which way the mini faces until its first move
  scale?: number
  children?: ReactNode // the model to move around, its hitbox is made from the meshes inside
}

// Moves its children over the grid with the keyboard, and gives them a hitbox
const MiniController = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  children,
}: MiniControllerProps) => {
  const body = useRef<RapierRigidBody>(null)
  const current = useRef(new Vector3(...position)) // where the mini is now
  const target = useRef(new Vector3(...position)) // the square it's moving to
  const currentRotation = useRef(new Quaternion().setFromEuler(new Euler(...rotation)))
  const targetRotation = useRef(new Quaternion().setFromEuler(new Euler(...rotation)))

  useEffect(() => {
    const limit = TABLE_HALF_SIZE - SQUARE_SIZE / 2 // middle of the outermost square
    const shareSquare = () => useGridStore.setState({ playerSquare: [target.current.x, target.current.z] })
    shareSquare() // so enemies also know where the player starts

    const handleKeyDown = (event: KeyboardEvent) => {
      const direction = MOVE_KEYS[event.code]
      // repeat: holding a key still moves only one square
      if (!direction || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof HTMLInputElement) return // typing in the Leva panel

      // the nose points to +z in the model, so that's an angle of 0
      targetRotation.current.setFromAxisAngle(UP, Math.atan2(direction[0], direction[1]))

      const { x, z } = target.current
      const next: Square = [
        MathUtils.clamp(x + direction[0] * SQUARE_SIZE, -limit, limit),
        MathUtils.clamp(z + direction[1] * SQUARE_SIZE, -limit, limit),
      ]
      if (isSquareBlocked(next)) return // the mini still turns, but stays on its square

      target.current.x = next[0]
      target.current.z = next[1]
      shareSquare()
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
      {children}
    </RigidBody>
  )
}

export default MiniController
