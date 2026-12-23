import { RigidBody } from '@react-three/rapier'
import { useEffect, useId } from 'react'

import { blockSquare, getSquareDistance, useGridStore } from './gridStore'
import MiniModel from './MiniModel'

type EnemyMiniProps = {
  name: string
  range: number // in squares, combat starts when the player is this close
  position: [number, number, number]
  rotation?: [number, number, number]
  color?: string // colour of the hat
}

const EnemyMini = ({ name, range, position, rotation = [0, 0, 0], color = '#b3202a' }: EnemyMiniProps) => {
  const [x, , z] = position
  const inRange = useGridStore(({ playerSquare }) =>
    playerSquare !== null && getSquareDistance(playerSquare, [x, z]) <= range)

  // the player can't walk through the enemy, the square is free again when the enemy is removed
  const id = useId()
  useEffect(() => blockSquare(id, [x, z]), [id, x, z])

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
