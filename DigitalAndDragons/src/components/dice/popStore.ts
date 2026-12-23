import type { BufferGeometry, Material, Matrix4 } from 'three'
import { create } from 'zustand'

import type { SpecialRoll } from './diceConfig'

export type Pop = {
  id: number
  geometry: BufferGeometry
  material: Material // the die's material from the GLB
  hue: number
  special: SpecialRoll | null
  matrix: Matrix4 // where the die was, and how it was turned
}

// The dice that are popping right now. A die adds itself when it's removed (see Die.tsx)
export const usePopStore = create<{ pops: Pop[] }>(() => ({ pops: [] }))

let nextId = 0

export const addPop = (pop: Omit<Pop, 'id'>) =>
  usePopStore.setState(({ pops }) => ({ pops: [...pops, { ...pop, id: nextId++ }] }))

export const removePop = (id: number) =>
  usePopStore.setState(({ pops }) => ({ pops: pops.filter(pop => pop.id !== id) }))
