import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Group, Mesh, ShaderMaterial } from 'three'

import { SETTINGS } from '../../settings'
import { createCubeMaterial, createExplosionGeometries, createSplatMaterial } from './explosionMaterial'
import MiniModel from './MiniModel'

// All in seconds
const CHARGE_TIME = 0.6 // shaking and flashing before it blows up
const FLASH_TIME = 0.08
const CUBES_TIME = 2

type MiniExplosionProps = {
  position: [number, number, number]
  rotation?: [number, number, number]
  color: string // colour of the hat
}

// A mini that swells up, flashes and blows up into little cubes. Plays once, then only the blood is left
const MiniExplosion = ({ position, rotation, color }: MiniExplosionProps) => {
  const [stage, setStage] = useState<'normal' | 'flash' | 'blast' | 'done'>('flash')
  const time = useRef(0)
  const mini = useRef<Group>(null)
  const cubes = useRef<Mesh>(null)
  const splats = useRef<Mesh>(null)

  const { cubeGeometry, splatGeometry } = useMemo(() => createExplosionGeometries(color), [color])
  const [cubeMaterial, splatMaterial] = useMemo(() => [createCubeMaterial(CUBES_TIME), createSplatMaterial()], [])

  useEffect(() => () => {
    cubeGeometry.dispose()
    cubeMaterial.dispose()
    splatGeometry.dispose()
    splatMaterial.dispose()
  }, [cubeGeometry, cubeMaterial, splatGeometry, splatMaterial])

  useFrame((_, delta) => {
    if (stage === 'done') return
    time.current += delta

    if (time.current < CHARGE_TIME) {
      const charge = time.current / CHARGE_TIME
      setStage(Math.floor(time.current / FLASH_TIME) % 2 === 0 ? 'flash' : 'normal')
      mini.current?.scale.setScalar(1 + charge * charge * 0.35)
      mini.current?.position.set(Math.sin(time.current * 90) * 0.12 * charge, 0, 0)
      return
    }

    const blast = time.current - CHARGE_TIME
    setStage(blast < CUBES_TIME ? 'blast' : 'done')

    for (const mesh of [cubes.current, splats.current]) {
      if (mesh) (mesh.material as ShaderMaterial).uniforms.uTime.value = blast
    }
  })

  if (stage === 'flash' || stage === 'normal') {
    return (
      <group position={position} rotation={rotation}>
        <group ref={mini}>
          <MiniModel hatColor={color} flash={stage === 'flash'} />
        </group>
      </group>
    )
  }

  return (
    <group position={position}>
      {SETTINGS.gore && (
        <mesh ref={splats} geometry={splatGeometry} material={splatMaterial} frustumCulled={false} />
      )}
      {stage === 'blast' && (
        <mesh ref={cubes} geometry={cubeGeometry} material={cubeMaterial} frustumCulled={false} />
      )}
    </group>
  )
}

export default MiniExplosion
