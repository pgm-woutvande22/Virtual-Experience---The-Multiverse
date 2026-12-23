import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { RapierRigidBody, RigidBody } from '@react-three/rapier'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { type Material, type Mesh, Quaternion } from 'three'

import { DICE, DIE_PHYSICS, DIE_THROW, type DieLaunch, type DiePhysics, type DieThrow, type DieType } from './diceConfig'
import { createHueShiftedMaterial } from './diceMaterial'
import { getFaceNormals, getRolledFace, logFacesForConfig } from './diceMath'
import { useDiceModel } from './diceModel'
import { addPop } from './popStore'
import RollResult from './RollResult'

type DieProps = {
  type?: DieType
  position?: [number, number, number] // start position when the die isn't thrown (no launch)
  launch?: DieLaunch // start position, rotation, speed and spin of a throw (from createThrow)
  showFaces?: boolean // debug: label each face so you can fill in DICE in diceConfig.ts
  physics?: Partial<DiePhysics> // overrides DIE_PHYSICS and the die's own physics (used by the Leva sliders)
  throwSettings?: Partial<DieThrow> // overrides DIE_THROW for re-rolling by clicking the die
  onResult?: (value: number) => void // called every time the die comes to rest
}

const random = (min: number, max: number) => min + Math.random() * (max - min)

const Die = ({
  type = 'D6',
  position = [0, 3, 0],
  launch,
  showFaces = false,
  physics,
  throwSettings,
  onResult,
}: DieProps) => {
  const { nodes } = useDiceModel()
  const mesh = nodes[type]
  const config = DICE[type]

  // later ones win: shared settings < this die's settings < values passed in (Leva)
  const dicePhysics = { ...DIE_PHYSICS, ...config.physics, ...physics }
  const dieThrow = { ...DIE_THROW, ...throwSettings }

  // keep the launch from when this die was created, so re-renders never re-throw it
  const [start] = useState(launch)

  // thrown dice get their own copy of the material in a random colour, the others use the GLB's material
  const material = useMemo(
    () => (start ? createHueShiftedMaterial(mesh.material as Material, start.hue) : mesh.material),
    [mesh, start],
  )

  // clean up the copy when the die is removed
  useEffect(() => () => {
    if (material !== mesh.material) (material as Material).dispose()
  }, [material, mesh])

  // pop like a bubble when the die is removed (drawn by DicePops, because this die is gone by then)
  const visibleMesh = useRef<Mesh>(null)
  const seen = useRef(false) // StrictMode also runs the clean-up right at the start, that's not a real pop
  useFrame(() => {
    seen.current = true
  })
  useLayoutEffect(() => {
    const die = visibleMesh.current

    return () => {
      if (!die || !seen.current) return
      addPop({
        geometry: mesh.geometry,
        material: mesh.material as Material,
        hue: start?.hue ?? 0,
        matrix: die.matrixWorld.clone(),
      })
    }
  }, [mesh, start])

  const body = useRef<RapierRigidBody>(null)
  const [rolled, setRolled] = useState<{ value: number, position: [number, number, number] } | null>(null)

  const faceNormals = useMemo(() => getFaceNormals(mesh.geometry), [mesh])

  // debug: print a ready-to-paste faces list for diceConfig.ts
  useEffect(() => {
    if (showFaces) logFacesForConfig(type, faceNormals, config.faces)
  }, [showFaces, faceNormals, type, config])

  // clicking a die that's lying still flips it up again
  // (sets the speed directly instead of pushing, so every die reacts the same whatever its weight)
  const roll = () => {
    setRolled(null) // hide the previous number
    const { lift, spin, spread } = dieThrow

    body.current?.setLinvel({
      x: random(-spread, spread) * 2,
      y: lift * random(1.3, 1.6),
      z: random(-spread, spread) * 2,
    }, true)

    body.current?.setAngvel({
      x: random(-spin, spin),
      y: random(-spin, spin),
      z: random(-spin, spin),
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
    onResult?.(face.value)
  }

  return (
    <>
      <RigidBody
        ref={body}
        type={showFaces ? 'fixed' : 'dynamic'}
        onSleep={readResult}
        colliders="hull"
        position={start?.position ?? position}
        rotation={start?.rotation}
        linearVelocity={showFaces ? undefined : start?.velocity}
        angularVelocity={showFaces ? undefined : start?.spin}
        ccd // stops fast dice from tunnelling through the table
        {...dicePhysics}
      >
        <mesh
          ref={visibleMesh}
          onClick={roll}
          castShadow
          receiveShadow
          geometry={mesh.geometry}
          material={material}
        />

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
