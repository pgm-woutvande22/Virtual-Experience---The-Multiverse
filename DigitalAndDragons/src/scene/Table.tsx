import { RigidBody } from '@react-three/rapier'

// The plane sits at y=-1 inside a RigidBody scaled by 2, so the table top is at y=-2 in the world
export const TABLE_TOP_Y = -2

const Table = () => {
  return (
    <RigidBody type="fixed" scale={2} friction={0.8}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]} receiveShadow scale={2}>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#cc7727" />
      </mesh>
    </RigidBody>
  )
}

export default Table
