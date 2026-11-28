import { Html, useGLTF } from '@react-three/drei'
import { RapierRigidBody, RigidBody } from '@react-three/rapier'
import { useRef, useState } from 'react'
import type { Mesh, MeshStandardMaterial } from 'three'
import { Quaternion, Vector3 } from 'three'
import type { GLTF } from 'three-stdlib'

// Describes what's inside dice.glb so TypeScript knows each die is a Mesh
type DiceGLTF = GLTF & {
  nodes: {
    D4: Mesh
    D6: Mesh
    D8: Mesh
    D12: Mesh
    D20: Mesh
  }
  materials: {
    D6Material: MeshStandardMaterial
  }
}

const Die = () => {
  const { nodes, materials } = useGLTF('/models/dice.glb') as unknown as DiceGLTF

  const body = useRef<RapierRigidBody>(null)
  const [rolled, setRolled] = useState<{ value: number, position: [number, number, number] } | null>(null)

  const roll = () => {
    setRolled(null) // hide the previous number
    console.log(`rolled`)
    body.current?.applyImpulse({ x: 0, y: 10, z: 0 }, true) // push up
    body.current?.applyTorqueImpulse({ // random spin
      x: Math.random() - 1.5,
      y: Math.random() - 0.5,
      z: Math.random() - 1.5,
    }, true)
  }

  const D6_FACES = [
    { value: 1, normal: new Vector3(0, 1, 0) }, // +Y
    { value: 6, normal: new Vector3(0, -1, 0) }, // -Y
    { value: 4, normal: new Vector3(1, 0, 0) }, // +X
    { value: 3, normal: new Vector3(-1, 0, 0) }, // -X
    { value: 2, normal: new Vector3(0, 0, 1) }, // +Z
    { value: 5, normal: new Vector3(0, 0, -1) }, // -Z
  ]

  const readResult = () => {
    if (!body.current) return

    const r = body.current.rotation() // the die's rotation as a quaternion
    const rotation = new Quaternion(r.x, r.y, r.z, r.w)

    let top = D6_FACES[0]
    let highest = -Infinity

    for (const face of D6_FACES) {
      const up = face.normal.clone().applyQuaternion(rotation).y
      if (up > highest) {
        highest = up
        top = face
      }
    }

    console.log('Rolled:', top.value)

    // show the number just above where the die landed
    const p = body.current.translation()
    setRolled({ value: top.value, position: [p.x, p.y + 0.8, p.z] })
  }

  return (
    <>
      <ambientLight />
      <directionalLight position={[3, 5, 2]} />
      <RigidBody ref={body} onSleep={readResult} colliders="hull" position={[0, 3, 0]} restitution={0.3} friction={0.8} linearDamping={0.3}>
        <mesh onClick={roll} castShadow receiveShadow geometry={nodes.D6.geometry} material={materials.D6Material} />
      </RigidBody>

      {rolled && (
        <Html position={rolled.position} center>
          {/* remove the number once the CSS animation has finished */}
          <div className="roll-result" onAnimationEnd={() => setRolled(null)}>{rolled.value}</div>
        </Html>
      )}
    </>
  )
}

useGLTF.preload('/models/dice.glb')

export default Die
