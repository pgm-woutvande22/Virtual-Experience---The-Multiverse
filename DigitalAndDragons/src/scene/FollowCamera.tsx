import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { type ComponentRef, useEffect, useRef } from 'react'
import { Vector3 } from 'three'

import { useGridStore } from '../components/minis/gridStore'

const START_OFFSET = new Vector3(0, 8, 10) // where the camera starts, seen from the player
const LOOK_HEIGHT = 1 // how far above the bottom of the mini the camera looks, about its middle

// Stays locked on the player mini, you can still orbit and zoom around it with the mouse
const FollowCamera = () => {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const started = useRef(false)
  const step = useRef(new Vector3())

  // lets the dice be thrown from the camera
  const camera = useThree(state => state.camera)
  useEffect(() => useGridStore.setState({ camera }), [camera])

  useFrame(({ camera }) => {
    const { playerObject } = useGridStore.getState()
    if (!controls.current || !playerObject) return

    const { target } = controls.current

    // how far the mini moved since the last frame
    playerObject.getWorldPosition(step.current)
    step.current.y += LOOK_HEIGHT
    step.current.sub(target)

    // move the camera and the point it looks at by the same amount, so the angle and zoom stay the same
    target.add(step.current)
    camera.position.add(step.current)

    if (!started.current) {
      camera.position.copy(target).add(START_OFFSET)
      started.current = true
    }

    controls.current.update()
  })

  // no panning: that would drag the camera away from the player
  return <OrbitControls ref={controls} enablePan={false} />
}

export default FollowCamera
