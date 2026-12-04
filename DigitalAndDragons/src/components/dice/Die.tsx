import { Html } from '@react-three/drei'
import { RapierRigidBody, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Quaternion } from 'three'

import { DICE, DIE_PHYSICS, type DieType } from './diceConfig'
import { getFaceNormals, getRolledFace, logFacesForConfig } from './diceMath'
import { useDiceModel } from './diceModel'
import RollResult from './RollResult'

type DieProps = {
  type?: DieType
  position?: [number, number, number]
  showFaces?: boolean // debug: label each face so you can fill in DICE in diceConfig.ts
}

const Die = ({ type = 'D12', position = [0, 3, 0], showFaces = false }: DieProps) => {
  const { nodes } = useDiceModel()
  const mesh = nodes[type]
  const config = DICE[type]

  const body = useRef<RapierRigidBody>(null)
  const [rolled, setRolled] = useState<{ value: number, position: [number, number, number] } | null>(null)

  const faceNormals = useMemo(() => getFaceNormals(mesh.geometry), [mesh])

  // debug: print a ready-to-paste faces list for diceConfig.ts
  useEffect(() => {
    if (showFaces) logFacesForConfig(type, faceNormals, config.faces)
  }, [showFaces, faceNormals, type, config])

  const roll = () => {
    setRolled(null) // hide the previous number
    body.current?.applyImpulse({ x: 0, y: 10, z: 0 }, true) // push up
    body.current?.applyTorqueImpulse({ // random spin
      x: Math.random() - 1.5,
      y: Math.random() - 0.5,
      z: Math.random() - 1.5,
    }, true)
  }

  const readResult = () => {
    if (!body.current) return

    if (config.faces.length === 0 || config.faces.some(face => face.value === 0)) {
      console.warn(`${type} has no faces mapped yet in diceConfig.ts`)
      return
    }

    const r = body.current.rotation() // the die's rotation as a quaternion
    const face = getRolledFace(config.faces, new Quaternion(r.x, r.y, r.z, r.w), config.readFrom)

    // show the number just above where the die landed
    const p = body.current.translation()
    setRolled({ value: face.value, position: [p.x, p.y + 0.8, p.z] })
  }

  return (
    <>
      <RigidBody
        ref={body}
        type={showFaces ? 'fixed' : 'dynamic'}
        onSleep={readResult}
        colliders="hull"
        position={position}
        {...DIE_PHYSICS}
      >
        <mesh onClick={roll} castShadow receiveShadow geometry={mesh.geometry} material={mesh.material} />

        {showFaces && faceNormals.map((n, i) => (
          <Html key={i} position={n.clone().multiplyScalar(0.8).toArray()} center>
            <span style={{ color: 'red', fontWeight: 'bold' }}>{i}</span>
          </Html>
        ))}
      </RigidBody>

      {rolled && (
        <RollResult value={rolled.value} position={rolled.position} onDone={() => setRolled(null)} />
      )}
    </>
  )
}

export default Die
