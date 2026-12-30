import type { Object3D } from 'three'
import { create } from 'zustand'

import { SQUARE_SIZE } from '../../scene/Table'

export type Square = [x: number, z: number] // middle of a square, in world units

type GridStore = {
  playerSquare: Square | null // the square the player is on (or sliding to), updated by MiniController
  playerObject: Object3D | null // the player in the scene, for its exact position while it's sliding
  playerSelected: boolean // click the player to select it: then it can move and the camera follows it
  camera: Object3D | null // dice are thrown from here
  blockedSquares: Record<string, Square> // squares the player can't enter, by the id of the mini standing there
}

// Lets the minis know where the others are
export const useGridStore = create<GridStore>(() => ({
  playerSquare: null,
  playerObject: null,
  playerSelected: false,
  camera: null,
  blockedSquares: {},
}))

// Distance in squares, where a diagonal step counts as 1 (like in D&D)
export const getSquareDistance = (a: Square, b: Square) =>
  Math.round(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) / SQUARE_SIZE)

// Blocks a square until the returned function is called
export const blockSquare = (id: string, square: Square) => {
  useGridStore.setState(({ blockedSquares }) => ({ blockedSquares: { ...blockedSquares, [id]: square } }))

  return () => useGridStore.setState(({ blockedSquares }) => {
    const remaining = { ...blockedSquares }
    delete remaining[id]
    return { blockedSquares: remaining }
  })
}

export const isSquareBlocked = (square: Square) =>
  Object.values(useGridStore.getState().blockedSquares).some(blocked => getSquareDistance(square, blocked) === 0)
