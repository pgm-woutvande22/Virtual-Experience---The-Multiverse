import { useCursor } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { type RapierRigidBody, RigidBody, useRapier } from '@react-three/rapier'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { type Material, MathUtils, Vector3 } from 'three'

import { useCombatStore } from '../components/combat/combatStore'
import { DIE_PHYSICS, DIE_THROW } from '../components/dice/diceConfig'
import { createHueShiftedMaterial } from '../components/dice/diceMaterial'
import { createStillDie, flipDie, readDie } from '../components/dice/diceMath'
import { useDiceModel } from '../components/dice/diceModel'
import RollResult from '../components/dice/RollResult'
import { blockSquare } from '../components/minis/gridStore'
import { SETTINGS } from '../settings'
import { IGNORE_PLAY_AREA_WALLS } from './collisionGroups'
import type { PropDie as PropDieData } from './propDiceConfig'
import { selectDie, usePropDiceStore } from './propDiceStore'
import { SQUARE_SIZE, TABLE_TOP_Y } from './Table'

// The decoration from propDiceConfig.ts. The key rebuilds a die when you change something about it
const PropDice = () => {
  const { dice, selected } = usePropDiceStore()

  return dice.map((die, i) => (
    // click a die to edit it in the menu
    <group key={`${i}-${JSON.stringify(die)}`} onClick={SETTINGS.debugTools ? () => selectDie(i) : undefined}>
      <PropDie {...die} />
      {i === selected && SETTINGS.debugTools && (
        <mesh position={[die.position[0], TABLE_TOP_Y + 0.03, die.position[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.15 * (die.scale ?? 1), 1.3 * (die.scale ?? 1), 32]} />
          <meshBasicMaterial color="#007bff" />
        </mesh>
      )}
    </group>
  ))
}

// The middle of the square this is in
const toSquare = (value: number) => (Math.floor(value / SQUARE_SIZE) + 0.5) * SQUARE_SIZE

const PropDie = ({ type, position: [x, z], value = 1, turn = 0, hue = 0, scale = 1, blocks = true }: PropDieData) => {
  const { nodes } = useDiceModel()
  const { geometry, material: baseMaterial } = nodes[type]

  const { position, rotation } = useMemo(
    () => createStillDie(type, value, geometry, new Vector3()),
    [type, value, geometry],
  )

  const material = useMemo(() => createHueShiftedMaterial(baseMaterial as Material, hue), [baseMaterial, hue])
  useEffect(() => () => material.dispose(), [material])

  const body = useRef<RapierRigidBody>(null)
  const { rapier } = useRapier()
  const [rolling, setRolling] = useState(false)
  const [rolled, setRolled] = useState<{ value: number, position: [number, number, number] } | null>(null)
  const [spot, setSpot] = useState([x, z]) // where it lies now, changes when it's rolled

  const [hovered, setHovered] = useState(false)
  useCursor(hovered)

  // click to roll, like the other dice but without the special look for a 20 or a 1
  const roll = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 5) return // that was a drag to turn the camera
    if (!body.current || useCombatStore.getState().phase !== 'explore') return // no rolling during a fight

    setRolled(null)
    setRolling(true)
    body.current.setBodyType(rapier.RigidBodyType.Dynamic, true)
    // a big die has to jump higher to turn over, and spin slower or its corners launch it off the table
    flipDie(body.current, { ...DIE_THROW, lift: DIE_THROW.lift * Math.sqrt(scale), spin: DIE_THROW.spin / scale })
  }

  const land = () => {
    if (!body.current || !rolling) return

    const p = body.current.translation()
    setRolling(false)
    setSpot([p.x, p.z])
    setRolled({ value: readDie(body.current, type), position: [p.x, p.y + 0.8 * scale, p.z] })
  }

  // minis can't walk through it, except while it's rolling
  const id = useId()
  const [squareX, squareZ] = spot.map(toSquare)
  useEffect(() => {
    if (blocks && !rolling) return blockSquare(id, [squareX, squareZ])
  }, [id, blocks, rolling, squareX, squareZ])

  return (
    <>
      <group position={[x, TABLE_TOP_Y, z]} rotation={[0, MathUtils.degToRad(turn), 0]} scale={scale}>
        {/* fixed when it lies still, so thrown dice can't push it away */}
        <RigidBody
          ref={body}
          type={rolling ? 'dynamic' : 'fixed'}
          colliders="hull"
          collisionGroups={IGNORE_PLAY_AREA_WALLS}
          position={position}
          rotation={rotation}
          onSleep={land}
          ccd
          {...DIE_PHYSICS}
        >
          <mesh
            geometry={geometry}
            material={material}
            onClick={roll}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            castShadow
            receiveShadow
          />
        </RigidBody>
      </group>

      {rolled && <RollResult value={rolled.value} position={rolled.position} onDone={() => setRolled(null)} />}
    </>
  )
}

export default PropDice
