import { useGLTF } from '@react-three/drei'
import type { Mesh, Object3D } from 'three'
import type { GLTF } from 'three-stdlib'

import { TABLE_HALF_SIZE, TABLE_TOP_Y } from './Table'

const TABLE_MODEL_PATH = '/models/table.glb'

type TableGLTF = GLTF & {
  nodes: Record<string, Object3D> & {
    table: Mesh
    play_area: Mesh // "play area" in Blender
    wall: Mesh // of the room around the table
  }
}

const isMesh = (node: Object3D): node is Mesh => 'isMesh' in node

// The furthest point of a part, seen from the middle of the model
const getMax = ({ geometry, position, scale }: Mesh) => {
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  return geometry.boundingBox!.max.clone().multiply(scale).add(position)
}

// The table with the room around it, and how big everything is in the game
export const useTableModel = () => {
  const { nodes } = useGLTF(TABLE_MODEL_PATH) as unknown as TableGLTF

  const fit = TABLE_HALF_SIZE / getMax(nodes.play_area).x // makes the play area the right size
  const wood = getMax(nodes.table)
  const wall = getMax(nodes.wall)

  return {
    playArea: nodes.play_area,
    // everything else in the Blender file, so new parts show up by themselves
    parts: Object.values(nodes).filter(isMesh).filter(part => part !== nodes.play_area),
    fit,
    edgeX: wood.x * fit, // how far the wood goes
    edgeZ: wood.z * fit,
    roomRadius: wall.x * fit, // from the middle of the table to the stone wall
    roomTop: TABLE_TOP_Y + wall.y * fit,
  }
}

useGLTF.preload(TABLE_MODEL_PATH)
