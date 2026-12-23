import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Fragment } from 'react'

// The plane sits at y=-1 inside a RigidBody scaled by 2, so the table top is at y=-2 in the world
export const TABLE_TOP_Y = -2
// The 10x10 plane is scaled by 2 twice, so the table is 40x40 in the world
export const TABLE_HALF_SIZE = 20
// One grid square, as wide as the base of a mini
export const SQUARE_SIZE = 2

const TABLE_SIZE = TABLE_HALF_SIZE * 2
const WALL_HEIGHT = 20
const GRID_COLOR = '#5c3310'

const Table = () => {
  return (
    <>
      <RigidBody type="fixed" scale={2} friction={0.8}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]} receiveShadow scale={2}>
          <planeGeometry args={[10, 10]} />
          <meshStandardMaterial color="#c6c3c1" />
        </mesh>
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

export default Table
