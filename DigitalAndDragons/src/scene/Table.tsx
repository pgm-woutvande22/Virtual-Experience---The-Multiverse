import { useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Fragment } from 'react'
import type { Mesh } from 'three'
import type { GLTF } from 'three-stdlib'

// Height of the play area in the world
export const TABLE_TOP_Y = -2
// Half the width of the play area, so 20 makes it 40x40 (20x20 squares). Keep it an even number.
// The table model is scaled to fit, whatever its size in Blender
export const TABLE_HALF_SIZE = 20
// One grid square, as wide as the base of a mini
export const SQUARE_SIZE = 2

const TABLE_SIZE = TABLE_HALF_SIZE * 2
const WALL_HEIGHT = 20
const GRID_COLOR = '#5c3310'

const TABLE_MODEL_PATH = '/models/table.glb'

type TableGLTF = GLTF & {
  nodes: {
    table: Mesh
    play_area: Mesh // "play area" in Blender
  }
}

const Table = () => {
  const { nodes } = useGLTF(TABLE_MODEL_PATH) as unknown as TableGLTF

  const { geometry, scale } = nodes.play_area
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  const modelHalfSize = (geometry.boundingBox?.max.x ?? TABLE_HALF_SIZE) * scale.x

  return (
    <>
      <group position={[0, TABLE_TOP_Y, 0]} scale={TABLE_HALF_SIZE / modelHalfSize} dispose={null}>
        <mesh
          geometry={nodes.table.geometry}
          material={nodes.table.material}
          position={nodes.table.position}
          scale={nodes.table.scale}
          receiveShadow
        />
        <mesh geometry={geometry} scale={scale} receiveShadow>
          <meshStandardMaterial color="#c6c3c1" />
        </mesh>
      </group>
      {/* what the dice land on: a thick block, so fast dice can't shoot through it */}
      <RigidBody type="fixed" position={[0, TABLE_TOP_Y - 0.5, 0]} friction={0.8}>
        <CuboidCollider args={[TABLE_HALF_SIZE, 0.5, TABLE_HALF_SIZE]} />
      </RigidBody>
      {/* invisible walls, so the dice can't fall off the table */}
      <RigidBody type="fixed" position={[0, TABLE_TOP_Y + WALL_HEIGHT / 2, 0]}>
        {[-1, 1].map(side => (
          <Fragment key={side}>
            <CuboidCollider args={[0.5, WALL_HEIGHT / 2, TABLE_HALF_SIZE]} position={[side * (TABLE_HALF_SIZE + 0.5), 0, 0]} />
            <CuboidCollider args={[TABLE_HALF_SIZE, WALL_HEIGHT / 2, 0.5]} position={[0, 0, side * (TABLE_HALF_SIZE + 0.5)]} />
          </Fragment>
        ))}
      </RigidBody>
      {/* just above the table, otherwise the lines flicker through the surface */}
      <gridHelper
        args={[TABLE_SIZE, TABLE_SIZE / SQUARE_SIZE, GRID_COLOR, GRID_COLOR]}
        position={[0, TABLE_TOP_Y + 0.01, 0]}
      />
    </>
  )
}

useGLTF.preload(TABLE_MODEL_PATH)

export default Table
