import { useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Fragment } from 'react'
import type { Mesh } from 'three'
import type { GLTF } from 'three-stdlib'

import { HITS_EVERYTHING, PLAY_AREA_WALLS } from './collisionGroups'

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

  const fit = TABLE_HALF_SIZE / modelHalfSize

  // how far the wood goes
  const { table } = nodes
  if (!table.geometry.boundingBox) table.geometry.computeBoundingBox()
  const edgeX = (table.geometry.boundingBox?.max.x ?? 0) * table.scale.x * fit
  const edgeZ = (table.geometry.boundingBox?.max.z ?? 0) * table.scale.z * fit

  return (
    <>
      <group position={[0, TABLE_TOP_Y, 0]} scale={fit} dispose={null}>
        <mesh
          geometry={table.geometry}
          material={table.material}
          position={table.position}
          scale={table.scale}
          receiveShadow
        />
        <mesh geometry={geometry} scale={scale} receiveShadow>
          <meshStandardMaterial color="#c6c3c1" />
        </mesh>
      </group>
      {/* what the dice land on: a thick block, so fast dice can't shoot through it */}
      <RigidBody type="fixed" position={[0, TABLE_TOP_Y - 0.5, 0]} friction={0.8}>
        <CuboidCollider args={[edgeX, 0.5, edgeZ]} />
      </RigidBody>
      {/* thrown dice stay on the play area, prop dice can use the whole table */}
      <Walls halfX={TABLE_HALF_SIZE} halfZ={TABLE_HALF_SIZE} collisionGroups={PLAY_AREA_WALLS} />
      <Walls halfX={edgeX} halfZ={edgeZ} collisionGroups={HITS_EVERYTHING} />
      {/* just above the table, otherwise the lines flicker through the surface */}
      <gridHelper
        args={[TABLE_SIZE, TABLE_SIZE / SQUARE_SIZE, GRID_COLOR, GRID_COLOR]}
        position={[0, TABLE_TOP_Y + 0.01, 0]}
      />
    </>
  )
}

type WallsProps = {
  halfX: number
  halfZ: number
  collisionGroups: number
}

// Four invisible walls around the middle of the table, so dice can't fall off
const Walls = ({ halfX, halfZ, collisionGroups }: WallsProps) => (
  <RigidBody type="fixed" position={[0, TABLE_TOP_Y + WALL_HEIGHT / 2, 0]}>
    {[-1, 1].map(side => (
      <Fragment key={side}>
        <CuboidCollider
          args={[0.5, WALL_HEIGHT / 2, halfZ]}
          position={[side * (halfX + 0.5), 0, 0]}
          collisionGroups={collisionGroups}
        />
        <CuboidCollider
          args={[halfX, WALL_HEIGHT / 2, 0.5]}
          position={[0, 0, side * (halfZ + 0.5)]}
          collisionGroups={collisionGroups}
        />
      </Fragment>
    ))}
  </RigidBody>
)

useGLTF.preload(TABLE_MODEL_PATH)

export default Table
