import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { RapierRigidBody, RigidBody } from '@react-three/rapier'
import { gsap } from 'gsap'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { type Material, type Mesh, Quaternion } from 'three'

import { TABLE_TOP_Y } from '../../scene/Table'
import { useCombatStore } from '../combat/combatStore'
import { DICE, DIE_PHYSICS, DIE_THROW, type DieLaunch, type DiePhysics, type DieThrow, type DieType, type SpecialRoll } from './diceConfig'
import { createHueShiftedMaterial } from './diceMaterial'
import { getFaceNormals, getRolledFace, logFacesForConfig } from './diceMath'
import { useDiceModel } from './diceModel'
import { addPop } from './popStore'
import RollResult from './RollResult'

type DieProps = {
  type?: DieType
  position?: [number, number, number] // start position when the die isn't thrown (no launch)
  launch?: DieLaunch // start position, rotation, speed and spin of a throw (from createThrow)
  preview?: boolean // debug: lies still and plays its result right away (see createStillDie)
  showFaces?: boolean // debug: label each face so you can fill in DICE in diceConfig.ts
  physics?: Partial<DiePhysics> // overrides DIE_PHYSICS and the die's own physics (used by the Leva sliders)
  throwSettings?: Partial<DieThrow> // overrides DIE_THROW for re-rolling by clicking the die
  onResult?: (value: number) => void // called every time the die comes to rest
}

const GOLDEN_SIZE = 1.8 // how big a D20 grows when it lands on 20
const CURSED_SIZE = 0.6 // how small it gets when it lands on 1

const random = (min: number, max: number) => min + Math.random() * (max - min)

const Die = ({
  type = 'D6',
  position = [0, 3, 0],
  launch,
  preview = false,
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
  // the animation of a 20 or a 1, empty for any other roll
  const special = useRef<{ look: SpecialRoll, animation: gsap.core.Timeline }>(null)
  useLayoutEffect(() => {
    const die = visibleMesh.current

    return () => {
      special.current?.animation.kill()
      if (!die || !seen.current) return
      addPop({
        geometry: mesh.geometry,
        material: mesh.material as Material,
        hue: start?.hue ?? 0,
        special: special.current?.look ?? null,
        matrix: die.matrixWorld.clone(),
      })
    }
  }, [mesh, start])

  const body = useRef<RapierRigidBody>(null)
  const [rolled, setRolled] = useState<{ value: number, special?: SpecialRoll, position: [number, number, number] } | null>(null)

  const faceNormals = useMemo(() => getFaceNormals(mesh.geometry), [mesh])

  // debug: print a ready-to-paste faces list for diceConfig.ts
  useEffect(() => {
    if (showFaces) logFacesForConfig(type, faceNormals, config.faces)
  }, [showFaces, faceNormals, type, config])

  // A 20 grows and turns to gold, a 1 goes grey, cracks and shrinks.
  // Only what you see changes size, the hitbox stays the same
  const playSpecial = (look: SpecialRoll) => {
    const die = visibleMesh.current
    if (!die || !body.current || special.current) return

    // move it while it changes size, so it stays lying on the table
    const height = body.current.translation().y - TABLE_TOP_Y
    const r = body.current.rotation()
    const toDie = new Quaternion(r.x, r.y, r.z, r.w).invert()

    const { uGold, uCurse, uTime } = (die.material as Material).userData
    const size = { value: 1, shake: 0 }
    const animation = gsap.timeline({
      onUpdate: () => {
        die.scale.setScalar(size.value)
        die.position.set(size.shake, height * (size.value - 1), 0).applyQuaternion(toDie)
      },
    })
    special.current = { look, animation }

    if (look === 'golden') {
      animation
        .to(uGold, { value: 1, duration: 0.6, ease: 'none' })
        .to(size, { value: GOLDEN_SIZE, duration: 0.8, ease: 'back.out(3)' }, 0)
        .fromTo(uTime, { value: 0 }, { value: 60, duration: 60, ease: 'none' }, 0) // keeps the glint moving
    }
    else {
      animation
        .to(uCurse, { value: 1, duration: 0.6, ease: 'none' })
        .fromTo(size, { shake: -0.1 }, { shake: 0.1, duration: 0.05, repeat: 11, yoyo: true, ease: 'none' }, 0)
        .to(size, { value: CURSED_SIZE, shake: 0, duration: 0.6, ease: 'bounce.out' }, 0.6)
    }
  }

  // back to a normal die, for when it's rolled again
  const resetSpecial = () => {
    const die = visibleMesh.current
    if (!die || !special.current) return

    special.current.animation.kill()
    special.current = null
    const { uGold, uCurse } = (die.material as Material).userData
    uGold.value = 0
    uCurse.value = 0
    die.scale.setScalar(1)
    die.position.setScalar(0)
  }

  // clicking a die that's lying still flips it up again
  // (sets the speed directly instead of pushing, so every die reacts the same whatever its weight)
  const roll = () => {
    if (preview) return
    if (useCombatStore.getState().phase !== 'explore') return // no re-rolling during a fight
    setRolled(null) // hide the previous number
    resetSpecial()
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
    let look: SpecialRoll | undefined
    if (type === 'D20' && start?.canBeSpecial) {
      if (face.value === 20) look = 'golden'
      if (face.value === 1) look = 'cursed'
    }
    if (look) playSpecial(look)
    setRolled({ value: face.value, special: look, position: [p.x, p.y + (look === 'golden' ? 2.5 : look === 'cursed' ? 1.8 : 0.8), p.z] })
    onResult?.(face.value)
  }

  useFrame(() => {
    if (preview && !seen.current) readResult()
    seen.current = true
  })

  return (
    <>
      <RigidBody
        ref={body}
        type={showFaces || preview ? 'fixed' : 'dynamic'}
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
        <RollResult
          value={rolled.value}
          position={rolled.position}
          special={rolled.special}
          onDone={() => setRolled(null)}
        />
      )}
    </>
  )
}

export default Die
