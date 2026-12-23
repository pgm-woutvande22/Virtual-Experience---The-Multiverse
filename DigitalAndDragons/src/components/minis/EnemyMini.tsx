import { RigidBody } from '@react-three/rapier'
import { useEffect, useId } from 'react'

import { startCombat, useCombatStore } from '../combat/combatStore'
import { blockSquare, getSquareDistance, useGridStore } from './gridStore'
import MiniExplosion from './MiniExplosion'
import MiniModel from './MiniModel'

type EnemyMiniProps = {
  name: string
  range: number // in squares, combat starts when the player is this close
  health?: number
  position: [number, number, number]
  rotation?: [number, number, number]
  color?: string // colour of the hat
}

const EnemyMini = ({
  name,
  range,
  health = 10,
  position,
  rotation = [0, 0, 0],
  color = '#b3202a',
}: EnemyMiniProps) => {
  const id = useId()
  const [x, , z] = position
  const inRange = useGridStore(({ playerSquare }) =>
    playerSquare !== null && getSquareDistance(playerSquare, [x, z]) <= range)

  const defeated = useCombatStore(state => state.defeated.includes(id))
  const exploring = useCombatStore(state => state.phase === 'explore')

  // the player can't walk through the enemy, the square is free again when the enemy is defeated
  useEffect(() => {
    if (!defeated) return blockSquare(id, [x, z])
  }, [id, x, z, defeated])

  // also runs after another fight ends, so two enemies close together are fought one by one
  useEffect(() => {
    if (inRange && exploring && !defeated) startCombat({ id, name, square: [x, z], maxHealth: health })
  }, [inRange, exploring, defeated, id, name, x, z, health])

  if (defeated) return <MiniExplosion position={position} rotation={rotation} color={color} />

  return (
    <RigidBody type="fixed" colliders="hull" position={position} rotation={rotation} friction={0.8}>
      <MiniModel hatColor={color} />
    </RigidBody>
  )
}

export default EnemyMini
