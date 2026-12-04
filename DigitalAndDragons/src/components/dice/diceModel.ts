import { useGLTF } from '@react-three/drei'
import type { Mesh } from 'three'
import type { GLTF } from 'three-stdlib'

const DICE_MODEL_PATH = '/models/dice.glb'

// Describes what's inside dice.glb so TypeScript knows each die is a Mesh
type DiceGLTF = GLTF & {
  nodes: {
    D4: Mesh
    D6: Mesh
    D8: Mesh
    D12: Mesh
    D20: Mesh
  }
}

export const useDiceModel = () => useGLTF(DICE_MODEL_PATH) as unknown as DiceGLTF

useGLTF.preload(DICE_MODEL_PATH)
