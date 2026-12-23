import { RigidBody } from '@react-three/rapier'
import { useEffect } from 'react'

import { SQUARE_SIZE } from '../../scene/Table'
import MiniModel from './MiniModel'
import { usePlayerStore } from './playerStore'

type EnemyMiniProps = {
  name: string
  range: number // in squares, combat starts when the player is this close
  position: [number, number, number]
  rotation?: [number, number, number]
  color?: string // colour of the hat
}

// Distance in squares, where a diagonal step counts as 1 (like in D&D)
const getSquareDistance = (a: [number, number], b: [number, number]) =>
  Math.round(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) / SQUARE_SIZE)

const EnemyMini = ({ name, range, position, rotation = [0, 0, 0], color = '#b3202a' }: EnemyMiniProps) => {
  const [x, , z] = position
  const inRange = usePlayerStore(({ square }) => square !== null && getSquareDistance(square, [x, z]) <= range)

  // runs when the player enters the range, not on every step inside it
  useEffect(() => {
    if (inRange) console.log(`in range of ${name}`) // TODO: start combat here
  }, [inRange, name])

  return (
    <RigidBody type="fixed" colliders="hull" position={position} rotation={rotation} friction={0.8}>
      <MiniModel hatColor={color} />
    </RigidBody>
  )
}

export default EnemyMini
