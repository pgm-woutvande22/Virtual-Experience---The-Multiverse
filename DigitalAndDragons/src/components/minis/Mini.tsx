import { useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import type { Mesh, MeshStandardMaterial } from 'three'
import type { GLTF } from 'three-stdlib'

const MINIS_MODEL_PATH = '/models/minis.glb'

// Hitbox fitted to the model: the base is 2 wide (radius 1), the mini goes from y=0 up to the hat's tip at ~1.73
const HITBOX_HALF_SIZE: [number, number, number] = [1, 0.865, 1]
const HITBOX_CENTER: [number, number, number] = [0, 0.865, 0]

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

type MiniProps = {
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
}

const Mini = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }: MiniProps) => {
  const { nodes, materials } = useGLTF(MINIS_MODEL_PATH) as unknown as MiniGLTF

  return (
    // fixed: the dice bounce off the mini, but the mini itself doesn't move or fall over
    <RigidBody type="fixed" colliders={false} position={position} rotation={rotation} scale={scale} friction={0.8}>
      <CuboidCollider args={HITBOX_HALF_SIZE} position={HITBOX_CENTER} />
      <mesh
        geometry={nodes.Base.geometry}
        material={materials.base}
        position={nodes.Base.position}
      />
      <mesh
        geometry={nodes.Hat.geometry}
        material={materials.hat}
        position={nodes.Hat.position}
      />
      <mesh
        geometry={nodes.Nose.geometry}
        material={materials.nose}
        position={nodes.Nose.position}
        quaternion={nodes.Nose.quaternion}
        scale={nodes.Nose.scale}
      />
    </RigidBody>
  )
}

useGLTF.preload(MINIS_MODEL_PATH)

export default Mini
