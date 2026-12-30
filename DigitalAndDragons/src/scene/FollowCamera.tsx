import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { type ComponentRef, useEffect, useRef } from 'react'
import { MathUtils, Vector3 } from 'three'

import { useGridStore } from '../components/minis/gridStore'
import { TABLE_TOP_Y } from './Table'
import { useTableModel } from './tableModel'

const PLAYER_OFFSET = new Vector3(0, 8, 10) // where the camera goes when you click the mini, seen from the mini
const ROOM_OFFSET = new Vector3(0, 28, 42) // where it is when you look around the room, seen from the middle of the table
const LOOK_HEIGHT = 1 // how far above the table the camera looks, about the middle of a mini
const GLIDE_DURATION = 1 // seconds to go from one to the other
const LOWEST_ANGLE = MathUtils.degToRad(88) // 90 is level with the table, more would go under it
const WALL_DISTANCE = 0.85 // how much of the room the camera can use, 1 is right up to the wall

const ROOM_CENTER = new Vector3(0, TABLE_TOP_Y + LOOK_HEIGHT, 0)

// Moves the camera towards what it looks at until it's inside the room, so the angle stays the same
const keepInRoom = (position: Vector3, target: Vector3, radius: number, top: number) => {
  const offset = position.clone().sub(target)
  let part = 1 // of the offset that fits in the room

  if (position.y > top) part = (top - target.y) / offset.y

  if (Math.hypot(position.x, position.z) > radius) {
    // where the line from the target to the camera goes through the (round) wall
    const a = offset.x ** 2 + offset.z ** 2
    const b = target.x * offset.x + target.z * offset.z
    const c = target.x ** 2 + target.z ** 2 - radius ** 2
    part = Math.min(part, (-b + Math.sqrt(b ** 2 - a * c)) / a)
  }

  if (part < 1) position.copy(target).addScaledVector(offset, part)
}

// Look around the room with the mouse. Click the mini and the camera stays locked on it,
// you can still orbit and zoom around it
const FollowCamera = () => {
  const { roomRadius, roomTop } = useTableModel()
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const following = useRef<boolean | null>(null) // null: the camera isn't at its start yet
  const glide = useRef({ progress: 1, position: new Vector3(), target: new Vector3() }) // where the glide started

  // lets the dice be thrown from the camera
  const camera = useThree(state => state.camera)
  useEffect(() => useGridStore.setState({ camera }), [camera])

  useFrame(({ camera }, delta) => {
    const { playerObject, playerSelected } = useGridStore.getState()
    if (!controls.current || !playerObject) return

    const { target } = controls.current

    const goal = ROOM_CENTER.clone()
    if (playerSelected) {
      playerObject.getWorldPosition(goal)
      goal.y += LOOK_HEIGHT
    }

    if (following.current !== playerSelected) {
      const isStart = following.current === null
      following.current = playerSelected
      glide.current = { progress: isStart ? 1 : 0, position: camera.position.clone(), target: target.clone() }
      if (isStart) {
        target.copy(goal)
        camera.position.copy(goal).add(playerSelected ? PLAYER_OFFSET : ROOM_OFFSET)
      }
    }

    const { progress, position: fromPosition, target: fromTarget } = glide.current
    const gliding = progress < 1
    controls.current.enabled = !gliding

    if (gliding) {
      glide.current.progress = Math.min(progress + delta / GLIDE_DURATION, 1)
      const eased = MathUtils.smootherstep(glide.current.progress, 0, 1)
      const offset = playerSelected ? PLAYER_OFFSET : ROOM_OFFSET
      target.lerpVectors(fromTarget, goal, eased)
      camera.position.lerpVectors(fromPosition, goal.clone().add(offset), eased)
    }
    else {
      // move the camera and the point it looks at by the same amount, so the angle and zoom stay the same
      camera.position.add(goal).sub(target)
      target.copy(goal)
    }

    controls.current.update()

    keepInRoom(camera.position, target, roomRadius * WALL_DISTANCE, roomTop * WALL_DISTANCE)
  })

  // no panning: that would drag the camera away from the player
  return <OrbitControls ref={controls} enablePan={false} maxPolarAngle={LOWEST_ANGLE} />
}

export default FollowCamera
