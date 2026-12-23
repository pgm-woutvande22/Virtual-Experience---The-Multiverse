import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { button, folder, useControls } from 'leva'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type Group, Vector3 } from 'three'

import { SQUARE_SIZE, TABLE_TOP_Y } from '../../scene/Table'
import { useGridStore } from '../minis/gridStore'
import { DICE, DIE_PHYSICS, DIE_THROW, type DieLaunch, type DieType } from './diceConfig'
import { createStillDie, createThrow, getFaceNormals, logFacesForConfig } from './diceMath'
import { useDiceModel } from './diceModel'
import DiceThrow, { type ThrowData } from './DiceThrow'
import Die from './Die'

const PREVIEW_TIME = 2500 // how long a previewed die stays before it pops, in milliseconds

const DIE_TYPES = Object.keys(DICE) as DieType[]

// Debug panel (Leva, top-right) to throw dice, switch type and count, and inspect them in a showcase
const DiceDebug = () => {
  const [throwData, setThrowData] = useState<ThrowData | null>(null)
  const { nodes } = useDiceModel()

  // plays the animation of a 20 or a 1 without having to roll it
  const [preview, setPreview] = useState<{ id: number, launch: DieLaunch } | null>(null)
  const play = (value: number) => {
    // two squares next to the player, on the side of the middle of the table
    const [x, z] = useGridStore.getState().playerSquare ?? [0, 0]
    const ground = new Vector3(x + (x > 0 ? -2 : 2) * SQUARE_SIZE, TABLE_TOP_Y, z)

    setThrowData(null)
    const launch = createStillDie('D20', value, nodes.D20.geometry, ground)
    setPreview(current => ({ id: (current?.id ?? 0) + 1, launch }))
  }

  useEffect(() => {
    if (!preview) return
    const timer = setTimeout(() => setPreview(null), PREVIEW_TIME)
    return () => clearTimeout(timer)
  }, [preview])

  const { type, showcase, spinSpeed, showFaces } = useControls('Dice', {
    'type': { value: 'D6' as DieType, options: DIE_TYPES },
    'count': { value: 10, min: 1, max: 10, step: 1 },
    // get() reads the panel's current values at the moment you press the button
    'throw': button((get) => {
      const types = Array.from({ length: get('Dice.count') }, () => get('Dice.type') as DieType)
      const settings = {
        speed: get('Dice throw.speed'),
        lift: get('Dice throw.lift'),
        spin: get('Dice throw.spin'),
        spread: get('Dice throw.spread'),
      }
      setPreview(null)
      setThrowData(current => ({ id: (current?.id ?? 0) + 1, dice: createThrow(types, settings) }))
    }),
    'D20 animations': folder({
      'play 20 (gold)': button(() => play(20)),
      'play 1 (cracked)': button(() => play(1)),
    }, { render: get => get('Dice.type') === 'D20' }),
    'showcase': false,
    'spinSpeed': { value: 0.5, min: 0, max: 3, step: 0.1, render: get => get('Dice.showcase') },
    'showFaces': false,
  })

  // live tuning: change values, press "throw" again, then copy what feels right to diceConfig.ts
  const physics = useControls('Dice physics', {
    mass: { value: DIE_PHYSICS.mass, min: 0.1, max: 5, step: 0.1 },
    restitution: { value: DIE_PHYSICS.restitution, min: 0, max: 1, step: 0.05 },
    friction: { value: DIE_PHYSICS.friction, min: 0, max: 2, step: 0.05 },
    linearDamping: { value: DIE_PHYSICS.linearDamping, min: 0, max: 2, step: 0.05 },
    angularDamping: { value: DIE_PHYSICS.angularDamping, min: 0, max: 3, step: 0.05 },
  }, { collapsed: true })

  const throwSettings = useControls('Dice throw', {
    speed: { value: DIE_THROW.speed, min: 0, max: 30, step: 0.5 },
    lift: { value: DIE_THROW.lift, min: 0, max: 20, step: 0.5 },
    spin: { value: DIE_THROW.spin, min: 0, max: 30, step: 0.5 },
    spread: { value: DIE_THROW.spread, min: 0, max: 5, step: 0.25 },
  }, { collapsed: true })

  if (showcase) {
    return <DieShowcase type={type} spinSpeed={spinSpeed} showFaces={showFaces} />
  }

  // mapping faces: one die held still in the middle of the table, with labels + console list
  if (showFaces) {
    return <Die key={type} type={type} position={[0, 0, 0]} showFaces />
  }

  if (preview) return <Die key={preview.id} type="D20" launch={preview.launch} preview />

  if (!throwData) return null

  // the key rebuilds everything on every throw, so old dice and results are cleared
  return (
    <DiceThrow
      key={throwData.id}
      throwData={throwData}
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
