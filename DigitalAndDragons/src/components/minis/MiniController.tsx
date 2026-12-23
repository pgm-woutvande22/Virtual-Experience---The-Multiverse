import { RapierRigidBody, RigidBody, useBeforePhysicsStep } from '@react-three/rapier'
import { type ReactNode, useEffect, useRef } from 'react'
import { Euler, MathUtils, type Object3D, Quaternion, Vector3 } from 'three'

import { SQUARE_SIZE, TABLE_HALF_SIZE } from '../../scene/Table'
import { SmoothMove } from '../../utils/SmoothMove'
import { useCombatStore } from '../combat/combatStore'
import { isSquareBlocked, type Square, useGridStore } from './gridStore'

const MOVE_DURATION = 0.35 // how long the mini takes to get to its next square, in seconds
const TURN_SPEED = 15 // how fast the mini turns to face where it's going, in radians per second
const UP = new Vector3(0, 1, 0)

// [x, z] direction in squares, seen from the camera: -z is away from it. These are key positions, so on AZERTY the same keys are ZQSD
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

// Turns a direction along with the camera, so W always moves away from you.
// The camera can look any way, so this takes the side of the grid it's facing the most
const turnToCamera = ([right, back]: [number, number]): [number, number] => {
  const look = useGridStore.getState().camera?.getWorldDirection(new Vector3())
  if (!look) return [right, back]

  const [forwardX, forwardZ] = Math.abs(look.x) > Math.abs(look.z)
    ? [Math.sign(look.x), 0]
    : [0, Math.sign(look.z)]

  return [-forwardZ * right - forwardX * back, forwardX * right - forwardZ * back]
}

// Lets the camera follow the mini
const sharePlayerObject = (playerObject: Object3D | null) => useGridStore.setState({ playerObject })

// Moves its children over the grid with the keyboard, and gives them a hitbox
const MiniController = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  children,
}: MiniControllerProps) => {
  const height = position[1]
  const body = useRef<RapierRigidBody>(null)
  // slide to the middle of the next square, their goal is the square the mini is on (or sliding to)
  const moveX = useRef(new SmoothMove(position[0], MOVE_DURATION))
  const moveZ = useRef(new SmoothMove(position[2], MOVE_DURATION))
  const currentRotation = useRef(new Quaternion().setFromEuler(new Euler(...rotation)))
  const targetRotation = useRef(new Quaternion().setFromEuler(new Euler(...rotation)))

  useEffect(() => {
    const limit = TABLE_HALF_SIZE - SQUARE_SIZE / 2 // middle of the outermost square
    const shareSquare = () => useGridStore.setState({ playerSquare: [moveX.current.goal, moveZ.current.goal] })
    shareSquare() // so enemies also know where the player starts

    const handleKeyDown = (event: KeyboardEvent) => {
      const keyDirection = MOVE_KEYS[event.code]
      // repeat: holding a key still moves only one square
      if (!keyDirection || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof HTMLInputElement) return // typing in the Leva panel
      if (useCombatStore.getState().phase !== 'explore') return // no walking during a fight

      const direction = turnToCamera(keyDirection)

      // the nose points to +z in the model, so that's an angle of 0
      targetRotation.current.setFromAxisAngle(UP, Math.atan2(direction[0], direction[1]))

      const next: Square = [
        MathUtils.clamp(moveX.current.goal + direction[0] * SQUARE_SIZE, -limit, limit),
        MathUtils.clamp(moveZ.current.goal + direction[1] * SQUARE_SIZE, -limit, limit),
      ]
      if (isSquareBlocked(next)) return // the mini still turns, but stays on its square

      moveX.current.moveTo(next[0])
      moveZ.current.moveTo(next[1])
      shareSquare()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // in step with the physics instead of the screen, otherwise the mini moves unevenly
  useBeforePhysicsStep(({ timestep: delta }) => {
    body.current?.setNextKinematicTranslation({
      x: moveX.current.update(delta),
      y: height,
      z: moveZ.current.update(delta),
    })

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
      <group ref={sharePlayerObject}>{children}</group>
    </RigidBody>
  )
}

export default MiniController
