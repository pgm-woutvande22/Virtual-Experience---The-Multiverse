import { create } from 'zustand'

type PlayerStore = {
  square: [x: number, z: number] | null // middle of the square the player is on (or sliding to), in world units
}

// Lets other minis know where the player is. MiniController updates it on every move
export const usePlayerStore = create<PlayerStore>(() => ({ square: null }))
