import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Fragment } from 'react'

import { HITS_EVERYTHING, PLAY_AREA_WALLS } from './collisionGroups'
import { useTableModel } from './tableModel'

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

const Table = () => {
  const { playArea, parts, fit, edgeX, edgeZ } = useTableModel()

  return (
    <>
      <group position={[0, TABLE_TOP_Y, 0]} scale={fit} dispose={null}>
        {parts.map(part => (
          <mesh
            key={part.name}
            geometry={part.geometry}
            material={part.material}
            position={part.position}
            rotation={part.rotation}
            scale={part.scale}
            receiveShadow
          />
        ))}
        <mesh geometry={playArea.geometry} scale={playArea.scale} receiveShadow>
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

export default Table
