import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import type { Mesh, MeshStandardMaterial } from 'three'
import type { GLTF } from 'three-stdlib'

const MINIS_MODEL_PATH = '/models/minis.glb'

type MiniGLTF = GLTF & {
  nodes: {
    Base: Mesh
    Hat: Mesh
    Nose: Mesh
  }
  materials: {
    base: MeshStandardMaterial
    hat: MeshStandardMaterial
    nose: MeshStandardMaterial
  }
}

type MiniModelProps = {
  hatColor?: string // leave out to keep the colour from the model
}

// What the mini looks like. Moving it happens in MiniController
const MiniModel = ({ hatColor }: MiniModelProps) => {
  const { nodes, materials } = useGLTF(MINIS_MODEL_PATH) as unknown as MiniGLTF

  // all minis share the materials in minis.glb, so copy the hat's before changing its colour
  const hatMaterial = useMemo(() => {
    if (!hatColor) return materials.hat
    const material = materials.hat.clone()
    material.color.set(hatColor)
    return material
  }, [materials.hat, hatColor])

  return (
    <>
      <mesh
        geometry={nodes.Base.geometry}
        material={materials.base}
        position={nodes.Base.position}
      />
      <mesh
        geometry={nodes.Hat.geometry}
        material={hatMaterial}
        position={nodes.Hat.position}
      />
      <mesh
        geometry={nodes.Nose.geometry}
        material={materials.nose}
        position={nodes.Nose.position}
        quaternion={nodes.Nose.quaternion}
        scale={nodes.Nose.scale}
      />
    </>
  )
}

useGLTF.preload(MINIS_MODEL_PATH)

export default MiniModel
