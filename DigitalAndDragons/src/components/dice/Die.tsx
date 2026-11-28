import { useGLTF } from '@react-three/drei'

const Die = () => {
  const { nodes } = useGLTF('/models/dice.glb')

  console.log(nodes)
  return (
    <>
      <ambientLight />
      <directionalLight position={[3, 5, 2]} />
      <mesh castShadow receiveShadow geometry={nodes.D6.geometry} material={nodes.D6.material} />
      <mesh />
    </>
  )
}

useGLTF.preload('/models/dice.glb')

export default Die
