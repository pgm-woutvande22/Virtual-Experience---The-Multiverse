import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Material, Mesh, Points, ShaderMaterial } from 'three'

import { createDropletMaterial, createPopMaterial, DROPLET_GEOMETRY } from './popMaterial'
import { type Pop, removePop, usePopStore } from './popStore'

const POP_DURATION = 0.6 // seconds
const POP_FRAMES = 12 // plays in steps like a pixel art animation, lower = choppier

// Draws the dice that are popping, the dice themselves are already gone by then
const DicePops = () => {
  const pops = usePopStore(state => state.pops)
  return pops.map(pop => <DiePop key={pop.id} pop={pop} />)
}

const DiePop = ({ pop }: { pop: Pop }) => {
  const { id, geometry, hue, special, matrix } = pop
  const skin = useRef<Mesh>(null)
  const droplets = useRef<Points>(null)
  const time = useRef(0)

  const [skinMaterial, dropletMaterial] = useMemo(() => {
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    const radius = geometry.boundingSphere?.radius ?? 1
    return [createPopMaterial(pop.material, hue, special, radius), createDropletMaterial(hue, special, radius)]
  }, [pop.material, geometry, hue, special])

  useEffect(() => () => {
    skinMaterial.dispose()
    dropletMaterial.dispose()
  }, [skinMaterial, dropletMaterial])

  useFrame(({ gl }, delta) => {
    if (!skin.current || !droplets.current) return

    time.current += delta
    const progress = Math.min(time.current / POP_DURATION, 1)

    const frame = Math.floor(progress * POP_FRAMES) / POP_FRAMES

    const skinUniforms = (skin.current.material as Material).userData
    const dropletUniforms = (droplets.current.material as ShaderMaterial).uniforms
    for (const uniforms of [skinUniforms, dropletUniforms]) {
      uniforms.uPop.value = frame
      uniforms.uPixels.value = gl.domElement.height
    }

    if (progress === 1) removePop(id)
  })

  // dispose={null}: the geometry is shared with the other dice
  return (
    <group matrix={matrix} matrixAutoUpdate={false} dispose={null}>
      <mesh ref={skin} geometry={geometry} material={skinMaterial} />
      <points ref={droplets} geometry={DROPLET_GEOMETRY} material={dropletMaterial} frustumCulled={false} />
    </group>
  )
}

export default DicePops
