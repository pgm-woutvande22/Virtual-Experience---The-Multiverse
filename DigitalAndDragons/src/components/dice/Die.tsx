import { useGLTF } from '@react-three/drei'
import type { Mesh, MeshStandardMaterial } from 'three'
import type { GLTF } from 'three-stdlib'

// Describes what's inside dice.glb so TypeScript knows each die is a Mesh
type DiceGLTF = GLTF & {
  nodes: {
    D4: Mesh
    D6: Mesh
    D8: Mesh
    D12: Mesh
    D20: Mesh
  }
  materials: {
    D6Material: MeshStandardMaterial
  }
}

const Die = () => {
  const { nodes, materials } = useGLTF('/models/dice.glb') as unknown as DiceGLTF

  return (
    <>
      <ambientLight />
      <directionalLight position={[3, 5, 2]} />
      <mesh castShadow receiveShadow geometry={nodes.D6.geometry} material={materials.D6Material} />
    </>
  )
}

useGLTF.preload('/models/dice.glb')

export default Die
