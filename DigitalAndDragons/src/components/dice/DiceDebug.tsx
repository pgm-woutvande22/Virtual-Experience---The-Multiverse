import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { button, useControls } from 'leva'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type Group, Vector3 } from 'three'

import { DICE, DIE_PHYSICS, DIE_THROW, type DieType } from './diceConfig'
import { getFaceNormals, logFacesForConfig } from './diceMath'
import { useDiceModel } from './diceModel'
import Die from './Die'

const DIE_TYPES = Object.keys(DICE) as DieType[]

// Debug panel (Leva, top-right) to switch dice, inspect them in a showcase and re-drop them
const DiceDebug = () => {
  const [dropId, setDropId] = useState(0)

  const { type, showcase, spinSpeed, showFaces } = useControls('Dice', {
    'type': { value: 'D6' as DieType, options: DIE_TYPES },
    'showcase': false,
    'spinSpeed': { value: 0.5, min: 0, max: 3, step: 0.1, render: get => get('Dice.showcase') },
    'showFaces': false,
    'drop again': button(() => setDropId(id => id + 1)),
  })

  // live tuning: press "drop again" and click the die to try new values, then copy them to diceConfig.ts
  const physics = useControls('Dice physics', {
    mass: { value: DIE_PHYSICS.mass, min: 0.1, max: 5, step: 0.1 },
    restitution: { value: DIE_PHYSICS.restitution, min: 0, max: 1, step: 0.05 },
    friction: { value: DIE_PHYSICS.friction, min: 0, max: 2, step: 0.05 },
    linearDamping: { value: DIE_PHYSICS.linearDamping, min: 0, max: 2, step: 0.05 },
    angularDamping: { value: DIE_PHYSICS.angularDamping, min: 0, max: 3, step: 0.05 },
  }, { collapsed: true })

  const throwSettings = useControls('Dice throw', {
    power: { value: DIE_THROW.power, min: 0, max: 30, step: 0.5 },
    sideways: { value: DIE_THROW.sideways, min: 0, max: 10, step: 0.5 },
    spin: { value: DIE_THROW.spin, min: 0, max: 30, step: 0.5 },
  }, { collapsed: true })

  if (showcase) {
    return <DieShowcase type={type} spinSpeed={spinSpeed} showFaces={showFaces} />
  }

  // a new key builds a fresh die: switching type or pressing "drop again" drops it from the start
  return (
    <Die
      key={`${type}-${dropId}`}
      type={type}
      showFaces={showFaces}
      physics={physics}
      throwSettings={throwSettings}
    />
  )
}

type DieShowcaseProps = {
  type: DieType
  spinSpeed: number
  showFaces: boolean
}

// The die floating and slowly turning, without physics. With showFaces on, every face gets a label:
// green = the number from diceConfig.ts (check it matches the texture), red = face index, not mapped yet
const DieShowcase = ({ type, spinSpeed, showFaces }: DieShowcaseProps) => {
  const { nodes } = useDiceModel()
  const mesh = nodes[type]
  const group = useRef<Group>(null)

  const faceNormals = useMemo(() => getFaceNormals(mesh.geometry), [mesh])

  // debug: print a ready-to-paste faces list for diceConfig.ts
  useEffect(() => {
    if (showFaces) logFacesForConfig(type, faceNormals, DICE[type].faces)
  }, [showFaces, faceNormals, type])

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * spinSpeed
  })

  return (
    <group ref={group} position={[0, 0.5, 0]}>
      <mesh castShadow geometry={mesh.geometry} material={mesh.material} />

      {showFaces && faceNormals.map((normal, i) => {
        // value 0 = placeholder in diceConfig.ts, so it counts as not mapped yet
        const mapped = DICE[type].faces.find(face => face.value > 0 && new Vector3(...face.normal).dot(normal) > 0.99)

        return (
          <Html key={i} position={normal.clone().multiplyScalar(0.8).toArray()} center occlude>
            <span style={{ color: mapped ? 'lime' : 'red', fontWeight: 'bold' }}>
              {mapped ? mapped.value : i}
            </span>
          </Html>
        )
      })}
    </group>
  )
}

export default DiceDebug
