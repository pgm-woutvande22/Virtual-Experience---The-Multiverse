import { RigidBody } from '@react-three/rapier'

const Table = () => {
  return (
    <RigidBody type="fixed" scale={2} friction={0.8}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]} receiveShadow scale={2}>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#3b2a1a" />
      </mesh>
    </RigidBody>
  )
}

export default Table
