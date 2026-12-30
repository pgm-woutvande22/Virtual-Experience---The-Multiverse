import { useCursor } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { MeshCollider, RapierRigidBody, RigidBody, useBeforePhysicsStep } from '@react-three/rapier'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Euler, MathUtils, type Object3D, Quaternion, Vector3 } from 'three'

import { SQUARE_SIZE, TABLE_HALF_SIZE } from '../../scene/Table'
import { SmoothMove } from '../../utils/SmoothMove'
import { useCombatStore } from '../combat/combatStore'
import { isSquareBlocked, type Square, useGridStore } from './gridStore'

const MOVE_DURATION = 0.35
const TURN_SPEED = 15
const UP = new Vector3(0, 1, 0)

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
  rotation?: [number, number, number]
  scale?: number
  children?: ReactNode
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

// Click the mini to play with it, click it again to look around the room
const toggleSelected = (event: ThreeEvent<MouseEvent>) => {
  event.stopPropagation() // don't also click what's behind it
  if (event.delta > 5) return // that was a drag to turn the camera
  if (useCombatStore.getState().phase !== 'explore') return // stay with the mini during a fight
  useGridStore.setState(({ playerSelected }) => ({ playerSelected: !playerSelected }))
}

// Moves its children over the grid with the keyboard, and gives them a hitbox
const MiniController = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  children,
}: MiniControllerProps) => {
  const height = position[1]
  const selected = useGridStore(state => state.playerSelected)
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)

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
      if (!useGridStore.getState().playerSelected) return // click the mini first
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
      colliders={false}
      position={position}
      rotation={rotation}
      scale={scale}
      friction={0.8}
    >
      <group
        ref={sharePlayerObject}
        onClick={toggleSelected}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <MeshCollider type="hull">{children}</MeshCollider>
      </group>
      {/* outside the MeshCollider, so the ring isn't part of the hitbox */}
      {selected && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.05, 1.25, 32]} />
          <meshBasicMaterial color="#ffd23f" />
        </mesh>
      )}
    </RigidBody>
  )
}

export default MiniController
