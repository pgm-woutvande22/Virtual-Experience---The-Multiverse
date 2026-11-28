import { useGLTF } from '@react-three/drei'
import React from 'react'
import { Mesh } from 'three'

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
