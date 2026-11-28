import { useGLTF } from '@react-three/drei'
const Die = () => {
  const { scene } = useGLTF('/models/dice.glb')

  return (
    <>
      <ambientLight />
      <directionalLight position={[3, 5, 2]} />
      <mesh>
        <primitive object={scene} />
        <meshStandardMaterial />
      </mesh>
    </>
  )
}

useGLTF.preload('/models/dice.glb')

export default Die
